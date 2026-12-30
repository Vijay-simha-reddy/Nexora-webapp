"use client";
import { ArrowRight, Bot, Check, Plus } from "lucide-react";
import Link from "next/link";
import { AgentAvatar } from "@/components/agent-avatar";
import { Button } from "@/components/ui/button";
import { Empty, ErrorState, PageHeader, PageLoading, Section, Stat, Stats, Status } from "@/components/ui/display";
import { useOrg, useOrgQuery } from "@/lib/org";
import { ago, cn, num } from "@/lib/utils";

/** Shown until the first agent is live. Each step reflects real data. */
function NextStep({ totals, firstAgent }: { totals: any; firstAgent?: string }) {
  const agent = (tab: string) => (firstAgent ? `/agents/${firstAgent}?tab=${tab}` : "/agents/new");
  const steps = [
    { done: totals.agents > 0, title: "Create an agent", href: "/agents/new" },
    { done: totals.documents > 0, title: "Add its knowledge", href: agent("knowledge") },
    { done: totals.conversations > 0, title: "Try it out", href: agent("test") },
    { done: totals.published > 0, title: "Publish it", href: agent("publish") },
  ];
  if (totals.published > 0) return null;
  const next = steps.find((s) => !s.done)!;
  return (
    <Section className="mb-6" title="Get your first agent live">
      <ol className="flex flex-wrap items-center gap-x-6 gap-y-2">
        {steps.map((step, i) => (
          <li key={step.title} className={cn("flex items-center gap-2 text-[13px]", step.done ? "text-subtle" : step === next && "font-medium")}>
            <span className={cn("text-caption grid size-6 place-items-center rounded-full border", step.done ? "border-success/20 bg-success-soft text-success" : step === next && "border-primary text-primary-text")}>
              {step.done ? <Check className="size-3.5" aria-label="Done" /> : i + 1}
            </span>
            {step.title}
          </li>
        ))}
      </ol>
      <Button asChild size="sm" className="mt-4"><Link href={next.href}>{next.title}<ArrowRight /></Link></Button>
    </Section>
  );
}

export default function Overview() {
  const { me, can } = useOrg();
  const overview = useOrgQuery("/overview");
  if (overview.error) return <ErrorState error={overview.error} retry={() => overview.refetch()} />;
  if (!overview.data) return <PageLoading />;
  const { totals, recentAgents } = overview.data;
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={`Welcome, ${me.user.name.split(" ")[0] || "there"}`} description="Your agents at a glance.">
        {can("agents:write") && <Button asChild><Link href="/agents/new"><Plus />Create agent</Link></Button>}
      </PageHeader>

      <NextStep totals={totals} firstAgent={recentAgents[0]?.id} />

      <Stats className="sm:grid-cols-3">
        <Stat label="Agents" value={num(totals.agents)} hint={`${num(totals.published)} published`} />
        <Stat label="Conversations" value={num(totals.conversations)} hint="All time" />
        <Stat label="Documents" value={num(totals.documents)} hint="Across your agents" />
      </Stats>

      <Section flush className="mt-6" title="Your agents" action={recentAgents.length > 0 && <Button asChild size="sm" variant="ghost"><Link href="/agents">View all</Link></Button>}>
        {recentAgents.length ? (
          <ul className="divide-y">
            {recentAgents.map((a: any) => (
              <li key={a.id}>
                <Link href={`/agents/${a.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/60">
                  <AgentAvatar avatar={a.avatar} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium">{a.name}</span><span className="text-caption text-subtle">Updated {ago(a.updatedAt).toLowerCase()}</span></span>
                  <Status value={a.status} />
                </Link>
              </li>
            ))}
          </ul>
        ) : <Empty icon={Bot} title="No agents yet" text="An agent has its own instructions, documents and tools." />}
      </Section>
    </div>
  );
}
