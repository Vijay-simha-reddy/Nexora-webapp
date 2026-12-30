"use client";
import { PROVIDER_INFO, type ProviderId } from "@pkg/shared-types";
import { AlertTriangle, Bot, MessageSquare, Plug, Sigma, Timer } from "lucide-react";
import { useState } from "react";
import { RANGES, sum, tokens, useAnalytics, type Day, type Range } from "@/lib/analytics";
import { num, usd } from "@/lib/utils";
import { BarList, SeriesChart } from "./charts";
import { Empty, ErrorState, PageLoading, Section, Segmented, Stat, Stats, Table } from "./ui/display";

export function AnalyticsView({ agentId }: { agentId?: string }) {
  const [range, setRange] = useState<Range>("30");
  const { data, error, refetch, compare } = useAnalytics(range, agentId);
  if (error) return <ErrorState error={error} retry={() => refetch()} />;
  if (!data) return <PageLoading />;
  const s = data.summary;
  const days = data.series as Day[];
  // Only providers on the company's own keys are listed here. The totals above include all usage.
  const own = data.providers.filter((p: any) => p.keySource === "byok");
  return (
    <div className="space-y-6">
      <div className="flex justify-end"><Segmented label="Date range" value={range} onChange={setRange} options={RANGES} /></div>
      <Stats className="sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={MessageSquare} label="Conversations" value={num(s.conversations)} trend={days.map((d) => d.conversations)} compare={compare((d) => d.conversations)} hint={`${num(s.messages)} messages`} />
        <Stat icon={Sigma} label="Tokens" value={num(sum(days, tokens))} trend={days.map(tokens)} compare={compare(tokens)} hint={`${num(s.inputTokens)} in · ${num(s.outputTokens)} out`} />
        <Stat icon={Timer} label="Average latency" value={s.latencyMs ? `${(s.latencyMs / 1000).toFixed(1)}s` : "—"} trend={days.map((d) => d.latencyMs)} hint={`Across ${num(s.requests)} requests`} />
        <Stat icon={AlertTriangle} label="Failed requests" value={num(s.failed)} trend={days.map((d) => d.failed)} compare={compare((d) => d.failed, true)} hint={s.requests ? `${((100 * s.failed) / s.requests).toFixed(1)}% of requests` : "No requests yet"} />
      </Stats>
      <div className="grid gap-6 lg:grid-cols-2">
        <SeriesChart title="Daily tokens" data={days} series={[{ key: "inputTokens", label: "Input" }, { key: "outputTokens", label: "Output" }]} />
        <SeriesChart title="Conversations" type="line" data={days} series={[{ key: "conversations", label: "Conversations" }]} />
        <SeriesChart title="Failed requests" data={days} series={[{ key: "failed", label: "Failed" }]} empty={{ title: "No failures", text: s.requests ? "Every request in this period succeeded." : "Nothing has run in this period.", icon: AlertTriangle }} />
        <SeriesChart title="Latency (ms)" type="line" data={days} series={[{ key: "latencyMs", label: "Latency" }]} />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <Section title="Providers" description="Share of tokens">
          {own.length ? <BarList items={own.map((p: any) => ({ label: PROVIDER_INFO[p.provider as ProviderId]?.name ?? p.provider, value: p.inputTokens + p.outputTokens }))} /> : <Empty className="py-6" icon={Plug} title="No usage on your own keys yet" />}
        </Section>
        <Section title="Agent performance" flush className="lg:col-span-2">
          {data.agents.length ? (
            <Table head={["Agent", "Requests", "Tokens", "Latency", "Failed", "Cost"]}>
              {data.agents.map((a: any) => <tr key={a.agentId}><td className="max-w-40 truncate font-medium">{a.name}</td><td className="tabular-nums">{num(a.requests)}</td><td className="tabular-nums">{num(a.inputTokens + a.outputTokens)}</td><td className="tabular-nums">{Math.round(a.latencyMs ?? 0)} ms</td><td className="tabular-nums">{a.failed}</td><td className="tabular-nums">{usd(a.cost)}</td></tr>)}
            </Table>
          ) : <Empty icon={Bot} title="No agent traffic yet" />}
        </Section>
      </div>
    </div>
  );
}
