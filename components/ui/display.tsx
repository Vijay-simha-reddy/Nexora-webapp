import { AlertCircle, ArrowDownRight, ArrowUpRight, Inbox, type LucideIcon } from "lucide-react";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

/** A bordered panel. Use only to group related content. */
export const Card = ({ className, ...props }: React.ComponentProps<"div">) => <div className={cn("min-w-0 rounded-lg border bg-surface shadow-raise", className)} {...props} />;

interface PanelProps { title: React.ReactNode; description?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode; className?: string; flush?: boolean }

/** Header and body without a frame, for use inside a larger surface. */
export function Panel({ title, description, action, children, className, flush }: PanelProps) {
  return (
    <section className={cn("flex min-w-0 flex-col", className)}>
      <header className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4 py-2">
        <div className="min-w-0"><h2 className="text-sm font-semibold">{title}</h2>{description && <p className="text-caption text-subtle">{description}</p>}</div>
        {action}
      </header>
      <div className={cn("flex-1", !flush && "p-4")}>{children}</div>
    </section>
  );
}
export const Section = ({ className, ...props }: PanelProps) => <Card className={cn("flex flex-col overflow-hidden", className)}><Panel {...props} className="flex-1" /></Card>;

/** Settings layout: explanation on the left, controls on the right, separated by a rule. */
export function SettingRow({ title, description, children }: { title: string; description?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-b py-6 first:pt-0 last:border-0 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] md:gap-8">
      <div><h2 className="text-sm font-semibold">{title}</h2>{description && <p className="mt-1 text-[13px] text-subtle">{description}</p>}</div>
      <div className="min-w-0 max-w-xl">{children}</div>
    </section>
  );
}

export function PageHeader({ title, description, children }: { title: React.ReactNode; description?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b pb-6">
      <div className="min-w-0 flex-1 basis-72">
        <h1 className="text-title flex flex-wrap items-center gap-3">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-subtle">{description}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

const tones = {
  neutral: "border-border bg-muted text-subtle", success: "border-success/20 bg-success-soft text-success", warning: "border-warning/20 bg-warning-soft text-warning",
  danger: "border-danger/20 bg-danger-soft text-danger", primary: "border-primary/20 bg-primary-soft text-primary-text",
};
export const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1).replace(/_/g, " ");
export const Badge = ({ tone = "neutral", children }: { tone?: keyof typeof tones; children: React.ReactNode }) => (
  <span className={cn("text-caption inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-medium whitespace-nowrap", tones[tone])}>{typeof children === "string" ? sentence(children) : children}</span>
);

const statusTone: Record<string, keyof typeof tones> = {
  published: "success", ready: "success", completed: "success", connected: "success", platform: "primary",
  processing: "warning", queued: "warning", running: "warning", failed: "danger", error: "danger",
};
export const Status = ({ value }: { value: string }) => <Badge tone={statusTone[value] ?? "neutral"}><span aria-hidden className="size-1.5 rounded-full bg-current" />{sentence(value)}</Badge>;

export function Table({ head, children }: { head: React.ReactNode[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px]">
        <thead className="bg-muted/60"><tr className="border-b text-caption text-subtle">{head.map((h, i) => <th key={i} className="h-9 px-4 font-medium whitespace-nowrap">{h}</th>)}</tr></thead>
        <tbody className="[&_td]:px-4 [&_td]:py-3 [&_tr]:border-b [&_tr]:transition-colors [&_tr:last-child]:border-0 [&_tr:hover]:bg-muted/50">{children}</tbody>
      </table>
    </div>
  );
}

export const Skeleton = ({ className }: { className?: string }) => <div className={cn("animate-pulse rounded-md bg-muted", className)} />;
export const Loading = ({ rows = 4 }: { rows?: number }) => (
  <div aria-busy="true" aria-label="Loading" className="space-y-3 p-4">{Array.from({ length: rows }, (_, i) => <Skeleton key={i} className={cn("h-6", i % 3 === 2 ? "w-2/3" : "w-full")} />)}</div>
);
export const PageLoading = () => (
  <div aria-busy="true" aria-label="Loading" className="space-y-6">
    <Skeleton className="h-8 w-48" />
    <div className="grid gap-4 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
    <Skeleton className="h-72" />
  </div>
);

export function Empty({ title, text, action, icon: Icon = Inbox, className }: { title: string; text?: string; action?: React.ReactNode; icon?: LucideIcon; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-10 text-center", className)}>
      <span className="mb-3 grid size-10 place-items-center rounded-lg border bg-surface text-subtle shadow-raise ring-4 ring-muted"><Icon className="size-4" aria-hidden /></span>
      <p className="font-medium">{title}</p>
      {text && <p className="mt-1 max-w-sm text-[13px] text-subtle">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-10 text-center">
      <span className="mb-3 grid size-10 place-items-center rounded-lg bg-danger-soft text-danger"><AlertCircle className="size-4" aria-hidden /></span>
      <p className="font-medium">Something went wrong</p>
      <p className="mt-1 text-[13px] text-subtle">{error instanceof Error ? error.message : "Please try again."}</p>
      {retry && <Button variant="secondary" size="sm" className="mt-4" onClick={retry}>Try again</Button>}
    </div>
  );
}

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2 || !values.some(Boolean)) return null;
  const max = Math.max(...values);
  const points = values.map((v, i) => `${(i / (values.length - 1)) * 80},${22 - (v / max) * 20}`).join(" ");
  return <svg aria-hidden viewBox="0 0 80 24" className="h-6 w-20 shrink-0"><polyline points={points} fill="none" stroke="var(--series-1)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

/** Change against the previous period. `invert` marks metrics where an increase is bad. */
function Delta({ current, previous, invert }: { current: number; previous: number; invert?: boolean }) {
  if (!previous) return <span className="text-subtle">{current ? "No earlier data to compare" : "No activity yet"}</span>;
  const change = ((current - previous) / previous) * 100;
  if (Math.abs(change) < 0.5) return <span className="text-subtle">No change from previous period</span>;
  const Icon = change > 0 ? ArrowUpRight : ArrowDownRight;
  const bad = invert === undefined ? null : invert ? change > 0 : change < 0;
  return (
    <span className="flex items-center gap-1 text-subtle">
      <span className={cn("inline-flex items-center font-medium", bad === null ? "text-fg" : bad ? "text-danger" : "text-success")}><Icon className="size-3.5" />{Math.abs(change).toFixed(0)}%</span>
      vs previous period
    </span>
  );
}

/** Metrics shown as one divided strip rather than separate cards. */
export const Stats = ({ className, children }: { className?: string; children: React.ReactNode }) => (
  <dl className={cn("grid gap-px overflow-hidden rounded-lg border bg-border shadow-raise", className)}>{children}</dl>
);
export function Stat({ label, value, hint, icon: Icon, trend, compare }: {
  label: string; value: React.ReactNode; hint?: React.ReactNode; icon?: LucideIcon; trend?: number[];
  compare?: { current: number; previous: number; invert?: boolean };
}) {
  return (
    <div className="bg-surface p-4">
      <dt className="flex items-center gap-2 text-[13px] text-subtle">{Icon && <Icon className="size-4" />}{label}</dt>
      <dd className="mt-2 flex items-end justify-between gap-2"><span className="text-metric">{value}</span>{trend && <Sparkline values={trend} />}</dd>
      {(compare || hint) && <dd className="text-caption mt-1 text-subtle">{compare ? <Delta {...compare} /> : hint}</dd>}
    </div>
  );
}

export function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full overflow-x-auto rounded-md border bg-muted p-0.5">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}
          className={cn("h-7 rounded-sm px-3 text-[13px] font-medium whitespace-nowrap transition-colors", value === o.value ? "bg-surface text-fg shadow-raise" : "text-subtle hover:text-fg")}>{o.label}</button>
      ))}
    </div>
  );
}
