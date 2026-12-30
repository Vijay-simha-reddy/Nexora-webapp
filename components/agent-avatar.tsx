import { BookOpen, Bot, Brain, Briefcase, Headset, MessageSquare, ShoppingCart, Wrench, type LucideIcon } from "lucide-react";
import type { AgentIcon } from "@pkg/shared-types";
import { cn } from "@/lib/utils";

export const AGENT_ICON: Record<AgentIcon, { icon: LucideIcon; label: string }> = {
  bot: { icon: Bot, label: "Assistant" }, message: { icon: MessageSquare, label: "Chat" }, headset: { icon: Headset, label: "Support" },
  book: { icon: BookOpen, label: "Knowledge" }, cart: { icon: ShoppingCart, label: "Sales" }, briefcase: { icon: Briefcase, label: "Business" },
  brain: { icon: Brain, label: "Research" }, wrench: { icon: Wrench, label: "Operations" },
};

export function AgentAvatar({ avatar, size = "md" }: { avatar?: { icon?: string }; size?: "sm" | "md" }) {
  const Icon = (AGENT_ICON[avatar?.icon as AgentIcon] ?? AGENT_ICON.bot).icon;
  return (
    <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-md border bg-bg text-subtle", size === "sm" ? "size-6" : "size-8")}>
      <Icon className={size === "sm" ? "size-3.5" : "size-4"} />
    </span>
  );
}
