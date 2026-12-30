import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Our type-scale utilities must be known as sizes, or merging them with a text colour drops one.
const twMerge = extendTailwindMerge({ extend: { classGroups: { "font-size": ["text-title", "text-metric", "text-caption"] } } });

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
export const num = (n: number) => new Intl.NumberFormat("en", { notation: n >= 10_000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(n);
export const usd = (n: number | null | undefined) => (n == null ? "—" : `$${n.toFixed(n && n < 1 ? 4 : 2)}`);
export const bytes = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1048576).toFixed(1)} MB`);
export function ago(date: string | Date | null | undefined) {
  if (!date) return "Never";
  const s = (Date.now() - new Date(date).getTime()) / 1000;
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(date).toLocaleDateString("en", { month: "short", day: "numeric", year: "numeric" });
}

/** "3 days", "5 hours": the time left on the free trial, or null once it has ended. */
export function timeLeft(until: string) {
  const hours = Math.ceil((+new Date(until) - Date.now()) / 3_600_000);
  if (hours <= 0) return null;
  return hours > 24 ? `${Math.ceil(hours / 24)} days` : hours === 1 ? "1 hour" : `${hours} hours`;
}
