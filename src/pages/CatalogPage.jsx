import { useState } from 'react'
import { useProducts } from '../hooks/useProducts'
import { useMovements, MOVEMENT_TYPES, ENTRY_TYPES, EXIT_TYPES } from '../hooks/useMovements'
import {
  Plus,
  Search,
  Filter,
  Package,
  ArrowUpCircle,
  ArrowDownCircle,
  Loader2,
  Pencil,
  Trash2,
  X,
  AlertTriangle,
  ArrowRightLeft,
} from 'lucide-react'

const CATEGORIES = ['Todas', 'Abarrotes', 'Bebidas', 'Snacks', 'Otros']

const formatCurrency = (val) =>
  new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 2 }).format(val)

// ═══════════════════════════════════
// Modal: Crear / Editar Producto
// ═══════════════════════════════════
function ProductModal({ product, onClose, onSave }) {
  const isEdit = Boolean(product?.id)
  const [form, setForm] = useState({
    name: product?.name || '',
    sku: product?.sku || '',
    stock: product?.stock ?? 0,
    cost_price: product?.cost_price ?? '',
    sale_price: product?.sale_price ?? '',
    category: product?.category || 'Otros',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await onSave({
        ...form,
        stock: Number(form.stock),
        cost_price: Number(form.cost_price),
        sale_price: Number(form.sale_price),
      })
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg bg-gray-900/95 backdrop-blur-2xl border border-gray-800/50 rounded-2xl shadow-2xl animate-[fadeIn_0.2s_ease-out]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800/50">
          <h3 className="text-lg font-semibold text-gray-100">
            {isEdit ? 'Editar Producto' : 'Nuevo Producto'}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-800/50 transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-gray-400 mb-1.5 uppercase tracking-wider">Nombre</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
                className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-700/50 rounded-xl text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all"
                placeholder="Ej. Coca-Cola 500ml"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5 uppercase tracking-wider">SKU</label>
              <input
                type="text"
                required
                value={form.sku}
                onChange={(e) => setForm(f => ({ ...f, sku: e.target.value }))}
                className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-700/50 rounded-xl text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all"
                placeholder="BEB-001"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5 uppercase tracking-wider">Categoría</label>
              <select
                value={form.category}
                onChange={(e) => setForm(f => ({ ...f, category: e.target.value }))}
                className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-700/50 rounded-xl text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all cursor-pointer"
              >
                {CATEGORIES.filter(c => c !== 'Todas').map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {!isEdit && (
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5 uppercase tracking-wider">Stock Inicial</label>
                <input
                  type="number"
                  min="0"
                  required
                  value={form.stock}
                  onChange={(e) => setForm(f => ({ ...f, stock: e.target.value }))}
                  className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-700/50 rounded-xl text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5 uppercase tracking-wider">Precio Costo</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.cost_price}
                onChange={(e) => setForm(f => ({ ...f, cost_price: e.target.value }))}
                className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-700/50 rounded-xl text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all"
                placeholder="0.00"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-400 mb-1.5 uppercase tracking-wider">Precio Venta</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.sale_price}
                onChange={(e) => setForm(f => ({ ...f, sale_price: e.target.value }))}
                className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-700/50 rounded-xl text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all"
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-gray-800/50 border border-gray-700/50 text-gray-400 text-sm font-medium rounded-xl hover:bg-gray-800 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {isEdit ? 'Guardar Cambios' : 'Crear Producto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ═══════════════════════════════════
// Modal: Registrar Movimiento
// ═══════════════════════════════════
function MovementModal({ product, onClose, onSave }) {
  const [movementType, setMovementType] = useState('venta')
  const [quantity, setQuantity] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const allTypes = [...ENTRY_TYPES, ...EXIT_TYPES]
  const selectedType = MOVEMENT_TYPES[movementType]

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      await onSave(product.id, Number(quantity), movementType)
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div
        className="w-full max-w-md bg-gray-900/95 backdrop-blur-2xl border border-gray-800/50 rounded-2xl shadow-2xl animate-[fadeIn_0.2s_ease-out]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800/50">
          <div>
            <h3 className="text-lg font-semibold text-gray-100">Registrar Movimiento</h3>
            <p className="text-sm text-gray-500 mt-0.5">{product.name} — Stock: {product.stock}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-800/50 transition-colors cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-sm text-red-400">
              {error}
            </div>
          )}

          {/* Tipo de Movimiento */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-2 uppercase tracking-wider">Tipo de Movimiento</label>
            <div className="space-y-3">
              <div>
                <p className="text-[10px] text-emerald-500 font-semibold uppercase tracking-widest mb-1.5 flex items-center gap-1">
                  <ArrowUpCircle className="w-3 h-3" /> Entradas
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {ENTRY_TYPES.map(({ value, label }) => (
                    <label
                      key={value}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-all text-sm
                        ${movementType === value
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : 'text-gray-400 hover:bg-gray-800/50 border border-transparent'
                        }`}
                    >
                      <input
                        type="radio"
                        name="movementType"
                        value={value}
                        checked={movementType === value}
                        onChange={(e) => setMovementType(e.target.value)}
                        className="sr-only"
                      />
                      <div className={`w-3 h-3 rounded-full border-2 flex items-center justify-center
                        ${movementType === value ? 'border-emerald-400' : 'border-gray-600'}`}>
                        {movementType === value && <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
                      </div>
                      {label}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[10px] text-red-500 font-semibold uppercase tracking-widest mb-1.5 flex items-center gap-1">
                  <ArrowDownCircle className="w-3 h-3" /> Salidas
                </p>
                <div className="grid grid-cols-1 gap-1.5">
                  {EXIT_TYPES.map(({ value, label }) => (
                    <label
                      key={value}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-all text-sm
                        ${movementType === value
                          ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                          : 'text-gray-400 hover:bg-gray-800/50 border border-transparent'
                        }`}
                    >
                      <input
                        type="radio"
                        name="movementType"
                        value={value}
                        checked={movementType === value}
                        onChange={(e) => setMovementType(e.target.value)}
                        className="sr-only"
                      />
                      <div className={`w-3 h-3 rounded-full border-2 flex items-center justify-center
                        ${movementType === value ? 'border-red-400' : 'border-gray-600'}`}>
                        {movementType === value && <div className="w-1.5 h-1.5 rounded-full bg-red-400" />}
                      </div>
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Cantidad */}
          <div>
            <label className="block text-xs font-medium text-gray-400 mb-1.5 uppercase tracking-wider">
              Cantidad
            </label>
            <input
              type="number"
              min="1"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-800/50 border border-gray-700/50 rounded-xl text-gray-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40 transition-all"
              placeholder="Ej. 10"
            />
            {selectedType?.type === 'salida' && quantity && Number(quantity) > product.stock && (
              <p className="text-xs text-amber-400 mt-1.5 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                La cantidad excede el stock actual ({product.stock})
              </p>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 bg-gray-800/50 border border-gray-700/50 text-gray-400 text-sm font-medium rounded-xl hover:bg-gray-800 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`flex-1 py-2.5 text-white text-sm font-semibold rounded-xl shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer
                ${selectedType?.type === 'entrada'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 shadow-emerald-500/20'
                  : 'bg-gradient-to-r from-red-500 to-rose-600 shadow-red-500/20'
                }`}
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              Confirmar
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ═══════════════════════════════════
// Página Principal: Catálogo
// ═══════════════════════════════════
export default function CatalogPage() {
  const { products, loading, error, createProduct, updateProduct, deleteProduct, fetchProducts } = useProducts()
  const { registerMovement } = useMovements()

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('Todas')
  const [productModal, setProductModal] = useState(null) // null | {} | product
  const [movementModal, setMovementModal] = useState(null) // null | product
  const [deleteConfirm, setDeleteConfirm] = useState(null)

  // Filtrar productos
  const filtered = products.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase()) ||
                        p.sku.toLowerCase().includes(search.toLowerCase())
    const matchCategory = categoryFilter === 'Todas' || p.category === categoryFilter
    return matchSearch && matchCategory
  })

  const handleSaveProduct = async (formData) => {
    if (productModal?.id) {
      await updateProduct(productModal.id, formData)
    } else {
      await createProduct(formData)
    }
  }

  const handleDelete = async (id) => {
    try {
      await deleteProduct(id)
      setDeleteConfirm(null)
    } catch (err) {
      console.error(err)
      alert('Error al eliminar: ' + err.message)
      setDeleteConfirm(null)
    }
  }

  const handleMovement = async (productId, quantity, type) => {
    await registerMovement(productId, quantity, type)
    await fetchProducts() // Refrescar stock
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-100">Catálogo</h1>
          <p className="text-sm text-gray-500 mt-0.5">{products.length} productos registrados</p>
        </div>
        <button
          onClick={() => setProductModal({})}
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nuevo Producto
        </button>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Buscador */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Buscar por nombre o SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-gray-900/50 border border-gray-800/50 rounded-xl text-gray-200 text-sm placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500/30 transition-all"
          />
        </div>

        {/* Filtro categoría */}
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-500" />
          <div className="flex gap-1.5 flex-wrap">
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer
                  ${categoryFilter === cat
                    ? 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30'
                    : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800/50 border border-transparent'
                  }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Tabla */}
      <div className="bg-gray-900/50 backdrop-blur-xl border border-gray-800/50 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-800/50">
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Producto</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">SKU</th>
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden lg:table-cell">Categoría</th>
                <th className="text-right px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Stock</th>
                <th className="text-right px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden sm:table-cell">Costo</th>
                <th className="text-right px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Venta</th>
                <th className="text-right px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/30">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-16 text-center text-gray-600 text-sm">
                    <Package className="w-10 h-10 mx-auto mb-3 text-gray-700" />
                    {products.length === 0
                      ? 'No hay productos. ¡Agrega tu primer producto!'
                      : 'No se encontraron productos con ese filtro.'
                    }
                  </td>
                </tr>
              ) : (
                filtered.map(product => (
                  <tr key={product.id} className="group hover:bg-gray-800/20 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="text-sm font-medium text-gray-200">{product.name}</p>
                    </td>
                    <td className="px-5 py-3.5 hidden md:table-cell">
                      <span className="text-xs font-mono text-gray-500 bg-gray-800/50 px-2 py-0.5 rounded">{product.sku}</span>
                    </td>
                    <td className="px-5 py-3.5 hidden lg:table-cell">
                      <span className="text-xs text-gray-400">{product.category}</span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span className={`text-sm font-semibold ${
                        product.stock === 0
                          ? 'text-red-400'
                          : product.stock < 5
                            ? 'text-amber-400'
                            : 'text-gray-200'
                      }`}>
                        {product.stock}
                      </span>
                      {product.stock < 5 && product.stock > 0 && (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 inline ml-1.5" />
                      )}
                      {product.stock === 0 && (
                        <span className="ml-1.5 text-[10px] text-red-400 font-medium uppercase">Agotado</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right hidden sm:table-cell">
                      <span className="text-sm text-gray-400">{formatCurrency(product.cost_price)}</span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <span className="text-sm text-gray-200 font-medium">{formatCurrency(product.sale_price)}</span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => setMovementModal(product)}
                          title="Registrar movimiento"
                          className="p-1.5 rounded-lg text-indigo-400 hover:bg-indigo-500/15 transition-colors cursor-pointer"
                        >
                          <ArrowRightLeft className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setProductModal(product)}
                          title="Editar"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800/50 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(product)}
                          title="Eliminar"
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modales */}
      {productModal !== null && (
        <ProductModal
          product={productModal}
          onClose={() => setProductModal(null)}
          onSave={handleSaveProduct}
        />
      )}

      {movementModal && (
        <MovementModal
          product={movementModal}
          onClose={() => setMovementModal(null)}
          onSave={handleMovement}
        />
      )}

      {/* Confirmación de eliminación */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setDeleteConfirm(null)}>
          <div
            className="w-full max-w-sm bg-gray-900/95 backdrop-blur-2xl border border-gray-800/50 rounded-2xl shadow-2xl p-6 animate-[fadeIn_0.2s_ease-out]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6 text-red-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-100 text-center mb-1">¿Eliminar producto?</h3>
            <p className="text-sm text-gray-500 text-center mb-6">
              Se eliminará <span className="text-gray-300 font-medium">{deleteConfirm.name}</span> y todos sus movimientos asociados. Esta acción no se puede deshacer.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 bg-gray-800/50 border border-gray-700/50 text-gray-400 text-sm font-medium rounded-xl hover:bg-gray-800 transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm.id)}
                className="flex-1 py-2.5 bg-gradient-to-r from-red-500 to-rose-600 text-white text-sm font-semibold rounded-xl shadow-lg shadow-red-500/20 transition-all cursor-pointer"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
