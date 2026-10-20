import { useState } from 'react';
import { Search, Plus, Pencil, MoreVertical, PackageSearch, CheckCircle2 } from 'lucide-react';

// Data simulada extendida para la gestión administrativa
const ADMIN_PRODUCTS = [
  {
    id: 1,
    name: 'Galleta Choco Chips Clásica',
    price: 4500,
    category: 'Clásicas',
    status: 'active',
    ingredients:
      'Harina de trigo, Mantequilla, Azúcar rubia, Chips de chocolate semiamargo (54%), Vainilla.',
    img: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=150&q=80',
  },
  {
    id: 2,
    name: 'Galleta Red Velvet Rellena',
    price: 5200,
    category: 'Premium',
    status: 'active',
    ingredients:
      'Cacao en polvo, Mantequilla, Azúcar, Colorante rojo, Relleno de frosting de queso crema.',
    img: 'https://images.unsplash.com/photo-1618923850107-d1a234d7a73a?auto=format&fit=crop&w=150&q=80',
  },
  {
    id: 3,
    name: 'Galleta Doble Chocolate',
    price: 4800,
    category: 'Clásicas',
    status: 'low_stock',
    ingredients:
      'Cacao holandés, Chips de chocolate blanco, Chips de chocolate de leche, Sal marina.',
    img: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=150&q=80',
  },
  {
    id: 4,
    name: 'Galleta Macadamia y Caramelo',
    price: 5500,
    category: 'Premium',
    status: 'inactive',
    ingredients:
      'Nueces de macadamia tostadas, Trozos de caramelo salado, Harina de avena, Azúcar morena.',
    img: 'https://images.unsplash.com/photo-1618923850107-d1a234d7a73a?auto=format&fit=crop&w=150&q=80',
  },
];

export function CatalogView() {
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <div className="flex flex-col w-full bg-surface min-h-full">
      {/* 1. HEADER Y ACCIÓN PRINCIPAL */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between">
        <div>
          <h1 className="font-display text-xl font-bold text-on-surface leading-tight">
            Gestión de Catálogo
          </h1>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            {ADMIN_PRODUCTS.length} productos registrados
          </p>
        </div>
        <button className="flex items-center gap-1.5 bg-primary text-on-primary px-3.5 py-2.5 rounded-xl font-bold text-sm shadow-sm active:scale-95 transition-transform">
          <Plus className="w-4 h-4" />
          <span>Nuevo</span>
        </button>
      </div>

      {/* 2. BUSCADOR */}
      <div className="px-4 pb-4">
        <div className="relative flex items-center bg-surface-variant/20 rounded-xl border border-surface-variant/30">
          <Search className="text-on-surface-variant/70 ml-3.5 w-5 h-5" />
          <input
            className="w-full bg-transparent py-3 pl-2.5 pr-4 text-sm font-medium placeholder:text-on-surface-variant/60 focus:outline-none"
            placeholder="Buscar producto para editar..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            type="text"
          />
        </div>
      </div>

      {/* 3. LISTA ADMINISTRATIVA DE PRODUCTOS */}
      <div className="px-4 flex flex-col gap-3 pb-24">
        {ADMIN_PRODUCTS.map((product) => (
          <div
            key={product.id}
            className="flex gap-3 bg-surface-container-lowest rounded-2xl p-3 shadow-sm border border-surface-variant/20 relative"
          >
            {/* Imagen del Producto */}
            <div className="w-20 h-20 rounded-xl overflow-hidden bg-surface-variant/20 shrink-0 relative">
              <img
                src={product.img}
                alt={product.name}
                className={`w-full h-full object-cover ${product.status === 'inactive' ? 'grayscale opacity-60' : ''}`}
              />
              {/* Badge visual rápido de estado */}
              {product.status === 'inactive' && (
                <div className="absolute inset-0 bg-surface/40 flex items-center justify-center backdrop-blur-[1px]">
                  <span className="bg-error text-white text-[9px] font-bold px-1.5 py-0.5 rounded-md uppercase tracking-wide">
                    Pausado
                  </span>
                </div>
              )}
            </div>

            {/* Información Detallada */}
            <div className="flex flex-col flex-1 min-w-0 py-0.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col min-w-0">
                  <span className="text-[10px] text-on-surface-variant font-bold uppercase tracking-wider mb-0.5">
                    {product.category}
                  </span>
                  <h2
                    className={`text-sm font-bold leading-tight truncate ${product.status === 'inactive' ? 'text-on-surface-variant' : 'text-on-surface'}`}
                  >
                    {product.name}
                  </h2>
                </div>
                {/* Botón Menú Contextual (Para Eliminar, Duplicar, etc.) */}
                <button className="p-1 -mr-1 -mt-1 text-on-surface-variant hover:text-on-surface rounded-md active:bg-surface-variant/20 transition-colors shrink-0">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>

              {/* Ingredientes / Descripción Corta */}
              <p className="text-[11px] text-on-surface-variant leading-snug line-clamp-2 mt-1 mb-2 pr-2">
                {product.ingredients}
              </p>

              {/* Pie de la tarjeta: Precio y Botón de Editar */}
              <div className="mt-auto flex items-end justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-primary">
                    ${product.price.toLocaleString('es-CL')}
                  </span>
                  {product.status === 'active' && (
                    <span className="flex items-center gap-1 text-[10px] font-semibold text-tertiary">
                      <CheckCircle2 className="w-3 h-3" /> Activo
                    </span>
                  )}
                </div>

                {/* Botón Editar */}
                <button className="flex items-center gap-1.5 bg-secondary-container/50 text-on-secondary-container hover:bg-secondary-container px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors">
                  <Pencil className="w-3.5 h-3.5" />
                  Editar
                </button>
              </div>
            </div>
          </div>
        ))}

        {/* Estado Vacío (Si la búsqueda no da resultados) */}
        {ADMIN_PRODUCTS.length === 0 && (
          <div className="py-12 flex flex-col items-center justify-center text-center">
            <PackageSearch className="w-12 h-12 text-surface-variant mb-3" />
            <p className="text-on-surface font-bold">No hay productos</p>
            <p className="text-sm text-on-surface-variant mt-1">
              Agrega tu primera galleta al catálogo.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
