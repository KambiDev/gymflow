import type { LucideIcon } from "lucide-react";
import {
  Bell,
  Building2,
  ClipboardList,
  DoorOpen,
  KeyRound,
  LayoutDashboard,
  Plus,
  ReceiptText,
  UserCog,
  UsersRound,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Only rendered for the gym `admin` role. */
  adminOnly?: boolean;
  /** Only rendered for the platform owner. */
  ownerOnly?: boolean;
};

export const dashboardNav: NavItem[] = [
  { href: "/dashboard", label: "Panel", icon: LayoutDashboard },
  { href: "/dashboard/members", label: "Socios", icon: UsersRound },
  { href: "/dashboard/attendance", label: "Entradas", icon: DoorOpen },
  { href: "/dashboard/plans", label: "Planes", icon: ClipboardList },
  { href: "/dashboard/payments", label: "Cierre diario", icon: ReceiptText },
  { href: "/dashboard/alerts", label: "Vencimientos", icon: Bell },
  {
    href: "/dashboard/staff",
    label: "Personal",
    icon: UserCog,
    adminOnly: true,
  },
];

export const ownerNav: NavItem[] = [
  { href: "/admin", label: "Gimnasios", icon: Building2 },
  { href: "/admin/new", label: "Nuevo gimnasio", icon: Plus },
];

export const accountNav: NavItem = {
  href: "/account/password",
  label: "Mi contraseña",
  icon: KeyRound,
};
