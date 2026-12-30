"use client";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, BarChart3, Bell, BookOpen, Bot, CheckCircle2, ChevronRight, MoreHorizontal, PanelLeftClose, PanelLeftOpen, CircleDollarSign, LayoutDashboard, Menu as MenuIcon, Moon, Plug, Search, Settings, Sun, User, XCircle, LogOut, type LucideIcon } from "lucide-react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { OrgContext, useOrg, useOrgQuery, type Me } from "@/lib/org";
import { ago, cn, timeLeft } from "@/lib/utils";
import { Button } from "./ui/button";
import { ErrorState, Loading, PageLoading, sentence } from "./ui/display";
import { Tip } from "./ui/tooltip";
import { Input } from "./ui/form";
import { Menu } from "./ui/overlay";

const NAV: { group?: string; items: { href: string; label: string; icon: LucideIcon }[] }[] = [
  { items: [
    { href: "/overview", label: "Overview", icon: LayoutDashboard },
    { href: "/agents", label: "Agents", icon: Bot },
  ] },
  { group: "Monitor", items: [
    { href: "/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/usage", label: "Usage & Costs", icon: CircleDollarSign },
  ] },
  { group: "Manage", items: [
    { href: "/integrations", label: "Integrations", icon: Plug },
    { href: "/settings", label: "Settings", icon: Settings },
  ] },
];

/** The company name at the top of the sidebar. */
function CompanyName({ compact }: { compact?: boolean }) {
  const { org } = useOrg();
  return (
    <div title={org.name} className={cn("flex h-11 w-full items-center gap-2", compact ? "justify-center" : "px-2")}>
      <span aria-hidden className="text-caption grid size-7 shrink-0 place-items-center rounded-md bg-fg font-semibold text-bg">{org.name.slice(0, 2).toUpperCase()}</span>
      {!compact && <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{org.name}</span>}
    </div>
  );
}

function GlobalSearch() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement).closest("input, textarea, select, [contenteditable]");
      if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey) { e.preventDefault(); input.current?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const results = useOrgQuery<{ type: string; label: string; href: string }[]>(`/search?q=${encodeURIComponent(q)}`, { enabled: q.trim().length > 1 });
  const go = (href: string) => { setQ(""); setOpen(false); router.push(href); };
  return (
    <div className="relative w-full max-w-xs" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(false)}>
      <Search className="absolute top-2 left-2.5 size-4 text-subtle" />
      <kbd aria-hidden className="text-caption absolute top-1.5 right-2 hidden rounded-sm border bg-surface px-1.5 text-subtle sm:block">/</kbd>
      <Input ref={input} aria-label="Search" placeholder="Search…" className="h-8 bg-muted pr-8 pl-8 shadow-none" value={q} onFocus={() => setOpen(true)}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); if (e.key === "Enter" && results.data?.[0]) go(results.data[0].href); }} />
      {open && q.trim().length > 1 && (
        <div className="absolute right-0 z-30 mt-1 w-full min-w-72 rounded-lg border bg-surface p-1 shadow-pop">
          {results.isLoading ? <Loading rows={2} /> : results.error ? <p className="p-2 text-sm text-danger">Search failed</p> : results.data?.length ? (
            results.data.map((r) => (
              <button key={r.type + r.href + r.label} className="flex w-full justify-between gap-2 rounded px-2 py-1.5 text-left hover:bg-muted" onClick={() => go(r.href)}>
                <span className="truncate">{r.label}</span><span className="shrink-0 text-xs text-subtle">{r.type}</span>
              </button>
            ))
          ) : <p className="p-2 text-sm text-subtle">No matches</p>}
        </div>
      )}
    </div>
  );
}

function Notifications() {
  const router = useRouter();
  const { org } = useOrg();
  const { data = [] } = useOrgQuery<any[]>("/notifications", { refetchInterval: 60_000 });
  const key = `seen:${org.id}`;
  const [seen, setSeen] = useState(0);
  useEffect(() => setSeen(Number(localStorage.getItem(key) ?? 0)), [key]);
  const unread = data.some((n) => +new Date(n.at) > seen);
  return (
    <Menu
      header={data.length ? "Last 7 days" : "You're all caught up"}
      trigger={
        <Button variant="ghost" size="icon" aria-label="Notifications" className="relative" onClick={() => { localStorage.setItem(key, String(Date.now())); setSeen(Date.now()); }}>
          <Bell />{unread && <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-danger" />}
        </Button>
      }
      items={data.map((n) => ({
        label: (
          <span className="flex max-w-72 items-start gap-2">
            {n.level === "success" ? <CheckCircle2 aria-label="Success" className="mt-0.5 shrink-0 text-success" /> : n.level === "warning" ? <AlertTriangle aria-label="Warning" className="mt-0.5 shrink-0 text-warning" /> : <XCircle aria-label="Error" className="mt-0.5 shrink-0 text-danger" />}
            <span className="flex flex-col"><span className="text-[13px]">{n.title}</span><span className="text-xs text-subtle">{ago(n.at)}</span></span>
          </span>
        ),
        onSelect: () => router.push(n.href),
      }))}
    />
  );
}

function Breadcrumbs() {
  const pathname = usePathname();
  const [, section, child] = pathname.split("/");
  const group = NAV.find((g) => g.items.some((i) => i.href === `/${section}`));
  const item = group?.items.find((i) => i.href === `/${section}`);
  const label = item?.label ?? sentence(section ?? "");
  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-2 text-[13px] md:flex">
      {group?.group && <><span className="text-subtle">{group.group}</span><ChevronRight className="size-3.5 text-subtle" /></>}
      {child ? (
        <><Link href={`/${section}`} className="text-subtle hover:text-fg">{label}</Link><ChevronRight className="size-3.5 text-subtle" /><span className="font-medium">{({ new: "New", providers: "AI providers", mcp: "MCP integrations", email: "Email" } as Record<string, string>)[child] ?? "Details"}</span></>
      ) : <span className="font-medium">{label}</span>}
    </nav>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";
  return (
    <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4 lg:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Open navigation" onClick={onMenu}><MenuIcon /></Button>
      <Breadcrumbs />
      <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-1">
        <GlobalSearch />
        <Notifications />
        <Button variant="ghost" size="icon" aria-label="Documentation" asChild><Link href="/docs"><BookOpen /></Link></Button>
        <Button variant="ghost" size="icon" aria-label={dark ? "Use light theme" : "Use dark theme"} onClick={() => setTheme(dark ? "light" : "dark")}>{dark ? <Sun /> : <Moon />}</Button>
      </div>
    </header>
  );
}

function Account({ compact }: { compact?: boolean }) {
  const { me } = useOrg();
  const router = useRouter();
  const initial = (me.user.name || me.user.email)[0]?.toUpperCase();
  return (
    <Menu
      align="start"
      header={me.user.email}
      trigger={
        <button aria-label="Profile menu" className={cn("flex h-11 w-full items-center gap-2 rounded-lg text-left transition-colors hover:bg-surface hover:shadow-raise", compact ? "justify-center" : "px-2")}>
          <span className="text-caption grid size-7 shrink-0 place-items-center rounded-full border bg-surface font-semibold">{initial}</span>
          {!compact && <><span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium">{me.user.name}</span><span className="text-caption block truncate text-subtle">{me.user.email}</span></span><MoreHorizontal className="size-4 text-subtle" /></>}
        </button>
      }
      items={[
        { label: <><User />Profile & settings</>, onSelect: () => router.push("/settings") },
        { label: <><LogOut />Sign out</>, danger: true, onSelect: async () => { await api("/auth/logout", "POST").catch(() => {}); window.location.assign("/login"); } },
      ]}
    />
  );
}

/** What is left of the one-time free trial. Hidden once the company adds its own Groq key. */
function FreeTier() {
  const { data } = useOrgQuery<{ id: string; platformQuota: { used: number; limit: number; expiresAt: string } | null }[]>("/providers", { refetchInterval: 10_000, refetchOnWindowFocus: "always" });
  const quota = data?.find((p) => p.platformQuota)?.platformQuota;
  if (!quota) return null;
  const time = timeLeft(quota.expiresAt);
  const left = time ? Math.max(0, quota.limit - quota.used) : 0;
  const percent = Math.round((left / quota.limit) * 100);
  return (
    <Link href="/usage" className="mb-1 block rounded-md border bg-surface p-2.5 hover:border-primary/40">
      <span className="flex items-center justify-between gap-2 text-[13px] font-medium">Free tier<span className="text-caption text-subtle">{percent}% left</span></span>
      <span role="progressbar" aria-label="Free tokens left" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="my-1.5 block h-1.5 overflow-hidden rounded-full bg-muted">
        <span className={cn("block h-full rounded-full", percent > 20 ? "bg-primary" : "bg-danger")} style={{ width: `${percent}%` }} />
      </span>
      <span className="text-caption block text-subtle">{left ? `${left.toLocaleString()} tokens, expires in ${time}` : `${time ? "Used up" : "Expired"}. Add your own key under Integrations.`}</span>
    </Link>
  );
}

function Sidebar({ compact, onToggle }: { compact: boolean; onToggle?: () => void }) {
  const pathname = usePathname();
  return (
    <div className="flex h-full flex-col p-3">
      <CompanyName compact={compact} />
      <nav aria-label="Main" className="mt-3 flex-1 overflow-y-auto">
        {NAV.map(({ group, items }) => (
          <div key={group ?? "home"} className="mb-2">
            {group && (compact ? <hr className="mx-2 mb-2" /> : <p className="text-caption px-2 pt-2 pb-1 font-medium text-subtle">{group}</p>)}
            <div className="space-y-0.5">
              {items.map(({ href, label, icon: Icon }) => {
                const active = pathname.startsWith(href);
                const link = (
                  <Link key={href} href={href} aria-label={compact ? label : undefined} aria-current={active ? "page" : undefined}
                    className={cn("flex h-8 items-center gap-2.5 rounded-md text-[13px] font-medium transition-colors", compact ? "justify-center" : "px-2",
                      active ? "bg-surface text-fg shadow-raise ring-1 ring-border" : "text-subtle hover:bg-surface/70 hover:text-fg")}>
                    <Icon className={cn("size-4 shrink-0", active && "text-primary-text")} />{!compact && label}
                  </Link>
                );
                return compact ? <Tip key={href} text={label}>{link}</Tip> : link;
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="space-y-1 border-t pt-2">
        {!compact && <FreeTier />}
        {onToggle && (
          <button type="button" onClick={onToggle} aria-label={compact ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!compact}
            className={cn("flex h-8 w-full items-center gap-2.5 rounded-md text-[13px] text-subtle transition-colors hover:bg-surface hover:text-fg", compact ? "justify-center" : "px-2")}>
            {compact ? <PanelLeftOpen className="size-4" /> : <><PanelLeftClose className="size-4" />Collapse</>}
          </button>
        )}
        <Account compact={compact} />
      </div>
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const me = useQuery<Me>({ queryKey: ["me"], queryFn: () => api("/auth/me"), retry: false });
  const [drawer, setDrawer] = useState(false);
  const [compact, setCompact] = useState(false);
  const pathname = usePathname();
  useEffect(() => {
    setCompact(localStorage.getItem("sidebar") === "compact");
  }, []);
  useEffect(() => setDrawer(false), [pathname]);
  useEffect(() => {
    if ((me.error as any)?.status === 401) window.location.assign("/login");
  }, [me.error]);

  if (me.error && (me.error as any).status !== 401) return <ErrorState error={me.error} retry={() => me.refetch()} />;
  if (!me.data) return <div className="mx-auto max-w-5xl p-8"><PageLoading /></div>;
  const org = me.data.organizations[0];
  if (!org) return <ErrorState error={new Error("Your account has no company. Sign out and create a new account.")} />;

  const toggle = () => setCompact((value) => {
    localStorage.setItem("sidebar", value ? "full" : "compact");
    return !value;
  });

  return (
    <OrgContext.Provider value={{ me: me.data, org }}>
      <div className="flex h-dvh">
        <aside className={cn("hidden shrink-0 transition-[width] duration-200 lg:block", compact ? "w-16" : "w-60")}><Sidebar compact={compact} onToggle={toggle} /></aside>
        {drawer && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button aria-label="Close navigation" className="absolute inset-0 bg-overlay" onClick={() => setDrawer(false)} />
            <aside className="relative h-full w-64 border-r bg-canvas shadow-pop"><Sidebar compact={false} /></aside>
          </div>
        )}
        {/* The page sits on its own surface, framed by the navigation canvas. */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-bg lg:my-2 lg:mr-2 lg:rounded-xl lg:border lg:shadow-raise">
          <TopBar onMenu={() => setDrawer(true)} />
          <div className="relative flex-1 overflow-y-auto">
            <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:px-8 tall:has-[[data-fill]]:h-full tall:has-[[data-fill]]:py-3">{children}</main>
          </div>
        </div>
      </div>
    </OrgContext.Provider>
  );
}
