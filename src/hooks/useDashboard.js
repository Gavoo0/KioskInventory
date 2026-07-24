import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient'

export function useDashboard() {
  const [kpis, setKpis] = useState({
    total_products: 0,
    total_stock_value: 0,
    monthly_sales: 0,
    critical_stock_count: 0,
  })
  const [topProducts, setTopProducts] = useState([])
  const [salesEvolution, setSalesEvolution] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      // Ejecutar las 3 queries RPC en paralelo
      const [kpiResult, topResult, evolutionResult] = await Promise.all([
        supabase.rpc('get_dashboard_kpis'),
        supabase.rpc('get_top_selling_products', { p_limit: 5 }),
        supabase.rpc('get_monthly_sales_evolution'),
      ])

      if (kpiResult.error) throw kpiResult.error
      if (topResult.error) throw topResult.error
      if (evolutionResult.error) throw evolutionResult.error

      setKpis(kpiResult.data || {
        total_products: 0,
        total_stock_value: 0,
        monthly_sales: 0,
        critical_stock_count: 0,
      })

      setTopProducts(topResult.data || [])

      // Formatear fechas para los gráficos
      const evolution = (evolutionResult.data || []).map(item => ({
        ...item,
        month_label: new Date(item.month).toLocaleDateString('es-ES', {
          month: 'short',
          year: '2-digit',
        }),
      }))
      setSalesEvolution(evolution)

    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDashboard()
  }, [fetchDashboard])

  return {
    kpis,
    topProducts,
    salesEvolution,
    loading,
    error,
    refreshDashboard: fetchDashboard,
  }
}
