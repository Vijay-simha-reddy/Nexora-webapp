"use client";
import { BarChart3, type LucideIcon } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { num } from "@/lib/utils";
import { Empty, Section, Table } from "./ui/display";

const tooltip = { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12, color: "var(--fg)", boxShadow: "var(--shadow-pop)", padding: "8px 12px" };
const tick = { fill: "var(--subtle)", fontSize: 12 };
const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en", { month: "short", day: "numeric", timeZone: "UTC" });
const COLORS = ["var(--series-1)", "var(--series-2)"];

export const Legend = ({ series }: { series: { label: string }[] }) => (
  <div className="flex gap-4">{series.map((s, i) => <span key={s.label} className="text-caption flex items-center gap-1.5 text-subtle"><span className="size-2 rounded-sm" style={{ background: COLORS[i] }} />{s.label}</span>)}</div>
);

/** One or two series on a single axis, with an empty state and a table view. */
export function Chart({ data, series, type = "bar", format = num, height = 240, empty }: {
  data: any[]; series: { key: string; label: string }[]; type?: "bar" | "line"; format?: (n: number) => string; height?: number;
  empty?: { title: string; text?: string; icon?: LucideIcon; action?: React.ReactNode };
}) {
  if (data.every((d) => series.every((s) => !d[s.key])))
    return <Empty className="rounded-md border border-dashed" icon={BarChart3} title="No data for this period" text="Activity appears here after your agents are used." {...empty} />;
  const axes = (
    <>
      <CartesianGrid vertical={false} stroke="var(--border)" />
      <XAxis dataKey="date" tickFormatter={day} tick={tick} tickLine={false} axisLine={{ stroke: "var(--border-strong)" }} minTickGap={32} tickMargin={8} />
      <YAxis tickFormatter={format} allowDecimals={data.some((d) => series.some((s) => !Number.isInteger(d[s.key])))} tick={tick} tickLine={false} axisLine={false} width={56} />
      <Tooltip contentStyle={tooltip} labelFormatter={(d) => day(String(d))} formatter={(v: any, name: any) => [format(Number(v)), name]} cursor={{ fill: "var(--muted)", stroke: "var(--border-strong)" }} />
    </>
  );
  return (
    <>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          {type === "bar" ? (
            <BarChart data={data}>{axes}{series.map((s, i) => <Bar key={s.key} dataKey={s.key} name={s.label} stackId="a" fill={COLORS[i]} stroke="var(--surface)" strokeWidth={1} radius={i === series.length - 1 ? [4, 4, 0, 0] : 0} maxBarSize={24} isAnimationActive={false} />)}</BarChart>
          ) : (
            <LineChart data={data}>{axes}{series.map((s, i) => <Line key={s.key} dataKey={s.key} name={s.label} stroke={COLORS[i]} strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />)}</LineChart>
          )}
        </ResponsiveContainer>
      </div>
      <details className="text-caption mt-3">
        <summary className="w-fit cursor-pointer rounded-sm text-subtle hover:text-fg">View as table</summary>
        <div className="mt-2 max-h-56 overflow-auto rounded-md border"><Table head={["Date", ...series.map((s) => s.label)]}>{data.map((d) => <tr key={d.date}><td>{day(d.date)}</td>{series.map((s) => <td key={s.key} className="tabular-nums">{format(d[s.key])}</td>)}</tr>)}</Table></div>
      </details>
    </>
  );
}

export function SeriesChart({ title, description, ...chart }: { title: string; description?: string } & React.ComponentProps<typeof Chart>) {
  return (
    <Section title={title} description={description} action={chart.series.length > 1 && <Legend series={chart.series} />}>
      <Chart {...chart} />
    </Section>
  );
}

/** Ranked horizontal bars with direct labels. */
export function BarList({ items, format = num }: { items: { label: string; value: number; hint?: string }[]; format?: (n: number) => string }) {
  const total = items.reduce((n, i) => n + i.value, 0) || 1;
  return (
    <ul className="space-y-4">
      {items.map((i) => (
        <li key={i.label + i.hint}>
          <div className="mb-1.5 flex justify-between gap-2 text-[13px]"><span className="truncate font-medium">{i.label}{i.hint && <span className="text-caption ml-2 font-normal text-subtle">{i.hint}</span>}</span><span className="tabular-nums">{format(i.value)}<span className="text-caption ml-2 text-subtle">{Math.round((100 * i.value) / total)}%</span></span></div>
          <div className="h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full" style={{ width: `${(100 * i.value) / total}%`, background: "var(--series-1)" }} /></div>
        </li>
      ))}
    </ul>
  );
}
