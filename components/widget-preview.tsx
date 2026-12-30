"use client";
import { MessageSquare, Send, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { AGENT_ICON } from "./agent-avatar";
import { Section } from "./ui/display";

interface Appearance { title: string; color: string; position: string; showBranding: boolean; brandingText: string }

/**
 * A picture of the website widget that follows the settings as they are edited. It mirrors the
 * styles in the widget script, which always uses a light panel whatever the website looks like.
 */
export function WidgetPreview({ appearance, name, icon, welcome }: { appearance: Appearance; name: string; icon?: string; welcome: string }) {
  const color = /^#[0-9a-f]{6}$/i.test(appearance.color) ? appearance.color : "#1f5fcc";
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16)) as [number, number, number];
  const accent = { background: color, color: 0.299 * r + 0.587 * g + 0.114 * b > 160 ? "#111" : "#fff" };
  const left = appearance.position === "bottom-left";
  const Icon = (AGENT_ICON[icon as keyof typeof AGENT_ICON] ?? AGENT_ICON.bot).icon;

  return (
    <Section title="Preview" description="How it looks on your website">
      <div aria-hidden className={cn("flex flex-col gap-3 rounded-lg bg-muted p-3", left ? "items-start" : "items-end")}>
        <div className="flex h-96 w-full max-w-80 flex-col overflow-hidden rounded-xl border border-[#e4e7ec] bg-white text-[#101828] shadow-pop">
          <div className="flex items-center gap-2.5 border-b border-[#e4e7ec] px-4 py-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-md border border-[#e4e7ec] text-[#5d6679]"><Icon className="size-4" /></span>
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">{appearance.title || name}</span>
            <X className="size-4 text-[#5d6679]" />
          </div>
          <div className="flex flex-1 flex-col gap-2.5 overflow-hidden p-3 text-[13px] leading-normal">
            {welcome && <p className="max-w-[85%] self-start rounded-lg bg-[#f2f4f7] px-3 py-2 break-words">{welcome}</p>}
            <p className="max-w-[85%] self-end rounded-lg px-3 py-2" style={accent}>What can you help me with?</p>
          </div>
          <div className="flex gap-2 border-t border-[#e4e7ec] p-3">
            <span className="h-9 flex-1 rounded-md border border-[#e4e7ec] px-3 text-[13px] leading-9 text-[#8a93a3]">Type your message…</span>
            <span className="grid size-9 shrink-0 place-items-center rounded-md" style={accent}><Send className="size-4" /></span>
          </div>
          {appearance.showBranding && appearance.brandingText && <p className="pb-2 text-center text-[11px] text-[#8a93a3]">{appearance.brandingText}</p>}
        </div>
        <span className="grid size-12 shrink-0 place-items-center rounded-full shadow-pop" style={accent}><MessageSquare className="size-5" /></span>
      </div>
    </Section>
  );
}
