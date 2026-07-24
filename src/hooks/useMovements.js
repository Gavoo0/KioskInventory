import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient'

export function useMovements(productId = null) {
  const [movements, setMovements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchMovements = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      let query = supabase
        .from('movements')
        .select('*, products(name, sku)')
        .order('created_at', { ascending: false })
        .limit(100)

      if (productId) {
        query = query.eq('product_id', productId)
      }

      const { data, error: fetchError } = await query
      if (fetchError) throw fetchError
      setMovements(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [productId])

  useEffect(() => {
    fetchMovements()
  }, [fetchMovements])

  const registerMovement = async (productIdParam, quantity, movementType) => {
    const { data, error } = await supabase.rpc('register_movement', {
      p_product_id: productIdParam,
      p_quantity: quantity,
      p_movement_type: movementType,
    })

    if (error) throw error

    // La función RPC retorna JSON con el resultado
    if (data && !data.success) {
      throw new Error(data.error || 'Error al registrar movimiento')
    }

    // Refrescar la lista de movimientos
    await fetchMovements()
    return data
  }

  return {
    movements,
    loading,
    error,
    fetchMovements,
    registerMovement,
  }
}

// Labels legibles para los tipos de movimiento
export const MOVEMENT_TYPES = {
  compra_proveedor: { label: 'Compra a proveedor', type: 'entrada', color: 'emerald' },
  devolucion_cliente: { label: 'Devolución de cliente', type: 'entrada', color: 'emerald' },
  ajuste_positivo: { label: 'Ajuste positivo', type: 'entrada', color: 'emerald' },
  venta: { label: 'Venta', type: 'salida', color: 'red' },
  merma: { label: 'Merma / Dañado', type: 'salida', color: 'red' },
  ajuste_negativo: { label: 'Ajuste negativo', type: 'salida', color: 'red' },
}

export const ENTRY_TYPES = Object.entries(MOVEMENT_TYPES)
  .filter(([, v]) => v.type === 'entrada')
  .map(([key, v]) => ({ value: key, ...v }))

export const EXIT_TYPES = Object.entries(MOVEMENT_TYPES)
  .filter(([, v]) => v.type === 'salida')
  .map(([key, v]) => ({ value: key, ...v }))
