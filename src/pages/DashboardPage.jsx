import { useDashboard } from '../hooks/useDashboard'
import {
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Package,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
} from 'recharts'

const formatCurrency = (val) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(val)

const kpiConfig = [
  {
    key: 'total_stock_value',
    label: 'Stock Valorizado',
    icon: DollarSign,
    format: formatCurrency,
    gradient: 'from-indigo-500 to-blue-600',
    shadow: 'shadow-indigo-500/20',
  },
  {
    key: 'monthly_sales',
    label: 'Ventas del Mes',
    icon: TrendingUp,
    format: formatCurrency,
    gradient: 'from-emerald-500 to-teal-600',
    shadow: 'shadow-emerald-500/20',
  },
  {
    key: 'total_products',
    label: 'Total Productos',
    icon: Package,
    format: (v) => v?.toString() || '0',
    gradient: 'from-violet-500 to-purple-600',
    shadow: 'shadow-violet-500/20',
  },
  {
    key: 'critical_stock_count',
    label: 'Stock Crítico',
    icon: AlertTriangle,
    format: (v) => v?.toString() || '0',
    gradient: 'from-amber-500 to-orange-600',
    shadow: 'shadow-amber-500/20',
    alertIfAbove: 0,
  },
]

const barColors = ['#818cf8', '#a78bfa', '#c084fc', '#e879f9', '#f472b6']

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-gray-900/95 backdrop-blur-xl border border-gray-700/50 rounded-xl px-4 py-3 shadow-2xl">
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      {payload.map((entry, i) => (
        <p key={i} className="text-sm font-semibold" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === 'number' ? formatCurrency(entry.value) : entry.value}
        </p>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const { kpis, topProducts, salesEvolution, loading, error, refreshDashboard } = useDashboard()

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-red-400 text-sm">{error}</p>
        <button
          onClick={refreshDashboard}
          className="px-4 py-2 bg-indigo-500/20 text-indigo-400 rounded-xl text-sm hover:bg-indigo-500/30 transition-colors cursor-pointer"
        >
          Reintentar
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">Resumen de tu inventario</p>
        </div>
        <button
          onClick={refreshDashboard}
          className="p-2.5 rounded-xl bg-gray-800/50 border border-gray-700/30 text-gray-400 hover:text-indigo-400 hover:bg-indigo-500/10 hover:border-indigo-500/20 transition-all duration-200 cursor-pointer"
          title="Actualizar datos"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiConfig.map(({ key, label, icon: Icon, format, gradient, shadow, alertIfAbove }) => {
          const value = kpis[key]
          const isAlert = alertIfAbove !== undefined && value > alertIfAbove
          return (
            <div
              key={key}
              className="group relative bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-5 hover:border-gray-700/50 transition-all duration-300"
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${gradient} opacity-0 group-hover:opacity-5 rounded-2xl transition-opacity duration-300`} />
              <div className="relative">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">{label}</p>
                  <div className={`w-9 h-9 bg-gradient-to-br ${gradient} rounded-xl flex items-center justify-center shadow-lg ${shadow}`}>
                    <Icon className="w-4.5 h-4.5 text-white" />
                  </div>
                </div>
                <p className={`text-2xl font-bold tracking-tight ${isAlert ? 'text-amber-400' : 'text-gray-100'}`}>
                  {format(value)}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Evolución de Ventas */}
        <div className="lg:col-span-2 bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-gray-200 mb-1">Evolución de Ventas</h2>
          <p className="text-xs text-gray-500 mb-6">Ingresos mensuales (últimos 12 meses)</p>
          {salesEvolution.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={salesEvolution}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis
                  dataKey="month_label"
                  tick={{ fill: '#6b7280', fontSize: 11 }}
                  axisLine={{ stroke: '#374151' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#6b7280', fontSize: 11 }}
                  axisLine={{ stroke: '#374151' }}
                  tickLine={false}
                  tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Ingresos"
                  stroke="#818cf8"
                  strokeWidth={2.5}
                  fill="url(#colorRevenue)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[280px] text-gray-600 text-sm">
              No hay datos de ventas aún. Registra tu primera venta.
            </div>
          )}
        </div>

        {/* Top Ventas */}
        <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl p-6">
          <h2 className="text-base font-semibold text-gray-200 mb-1">Top Ventas</h2>
          <p className="text-xs text-gray-500 mb-6">Los 5 productos más vendidos este mes</p>
          {topProducts.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={topProducts} layout="vertical" margin={{ left: 0, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: '#6b7280', fontSize: 11 }}
                  axisLine={{ stroke: '#374151' }}
                  tickLine={false}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  tick={{ fill: '#d1d5db', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={90}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="total_sold" name="Unidades" radius={[0, 6, 6, 0]} barSize={24}>
                  {topProducts.map((_, index) => (
                    <Cell key={index} fill={barColors[index % barColors.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[280px] text-gray-600 text-sm">
              Sin ventas registradas este mes.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
