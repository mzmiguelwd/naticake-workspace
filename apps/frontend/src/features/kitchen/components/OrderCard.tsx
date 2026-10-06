import {
  AlertTriangle,
  Clock,
  Check,
  MessageCircle,
  Store,
  Leaf,
  ChefHat,
  CheckCircle2,
  CirclePlay,
  ConciergeBell,
} from "lucide-react";
import type { Order, OrderStatus } from "../../../types/index";

interface OrderCardProps {
  order: Order;
  onStatusChange: (id: string, status: OrderStatus) => void;
  onToggleItem: (orderId: string, itemId: string) => void;
}

export function OrderCard({
  order,
  onStatusChange,
  onToggleItem,
}: OrderCardProps) {
  const getHeaderAccent = () => {
    if (order.status === "prep") return "bg-primary-container";
    if (order.status === "pending") return "bg-secondary-container";
    return "bg-tertiary";
  };

  const getTimeBadge = () => {
    if (order.status === "prep")
      return (
        <span className="px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-semibold flex items-center gap-1">
          <AlertTriangle className="w-3.5 h-3.5" />
          {order.timeAgo}
        </span>
      );
    if (order.status === "pending")
      return (
        <span className="px-2 py-0.5 rounded-full bg-surface-container-highest text-on-surface font-label-sm text-label-sm font-semibold flex items-center gap-1">
          <Clock className="w-3.5 h-3.5" />
          {order.timeAgo}
        </span>
      );
    return (
      <span className="px-2 py-0.5 rounded-full bg-tertiary-fixed text-on-tertiary-fixed font-label-sm text-label-sm font-bold flex items-center gap-1">
        <Check className="w-3.5 h-3.5" />
        Listo
      </span>
    );
  };

  return (
    <article className="flex flex-col w-full bg-surface-container-lowest rounded-xl shadow-md overflow-hidden relative">
      <div className={`h-2 w-full ${getHeaderAccent()}`}></div>
      <div className="p-space-md flex flex-col gap-space-md">
        <div className="flex items-start justify-between gap-space-xs">
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-space-xs flex-wrap">
              <span className="font-headline-sm text-headline-sm font-bold text-on-surface tracking-tight">
                {order.displayId}
              </span>
              {getTimeBadge()}
            </div>
            <p className="font-body-md-bold text-body-md-bold text-on-surface truncate mt-1">
              {order.customerName}
            </p>
          </div>
          <a
            className="min-h-[48px] px-3 rounded-xl bg-tertiary text-on-tertiary flex items-center gap-1.5 shadow-sm active:scale-95 transition-transform flex-shrink-0"
            href={`https://wa.me/${order.customerPhone.replace(/\s+/g, "")}`}
            target="_blank"
            rel="noreferrer"
          >
            <MessageCircle className="w-5 h-5 fill-current" />
            <span className="font-label-md text-label-md font-semibold hidden xs:block">
              {order.customerPhone}
            </span>
          </a>
        </div>

        {order.deliveryType === "pickup" && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-surface-container-low text-on-surface">
            <Store className="text-primary w-5 h-5" />
            <span className="font-label-md text-label-md font-semibold">
              {order.deliveryDetail}
            </span>
          </div>
        )}

        <div className="flex flex-col gap-space-xs bg-surface-container-low rounded-xl p-space-sm">
          {order.items.map((item, index) => (
            <div key={item.id}>
              {order.status === "prep" ? (
                <label className="flex items-start gap-space-sm p-space-xs rounded-lg active:bg-surface-container cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={item.checked || false}
                    onChange={() => onToggleItem(order.id, item.id)}
                    className="w-6 h-6 rounded-lg text-primary accent-primary flex-shrink-0 mt-0.5 cursor-pointer"
                  />
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`font-body-md-bold text-body-md-bold text-on-surface ${item.checked ? "line-through opacity-75" : ""}`}
                      >
                        {item.quantity}x {item.name}
                      </span>
                      {item.details && (
                        <span className="px-2 py-0.5 rounded-full bg-surface-container-high text-on-surface-variant font-label-sm text-label-sm">
                          {item.details}
                        </span>
                      )}
                    </div>
                    {item.modifications && (
                      <div className="mt-1 px-2.5 py-1 rounded-lg bg-secondary-fixed text-on-secondary-fixed font-label-sm text-label-sm flex items-start gap-1">
                        <Leaf className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                        <span>
                          <span className="font-bold">Modificador:</span>{" "}
                          {item.modifications}
                        </span>
                      </div>
                    )}
                  </div>
                </label>
              ) : (
                <div className="flex items-center justify-between p-space-xs">
                  <div className="flex items-center gap-space-xs">
                    <span className="w-6 h-6 rounded-md bg-secondary-container text-on-secondary-container font-label-sm text-label-sm font-bold flex items-center justify-center">
                      {item.quantity}
                    </span>
                    <span className="font-body-md-bold text-body-md-bold text-on-surface">
                      {item.name}
                    </span>
                  </div>
                  {item.details && (
                    <span className="font-label-sm text-label-sm px-2 py-0.5 rounded-full bg-surface-container-highest text-on-surface font-medium">
                      {item.details}
                    </span>
                  )}
                </div>
              )}
              {index < order.items.length - 1 && (
                <div className="h-px w-full bg-outline-variant/40 my-1"></div>
              )}
            </div>
          ))}
        </div>

        {order.status === "prep" && order.deliveryType === "scheduled" && (
          <div className="flex items-center gap-space-xs text-on-surface-variant">
            <ConciergeBell className="w-4 h-4" /> {/* Ícono corregido aquí */}
            <span className="font-label-sm text-label-sm">
              {order.deliveryDetail}
            </span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-1.5 bg-surface-container p-1 rounded-xl">
          <button
            onClick={() => onStatusChange(order.id, "pending")}
            className={`min-h-[48px] rounded-lg font-label-sm text-label-sm flex flex-col items-center justify-center transition-colors ${order.status === "pending" ? "bg-secondary-container text-on-secondary-container font-bold shadow-sm" : "text-on-surface-variant active:bg-surface-container-highest"}`}
          >
            <Clock className="w-4 h-4 mb-0.5" />
            <span>Pendiente</span>
          </button>
          <button
            onClick={() => onStatusChange(order.id, "prep")}
            className={`min-h-[48px] rounded-lg font-label-sm text-label-sm flex flex-col items-center justify-center transition-colors ${order.status === "prep" ? "bg-surface-container-lowest text-primary font-bold shadow-sm" : "text-on-surface-variant active:bg-surface-container-highest"}`}
          >
            <ChefHat className="w-4 h-4 mb-0.5" />
            <span>En Horno</span>
          </button>
          <button
            onClick={() => onStatusChange(order.id, "ready")}
            className={`min-h-[48px] rounded-lg font-label-sm text-label-sm flex flex-col items-center justify-center transition-colors ${order.status === "ready" ? "bg-tertiary text-on-tertiary font-bold shadow-sm" : "text-on-surface-variant active:bg-surface-container-highest"}`}
          >
            <CheckCircle2 className="w-4 h-4 mb-0.5" />
            <span>Listo</span>
          </button>
        </div>

        {order.status === "pending" && (
          <button
            onClick={() => onStatusChange(order.id, "prep")}
            className="w-full min-h-[56px] rounded-xl bg-primary-container text-on-primary font-headline-sm text-headline-sm font-semibold flex items-center justify-center gap-space-xs shadow-md active:scale-[0.98] transition-all"
          >
            <CirclePlay className="w-5 h-5" />
            <span>Comenzar Preparación</span>
          </button>
        )}

        {order.status === "prep" && (
          <button
            onClick={() => onStatusChange(order.id, "ready")}
            className="w-full min-h-[56px] rounded-xl bg-primary text-on-primary font-headline-sm text-headline-sm font-semibold flex items-center justify-center gap-space-xs shadow-md active:scale-[0.98] transition-all"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>Marcar como Listo ✓</span>
          </button>
        )}
      </div>
    </article>
  );
}
