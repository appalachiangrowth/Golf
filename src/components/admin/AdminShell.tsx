"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  Calendar,
  Check,
  ChevronLeft,
  ClipboardCheck,
  CreditCard,
  Crown,
  ExternalLink,
  FileText,
  Flag,
  Grid,
  LogOut,
  Menu,
  Message,
  Settings,
  Sparkle,
  Users,
  X,
} from "@/components/ui/Icons";
import { useAuth } from "@/context/AuthContext";
import { useSite } from "@/context/SiteContext";
import { cn, toDateKey } from "@/lib/format";
import { adminApi, type AdminOverview } from "@/services/adminApi";
import BrandLogo, { BrandEmblem } from "@/components/ui/BrandLogo";

/* ------------------------------------------------------------------ */
/* Context: overview numbers + toasts                                  */
/* ------------------------------------------------------------------ */

type ToastTone = "success" | "error" | "info";
interface Toast {
  id: number;
  tone: ToastTone;
  text: string;
}

interface AdminCtx {
  overview: AdminOverview | null;
  refreshOverview: () => void;
  /** venue "today" (YYYY-MM-DD) */
  today: string;
  /** current hour at the venue */
  currentHour: number;
  toast: (text: string, tone?: ToastTone) => void;
}

const Ctx = createContext<AdminCtx | null>(null);

export function useAdmin(): AdminCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAdmin must be used inside the Admin Panel");
  return c;
}

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */

type IconT = typeof Grid;
interface NavItem {
  href: string;
  label: string;
  Icon: IconT;
}
const NAV: { group: string; items: NavItem[] }[] = [
  { group: "Overview", items: [{ href: "/admin", label: "Dashboard", Icon: Grid }] },
  {
    group: "Bookings",
    items: [
      { href: "/admin/bookings", label: "All Bookings", Icon: Calendar },
      { href: "/admin/walk-in", label: "Walk-in Booking", Icon: ClipboardCheck },
    ],
  },
  { group: "Venue", items: [{ href: "/admin/rooms", label: "Simulator Rooms & Pricing", Icon: Flag }] },
  {
    group: "Members & Lessons",
    items: [
      { href: "/admin/memberships", label: "Memberships", Icon: Crown },
      { href: "/admin/lessons", label: "Lesson Inquiries", Icon: ClipboardCheck },
    ],
  },  {
    group: "Website Content",
    items: [
      { href: "/admin/content/hero", label: "Home Hero", Icon: Sparkle },
      { href: "/admin/content/membership", label: "Membership Content", Icon: Crown },
      { href: "/admin/content/lessons", label: "Lessons Content", Icon: FileText },
      { href: "/admin/content/contact", label: "Contact & Hours", Icon: Calendar },
      { href: "/admin/content/faq", label: "FAQ & Policies", Icon: Message },
      { href: "/admin/content/brand", label: "Brand & SEO", Icon: Sparkle },
    ],
  },

  {
    group: "Settings",
    items: [
      { href: "/admin/payments", label: "Payments", Icon: CreditCard },
      { href: "/admin/whatsapp", label: "WhatsApp & Settings", Icon: Settings },
      { href: "/admin/users", label: "Users & Roles", Icon: Users },
    ],
  },
];

const ALL_ITEMS = NAV.flatMap((g) => g.items.map((i) => ({ ...i, group: g.group })));

function isActive(pathname: string, href: string) {
  const p = pathname.replace(/\/$/, "") || "/";
  return href === "/admin" ? p === "/admin" : p === href || p.startsWith(`${href}/`);
}

function Sidebar({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname() ?? "/admin";
  const { content } = useSite();
  const { overview } = useAdmin();
  const badges: Record<string, number | undefined> = {
    "/admin/lessons": overview?.newLessonInquiries || undefined,
  };
  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-16 shrink-0 items-center gap-3 border-b border-white/10", collapsed ? "justify-center px-0" : "px-5")}>
        {collapsed ? (
          /* collapsed: golf-ball emblem on a white badge */
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white p-1 shadow-sm" title={content.brand.name}>
            <BrandEmblem alt={content.brand.name} className="h-9 w-9" />
          </span>
        ) : (
          <>
            <span className="inline-flex shrink-0 rounded-xl bg-white px-2 py-1 shadow-sm">
              <BrandLogo alt={content.brand.name} className="h-10" />
            </span>
            <span className="min-w-0 text-[10.5px] leading-tight font-semibold tracking-[0.2em] text-white uppercase">Admin Panel</span>
          </>
        )}
      </div>
      <nav className="no-scrollbar flex-1 overflow-y-auto px-3 py-4" aria-label="Admin">
        {NAV.map((g) => (
          <div key={g.group} className="mb-5">
            {collapsed ? (
              <div className="mx-auto mb-2 h-px w-6 bg-white/10" />
            ) : (
              <p className="mb-2 px-3 text-[10.5px] font-semibold tracking-[0.18em] text-white/90 uppercase">{g.group}</p>
            )}
            <ul className="space-y-0.5">
              {g.items.map(({ href, label, Icon }) => {
                const active = isActive(pathname, href);
                const badge = badges[href];
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={onNavigate}
                      title={collapsed ? label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex items-center gap-3 rounded-xl text-[13.5px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-white/60",
                        collapsed ? "h-10 justify-center" : "h-10 px-3",
                        active ? "bg-white/[0.09] font-medium text-white" : "text-white/90 hover:bg-white/[0.05] hover:text-white",
                      )}
                    >
                      {active && <span className="absolute top-2 bottom-2 left-0 w-[3px] rounded-r-full bg-white" />}
                      <Icon className={cn("h-[18px] w-[18px] shrink-0", active ? "text-white" : "text-white/90 group-hover:text-white/90")} />
                      {!collapsed && <span className="flex-1 truncate">{label}</span>}
                      {badge !== undefined && (
                        <span
                          className={cn(
                            "grid min-w-5 place-items-center rounded-full bg-white px-1.5 text-[10.5px] font-semibold text-forest",
                            collapsed && "absolute top-1 right-1 min-w-4 px-1 text-[9px]",
                          )}
                        >
                          {badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
}

function Toasts({ toasts, dismiss }: { toasts: Toast[]; dismiss: (id: number) => void }) {
  return (
    <div className="pointer-events-none fixed right-5 bottom-5 z-[100] flex w-[min(380px,calc(100vw-2.5rem))] flex-col gap-2" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, x: 24 }}
            role={t.tone === "error" ? "alert" : "status"}
            className={cn(
              "pointer-events-auto flex items-start gap-3 rounded-xl border bg-white px-4 py-3 text-sm shadow-[0_18px_40px_-18px_rgb(10_94_15/0.45)]",
              t.tone === "success" && "border-forest/15",
              t.tone === "error" && "border-red-200",
              t.tone === "info" && "border-line",
            )}
          >
            <span
              className={cn(
                "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full",
                t.tone === "success" && "bg-forest text-white",
                t.tone === "error" && "bg-red-600 text-white",
                t.tone === "info" && "bg-forest text-white",
              )}
            >
              {t.tone === "error" ? <X className="h-3 w-3" /> : <Check className="h-3 w-3" />}
            </span>
            <p className={cn("flex-1", t.tone === "error" ? "text-red-800" : "text-ink")}>{t.text}</p>
            <button onClick={() => dismiss(t.id)} className="text-mute hover:text-ink" aria-label="Dismiss">
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

const COLLAPSE_KEY = "sgz.admin.sidebar";

function Shell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname() ?? "/admin";
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {
      /* ignore */
    }
  }, []);
  function toggleCollapsed() {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      } catch {
        /* ignore */
      }
      return !c;
    });
  }

  const refreshOverview = useCallback(() => {
    adminApi.overview().then(setOverview).catch(() => undefined);
  }, []);
  useEffect(() => refreshOverview(), [refreshOverview]);
  useEffect(() => setMobileOpen(false), [pathname]);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);
  const toast = useCallback(
    (text: string, tone: ToastTone = "success") => {
      const id = ++toastId.current;
      setToasts((t) => [...t.slice(-3), { id, tone, text }]);
      window.setTimeout(() => dismiss(id), tone === "error" ? 6000 : 3500);
    },
    [dismiss],
  );

  const value = useMemo<AdminCtx>(
    () => ({
      overview,
      refreshOverview,
      today: overview?.today ?? toDateKey(new Date()),
      currentHour: overview?.currentHour ?? new Date().getHours(),
      toast,
    }),
    [overview, refreshOverview, toast],
  );

  const current = ALL_ITEMS.filter((i) => isActive(pathname, i.href)).sort((a, b) => b.href.length - a.href.length)[0];

  return (
    <Ctx.Provider value={value}>
      <div className="min-h-dvh bg-[#F8FAFC]">
        {/* desktop sidebar */}
        <aside
          className={cn(
            "fixed inset-y-0 left-0 z-40 hidden bg-forest transition-[width] duration-300 lg:block",
            collapsed ? "w-[76px]" : "w-[272px]",
          )}
        >
          <Sidebar collapsed={collapsed} />
          <button
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="absolute top-20 -right-3 grid h-6 w-6 place-items-center rounded-full border border-line bg-white text-mute shadow-sm transition hover:text-ink"
          >
            <ChevronLeft className={cn("h-3.5 w-3.5 transition-transform", collapsed && "rotate-180")} />
          </button>
        </aside>

        {/* mobile drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                className="fixed inset-0 z-40 bg-forest/40 backdrop-blur-sm lg:hidden"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileOpen(false)}
              />
              <motion.aside
                className="fixed inset-y-0 left-0 z-50 w-[280px] bg-forest lg:hidden"
                initial={{ x: -300 }}
                animate={{ x: 0 }}
                exit={{ x: -300 }}
                transition={{ type: "spring", damping: 30, stiffness: 300 }}
              >
                <Sidebar collapsed={false} onNavigate={() => setMobileOpen(false)} />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        <div className={cn("transition-[padding] duration-300", collapsed ? "lg:pl-[76px]" : "lg:pl-[272px]")}>
          {/* top bar */}
          <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-line bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
            <button onClick={() => setMobileOpen(true)} className="grid h-9 w-9 place-items-center rounded-lg text-ink hover:bg-mist lg:hidden" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-medium tracking-[0.14em] text-mute uppercase">{current?.group ?? "Admin"}</p>
              <h1 className="truncate text-[16px] font-semibold text-ink">{current?.label ?? "Admin Panel"}</h1>
            </div>
            <Link
              href="/"
              target="_blank"
              className="hidden items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-[13px] text-body transition hover:border-forest hover:text-forest sm:inline-flex"
            >
              View website <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <div className="flex items-center gap-3 border-l border-line pl-4">
              <span className="hidden text-right leading-tight sm:block">
                <span className="block text-[13px] font-medium text-ink">
                  {user?.firstName} {user?.lastName}
                </span>
                <span className="block text-[11px] text-mute">{user?.username ? `@${user.username}` : user?.email}</span>
              </span>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-forest text-[13px] font-semibold text-white">
                {(user?.firstName?.[0] ?? "A").toUpperCase()}
              </span>
              <button
                onClick={() => {
                  logout();
                  router.replace("/login");
                }}
                title="Sign out"
                className="grid h-9 w-9 place-items-center rounded-lg text-mute transition hover:bg-mist hover:text-ink"
              >
                <LogOut className="h-[18px] w-[18px]" />
                <span className="sr-only">Sign out</span>
              </button>
            </div>
          </header>

          <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">{children}</main>
        </div>
        <Toasts toasts={toasts} dismiss={dismiss} />
      </div>
    </Ctx.Provider>
  );
}

/** /admin/* — staff only. Signed-out visitors and non-admins are sent to /login. */
export default function AdminShell({ children }: { children: React.ReactNode }) {
  const { ready, user, isAdmin } = useAuth();
  const router = useRouter();
  const pathname = usePathname() ?? "/admin";

  useEffect(() => {
    if (ready && (!user || !isAdmin)) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [ready, user, isAdmin, router, pathname]);

  if (!ready || !user || !isAdmin) {
    return <div className="grid min-h-dvh place-items-center bg-[#F8FAFC] text-sm text-mute">Checking access…</div>;
  }
  return <Shell>{children}</Shell>;
}
