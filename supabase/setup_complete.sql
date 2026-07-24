-- ============================================================
-- KioskInventory — SCRIPT COMPLETO (Schema + RLS + Functions)
-- Copiar TODO este archivo y ejecutar en:
-- Supabase Dashboard → SQL Editor → New Query → Run
-- ============================================================

-- =====================
-- 1. Tabla: products
-- =====================
CREATE TABLE IF NOT EXISTS products (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  sku         TEXT NOT NULL,
  stock       INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  cost_price  NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
  sale_price  NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (sale_price >= 0),
  category    TEXT NOT NULL CHECK (category IN ('Abarrotes', 'Bebidas', 'Snacks', 'Otros')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_products_user_sku ON products (user_id, sku);
CREATE INDEX IF NOT EXISTS idx_products_category ON products (category);

-- =====================
-- 2. Tabla: movements
-- =====================
CREATE TABLE IF NOT EXISTS movements (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id     UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity       INTEGER NOT NULL CHECK (quantity <> 0),
  movement_type  TEXT NOT NULL CHECK (
    movement_type IN (
      'compra_proveedor', 'devolucion_cliente', 'ajuste_positivo',
      'venta', 'merma', 'ajuste_negativo'
    )
  ),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_movements_product ON movements (product_id);
CREATE INDEX IF NOT EXISTS idx_movements_type ON movements (movement_type);
CREATE INDEX IF NOT EXISTS idx_movements_created ON movements (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_movements_user_created ON movements (user_id, created_at DESC);

-- =====================
-- 3. Row Level Security
-- =====================
ALTER TABLE products  ENABLE ROW LEVEL SECURITY;
ALTER TABLE movements ENABLE ROW LEVEL SECURITY;

-- Products policies
CREATE POLICY "products_select_own" ON products FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "products_insert_own" ON products FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "products_update_own" ON products FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "products_delete_own" ON products FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Movements policies
CREATE POLICY "movements_select_own" ON movements FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "movements_insert_own" ON movements FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "movements_update_own" ON movements FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "movements_delete_own" ON movements FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- =====================
-- 4. Función: register_movement
-- =====================
CREATE OR REPLACE FUNCTION register_movement(
  p_product_id UUID, p_quantity INTEGER, p_movement_type TEXT
) RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_user_id UUID; v_current_stock INTEGER; v_new_stock INTEGER;
  v_movement_id UUID; v_product_name TEXT;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Usuario no autenticado'; END IF;

  IF p_movement_type NOT IN ('compra_proveedor','devolucion_cliente','ajuste_positivo','venta','merma','ajuste_negativo') THEN
    RAISE EXCEPTION 'Tipo de movimiento inválido: %', p_movement_type;
  END IF;

  IF p_quantity = 0 THEN RAISE EXCEPTION 'La cantidad no puede ser cero'; END IF;

  SELECT stock, name INTO v_current_stock, v_product_name
  FROM products WHERE id = p_product_id AND user_id = v_user_id FOR UPDATE;

  IF NOT FOUND THEN RAISE EXCEPTION 'Producto no encontrado o no autorizado'; END IF;

  IF p_movement_type IN ('compra_proveedor','devolucion_cliente','ajuste_positivo') THEN
    IF p_quantity < 0 THEN RAISE EXCEPTION 'Las entradas requieren cantidad positiva'; END IF;
    v_new_stock := v_current_stock + p_quantity;
  ELSE
    IF p_quantity < 0 THEN RAISE EXCEPTION 'Las salidas requieren cantidad positiva'; END IF;
    v_new_stock := v_current_stock - p_quantity;
  END IF;

  IF v_new_stock < 0 THEN
    RAISE EXCEPTION 'Stock insuficiente. Stock actual: %, cantidad: %', v_current_stock, p_quantity;
  END IF;

  UPDATE products SET stock = v_new_stock WHERE id = p_product_id AND user_id = v_user_id;

  INSERT INTO movements (user_id, product_id, quantity, movement_type)
  VALUES (v_user_id, p_product_id,
    CASE WHEN p_movement_type IN ('venta','merma','ajuste_negativo') THEN -p_quantity ELSE p_quantity END,
    p_movement_type
  ) RETURNING id INTO v_movement_id;

  RETURN json_build_object('success',true,'movement_id',v_movement_id,'product_name',v_product_name,
    'previous_stock',v_current_stock,'new_stock',v_new_stock,'quantity_applied',p_quantity,'movement_type',p_movement_type);
EXCEPTION WHEN OTHERS THEN
  RETURN json_build_object('success',false,'error',SQLERRM);
END; $$;

-- =====================
-- 5. Función: get_dashboard_kpis
-- =====================
CREATE OR REPLACE FUNCTION get_dashboard_kpis() RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_user_id UUID; v_total_products INTEGER; v_total_stock_value NUMERIC;
  v_monthly_sales NUMERIC; v_critical_stock INTEGER; v_month_start TIMESTAMPTZ;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Usuario no autenticado'; END IF;
  v_month_start := date_trunc('month', now());

  SELECT COALESCE(COUNT(*),0), COALESCE(SUM(stock * sale_price),0)
  INTO v_total_products, v_total_stock_value FROM products WHERE user_id = v_user_id;

  SELECT COALESCE(SUM(ABS(m.quantity) * p.sale_price),0) INTO v_monthly_sales
  FROM movements m JOIN products p ON p.id = m.product_id
  WHERE m.user_id = v_user_id AND m.movement_type = 'venta' AND m.created_at >= v_month_start;

  SELECT COALESCE(COUNT(*),0) INTO v_critical_stock FROM products WHERE user_id = v_user_id AND stock < 5;

  RETURN json_build_object('total_products',v_total_products,'total_stock_value',v_total_stock_value,
    'monthly_sales',v_monthly_sales,'critical_stock_count',v_critical_stock);
END; $$;

-- =====================
-- 6. Función: get_top_selling_products
-- =====================
CREATE OR REPLACE FUNCTION get_top_selling_products(p_limit INTEGER DEFAULT 5) RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_user_id UUID; v_month_start TIMESTAMPTZ; v_result JSON;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Usuario no autenticado'; END IF;
  v_month_start := date_trunc('month', now());

  SELECT json_agg(row_data) INTO v_result FROM (
    SELECT p.id, p.name, p.sku, p.category, SUM(ABS(m.quantity)) AS total_sold,
      SUM(ABS(m.quantity) * p.sale_price) AS total_revenue
    FROM movements m JOIN products p ON p.id = m.product_id
    WHERE m.user_id = v_user_id AND m.movement_type = 'venta' AND m.created_at >= v_month_start
    GROUP BY p.id, p.name, p.sku, p.category ORDER BY total_sold DESC LIMIT p_limit
  ) AS row_data;

  RETURN COALESCE(v_result, '[]'::JSON);
END; $$;

-- =====================
-- 7. Función: get_monthly_sales_evolution
-- =====================
CREATE OR REPLACE FUNCTION get_monthly_sales_evolution() RETURNS JSON LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE v_user_id UUID; v_result JSON;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Usuario no autenticado'; END IF;

  SELECT json_agg(row_data ORDER BY month) INTO v_result FROM (
    SELECT date_trunc('month', m.created_at) AS month, SUM(ABS(m.quantity)) AS units_sold,
      SUM(ABS(m.quantity) * p.sale_price) AS revenue
    FROM movements m JOIN products p ON p.id = m.product_id
    WHERE m.user_id = v_user_id AND m.movement_type = 'venta' AND m.created_at >= (now() - INTERVAL '12 months')
    GROUP BY date_trunc('month', m.created_at)
  ) AS row_data;

  RETURN COALESCE(v_result, '[]'::JSON);
END; $$;
