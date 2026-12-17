"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";

import { BrandLogo } from "@/components/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { signOutAction } from "@/server/actions/auth";
import { accountNav, dashboardNav, ownerNav, type NavItem } from "./nav";

type AppShellProps = {
  /** Which navigation set to render; icons stay on the client side. */
  scope: "dashboard" | "owner";
  role: string;
  userName: string | null;
  orgLabel: string | null;
  roleLabel: string;
  children: ReactNode;
};

function isActive(pathname: string, href: string) {
  if (href === "/dashboard" || href === "/admin") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavList({
  items,
  pathname,
  collapsed = false,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  collapsed?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            title={collapsed ? item.label : undefined}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 border-2 border-transparent px-3 py-2 text-sm font-semibold",
              collapsed && "justify-center px-2",
              active
                ? "border-sidebar-border bg-sidebar-accent shadow-[3px_3px_0_var(--sidebar-border)]"
                : "hover:bg-sidebar-accent",
            )}
          >
            <Icon data-icon="inline-start" className="size-4 shrink-0" aria-hidden />
            {collapsed ? null : <span>{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function UserFooter({
  userName,
  orgLabel,
  roleLabel,
  collapsed = false,
}: {
  userName: string | null;
  orgLabel: string | null;
  roleLabel: string;
  collapsed?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className={cn("flex min-w-0 flex-col", collapsed && "items-center")}>
        <span className="truncate text-sm font-semibold">
          {userName ?? "Usuario"}
        </span>
        {collapsed ? null : (
          <span className="truncate text-xs text-muted-foreground">
            {orgLabel ?? "Plataforma GymFlow"}
          </span>
        )}
      </div>
      <Badge variant="secondary" className={cn("self-start", collapsed && "sr-only")}>
        {roleLabel}
      </Badge>
      <form action={signOutAction}>
        <Button
          type="submit"
          variant="outline"
          size="sm"
          className={cn("w-full", collapsed && "px-2")}
          aria-label="Cerrar sesión"
        >
          <LogOut data-icon="inline-start" className="size-4" aria-hidden />
          {collapsed ? null : "Cerrar sesión"}
        </Button>
      </form>
    </div>
  );
}

export function AppShell({
  scope,
  role,
  userName,
  orgLabel,
  roleLabel,
  children,
}: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const items =
    scope === "owner"
      ? ownerNav
      : dashboardNav.filter((item) => !item.adminOnly || role === "admin");
  const navItems = [...items, accountNav];

  return (
    <div className="flex min-h-svh w-full">
      <aside
        className={cn(
          "sticky top-0 hidden h-svh shrink-0 flex-col border-r-2 border-sidebar-border bg-sidebar text-sidebar-foreground md:flex",
          collapsed ? "w-20" : "w-64",
        )}
      >
        <div
          className={cn(
            "flex items-center justify-between gap-2 border-b-2 border-sidebar-border p-3",
            collapsed && "justify-center",
          )}
        >
          <Link
            href={items[0]?.href ?? "/dashboard"}
            aria-label="Inicio"
            className="shrink-0"
          >
            <BrandLogo compact={collapsed} className={cn(collapsed && "text-base")} />
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expandir menú" : "Colapsar menú"}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" aria-hidden />
            ) : (
              <PanelLeftClose className="size-4" aria-hidden />
            )}
          </Button>
        </div>
        <div className="flex-1 overflow-y-auto p-3">
          <NavList items={navItems} pathname={pathname} collapsed={collapsed} />
        </div>
        <div className="border-t-2 border-sidebar-border p-3">
          <UserFooter
            userName={userName}
            orgLabel={orgLabel}
            roleLabel={roleLabel}
            collapsed={collapsed}
          />
        </div>
      </aside>

      <div className="flex min-h-svh w-full flex-1 flex-col">
        <header className="sticky top-0 z-40 flex items-center gap-3 border-b-2 border-border bg-background px-4 py-3 md:hidden">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              render={
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Abrir menú"
                >
                  <Menu className="size-4" aria-hidden />
                </Button>
              }
            />
            <SheetContent
              side="left"
              className="gap-0 border-r-2 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground"
            >
              <SheetHeader className="border-b-2 border-sidebar-border">
                <SheetTitle>Menú</SheetTitle>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto p-3">
                <NavList
                  items={navItems}
                  pathname={pathname}
                  onNavigate={() => setMobileOpen(false)}
                />
              </div>
              <div className="border-t-2 border-sidebar-border p-3">
                <UserFooter
                  userName={userName}
                  orgLabel={orgLabel}
                  roleLabel={roleLabel}
                />
              </div>
            </SheetContent>
          </Sheet>
          <div className="flex min-w-0 flex-col">
            <BrandLogo className="text-lg" />
            {orgLabel ? (
              <span className="truncate text-xs text-muted-foreground">
                {orgLabel}
              </span>
            ) : null}
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
