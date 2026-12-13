import {
  Calculator,
  CalendarDays,
  ChefHat,
  ClipboardList,
  Contact,
  FlaskConical,
  LineChart,
  type LucideIcon,
  MessageCircle,
  Settings,
  Sparkles,
  Store,
  Users,
} from 'lucide-react';

import type { NavIcon } from '../../routes/navigation';

/** The icon of each navigation entry. */
export const NAV_ICONS: Record<NavIcon, LucideIcon> = {
  pos: Calculator,
  kds: ChefHat,
  chats: MessageCircle,
  metrics: LineChart,
  catalog: Store,
  dev: FlaskConical,
  users: Users,
  events: CalendarDays,
  combos: Sparkles,
  orders: ClipboardList,
  customers: Contact,
  settings: Settings,
};
