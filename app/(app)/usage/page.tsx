"use client";
import { PROVIDER_INFO, type ProviderId } from "@pkg/shared-types";
import { CircleDollarSign, Clock, Coins, Download, Play, Plug, Send, Sigma } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Chart, Legend } from "@/components/charts";
import { Button } from "@/components/ui/button";
import { Badge, Empty, ErrorState, PageHeader, PageLoading, Section, Segmented, Stat, Stats, Table } from "@/components/ui/display";
import { api } from "@/lib/api";
import { RANGES, sum, tokens, useAnalytics, type Day, type Range } from "@/lib/analytics";
import { useOrg, useOrgMutation, useOrgQuery } from "@/lib/org";
import { cn, num, usd, timeLeft } from "@/lib/utils";

const PRESETS = [{ label: "No limit", value: null }, { label: "50K", value: 50_000 }, { label: "250K", value: 250_000 }, { label: "1M", value: 1_000_000 }];

function resetsIn() {
  const now = new Date();
  const minutes = Math.ceil((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1) - now.getTime()) / 60_000);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function Quota({ label, note, used, limit, expiresAt }: { label: string; note: string; used: number; limit: number | null; expiresAt?: string }) {
  const time = expiresAt ? timeLeft(expiresAt) : undefined;
  const ratio = time === null ? 1 : limit ? Math.min(1, used / limit) : 0;
  const tone = ratio >= 0.9 ? "danger" : ratio >= 0.7 ? "warning" : "primary";
  return (
    <div className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><p className="font-medium">{label}</p><p className="text-caption text-subtle">{note}</p></div>
        {limit == null ? <Badge>No limit set</Badge> : <Badge tone={tone}>{time === null ? "Expired" : ratio >= 1 ? "Limit reached" : `${Math.round(ratio * 100)}% used`}</Badge>}
      </div>
      <p className="mt-3 flex items-baseline gap-2"><span className="text-metric">{num(used)}</span><span className="text-subtle">{limit == null ? "tokens today" : `of ${num(limit)} tokens`}</span></p>
      <div role="meter" aria-label={label} aria-valuenow={used} aria-valuemin={0} aria-valuemax={limit ?? used} className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full transition-[width]", tone === "danger" ? "bg-danger" : tone === "warning" ? "bg-warning" : "bg-primary")} style={{ width: `${ratio * 100}%` }} />
      </div>
      {limit != null && <p className="text-caption mt-2 text-subtle">{time === null ? "The free trial has ended" : `${num(Math.max(0, limit - used))} tokens remaining${time ? `, expires in ${time}` : ""}`}</p>}
    </div>
  );
}

function LimitForm({ current }: { current: number | null }) {
  const { can } = useOrg();
  const [value, setValue] = useState("");
  useEffect(() => setValue(current?.toString() ?? ""), [current]);
  const save = useOrgMutation((p, _v: void) => api(p(""), "PATCH", { dailyTokenLimit: value === "" ? null : Number(value) }), "Daily limit saved");
  const editable = can("org:update");
  const dirty = value !== (current?.toString() ?? "");
  return (
    <form className="flex h-full flex-col gap-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <label className="flex flex-col gap-2">
        <span className="text-[13px] font-medium">Daily token limit</span>
        <span className="flex h-10 items-center rounded-md border border-border-strong bg-surface shadow-raise focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
          <input type="number" min={0} inputMode="numeric" placeholder="Unlimited" value={value} disabled={!editable} onChange={(e) => setValue(e.target.value)} className="h-full min-w-0 flex-1 bg-transparent px-3 tabular-nums outline-none disabled:opacity-60" />
          <span className="text-caption border-l px-3 text-subtle">tokens / day</span>
        </span>
      </label>
      {editable && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Common limits">
          {PRESETS.map((preset) => {
            const active = value === (preset.value?.toString() ?? "");
            return <Button key={preset.label} size="sm" variant="secondary" aria-pressed={active} className={cn(active && "border-primary bg-primary-soft text-primary-text")} onClick={() => setValue(preset.value?.toString() ?? "")}>{preset.label}</Button>;
          })}
        </div>
      )}
      <p className="text-caption text-subtle">Requests are refused once the limit is reached.{!editable && " Only owners and admins can change it."}</p>
      {editable && <div className="mt-auto flex justify-end border-t pt-4"><Button type="submit" disabled={!dirty} loading={save.isPending}>Save limit</Button></div>}
    </form>
  );
}

type Metric = "cost" | "tokens" | "requests";

function downloadCsv(days: Day[]) {
  const rows = [["date", "requests", "input_tokens", "output_tokens", "estimated_cost_usd", "failed"], ...days.map((d) => [d.date, d.requests, d.inputTokens, d.outputTokens, d.cost, d.failed])];
  const url = URL.createObjectURL(new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: `usage-${days[0]?.date}-to-${days.at(-1)?.date}.csv` });
  link.click();
  URL.revokeObjectURL(url);
}

export default function Usage() {
  const [range, setRange] = useState<Range>("30");
  const [metric, setMetric] = useState<Metric>("cost");
  const quota = useOrgQuery("/quota");
  const analytics = useAnalytics(range);
  const error = quota.error ?? analytics.error;
  if (error) return <ErrorState error={error} retry={() => { void quota.refetch(); void analytics.refetch(); }} />;
  if (!quota.data || !analytics.data) return <PageLoading />;

  const { series, summary } = analytics.data;
  // Only the company's own keys are listed: the free tier is not billed.
  const providers = analytics.data.providers.filter((p: any) => p.keySource === "byok");
  const days = series as Day[];
  const total = { cost: sum(days, (d) => d.cost), tokens: sum(days, tokens), requests: sum(days, (d) => d.requests) };
  const charts = {
    cost: { label: "Estimated cost", value: usd(total.cost), series: [{ key: "cost", label: "Cost" }], format: (n: number) => usd(n) },
    tokens: { label: "Tokens", value: num(total.tokens), series: [{ key: "inputTokens", label: "Input" }, { key: "outputTokens", label: "Output" }], format: num },
    requests: { label: "Requests", value: num(total.requests), series: [{ key: "requests", label: "Requests" }], format: num },
  } as const;
  const chart = charts[metric];
  const allTokens = providers.reduce((n: number, p: any) => n + p.inputTokens + p.outputTokens, 0) || 1;
  const noUsage = {
    icon: CircleDollarSign, title: "No usage in this period",
    text: "Cost and token charts fill in after your agents answer their first messages.",
    action: <Button asChild size="sm"><Link href="/agents"><Play />Test an agent</Link></Button>,
  };

  return (
    <>
      <PageHeader title="Usage & Costs" description="Track token consumption, spend and daily limits. Costs are estimates from published prices, not invoices.">
        <Segmented label="Date range" value={range} onChange={setRange} options={RANGES} />
        <Button variant="secondary" disabled={!total.requests} onClick={() => downloadCsv(days)}><Download />Export CSV</Button>
      </PageHeader>

      <Stats className="sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={CircleDollarSign} label="Estimated cost" value={usd(total.cost)} trend={days.map((d) => d.cost)} compare={analytics.compare((d) => d.cost, true)} hint={summary.unpriced ? `${summary.unpriced} requests have no known price` : `Last ${range} days`} />
        <Stat icon={Sigma} label="Tokens" value={num(total.tokens)} trend={days.map(tokens)} compare={analytics.compare(tokens)} hint={`Last ${range} days`} />
        <Stat icon={Send} label="Requests" value={num(total.requests)} trend={days.map((d) => d.requests)} compare={analytics.compare((d) => d.requests)} hint={`Last ${range} days`} />
        <Stat icon={Coins} label="Cost per request" value={total.requests ? usd(total.cost / total.requests) : "—"} hint={total.requests ? "Average over the period" : "No requests yet"} />
      </Stats>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Section flush className="lg:col-span-2" title="Quotas" description="Your own limit is daily and resets at midnight UTC"
          action={<span className="text-caption flex items-center gap-1.5 text-subtle"><Clock className="size-3.5" />Resets in {resetsIn()}</span>}>
          <div className="divide-y">
            <Quota label="Organization" note="All providers combined" {...quota.data.organization} />
            {quota.data.platform && <Quota label="Free tier" note="One-time trial, without your own key" {...quota.data.platform} />}
          </div>
        </Section>
        <Section title="Spending guardrail" description="Cap what your agents can consume">
          <LimitForm current={quota.data.organization.limit} />
        </Section>
      </div>

      <Section className="mt-6" title="Trend" description={`Daily ${chart.label.toLowerCase()}, last ${range} days`}
        action={<Segmented label="Metric" value={metric} onChange={setMetric} options={[{ value: "cost", label: "Cost" }, { value: "tokens", label: "Tokens" }, { value: "requests", label: "Requests" }]} />}>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <p><span className="text-metric">{chart.value}</span><span className="ml-2 text-subtle">{chart.label.toLowerCase()} in total</span></p>
          {chart.series.length > 1 && <Legend series={[...chart.series]} />}
        </div>
        <Chart data={days} series={[...chart.series]} format={chart.format} height={280} empty={noUsage} />
      </Section>

      <Section flush className="mt-6" title="Breakdown by provider" description="Usage on your own API keys">
        {providers.length ? (
          <Table head={["Provider", "Share of tokens", "Requests", "Input", "Output", "Estimated cost"]}>
            {providers.map((p: any) => {
              const share = (p.inputTokens + p.outputTokens) / allTokens;
              return (
                <tr key={p.provider}>
                  <td className="font-medium">{PROVIDER_INFO[p.provider as ProviderId]?.name}</td>
                  <td className="w-56"><span className="flex items-center gap-3"><span className="h-1.5 w-32 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: `${share * 100}%` }} /></span><span className="tabular-nums text-subtle">{Math.round(share * 100)}%</span></span></td>
                  <td className="tabular-nums">{num(p.requests)}</td><td className="tabular-nums">{num(p.inputTokens)}</td><td className="tabular-nums">{num(p.outputTokens)}</td>
                  <td className="font-medium tabular-nums">{usd(p.cost)}{p.unpriced > 0 && <span className="text-caption ml-1 font-normal text-subtle">({p.unpriced} unpriced)</span>}</td>
                </tr>
              );
            })}
          </Table>
        ) : <Empty icon={Plug} title="No usage on your own keys yet" text="Add a provider key to see its usage and cost here." action={<Button asChild size="sm" variant="secondary"><Link href="/integrations">Manage integrations</Link></Button>} />}
      </Section>
    </>
  );
}
