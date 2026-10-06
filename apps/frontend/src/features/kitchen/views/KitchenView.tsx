import { useState, useMemo } from "react";
import { Timer, Search, X, UtensilsCrossed } from "lucide-react";
import type { Order, OrderStatus } from "../../../types/index";
import { FilterButton } from "../components/FilterButton";
import { OrderCard } from "../components/OrderCard";

// Mock Data (En el futuro esto vendrá de un servicio o store)
const MOCK_ORDERS: Order[] = [
  {
    id: "1",
    displayId: "#NC-1042",
    customerName: "Camila Morales",
    customerPhone: "+56 9 9123 4567",
    status: "prep",
    timeAgo: "Hace 14 min",
    deliveryType: "scheduled",
    deliveryDetail: "Entrega: 16:00 hrs • Retiro en mesón",
    items: [
      {
        id: "i1",
        quantity: 1,
        name: "Torta Selva Negra",
        details: "20 personas",
        modifications: "Sin cerezas, crema fresca",
        checked: true,
      },
      {
        id: "i2",
        quantity: 2,
        name: "Cajas Macarons x6",
        details: "Sabores Surtidos",
        checked: false,
      },
    ],
  },
  {
    id: "2",
    displayId: "#NC-1043",
    customerName: "Esteban Valenzuela",
    customerPhone: "+56 9 8834 1122",
    status: "pending",
    timeAgo: "Hace 4 min",
    deliveryType: "pickup",
    deliveryDetail: "Retiro en tienda 16:30 hrs",
    items: [
      {
        id: "i3",
        quantity: 1,
        name: "Cheesecake de Maracuyá",
        details: "Refrigerador 2",
      },
      {
        id: "i4",
        quantity: 4,
        name: "Alfajores de Nuez y Manjar",
        details: "Vitrina",
      },
    ],
  },
  {
    id: "3",
    displayId: "#NC-1040",
    customerName: "Marcela Henríquez",
    customerPhone: "+56 9 7654 3210",
    status: "ready",
    timeAgo: "Hace 30 min",
    deliveryType: "table",
    deliveryDetail: "Mesa 4",
    items: [
      {
        id: "i5",
        quantity: 1,
        name: "Torta Cuatro Leches personal",
        details: "Empacada • Cucharita eco",
      },
    ],
  },
];

export function KitchenView() {
  const [activeFilter, setActiveFilter] = useState<OrderStatus | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [orders, setOrders] = useState<Order[]>(MOCK_ORDERS);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesFilter =
        activeFilter === "all" || order.status === activeFilter;
      const searchStr =
        `${order.displayId} ${order.customerName}`.toLowerCase();
      const matchesSearch =
        searchQuery === "" || searchStr.includes(searchQuery.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [orders, activeFilter, searchQuery]);

  const counts = useMemo(
    () => ({
      all: orders.length,
      pending: orders.filter((o) => o.status === "pending").length,
      prep: orders.filter((o) => o.status === "prep").length,
      ready: orders.filter((o) => o.status === "ready").length,
    }),
    [orders],
  );

  const handleStatusChange = (orderId: string, newStatus: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)),
    );
  };

  const handleToggleItem = (orderId: string, itemId: string) => {
    setOrders((prev) =>
      prev.map((order) =>
        order.id === orderId
          ? {
              ...order,
              items: order.items.map((item) =>
                item.id === itemId ? { ...item, checked: !item.checked } : item,
              ),
            }
          : order,
      ),
    );
  };

  return (
    <div className="flex flex-col w-full px-margin-mobile pb-space-lg gap-space-md">
      {/* 1. Métrica en Vivo */}
      <div className="flex items-center justify-between bg-surface-container rounded-xl p-space-sm shadow-sm">
        <div className="flex items-center gap-space-xs">
          <div className="w-8 h-8 rounded-full bg-primary-container flex items-center justify-center text-on-primary">
            <Timer className="w-4 h-4" />
          </div>
          <div>
            <p className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">
              Tiempo Promedio
            </p>
            <p className="font-headline-sm text-headline-sm text-on-surface leading-tight font-bold">
              18 min{" "}
              <span className="font-label-sm text-label-sm text-tertiary font-normal">
                (-3 min vs ayer)
              </span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface-container-lowest shadow-sm">
          <span className="w-2.5 h-2.5 rounded-full bg-tertiary-container animate-ping"></span>
          <span className="font-label-sm text-label-sm text-on-surface font-semibold">
            En Vivo (3 Hornos)
          </span>
        </div>
      </div>

      {/* 2. Buscador */}
      <div className="relative w-full">
        <div className="flex items-center w-full h-12 bg-surface-container-low rounded-xl px-space-md gap-space-xs shadow-sm focus-within:bg-surface-container-lowest focus-within:ring-2 focus-within:ring-primary/20 transition-all">
          <Search className="text-outline w-5 h-5" />
          <input
            className="w-full bg-transparent border-none outline-none font-body-md text-body-md text-on-surface placeholder:text-outline"
            placeholder="Buscar por #ID o cliente..."
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              aria-label="Limpiar búsqueda"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-outline hover:text-on-surface"
              onClick={() => setSearchQuery("")}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 3. Filtros */}
      <div className="flex items-center gap-space-xs overflow-x-auto no-scrollbar py-0.5">
        <FilterButton
          label="Todos"
          active={activeFilter === "all"}
          count={counts.all}
          onClick={() => setActiveFilter("all")}
        />
        <FilterButton
          label="Pendientes"
          active={activeFilter === "pending"}
          count={counts.pending}
          onClick={() => setActiveFilter("pending")}
          indicatorColor="bg-secondary"
          countColor="bg-secondary-container text-on-secondary-container"
        />
        <FilterButton
          label="En Preparación"
          active={activeFilter === "prep"}
          count={counts.prep}
          onClick={() => setActiveFilter("prep")}
          indicatorColor="bg-primary-container"
          countColor="bg-surface-container-highest text-on-surface"
        />
        <FilterButton
          label="Listos"
          active={activeFilter === "ready"}
          count={counts.ready}
          onClick={() => setActiveFilter("ready")}
          indicatorColor="bg-tertiary"
          countColor="bg-tertiary-fixed text-on-tertiary-fixed"
        />
      </div>

      {/* 4. Lista de Órdenes */}
      <div className="flex flex-col gap-space-md w-full">
        {filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-space-xl px-space-md text-center bg-surface-container-low rounded-xl">
            <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center mb-space-sm text-outline">
              <UtensilsCrossed className="w-8 h-8" />
            </div>
            <p className="font-headline-sm text-headline-sm text-on-surface font-semibold">
              ¡Mesada al día!
            </p>
            <p className="font-body-md text-body-md text-on-surface-variant mt-1">
              No hay pedidos con este filtro.
            </p>
          </div>
        ) : (
          filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onStatusChange={handleStatusChange}
              onToggleItem={handleToggleItem}
            />
          ))
        )}
      </div>
    </div>
  );
}
