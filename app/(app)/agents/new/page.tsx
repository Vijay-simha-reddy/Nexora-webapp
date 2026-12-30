"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { agentConfigSchema, agentCreateSchema } from "@pkg/shared-validators";
import { Check, FileText, Plus, X, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { FormProvider, useForm } from "react-hook-form";
import { AdvancedFields, BasicFields, InstructionFields, ModelFields } from "@/components/agent-fields";
import { AGENT_ICON } from "@/components/agent-avatar";
import { Dropzone } from "@/components/knowledge";
import { Button } from "@/components/ui/button";
import { Card, Empty, PageHeader } from "@/components/ui/display";
import { TEMPLATES, type AgentTemplate } from "@/lib/agent-templates";
import { api } from "@/lib/api";
import { useOrg, useOrgMutation } from "@/lib/org";
import { cn } from "@/lib/utils";

const STEPS = [
  { title: "Basic information", fields: ["name", "description", "category"], body: <BasicFields /> },
  { title: "Instructions", fields: ["config.systemPrompt", "config.personality", "config.behaviour", "config.welcomeMessage", "config.fallbackResponse"], body: <InstructionFields /> },
  { title: "Model", fields: ["config.model", "config.maxTokens", "config.topP"], body: <ModelFields /> },
  { title: "Knowledge", fields: [], body: null },
  { title: "Advanced", fields: ["config.topK", "config.similarityThreshold", "config.contextWindow", "config.historyLimit"], body: <AdvancedFields /> },
  { title: "Review and publish", fields: [], body: null },
];

function TemplateOption({ icon: Icon, title, text, dashed, onClick }: { icon: LucideIcon; title: string; text: string; dashed?: boolean; onClick: () => void }) {
  return (
    <li>
      <button type="button" onClick={onClick} className={cn("flex h-full w-full items-start gap-3 rounded-lg border bg-surface p-4 text-left transition-colors hover:border-primary/40", dashed ? "border-dashed" : "shadow-raise")}>
        <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-md border bg-bg text-subtle"><Icon className="size-4" /></span>
        <span className="min-w-0"><span className="block font-semibold">{title}</span><span className="mt-1 block text-[13px] text-subtle">{text}</span></span>
      </button>
    </li>
  );
}

export default function NewAgent() {
  const { can } = useOrg();
  const router = useRouter();
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [files, setFiles] = useState<File[]>([]);
  const form = useForm<any>({
    resolver: zodResolver(agentCreateSchema) as any,
    defaultValues: { name: "", description: "", category: "General", avatar: { icon: "bot", color: "#1f5fcc" }, config: agentConfigSchema.parse({}) },
  });
  const create = useOrgMutation(async (p, { values, publish }: { values: any; publish: boolean }) => {
    const agent = await api(p("/agents"), "POST", values);
    // Documents need the agent to exist, and publishing has to wait until they are processed.
    let error: string | null = null;
    if (files.length) {
      const body = new FormData();
      files.forEach((file) => body.append("files", file));
      error = await api(p(`/agents/${agent.id}/documents`), "POST", body).then(
        (r) => r.rejected.map((x: any) => `${x.filename}: ${x.reason}`).join(", ") || null,
        (e: Error) => e.message,
      );
    } else if (publish) {
      // If publishing fails the draft is kept and the reason is shown on the agent page.
      error = await api(p(`/agents/${agent.id}/publish`), "POST").then(() => null, (e: Error) => e.message);
    }
    return { id: agent.id, tab: files.length ? "knowledge" : publish ? "deployment" : "test", error, uploaded: files.length > 0 };
  }, "Agent created", (r) => {
    if (r.uploaded && r.error) toast.error(r.error);
    router.push(`/agents/${r.id}?tab=${r.tab}${!r.uploaded && r.error ? `&publishError=${encodeURIComponent(r.error)}` : ""}`);
  });

  if (!can("agents:write")) return <Empty title="Read-only access" text="Your role cannot create agents." />;
  const start = (template?: AgentTemplate) => {
    form.reset({
      name: template?.name ?? "", description: template?.summary ?? "", category: template?.category ?? "General",
      avatar: { icon: template?.icon ?? "bot", color: "#1f5fcc" }, config: agentConfigSchema.parse(template?.config ?? {}),
    });
    setStep(0);
    setStarted(true);
  };
  if (!started)
    return (
      <div className="mx-auto max-w-4xl">
        <PageHeader title="Create agent" description="Start with a ready-made agent, or build your own.">
          <Button variant="secondary" onClick={() => router.push("/agents")}>Cancel</Button>
        </PageHeader>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <TemplateOption icon={Plus} title="From scratch" text="Begin with an empty form." dashed onClick={() => start()} />
          {TEMPLATES.map((t) => <TemplateOption key={t.name} icon={AGENT_ICON[t.icon].icon} title={t.name} text={t.summary} onClick={() => start(t)} />)}
        </ul>
      </div>
    );
  const current = STEPS[step]!;
  const last = step === STEPS.length - 1;
  const next = async () => (await form.trigger(current.fields)) && setStep(step + 1);
  const submit = (publish: boolean) => form.handleSubmit((values) => create.mutate({ values, publish }))();
  const v = form.watch();
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Create agent" description={`Step ${step + 1} of ${STEPS.length}: ${current.title}`} />
      <ol className="mb-4 flex gap-1">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex-1">
            <button type="button" disabled={i > step} onClick={() => setStep(i)} aria-current={i === step ? "step" : undefined} className="w-full text-left">
              <span className={cn("block h-1 rounded", i <= step ? "bg-primary" : "bg-border")} />
              <span className={cn("mt-1.5 hidden items-center gap-1 text-xs sm:flex", i === step ? "font-medium" : "text-subtle")}>{i < step && <Check className="size-3" />}{s.title}</span>
            </button>
          </li>
        ))}
      </ol>
      <FormProvider {...form}>
        <form onSubmit={(e) => { e.preventDefault(); if (!last) void next(); }} noValidate>
          <Card className="p-5">
            {last ? (
              <dl className="divide-y">
                {[
                  ["Name", v.name], ["Category", v.category], ["Model", v.config.model ? `${v.config.provider} · ${v.config.model}` : "Default"],
                  ["Documents", files.map((file) => file.name).join(", ") || "None"], ["Retrieval", `Top ${v.config.topK}, threshold ${v.config.similarityThreshold}`],
                  ["Welcome message", v.config.welcomeMessage], ["System prompt", v.config.systemPrompt],
                ].map(([k, value]) => <div key={k} className="grid gap-1 py-2.5 sm:grid-cols-[10rem_1fr]"><dt className="text-subtle">{k}</dt><dd className="whitespace-pre-wrap">{value}</dd></div>)}
              </dl>
            ) : current.title === "Knowledge" ? (
              <div className="space-y-3">
                <Dropzone hint="Optional. Only this agent can use these files. Up to 10." onFiles={(added) => setFiles((list) => [...list, ...added].slice(0, 10))} />
                <ul className="space-y-1">
                  {files.map((file, i) => (
                    <li key={file.name + i} className="flex items-center gap-2 text-[13px]"><FileText className="size-4 text-subtle" /><span className="min-w-0 flex-1 truncate">{file.name}</span>
                      <Button size="icon" variant="ghost" aria-label={`Remove ${file.name}`} onClick={() => setFiles(files.filter((_, j) => j !== i))}><X /></Button></li>
                  ))}
                </ul>
              </div>
            ) : <div key={step}>{current.body}</div>}
          </Card>
          <div className="mt-4 flex justify-between">
            <Button variant="secondary" onClick={() => (step ? setStep(step - 1) : setStarted(false))}>Back</Button>
            {last ? (
              files.length ? (
                <Button loading={create.isPending} onClick={() => submit(false)}>Create agent and upload</Button>
              ) : (
                <div className="flex gap-2">
                  <Button variant="secondary" disabled={create.isPending} onClick={() => submit(false)}>Save draft</Button>
                  <Button loading={create.isPending} onClick={() => submit(true)}>Create and publish</Button>
                </div>
              )
            ) : <Button type="submit">Continue</Button>}
          </div>
        </form>
      </FormProvider>
    </div>
  );
}
