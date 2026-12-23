import { Building2, FileCheck, Layers, Package, PlusCircle, ShieldCheck, Sprout, Store, Tag, TrendingUp, Truck, UserRound, type LucideIcon } from 'lucide-react';
import type { Destination } from '../workspace';

export const workspaceIcons: Record<Destination, LucideIcon> = {
  market: Store, deals: Tag, farm: Sprout, addCrop: PlusCircle, inventory: Layers,
  prices: TrendingUp, land: FileCheck, wholesale: Building2, delivery: Truck,
  admin: ShieldCheck, orders: Package, account: UserRound, login: UserRound
};
