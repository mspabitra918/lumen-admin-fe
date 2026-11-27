"use client";

import {
  FileText,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  UserCog,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import type { Role } from "@/lib/types";
import { humanize } from "@/lib/format";
import { cx, LoadingBlock } from "./ui";

const NAV: {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: Role[];
}[] = [
  // { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/applications", label: "Applications", icon: FileText },
  { href: "/messages", label: "Messages", icon: Mail },
  { href: "/users", label: "Team", icon: Users, roles: ["admin"] },
  { href: "/account", label: "My account", icon: UserCog },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, loading, logout, can } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user)
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, user, router, pathname]);

  useEffect(() => setMenuOpen(false), [pathname]);

  if (loading || !user) {
    return (
      <div className="min-h-screen">
        <LoadingBlock label="Checking session…" />
      </div>
    );
  }

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      {NAV.filter((n) => !n.roles || can(...n.roles)).map(
        ({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cx(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
              isActive(href)
                ? "bg-white/10 text-white"
                : "text-sage hover:bg-white/5 hover:text-white",
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        ),
      )}
    </nav>
  );

  const sidebar = (
    <div className="flex h-full flex-col bg-ink py-5">
      <div className="mb-8 flex items-center gap-2 px-6">
        <span className="h-6 w-6 rounded-md bg-lime" />
        <span className="text-lg font-semibold text-white">Lumen</span>
        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sage">
          Admin
        </span>
      </div>
      {nav}
      <div className="mx-3 mt-4 border-t border-white/10 px-3 pt-4">
        <p className="truncate text-sm font-medium text-white">{user.name}</p>
        <p className="truncate text-xs text-sage">{user.email}</p>
        <p className="mt-1 text-[11px] uppercase tracking-wider text-lime/80">
          {humanize(user.role)}
        </p>
        <button
          onClick={() => {
            logout();
            router.replace("/login");
          }}
          className="mt-3 flex items-center gap-2 text-sm text-sage hover:text-white"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 lg:block">
        {sidebar}
      </aside>

      {menuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/50"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-60">{sidebar}</aside>
        </div>
      )}

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-paper/90 px-4 py-3 backdrop-blur lg:hidden">
        <button onClick={() => setMenuOpen((o) => !o)} aria-label="Toggle menu">
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <span className="font-semibold">Lumen Admin</span>
        <span className="w-5" />
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {children}
      </main>
    </div>
  );
}
