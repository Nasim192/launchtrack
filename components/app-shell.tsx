"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { NewImplementationModal } from "@/components/new-implementation-modal";

const navigation = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Clients", href: "/clients" },
  { label: "My Tasks", href: "/my-tasks" },
  { label: "Risks & Issues", href: "/risks-issues" },
  { label: "Reports", href: "/reports" },
] as const;

function MenuGlyph({ open }: { open: boolean }) {
  return (
    <span className="relative block h-4 w-5" aria-hidden="true">
      <span
        className={`absolute left-0 top-0.5 h-0.5 w-5 rounded bg-current transition-transform ${open ? "translate-y-1.5 rotate-45" : ""}`}
      />
      <span
        className={`absolute left-0 top-[7px] h-0.5 w-5 rounded bg-current transition-opacity ${open ? "opacity-0" : "opacity-100"}`}
      />
      <span
        className={`absolute bottom-0.5 left-0 h-0.5 w-5 rounded bg-current transition-transform ${open ? "-translate-y-1.5 -rotate-45" : ""}`}
      />
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [newImplementationOpen, setNewImplementationOpen] = useState(false);
  const activeItem =
    navigation.find((item) => pathname.startsWith(item.href)) ?? navigation[0];

  useEffect(() => {
    document.body.style.overflow =
      menuOpen || newImplementationOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen, newImplementationOpen]);

  return (
    <div className="min-h-screen bg-slate-50">
      {menuOpen ? (
        <button
          className="fixed inset-0 z-30 bg-slate-950/35 lg:hidden"
          aria-label="Close navigation"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-800 bg-slate-950 text-slate-100 transition-transform duration-200 ease-out lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex h-[73px] shrink-0 items-center border-b border-slate-800 px-6">
          <Link
            href="/dashboard"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-400"
          >
            <span className="grid size-9 place-items-center rounded-lg bg-brand-500 text-sm font-bold tracking-tight text-white shadow-sm shadow-brand-950/30">
              LT
            </span>
            <span className="text-lg font-semibold tracking-tight text-white">
              LaunchTrack
            </span>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-6" aria-label="Primary navigation">
          <p className="px-3 pb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            Workspace
          </p>
          <ul className="space-y-1">
            {navigation.map((item) => {
              const isActive = pathname.startsWith(item.href);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    aria-current={isActive ? "page" : undefined}
                    className={`flex min-h-11 items-center rounded-lg border-l-2 px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 ${
                      isActive
                        ? "border-brand-400 bg-slate-800 text-white"
                        : "border-transparent text-slate-400 hover:bg-slate-900 hover:text-slate-100"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-slate-800 px-6 py-5">
          <p className="text-xs font-medium text-slate-400">Client implementations</p>
          <p className="mt-1 text-xs text-slate-600">Project workspace</p>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex min-h-[72px] flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap sm:px-6 lg:px-8">
            <button
              type="button"
              className="grid size-10 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 lg:hidden"
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <MenuGlyph open={menuOpen} />
            </button>

            <h1 className="min-w-0 flex-1 truncate text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
              {activeItem.label}
            </h1>

            <label className="relative order-4 flex h-10 w-full items-center sm:order-none sm:w-56 xl:w-72">
              <span className="sr-only">Search</span>
              <span className="pointer-events-none absolute left-3 text-sm text-slate-400" aria-hidden="true">
                /
              </span>
              <input
                type="search"
                placeholder="Search implementations"
                className="h-full w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:ring-3 focus:ring-brand-100"
              />
            </label>

            <button
              type="button"
              onClick={() => setNewImplementationOpen(true)}
              className="h-10 shrink-0 rounded-lg bg-brand-600 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 sm:px-4 sm:text-sm"
            >
              New Implementation
            </button>

            <div
              className="grid size-10 shrink-0 place-items-center rounded-full bg-slate-200 text-xs font-bold text-slate-700 ring-1 ring-inset ring-slate-300"
              role="img"
              aria-label="User avatar placeholder"
              title="User profile"
            >
              PM
            </div>
          </div>
        </header>

        <main className="min-h-[calc(100vh-73px)] p-4 sm:p-6 lg:p-8">
          <div className="min-h-[calc(100vh-137px)] rounded-xl border border-slate-200 bg-white shadow-sm shadow-slate-200/40">
            {children}
          </div>
        </main>
      </div>

      <NewImplementationModal
        open={newImplementationOpen}
        onClose={() => setNewImplementationOpen(false)}
      />
    </div>
  );
}
