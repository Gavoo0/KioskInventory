-- ============================================================
-- KioskInventory — Schema de Base de Datos
-- Ejecutar en: Supabase Dashboard → SQL Editor → New Query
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

-- SKU único por usuario (permite que distintos usuarios tengan el mismo SKU)
CREATE UNIQUE INDEX IF NOT EXISTS idx_products_user_sku
  ON products (user_id, sku);

-- Índice para búsquedas por categoría
CREATE INDEX IF NOT EXISTS idx_products_category
  ON products (category);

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
      'compra_proveedor',
      'devolucion_cliente',
      'ajuste_positivo',
      'venta',
      'merma',
      'ajuste_negativo'
    )
  ),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Índices para consultas frecuentes
CREATE INDEX IF NOT EXISTS idx_movements_product
  ON movements (product_id);

CREATE INDEX IF NOT EXISTS idx_movements_type
  ON movements (movement_type);

CREATE INDEX IF NOT EXISTS idx_movements_created
  ON movements (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_movements_user_created
  ON movements (user_id, created_at DESC);
