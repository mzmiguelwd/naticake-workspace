import { useState } from "react";
import {
  Search,
  Barcode,
  SlidersHorizontal,
  Leaf,
  BadgeCheck,
  Plus,
  ChevronUp,
  ChevronDown,
  MessageCircle,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

// Data simulada (Próximamente vendrá del Backend)
const MOCK_PRODUCTS = [
  {
    id: 1,
    name: "Tarta Frutos Rojos",
    price: 14500,
    category: "Tortas y Pasteles",
    tag: "Top Ventas",
    img: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=300&q=80",
  },
  {
    id: 2,
    name: "Cheesecake Maracuyá",
    price: 4200,
    category: "Porciones",
    tag: "3 disponibles",
    tagColor: "bg-error-container text-on-error-container",
    img: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=300&q=80",
  },
  {
    id: 3,
    name: "Alfajor Artesanal DDL",
    price: 2400,
    category: "Galletas & Alfajores",
    tag: "Fresco",
    tagColor: "bg-tertiary-container text-on-tertiary",
    img: "https://images.unsplash.com/photo-1621644793740-1a1b418b7631?auto=format&fit=crop&w=300&q=80",
  },
  {
    id: 4,
    name: "Carrot Cake Especiado",
    price: 3800,
    category: "Porciones",
    tag: "Canela & Nuez",
    img: "https://images.unsplash.com/photo-1616541823729-00a727725916?auto=format&fit=crop&w=300&q=80",
  },
];

export function PosView() {
  const [activeCategory, setActiveCategory] = useState("Todo");
  const [cartCount, setCartCount] = useState(0);
  const [cartTotal, setCartTotal] = useState(0);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2000);
  };

  const handleAddToCart = (name: string, price: number) => {
    setCartCount((prev) => prev + 1);
    setCartTotal((prev) => prev + price);
    showToast(`+1 ${name}`);
  };

  return (
    <div className="flex flex-col w-full">
      {/* 1. BUSCADOR Y ACCIONES */}
      <div className="px-margin-mobile pt-space-xs pb-space-sm">
        <div className="flex items-center gap-space-xs">
          <div className="relative flex-1 flex items-center bg-surface-container rounded-xl shadow-sm">
            <Search className="text-outline ml-3 w-5 h-5" />
            <input
              className="w-full bg-transparent py-2.5 pl-2 pr-8 text-body-md placeholder:text-on-surface-variant/60 focus:outline-none"
              placeholder="Buscar pastel, porción..."
              type="text"
            />
          </div>
          <button className="flex items-center justify-center w-11 h-11 bg-surface-container text-on-surface rounded-xl active:scale-95">
            <Barcode className="w-5 h-5" />
          </button>
          <button className="relative flex items-center justify-center w-11 h-11 bg-surface-container text-on-surface rounded-xl active:scale-95">
            <SlidersHorizontal className="w-5 h-5" />
            <span className="w-2 h-2 rounded-full bg-primary-container absolute top-2 right-2"></span>
          </button>
        </div>
      </div>

      {/* 2. FILTRO DE CATEGORÍAS (Scroll Horizontal) */}
      <div className="w-full overflow-x-auto no-scrollbar px-margin-mobile pb-space-sm flex items-center gap-space-xs">
        {["Todo", "Tortas y Pasteles", "Porciones", "Galletas & Alfajores"].map(
          (cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-label-md whitespace-nowrap transition-all active:scale-95 ${activeCategory === cat ? "bg-primary-container text-on-primary shadow-sm" : "bg-surface-container text-on-surface"}`}
            >
              <span>{cat}</span>
            </button>
          ),
        )}
        <button className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-label-md whitespace-nowrap bg-surface-container text-on-surface">
          <Leaf className="w-4 h-4 text-tertiary" />
          <span>Vegano</span>
        </button>
      </div>

      {/* 3. AVISO DE TURNO */}
      <div className="px-margin-mobile mb-space-sm">
        <div className="flex items-center justify-between px-3 py-2 bg-surface-container-low rounded-xl">
          <div className="flex items-center gap-2 min-w-0">
            <BadgeCheck className="text-tertiary w-5 h-5" />
            <span className="text-label-sm text-on-surface-variant truncate">
              Vitrina fresca • Repuesto hace 24 min
            </span>
          </div>
        </div>
      </div>

      {/* 4. GRILLA DE PRODUCTOS */}
      <div className="px-margin-mobile grid grid-cols-2 gap-gutter-mobile pb-36">
        {MOCK_PRODUCTS.map((product) => (
          <div
            key={product.id}
            className="flex flex-col bg-surface-container-lowest rounded-xl p-3 shadow-sm active:scale-95 transition-transform"
            onClick={() => handleAddToCart(product.name, product.price)}
          >
            <div className="relative w-full aspect-square rounded-lg overflow-hidden bg-surface-container mb-2.5">
              <img
                src={product.img}
                alt={product.name}
                className="w-full h-full object-cover select-none pointer-events-none"
              />
              <span
                className={`absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold shadow-xs ${product.tagColor || "bg-surface-container-lowest/90 text-primary"}`}
              >
                {product.tag}
              </span>
            </div>
            <div className="flex flex-col flex-1 justify-between">
              <div>
                <span className="text-[10px] text-on-surface-variant uppercase tracking-wider">
                  {product.category}
                </span>
                <h2 className="text-body-md-bold text-on-surface truncate leading-tight">
                  {product.name}
                </h2>
              </div>
              <div className="flex items-center justify-between mt-2 pt-1">
                <span className="text-label-lg text-primary leading-none">
                  ${product.price.toLocaleString("es-CL")}
                </span>
                <button className="w-8 h-8 rounded-full bg-surface-container-high text-on-surface flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 5. CAJÓN DEL CARRITO (Drawer) */}
      {cartCount > 0 && (
        <div className="fixed inset-x-0 bottom-16 z-40 px-gutter-mobile transition-all">
          <div className="bg-surface-container-highest/95 backdrop-blur-xl rounded-2xl shadow-xl p-3 flex flex-col gap-2">
            {/* Input WhatsApp */}
            <div className="flex items-center gap-2 bg-surface-container-lowest px-3 py-2 rounded-xl shadow-xs">
              <MessageCircle className="w-5 h-5 text-tertiary" />
              <input
                className="flex-1 bg-transparent text-body-md-bold focus:outline-none"
                placeholder="+57 300 000 0000"
                type="tel"
              />
            </div>

            {/* Total y Cobrar */}
            <div className="flex items-center justify-between pt-1">
              <div
                className="flex flex-col cursor-pointer pl-1"
                onClick={() => setIsDrawerOpen(!isDrawerOpen)}
              >
                <div className="flex items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-full bg-primary text-on-primary text-[11px] font-bold">
                    {cartCount} items
                  </span>
                  {isDrawerOpen ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronUp className="w-4 h-4" />
                  )}
                </div>
                <span className="text-headline-md font-bold text-primary leading-tight mt-1">
                  ${cartTotal.toLocaleString("es-CL")}
                </span>
              </div>
              <button className="h-14 bg-primary-container text-on-primary rounded-xl flex items-center justify-center gap-2 px-6 shadow-md active:scale-95">
                <span className="font-semibold">Cobrar</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. TOAST NOTIFICATION */}
      <div
        className={`fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-inverse-surface text-inverse-on-surface shadow-xl text-label-md flex items-center gap-2 transition-all duration-300 ${toastMsg ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4 pointer-events-none"}`}
      >
        <CheckCircle2 className="w-5 h-5 text-tertiary-fixed" />
        <span>{toastMsg}</span>
      </div>
    </div>
  );
}
