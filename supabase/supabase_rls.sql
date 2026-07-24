-- ============================================================
-- KioskInventory — Row Level Security (RLS) Policies
-- Ejecutar en: Supabase Dashboard → SQL Editor → New Query
-- DESPUÉS de ejecutar supabase_schema.sql
-- ============================================================

-- =====================
-- 1. Habilitar RLS
-- =====================
ALTER TABLE products  ENABLE ROW LEVEL SECURITY;
ALTER TABLE movements ENABLE ROW LEVEL SECURITY;

-- =====================
-- 2. Políticas para "products"
-- =====================

-- SELECT: un usuario solo ve sus propios productos
CREATE POLICY "products_select_own"
  ON products FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- INSERT: solo usuarios autenticados, user_id se fuerza al uid actual
CREATE POLICY "products_insert_own"
  ON products FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- UPDATE: solo el dueño puede modificar sus productos
CREATE POLICY "products_update_own"
  ON products FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- DELETE: solo el dueño puede eliminar sus productos
CREATE POLICY "products_delete_own"
  ON products FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- =====================
-- 3. Políticas para "movements"
-- =====================

-- SELECT: un usuario solo ve sus propios movimientos
CREATE POLICY "movements_select_own"
  ON movements FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- INSERT: solo usuarios autenticados, user_id se fuerza al uid actual
CREATE POLICY "movements_insert_own"
  ON movements FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- UPDATE: solo el dueño puede modificar (para correcciones)
CREATE POLICY "movements_update_own"
  ON movements FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- DELETE: solo el dueño puede eliminar
CREATE POLICY "movements_delete_own"
  ON movements FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
