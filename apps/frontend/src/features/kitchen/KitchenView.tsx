import { useState, useMemo } from 'react';
import { Timer, Search, X, UtensilsCrossed } from 'lucide-react';

import type { Order, OrderStatus } from './../../types/index';
import { FilterButton } from './components/FilterButton';
import { OrderCard } from './components/OrderCard';

// Data simulada adaptada a las reglas de Naticake
const MOCK_ORDERS: Order[] = [
  {
    id: '1',
    displayId: '#NC-1042',
    customerName: 'Camila Morales',
    customerPhone: '+57 300 123 4567',
    status: 'prep',
    timeAgo: 'Hace 14 min',
    deliveryType: 'scheduled',
    deliveryDetail: 'Entrega: 16:00 hrs • Retiro en local',
    items: [
      {
        id: 'i1',
        quantity: 6,
        name: 'Galleta Choco Chips Clásica',
        details: 'Caja Regalo',
        checked: true,
      },
      { id: 'i2', quantity: 2, name: 'Galleta Red Velvet Rellena', checked: false },
    ],
  },
  {
    id: '2',
    displayId: '#NC-1043',
    customerName: 'Esteban Valenzuela',
    customerPhone: '+57 312 883 1122',
    status: 'pending',
    timeAgo: 'Hace 4 min',
    deliveryType: 'pickup',
    deliveryDetail: 'Retiro 16:30 hrs',
    items: [{ id: 'i3', quantity: 4, name: 'Galleta Macadamia y Caramelo' }],
  },
  {
    id: '3',
    displayId: '#NC-1040',
    customerName: 'Marcela Henríquez',
    customerPhone: '+57 315 765 3210',
    status: 'ready',
    timeAgo: 'Hace 30 min',
    deliveryType: 'table',
    deliveryDetail: 'Entrega Inmediata',
    items: [
      { id: 'i5', quantity: 1, name: 'Galleta Doble Chocolate', details: 'Bolsa individual' },
    ],
  },
];

export function KitchenView() {
  const [activeFilter, setActiveFilter] = useState<OrderStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [orders, setOrders] = useState<Order[]>(MOCK_ORDERS);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesFilter = activeFilter === 'all' || order.status === activeFilter;
      const searchStr = `${order.displayId} ${order.customerName}`.toLowerCase();
      const matchesSearch = searchQuery === '' || searchStr.includes(searchQuery.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [orders, activeFilter, searchQuery]);

  const counts = useMemo(
    () => ({
      all: orders.length,
      pending: orders.filter((o) => o.status === 'pending').length,
      prep: orders.filter((o) => o.status === 'prep').length,
      ready: orders.filter((o) => o.status === 'ready').length,
    }),
    [orders],
  );

  const handleStatusChange = (orderId: string, newStatus: OrderStatus) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)));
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
    <div className="flex flex-col w-full px-4 pb-24 gap-4 bg-surface min-h-full">
      {/* 1. Métrica en Vivo (Más limpia y horizontal) */}
      <div className="mt-4 flex flex-row items-center justify-between bg-surface-variant/10 rounded-2xl p-4 border border-surface-variant/30">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0">
            <Timer className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-label-sm text-[10px] text-on-surface-variant uppercase tracking-wider font-bold mb-0.5">
              Tiempo Promedio
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl text-on-surface leading-none font-bold">18 min</span>
              <span className="text-[11px] text-tertiary font-medium">(-3 min)</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-surface shadow-sm border border-surface-variant/20 shrink-0">
          <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse"></span>
          <span className="text-[10px] text-on-surface font-bold uppercase tracking-wide">
            3 Hornos
          </span>
        </div>
      </div>

      {/* 2. Buscador */}
      <div className="relative w-full">
        <div className="flex items-center w-full bg-surface-variant/20 border border-surface-variant/30 rounded-2xl px-3.5 focus-within:bg-surface focus-within:border-primary/50 transition-all">
          <Search className="text-on-surface-variant/70 w-5 h-5" />
          <input
            className="w-full bg-transparent py-3 pl-2.5 pr-4 text-sm font-medium text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none"
            placeholder="Buscar por #ID o cliente..."
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              aria-label="Limpiar"
              className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-variant/30"
              onClick={() => setSearchQuery('')}
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 3. Filtros */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
        <FilterButton
          label="Todos"
          active={activeFilter === 'all'}
          count={counts.all}
          onClick={() => setActiveFilter('all')}
        />
        <FilterButton
          label="Pendientes"
          active={activeFilter === 'pending'}
          count={counts.pending}
          onClick={() => setActiveFilter('pending')}
          indicatorColor="bg-secondary"
          countColor="bg-secondary/10 text-secondary"
        />
        <FilterButton
          label="En Horno"
          active={activeFilter === 'prep'}
          count={counts.prep}
          onClick={() => setActiveFilter('prep')}
          indicatorColor="bg-primary"
          countColor="bg-primary/10 text-primary"
        />
        <FilterButton
          label="Listos"
          active={activeFilter === 'ready'}
          count={counts.ready}
          onClick={() => setActiveFilter('ready')}
          indicatorColor="bg-tertiary"
          countColor="bg-tertiary/10 text-tertiary"
        />
      </div>

      {/* 4. Lista de Órdenes */}
      <div className="flex flex-col gap-4 w-full">
        {filteredOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="w-16 h-16 rounded-full bg-surface-variant/30 flex items-center justify-center mb-4 text-on-surface-variant">
              <UtensilsCrossed className="w-8 h-8 opacity-50" />
            </div>
            <p className="text-lg text-on-surface font-bold">¡Mesada al día!</p>
            <p className="text-sm text-on-surface-variant mt-1">No hay pedidos en esta sección.</p>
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
