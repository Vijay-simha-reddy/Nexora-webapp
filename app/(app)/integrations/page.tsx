"use client";
import { ArrowRight, Plug, Sparkle } from "lucide-react";
import Link from "next/link";
import type { McpServer } from "@/components/mcp";
import { PageHeader } from "@/components/ui/display";
import { useOrgQuery } from "@/lib/org";

export default function Integrations() {
  const providers = useOrgQuery<any[]>("/providers");
  const servers = useOrgQuery<McpServer[]>("/mcp");
  const keys = providers.data?.filter((p) => p.status === "connected").length;
  const cards = [
    { href: "/integrations/providers", icon: Sparkle, title: "AI providers", text: "The models your agents answer with.", status: keys === undefined ? "" : keys ? `${keys} connected` : "Not set up" },
    { href: "/integrations/mcp", icon: Plug, title: "MCP integrations", text: "Tools your agents can use.", status: servers.data ? (servers.data.length ? `${servers.data.length} connected` : "Not set up") : "" },
  ];
  return (
    <>
      <PageHeader title="Integrations" description="Connect once here, then choose what each agent uses." />
      <ul className="grid gap-4 sm:grid-cols-2">
        {cards.map((c) => (
          <li key={c.href}>
            <Link href={c.href} className="group flex h-full flex-col rounded-lg border bg-surface p-5 shadow-raise transition-colors hover:border-border-strong">
              <span className="grid size-10 place-items-center rounded-md border bg-bg text-subtle"><c.icon className="size-5" /></span>
              <span className="mt-4 font-semibold">{c.title}</span>
              <span className="mt-1 text-[13px] text-subtle">{c.text}</span>
              <span className="text-caption mt-6 flex items-center justify-between gap-2 border-t pt-3 text-subtle">
                <span className="truncate">{c.status}</span>
                <ArrowRight className="size-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
