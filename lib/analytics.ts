import { useOrgQuery } from "./org";

export interface Day { date: string; requests: number; inputTokens: number; outputTokens: number; cost: number; failed: number; latencyMs: number; conversations: number }
export type Range = "7" | "30" | "90";
export const RANGES: { value: Range; label: string }[] = [{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }];

export const sum = (days: Day[], pick: (d: Day) => number) => days.reduce((n, d) => n + pick(d), 0);
export const tokens = (d: Day) => d.inputTokens + d.outputTokens;

/**
 * Real figures for the selected range, plus the range before it for comparison.
 * The API serves at most 90 days, so no comparison is available for the 90-day view.
 */
export function useAnalytics(range: Range, agentId?: string) {
  const suffix = agentId ? `&agentId=${agentId}` : "";
  const days = Number(range);
  const current = useOrgQuery(`/analytics?days=${days}${suffix}`);
  const wider = useOrgQuery(`/analytics?days=${days * 2}${suffix}`, { enabled: days * 2 <= 90 });
  const previous: Day[] = wider.data?.series.slice(0, days) ?? [];
  const compare = (pick: (d: Day) => number, invert?: boolean) =>
    days * 2 <= 90 && wider.data && current.data ? { current: sum(current.data.series, pick), previous: sum(previous, pick), invert } : undefined;
  return { ...current, compare };
}
