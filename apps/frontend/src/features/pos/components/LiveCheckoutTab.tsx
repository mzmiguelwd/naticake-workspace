import { ArrowRight, Plus, Search } from 'lucide-react';

// 1. LiveCheckoutTab (Venta en Mostrador)
export function LiveCheckoutTab() {
  return (
    <div className="flex flex-col animate-in fade-in slide-in-from-left-2 duration-300">
      {/* Quick Search */}
      <div className="px-4 py-2">
        <div className="relative flex items-center bg-surface-variant/20 rounded-2xl border border-surface-variant/30">
          <Search className="text-on-surface-variant/70 ml-3.5 w-5 h-5" />
          <input
            className="w-full bg-transparent py-3 pl-2.5 pr-4 text-sm placeholder:text-on-surface-variant/60 focus:outline-none"
            placeholder="Search product..."
            type="text"
          />
        </div>
      </div>

      {/* Products Grid */}
      <div className="px-4 mt-2 grid grid-cols-2 gap-4">
        {/* Sample Card */}
        <div className="flex flex-col bg-surface-container-lowest rounded-2xl p-3 shadow-sm border border-surface-variant/20 active:scale-95 transition-transform cursor-pointer">
          <div className="relative w-full aspect-4/3 rounded-xl overflow-hidden bg-surface-variant/20 mb-3">
            <img
              src="https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=300&q=80"
              alt="Galleta Choco Chips"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col flex-1 justify-between">
            <span className="text-[10px] text-on-surface-variant font-medium uppercase tracking-wider mb-1">
              Clásicas
            </span>
            <h2 className="text-sm font-bold text-on-surface leading-tight">Galleta Choco Chips</h2>
            <div className="flex items-end justify-between mt-3">
              <span className="text-base font-bold text-primary leading-none">$4.500</span>
              <button className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Checkout Drawer (Fixed bottom) */}
      <div className="fixed inset-x-0 bottom-18 z-40 px-4">
        <div className="bg-surface/95 backdrop-blur-xl border border-surface-variant/30 rounded-2xl shadow-2xl p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-bold w-max mb-1">
                1 item
              </span>
              <span className="text-2xl font-bold text-on-surface leading-none">$4.500</span>
            </div>
            <button className="h-12 bg-primary text-on-primary rounded-xl flex items-center gap-2 px-6 shadow-md active:scale-95">
              <span className="font-bold text-sm">Cobrar</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
