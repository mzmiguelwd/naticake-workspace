import { useMemo, useState } from 'react';
import { Timer, UtensilsCrossed } from 'lucide-react';

import { FilterPills } from '../../components/ui/FilterPills';
import { PageHeader } from '../../components/ui/PageHeader';
import { SearchInput } from '../../components/ui/SearchInput';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { OrderCard } from './components/OrderCard';
import type { Order, OrderStatus } from './kitchen.types';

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

type KitchenFilter = OrderStatus | 'all';

export function KitchenView() {
  const [activeFilter, setActiveFilter] = useState<KitchenFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [orders, setOrders] = useState<Order[]>(MOCK_ORDERS);

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesFilter = activeFilter === 'all' || order.status === activeFilter;
      const searchStr = `${order.displayId} ${order.customerName}`.toLowerCase();
      const matchesSearch = !query || searchStr.includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [orders, activeFilter, searchQuery]);

  const filterOptions = useMemo(() => {
    const counts = {
      all: orders.length,
      pending: orders.filter((o) => o.status === 'pending').length,
      prep: orders.filter((o) => o.status === 'prep').length,
      ready: orders.filter((o) => o.status === 'ready').length,
    };

    return [
      { value: 'all' as const, label: `Todos (${counts.all})` },
      { value: 'pending' as const, label: `Pendientes (${counts.pending})` },
      { value: 'prep' as const, label: `En Horno (${counts.prep})` },
      { value: 'ready' as const, label: `Listos (${counts.ready})` },
    ];
  }, [orders]);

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
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-6 pb-24">
      <PageHeader
        title="Cocina"
        description="Seguimiento en vivo de pedidos en preparación."
        actions={
          <div className="inline-flex items-center gap-2 rounded-xl border border-surface-variant/20 bg-surface-container-lowest px-3 py-1.5 shadow-sm">
            <span className="h-2 w-2 animate-pulse rounded-full bg-tertiary" />
            <span className="text-[11px] font-bold uppercase tracking-wide text-on-surface">
              3 Hornos
            </span>
          </div>
        }
      />

      {/* Métrica en vivo */}
      <div className="flex items-center gap-3 rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-4 shadow-sm">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Timer className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="flex flex-col">
          <span className="font-label-sm mb-0.5 text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">
            Tiempo Promedio
          </span>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-bold leading-none text-on-surface">18 min</span>
            <span className="text-[11px] font-medium text-tertiary">(-3 min)</span>
          </div>
        </div>
      </div>

      {/* Buscador y filtros */}
      <div className="flex flex-col gap-3">
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Buscar por #ID o cliente..."
          ariaLabel="Buscar pedidos en cocina"
        />

        <FilterPills
          options={filterOptions}
          value={activeFilter}
          onChange={setActiveFilter}
          ariaLabel="Filtrar pedidos por estado en cocina"
        />
      </div>

      {/* Lista de órdenes */}
      <div className="flex flex-col gap-4">
        {filteredOrders.length === 0 ? (
          <EmptyState
            icon={UtensilsCrossed}
            title="¡Mesada al día!"
            description="No hay pedidos en esta sección."
          />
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
