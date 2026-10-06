import { useState, useMemo } from "react";
import {
  CalendarClock,
  ChevronDown,
  History,
  ShoppingBag,
  Receipt,
  ScanLine,
  Search,
  Barcode,
  ShoppingCart,
  Minus,
  Plus,
  Tag,
  Banknote,
  CreditCard,
  Landmark,
  ReceiptText,
  CheckCircle2,
  Bookmark,
  X,
  Loader2,
  Layers,
} from "lucide-react";
import type {
  SaleMode,
  PaymentMethod,
  CartItem,
  QuickProduct,
} from "../../../types/index";
import { QuickProductCard } from "../components/QuickProductCard";

// Mock Data
const QUICK_PRODUCTS: QuickProduct[] = [
  {
    id: "p1",
    name: "Tarta Frutos Rojos",
    price: 14500,
    tag: "Top",
    tagColor: "bg-tertiary-fixed text-on-tertiary-fixed",
    img: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=150",
  },
  {
    id: "p2",
    name: "Cheesecake Maracuyá",
    price: 4200,
    tag: "Porción",
    img: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=150",
  },
  {
    id: "p3",
    name: "Torta Chocolate 70%",
    price: 18000,
    tag: "Entera",
    img: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=150",
  },
  {
    id: "p4",
    name: "Alfajor Artesanal DDL",
    price: 2400,
    tag: "Rápido",
    tagColor: "bg-tertiary-fixed text-on-tertiary-fixed",
    img: "https://images.unsplash.com/photo-1621644793740-1a1b418b7631?w=150",
  },
];

export function SalesRegisterView() {
  const [saleMode, setSaleMode] = useState<SaleMode>("single");
  const [isRetroMode, setIsRetroMode] = useState(false);
  const [shiftName, setShiftName] = useState("Hoy • Ahora (En vivo)");
  const [showDateSelector, setShowDateSelector] = useState(false);

  const [cart, setCart] = useState<CartItem[]>([
    { id: "1", name: "Tarta Frutos Rojos", price: 14500, quantity: 1 },
    {
      id: "2",
      name: "Carrot Cake Especial",
      price: 4400,
      quantity: 1,
      details: "Sin nueces",
    },
  ]);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [receivedCash, setReceivedCash] = useState<number>(20000);
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");

  // Cálculos Automáticos
  const subtotal = useMemo(
    () => cart.reduce((acc, item) => acc + item.price * item.quantity, 0),
    [cart],
  );
  const change = receivedCash - subtotal;

  const handleSelectShift = (name: string) => {
    setShiftName(name);
    setIsRetroMode(true);
    setShowDateSelector(false);
  };

  const handleModifyQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const newQty = Math.max(1, item.quantity + delta);
          return { ...item, quantity: newQty };
        }
        return item;
      }),
    );
  };

  const handleAddQuickProduct = (product: QuickProduct) => {
    setCart((prev) => {
      const exists = prev.find((item) => item.id === product.id);
      if (exists)
        return prev.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          price: product.price,
          quantity: 1,
        },
      ];
    });
  };

  const handleProcessSale = () => {
    if (cart.length === 0) return;
    setStatus("loading");
    setTimeout(() => {
      setStatus("success");
      setTimeout(() => {
        setCart([]);
        setStatus("idle");
        setReceivedCash(0);
      }, 2000);
    }, 800);
  };

  return (
    <div className="flex flex-col w-full px-margin-mobile pb-space-xl gap-space-md">
      {/* 1. Header Contextual & Modo */}
      <section className="flex flex-col bg-surface-container-low rounded-xl p-space-md shadow-sm gap-space-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-space-xs">
            <CalendarClock className="text-primary w-6 h-6" />
            <span className="font-headline-sm text-headline-sm text-on-surface">
              Momento de Venta
            </span>
          </div>
          <button
            onClick={() => setShowDateSelector(!showDateSelector)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface-container-lowest text-primary font-label-md text-label-md shadow-sm active:scale-95 transition-transform"
          >
            <span className="flex items-center gap-1">
              <span
                className={`w-2 h-2 rounded-full ${isRetroMode ? "bg-primary animate-pulse" : "bg-tertiary"}`}
              ></span>
              {shiftName.split("(")[0]}
            </span>
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>

        {/* Dropdown Fechas */}
        {showDateSelector && (
          <div className="flex flex-col bg-surface-container-lowest rounded-lg p-space-sm gap-space-xs mt-1 shadow-inner animate-in fade-in slide-in-from-top-2">
            <p className="font-label-sm text-label-sm text-on-surface-variant">
              Selecciona fecha y turno retroactivo:
            </p>
            <div className="grid grid-cols-2 gap-space-xs">
              <button
                onClick={() => handleSelectShift("Ayer • Turno Tarde")}
                className="text-left p-2 rounded-lg bg-surface-container hover:bg-surface-container-high transition-colors"
              >
                <p className="font-body-md-bold text-on-surface">
                  Ayer - Tarde
                </p>
                <p className="font-label-sm text-on-surface-variant">
                  24 Oct • Turno 2
                </p>
              </button>
              <button
                onClick={() => handleSelectShift("Ayer • Turno Mañana")}
                className="text-left p-2 rounded-lg bg-surface-container hover:bg-surface-container-high transition-colors"
              >
                <p className="font-body-md-bold text-on-surface">
                  Ayer - Mañana
                </p>
                <p className="font-label-sm text-on-surface-variant">
                  24 Oct • Turno 1
                </p>
              </button>
            </div>
          </div>
        )}

        {/* Alerta Modo Diferido */}
        {isRetroMode && (
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-secondary-container/40 text-on-secondary-container animate-in fade-in">
            <History className="text-primary w-5 h-5 flex-shrink-0" />
            <p className="font-label-sm text-label-sm leading-tight">
              <strong>Modo diferido:</strong> Transacción imputada al turno
              seleccionado.
            </p>
            <button
              onClick={() => {
                setIsRetroMode(false);
                setShiftName("Hoy • Ahora (En vivo)");
              }}
              className="ml-auto text-primary font-label-sm font-bold flex-shrink-0"
            >
              Reset
            </button>
          </div>
        )}

        {/* Tabs de Modo */}
        <div className="grid grid-cols-2 p-1 bg-surface-container-highest rounded-xl mt-1">
          <button
            onClick={() => setSaleMode("single")}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg font-body-md transition-all ${saleMode === "single" ? "bg-surface-container-lowest text-primary font-bold shadow-sm" : "text-on-surface-variant"}`}
          >
            <ShoppingBag className="w-4 h-4" /> Venta Individual
          </button>
          <button
            onClick={() => setSaleMode("batch")}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg font-body-md transition-all ${saleMode === "batch" ? "bg-surface-container-lowest text-primary font-bold shadow-sm" : "text-on-surface-variant"}`}
          >
            <Receipt className="w-4 h-4" /> Registro en Lote
          </button>
        </div>
      </section>

      {/* 2. Banner Modo Lote */}
      {saleMode === "batch" && (
        <section className="flex flex-col gap-2 p-space-sm bg-surface-container-lowest rounded-xl shadow-sm animate-in fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Layers className="text-tertiary w-5 h-5" />
              <span className="font-body-md-bold text-on-surface">
                Lote de Boletas Físicas
              </span>
            </div>
            <span className="font-label-sm px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-bold">
              Lote #04
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              className="w-full bg-surface-container-low px-3 py-2 rounded-lg font-label-md focus:bg-surface-container-lowest focus:outline-none"
              placeholder="# Boleta física (ej. B-4892)"
              type="text"
            />
            <button className="px-3 py-2 rounded-lg bg-surface-container-high text-on-surface font-label-sm flex-shrink-0 flex items-center gap-1">
              <ScanLine className="w-4 h-4" /> Escanear
            </button>
          </div>
        </section>
      )}

      {/* 3. Catálogo Rápido */}
      <section className="flex flex-col gap-space-sm">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant w-5 h-5" />
          <input
            className="w-full h-12 pl-10 pr-10 bg-surface-container-low rounded-xl font-body-md focus:bg-surface-container-lowest focus:outline-none shadow-sm"
            placeholder="Buscar alfajor, torta entera..."
            type="text"
          />
          <button className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant p-1">
            <Barcode className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-space-xs">
          {QUICK_PRODUCTS.map((prod) => (
            <QuickProductCard
              key={prod.id}
              product={prod}
              onAdd={handleAddQuickProduct}
            />
          ))}
        </div>
      </section>

      {/* 4. Carrito Actual */}
      <section className="flex flex-col bg-surface-container-lowest rounded-xl p-space-md shadow-sm gap-space-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <ShoppingCart className="text-primary w-5 h-5" />
            <h2 className="font-headline-sm text-on-surface">
              Detalle de la Venta
            </h2>
          </div>
          <button
            onClick={() => setCart([])}
            className="font-label-sm text-on-surface-variant underline hover:text-error"
          >
            Vaciar
          </button>
        </div>

        <div className="flex flex-col gap-space-xs">
          {cart.length === 0 ? (
            <p className="text-center text-on-surface-variant py-4 font-body-md">
              El carrito está vacío
            </p>
          ) : (
            cart.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low"
              >
                <div className="flex flex-col min-w-0 pr-2">
                  <span className="font-body-md-bold text-on-surface truncate">
                    {item.name}
                  </span>
                  <span className="font-label-sm text-on-surface-variant">
                    {item.details ? `${item.details} • ` : ""}$
                    {item.price.toLocaleString("es-CL")} c/u
                  </span>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <div className="flex items-center bg-surface-container-lowest rounded-full p-0.5 shadow-sm">
                    <button
                      onClick={() => handleModifyQty(item.id, -1)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface active:bg-surface-container-high"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="font-body-md-bold px-2">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => handleModifyQty(item.id, 1)}
                      className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface active:bg-surface-container-high"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <span className="font-body-md-bold text-primary w-16 text-right">
                    ${(item.price * item.quantity).toLocaleString("es-CL")}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 5. Panel de Cobro */}
      <section className="flex flex-col bg-surface-container-lowest rounded-xl p-space-md shadow-sm gap-space-md">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between text-on-surface-variant font-body-md">
            <span>Subtotal</span>
            <span>${subtotal.toLocaleString("es-CL")}</span>
          </div>
          <div className="flex items-center justify-between text-on-surface-variant font-body-md">
            <span className="flex items-center gap-1">
              <span>Descuento</span>
              <Tag className="w-4 h-4 text-tertiary" />
            </span>
            <span className="text-tertiary font-body-md-bold">-$0</span>
          </div>
          <div className="flex items-center justify-between pt-2">
            <span className="font-headline-md text-on-surface">
              Total a Cobrar
            </span>
            <span className="font-numeral-display text-primary">
              ${subtotal.toLocaleString("es-CL")}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <button
            onClick={() => setPaymentMethod("cash")}
            className={`flex flex-col items-center py-2.5 rounded-xl font-body-md-bold transition-all ${paymentMethod === "cash" ? "bg-primary-container text-on-primary shadow-sm" : "bg-surface-container-low text-on-surface"}`}
          >
            <Banknote className="w-5 h-5 mb-0.5" /> Efectivo
          </button>
          <button
            onClick={() => setPaymentMethod("card")}
            className={`flex flex-col items-center py-2.5 rounded-xl font-body-md-bold transition-all ${paymentMethod === "card" ? "bg-primary-container text-on-primary shadow-sm" : "bg-surface-container-low text-on-surface"}`}
          >
            <CreditCard className="w-5 h-5 mb-0.5" /> Tarjeta
          </button>
          <button
            onClick={() => setPaymentMethod("transfer")}
            className={`flex flex-col items-center py-2.5 rounded-xl font-body-md-bold transition-all ${paymentMethod === "transfer" ? "bg-primary-container text-on-primary shadow-sm" : "bg-surface-container-low text-on-surface"}`}
          >
            <Landmark className="w-5 h-5 mb-0.5" /> Transf.
          </button>
        </div>

        {/* Calculadora de Efectivo */}
        {paymentMethod === "cash" && subtotal > 0 && (
          <div className="flex flex-col gap-space-sm bg-surface-container-low p-space-sm rounded-xl animate-in fade-in">
            <div className="grid grid-cols-4 gap-1.5">
              <button
                onClick={() => setReceivedCash(subtotal)}
                className="h-11 rounded-lg bg-surface-container-lowest font-body-md-bold shadow-sm active:bg-secondary-container"
              >
                Exacto
              </button>
              <button
                onClick={() => setReceivedCash(20000)}
                className={`h-11 rounded-lg bg-surface-container-lowest font-body-md-bold shadow-sm ${receivedCash === 20000 ? "ring-2 ring-primary" : ""}`}
              >
                $20k
              </button>
              <button
                onClick={() => setReceivedCash(30000)}
                className={`h-11 rounded-lg bg-surface-container-lowest font-body-md-bold shadow-sm ${receivedCash === 30000 ? "ring-2 ring-primary" : ""}`}
              >
                $30k
              </button>
              <button
                onClick={() => setReceivedCash(50000)}
                className={`h-11 rounded-lg bg-surface-container-lowest font-body-md-bold shadow-sm ${receivedCash === 50000 ? "ring-2 ring-primary" : ""}`}
              >
                $50k
              </button>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-surface-container-lowest shadow-sm mt-1">
              <div className="flex flex-col">
                <span className="font-label-sm text-on-surface-variant">
                  Cliente Entrega
                </span>
                <span className="font-headline-sm font-bold text-on-surface">
                  ${receivedCash.toLocaleString("es-CL")}
                </span>
              </div>
              <div className="flex flex-col items-end">
                <span
                  className={`font-label-sm font-bold ${change < 0 ? "text-error" : "text-tertiary"}`}
                >
                  {change < 0 ? "Falta" : "Vuelto a Dar"}
                </span>
                <span
                  className={`font-numeral-display font-bold ${change < 0 ? "text-error" : "text-tertiary"}`}
                >
                  ${Math.abs(change).toLocaleString("es-CL")}
                </span>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 6. Acciones Finales */}
      <section className="flex flex-col gap-space-sm pt-1">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <ReceiptText className="text-on-surface-variant w-5 h-5" />
            <span className="font-label-md text-on-surface">
              Imprimir ticket físico
            </span>
          </div>
          <input
            type="checkbox"
            defaultChecked
            className="w-5 h-5 accent-primary-container"
          />
        </div>

        <button
          onClick={handleProcessSale}
          disabled={
            status !== "idle" ||
            cart.length === 0 ||
            (paymentMethod === "cash" && change < 0)
          }
          className={`w-full h-14 rounded-xl text-on-primary font-headline-sm flex items-center justify-center gap-2 shadow-md transition-all ${status === "success" ? "bg-tertiary" : "bg-primary active:scale-[0.98]"}`}
        >
          {status === "idle" && (
            <>
              <CheckCircle2 className="w-6 h-6" /> Registrar Venta ($
              {subtotal.toLocaleString("es-CL")})
            </>
          )}
          {status === "loading" && (
            <>
              <Loader2 className="w-6 h-6 animate-spin" /> Registrando...
            </>
          )}
          {status === "success" && (
            <>
              <CheckCircle2 className="w-6 h-6" /> ¡Venta Registrada!
            </>
          )}
        </button>

        <div className="flex items-center justify-center gap-4 text-on-surface-variant py-1">
          <button className="font-label-md flex items-center gap-1 hover:text-on-surface">
            <Bookmark className="w-4 h-4" /> Guardar espera
          </button>
          <span>•</span>
          <button
            onClick={() => setCart([])}
            className="font-label-md flex items-center gap-1 text-primary hover:underline"
          >
            <X className="w-4 h-4" /> Cancelar
          </button>
        </div>
      </section>
    </div>
  );
}
