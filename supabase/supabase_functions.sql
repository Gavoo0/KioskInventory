-- ============================================================
-- KioskInventory — Funciones RPC (Stored Procedures)
-- Ejecutar en: Supabase Dashboard → SQL Editor → New Query
-- DESPUÉS de ejecutar supabase_schema.sql y supabase_rls.sql
-- ============================================================

-- =====================
-- 1. Registrar Movimiento (Atómico)
-- =====================
-- Esta función inserta el movimiento y actualiza el stock del producto
-- en una sola transacción. Si el stock resultante es negativo, aborta.

CREATE OR REPLACE FUNCTION register_movement(
  p_product_id    UUID,
  p_quantity      INTEGER,
  p_movement_type TEXT
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id      UUID;
  v_current_stock INTEGER;
  v_new_stock     INTEGER;
  v_movement_id   UUID;
  v_product_name  TEXT;
BEGIN
  -- Obtener el usuario autenticado
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado';
  END IF;

  -- Validar tipo de movimiento
  IF p_movement_type NOT IN (
    'compra_proveedor', 'devolucion_cliente', 'ajuste_positivo',
    'venta', 'merma', 'ajuste_negativo'
  ) THEN
    RAISE EXCEPTION 'Tipo de movimiento inválido: %', p_movement_type;
  END IF;

  -- Validar que la cantidad no sea cero
  IF p_quantity = 0 THEN
    RAISE EXCEPTION 'La cantidad no puede ser cero';
  END IF;

  -- Obtener stock actual y verificar propiedad del producto
  SELECT stock, name INTO v_current_stock, v_product_name
  FROM products
  WHERE id = p_product_id AND user_id = v_user_id
  FOR UPDATE; -- Lock de la fila para evitar race conditions

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Producto no encontrado o no autorizado';
  END IF;

  -- Calcular nuevo stock según tipo de movimiento
  -- Entradas: suman stock (quantity debe ser positivo)
  -- Salidas: restan stock (quantity debe ser positivo, se resta internamente)
  IF p_movement_type IN ('compra_proveedor', 'devolucion_cliente', 'ajuste_positivo') THEN
    IF p_quantity < 0 THEN
      RAISE EXCEPTION 'Las entradas requieren cantidad positiva';
    END IF;
    v_new_stock := v_current_stock + p_quantity;
  ELSE
    -- Salidas: venta, merma, ajuste_negativo
    IF p_quantity < 0 THEN
      RAISE EXCEPTION 'Las salidas requieren cantidad positiva (se resta automáticamente)';
    END IF;
    v_new_stock := v_current_stock - p_quantity;
  END IF;

  -- Validar que el stock no quede negativo
  IF v_new_stock < 0 THEN
    RAISE EXCEPTION 'Stock insuficiente. Stock actual: %, cantidad solicitada: %',
      v_current_stock, p_quantity;
  END IF;

  -- Actualizar stock del producto
  UPDATE products
  SET stock = v_new_stock
  WHERE id = p_product_id AND user_id = v_user_id;

  -- Insertar el movimiento (quantity se guarda con signo para el historial)
  INSERT INTO movements (user_id, product_id, quantity, movement_type)
  VALUES (
    v_user_id,
    p_product_id,
    CASE
      WHEN p_movement_type IN ('venta', 'merma', 'ajuste_negativo')
        THEN -p_quantity
      ELSE p_quantity
    END,
    p_movement_type
  )
  RETURNING id INTO v_movement_id;

  -- Retornar resultado exitoso
  RETURN json_build_object(
    'success', true,
    'movement_id', v_movement_id,
    'product_name', v_product_name,
    'previous_stock', v_current_stock,
    'new_stock', v_new_stock,
    'quantity_applied', p_quantity,
    'movement_type', p_movement_type
  );

EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;

-- =====================
-- 2. Obtener KPIs del Dashboard
-- =====================
-- Función que retorna las métricas clave en una sola consulta optimizada

CREATE OR REPLACE FUNCTION get_dashboard_kpis()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id          UUID;
  v_total_products   INTEGER;
  v_total_stock_value NUMERIC;
  v_monthly_sales    NUMERIC;
  v_critical_stock   INTEGER;
  v_month_start      TIMESTAMPTZ;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado';
  END IF;

  -- Primer día del mes actual
  v_month_start := date_trunc('month', now());

  -- Total de productos y valor del stock
  SELECT
    COALESCE(COUNT(*), 0),
    COALESCE(SUM(stock * sale_price), 0)
  INTO v_total_products, v_total_stock_value
  FROM products
  WHERE user_id = v_user_id;

  -- Ventas del mes actual (suma del valor absoluto de quantity * sale_price)
  SELECT COALESCE(SUM(ABS(m.quantity) * p.sale_price), 0)
  INTO v_monthly_sales
  FROM movements m
  JOIN products p ON p.id = m.product_id
  WHERE m.user_id = v_user_id
    AND m.movement_type = 'venta'
    AND m.created_at >= v_month_start;

  -- Productos con stock crítico (< 5 unidades)
  SELECT COALESCE(COUNT(*), 0)
  INTO v_critical_stock
  FROM products
  WHERE user_id = v_user_id AND stock < 5;

  RETURN json_build_object(
    'total_products', v_total_products,
    'total_stock_value', v_total_stock_value,
    'monthly_sales', v_monthly_sales,
    'critical_stock_count', v_critical_stock
  );
END;
$$;

-- =====================
-- 3. Top 5 Productos Más Vendidos (Mes Actual)
-- =====================

CREATE OR REPLACE FUNCTION get_top_selling_products(p_limit INTEGER DEFAULT 5)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id     UUID;
  v_month_start TIMESTAMPTZ;
  v_result      JSON;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado';
  END IF;

  v_month_start := date_trunc('month', now());

  SELECT json_agg(row_data)
  INTO v_result
  FROM (
    SELECT
      p.id,
      p.name,
      p.sku,
      p.category,
      SUM(ABS(m.quantity)) AS total_sold,
      SUM(ABS(m.quantity) * p.sale_price) AS total_revenue
    FROM movements m
    JOIN products p ON p.id = m.product_id
    WHERE m.user_id = v_user_id
      AND m.movement_type = 'venta'
      AND m.created_at >= v_month_start
    GROUP BY p.id, p.name, p.sku, p.category
    ORDER BY total_sold DESC
    LIMIT p_limit
  ) AS row_data;

  RETURN COALESCE(v_result, '[]'::JSON);
END;
$$;

-- =====================
-- 4. Evolución de Ventas Mensual (últimos 12 meses)
-- =====================

CREATE OR REPLACE FUNCTION get_monthly_sales_evolution()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_id UUID;
  v_result  JSON;
BEGIN
  v_user_id := auth.uid();

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado';
  END IF;

  SELECT json_agg(row_data ORDER BY month)
  INTO v_result
  FROM (
    SELECT
      date_trunc('month', m.created_at) AS month,
      SUM(ABS(m.quantity)) AS units_sold,
      SUM(ABS(m.quantity) * p.sale_price) AS revenue
    FROM movements m
    JOIN products p ON p.id = m.product_id
    WHERE m.user_id = v_user_id
      AND m.movement_type = 'venta'
      AND m.created_at >= (now() - INTERVAL '12 months')
    GROUP BY date_trunc('month', m.created_at)
  ) AS row_data;

  RETURN COALESCE(v_result, '[]'::JSON);
END;
$$;

-- =====================
-- 8. Eliminar Producto (Admin / Staff)
-- =====================
CREATE OR REPLACE FUNCTION public.delete_product_admin(p_product_id UUID)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Permitimos que cualquier usuario autenticado (staff o admin) elimine productos
    DELETE FROM public.products WHERE id = p_product_id;

    RETURN json_build_object('success', true);
END;
$$;
