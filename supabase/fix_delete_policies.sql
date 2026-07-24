-- ============================================================
-- KioskInventory — Fix RLS Delete Policies
-- Ejecutar en: Supabase Dashboard → SQL Editor → New Query → Run
-- ============================================================

-- 1. Eliminar políticas antiguas que causan conflicto
DROP POLICY IF EXISTS "products_delete_own" ON products;
DROP POLICY IF EXISTS "movements_delete_own" ON movements;

-- 2. Crear nueva política de eliminación para productos
-- Permite eliminar si eres el dueño (admin) o si eres parte de la empresa
CREATE POLICY "products_delete_company" 
ON products FOR DELETE TO authenticated 
USING (
  user_id = auth.uid() OR 
  user_id IN (SELECT admin_id FROM user_roles WHERE id = auth.uid())
);

-- 3. Crear nueva política de eliminación para movimientos
-- Permite eliminar un movimiento si:
-- a) Eres el creador del movimiento
-- b) Eres el admin del creador del movimiento
-- Esto permite que al borrar un producto (Cascade), el admin pueda borrar los movimientos creados por su staff.
CREATE POLICY "movements_delete_company" 
ON movements FOR DELETE TO authenticated 
USING (
  user_id = auth.uid() OR 
  auth.uid() IN (SELECT admin_id FROM user_roles WHERE id = movements.user_id) OR
  (SELECT user_id FROM products WHERE id = movements.product_id) = auth.uid()
);
