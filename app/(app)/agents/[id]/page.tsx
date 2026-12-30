"use client";
import { zodResolver } from "@hookform/resolvers/zod";

import { agentCreateSchema } from "@pkg/shared-validators";
import { Copy, ExternalLink, MessageSquare } from "lucide-react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { WidgetPreview } from "@/components/widget-preview";
import { AgentAvatar } from "@/components/agent-avatar";
import { AdvancedFields, BasicFields, InstructionFields, ModelFields } from "@/components/agent-fields";
import { AnalyticsView } from "@/components/analytics-view";
import { TestChat } from "@/components/chat";
import { AgentKnowledge } from "@/components/knowledge";
import { AgentTools } from "@/components/mcp";
import { Button } from "@/components/ui/button";
import { Empty, ErrorState, Loading, Section, Status } from "@/components/ui/display";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/form";
import { Confirm, Dialog } from "@/components/ui/overlay";
import { Tabs } from "@/components/ui/tabs";
import { api } from "@/lib/api";
import { useOrg, useOrgMutation, useOrgQuery } from "@/lib/org";

function ConfigForm({ agent, sections }: { agent: any; sections: [string, React.ReactNode][] }) {
  const { can } = useOrg();
  const form = useForm<any>({
    resolver: zodResolver(agentCreateSchema) as any,
    values: { name: agent.name, description: agent.description, category: agent.category, avatar: agent.avatar, config: agent.config },
    resetOptions: { keepDirtyValues: true },
  });
  const save = useOrgMutation((p, values: any) => api(p(`/agents/${agent.id}`), "PATCH", values), "Draft saved", (_r, values) => form.reset(values));
  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit((v) => save.mutate(v), () => toast.error("Check the highlighted fields"))} noValidate className="space-y-4">
        <fieldset disabled={!can("agents:write")} className="space-y-4">
          {sections.map(([title, body]) => <Section key={title} title={title}>{body}</Section>)}
        </fieldset>
        {can("agents:write") && (
          <div className="sticky bottom-0 flex justify-end gap-2 border-t bg-bg py-3">
            <Button variant="secondary" disabled={!form.formState.isDirty} onClick={() => form.reset()}>Discard</Button>
            <Button type="submit" disabled={!form.formState.isDirty} loading={save.isPending}>Save changes</Button>
          </div>
        )}
      </form>
    </FormProvider>
  );
}

function WidgetSettings({ agent }: { agent: any }) {
  const agentId: string = agent.id;
  const { can } = useOrg();
  const { data, error } = useOrgQuery(`/agents/${agentId}/widget`);
  const [draft, setDraft] = useState<any>(null);
  const save = useOrgMutation((p, body: object) => api(p(`/agents/${agentId}/widget`), "PUT", body), "Widget settings saved", () => setDraft(null));
  if (error) return <ErrorState error={error} />;
  if (data === undefined) return <Loading />;
  if (!data) return <Section title="Website widget"><Empty title="Publish to get your embed code" /></Section>;
  const w = draft ?? { ...data, domains: data.allowedDomains.join("\n") };
  const set = (change: object) => setDraft({ ...w, ...change });
  const look = (change: object) => set({ appearance: { ...w.appearance, ...change } });
  const snippet = `<script\n  src="${data.scriptUrl}"\n  data-agent-id="${data.publicId}"\n  data-external-token="USER_TOKEN"\n  defer\n></script>`;
  const editable = can("agents:publish");
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_23rem]">
      <div className="min-w-0 space-y-4">
      <Section title="Embed code" description="Paste before the closing </body> tag" action={
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => navigator.clipboard.writeText(snippet).then(() => toast.success("Copied"))}><Copy />Copy</Button>
          <Button size="sm" variant="secondary" asChild><a href={`/widget-test?agent=${data.publicId}`} target="_blank" rel="noreferrer"><ExternalLink />Test page</a></Button>
        </div>
      }>
        <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs">{snippet}</pre>
        <p className="mt-2 text-[13px] text-subtle"><code>data-external-token</code> is optional: your logged-in user&apos;s token for the MCP server. It works when one server is switched on. Remove the line if you don&apos;t need it.</p>
      </Section>
      {!data.allowedDomains.length && <p className="text-[13px] text-warning">Add at least one allowed domain, or the widget will not load anywhere.</p>}
      <Section title="Widget settings">
        <form className="space-y-4" onSubmit={(e) => {
          e.preventDefault();
          save.mutate({
            enabled: w.enabled, appearance: w.appearance, rateLimitPerMinute: Number(w.rateLimitPerMinute), dailyMessageLimit: Number(w.dailyMessageLimit),
            allowedDomains: w.domains.split(/[\s,]+/).filter(Boolean),
          });
        }}>
          <Switch label="Widget enabled" checked={w.enabled} disabled={!editable} onChange={(enabled) => set({ enabled })} />
          <Field label="Allowed domains" hint="One per line, e.g. example.com, *.example.com, localhost:3000"><Textarea value={w.domains} disabled={!editable} onChange={(e) => set({ domains: e.target.value })} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title"><Input value={w.appearance.title} disabled={!editable} maxLength={60} onChange={(e) => look({ title: e.target.value })} /></Field>
            <Field label="Colour"><Input type="color" value={w.appearance.color} disabled={!editable} onChange={(e) => look({ color: e.target.value })} /></Field>
            <div className="flex flex-col gap-2"><span className="text-[13px] font-medium">Position</span><Select label="Position" disabled={!editable} value={w.appearance.position} onChange={(position) => look({ position })} options={[{ value: "bottom-right", label: "Bottom right" }, { value: "bottom-left", label: "Bottom left" }]} /></div>
            <Field label="Branding text"><Input value={w.appearance.brandingText} maxLength={60} disabled={!editable || !w.appearance.showBranding} onChange={(e) => look({ brandingText: e.target.value })} /></Field>
            <Field label="Messages per minute"><Input type="number" min={1} max={1000} disabled={!editable} value={w.rateLimitPerMinute} onChange={(e) => set({ rateLimitPerMinute: e.target.value })} /></Field>
            <Field label="Messages per day"><Input type="number" min={1} disabled={!editable} value={w.dailyMessageLimit} onChange={(e) => set({ dailyMessageLimit: e.target.value })} /></Field>
          </div>
          <Switch label="Show branding" disabled={!editable} checked={w.appearance.showBranding} onChange={(showBranding) => look({ showBranding })} />
          {editable && <div className="flex justify-end"><Button type="submit" disabled={!draft} loading={save.isPending}>Save widget</Button></div>}
        </form>
      </Section>
      </div>
      <WidgetPreview appearance={w.appearance} name={agent.name} icon={agent.avatar?.icon} welcome={agent.config.welcomeMessage} />
    </div>
  );
}

export default function AgentDetails() {
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const router = useRouter();
  const { can } = useOrg();
  // The test chat opens over the page; its address is still ?tab=test so other screens can link to it.
  const requested = params.get("tab") ?? "configuration";
  const testing = requested === "test";
  // "overview" is where older links pointed.
  const tab = testing || requested === "overview" ? "configuration" : requested;
  const show = (t: string) => router.replace(`/agents/${id}?tab=${t}`, { scroll: false });
  const agent = useOrgQuery(`/agents/${id}`, { refetchInterval: (q: any) => (q.state.data?.status === "processing" ? 2000 : false) });
  const publish = useOrgMutation((p, _v: void) => api(p(`/agents/${id}/publish`), "POST"), "Published a new version", () => router.replace(`/agents/${id}?tab=${tab}`));
  const unpublish = useOrgMutation((p, _v: void) => api(p(`/agents/${id}/unpublish`), "POST"), "Agent unpublished");
  const remove = useOrgMutation((p, _v: void) => api(p(`/agents/${id}`), "DELETE"), "Agent deleted", () => router.push("/agents"));

  if (agent.error) return <ErrorState error={agent.error} />;
  if (!agent.data) return <Loading rows={6} />;
  const a = agent.data;
  const publishError = publish.error?.message ?? params.get("publishError");
  const publishing = (
    <Section title="Publish" description={a.status !== "published" ? "Website visitors cannot reach this agent yet." : a.hasUnpublishedChanges ? "Published. Your latest changes are not live yet." : "Published and up to date."}>
      <div className="flex flex-wrap items-center gap-2">
        {can("agents:publish") && (a.status !== "published" || a.hasUnpublishedChanges) && <Button loading={publish.isPending} onClick={() => publish.mutate()}>{a.publishedVersion ? "Publish changes" : "Publish"}</Button>}
        {a.status === "published" && can("agents:publish") && <Confirm trigger={<Button variant="secondary">Unpublish</Button>} title={`Unpublish ${a.name}?`} description="The website widget stops responding until you publish again." action="Unpublish" onConfirm={() => unpublish.mutateAsync()} />}
        {can("agents:delete") && <Confirm trigger={<Button variant="danger" className="sm:ml-auto">Delete</Button>} title={`Delete ${a.name}?`} description="Its documents, tools, versions, conversations and widget are permanently removed." onConfirm={() => remove.mutateAsync()} />}
      </div>
    </Section>
  );
  // data-fill makes the shell give this page the full height, so the tabs can scroll on their own.
  return (
    <div data-fill className="tall:flex tall:h-full tall:flex-col">
      {/* One compact row, so the tabs below get the height. */}
      <div className="mb-3 flex shrink-0 items-center gap-3">
        <AgentAvatar avatar={a.avatar} />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2"><h1 className="truncate text-lg font-semibold">{a.name}</h1><Status value={a.status} /></div>
          {a.description && <p className="truncate text-[13px] text-subtle" title={a.description}>{a.description}</p>}
        </div>
        <Button onClick={() => show("test")}><MessageSquare />Test</Button>
      </div>
      <Dialog wide open={testing} onOpenChange={(open) => !open && show("configuration")} title="Test agent">
        <TestChat agentId={id} />
      </Dialog>
      {publishError && <p role="alert" className="mb-3 rounded-md bg-danger/10 px-3 py-2 text-danger">Not published: {publishError}</p>}
      <Tabs fill value={tab} onChange={show} tabs={[
        { id: "configuration", label: "Configuration", content: <ConfigForm agent={a} sections={[["Basic information", <BasicFields key="b" />], ["Instructions", <InstructionFields key="i" />], ["Advanced settings", <AdvancedFields key="a" />]]} /> },
        { id: "provider", label: "AI provider", content: <ConfigForm agent={a} sections={[["AI provider", <ModelFields key="m" />]]} /> },
        { id: "knowledge", label: "Knowledge", content: <AgentKnowledge agentId={id} /> },
        { id: "tools", label: "MCP tools", content: <AgentTools agentId={id} /> },
        { id: "publish", label: "Publish", content: publishing },
        { id: "deployment", label: "Deployment", content: <WidgetSettings agent={a} /> },
        { id: "analytics", label: "Analytics", content: <AnalyticsView agentId={id} /> },
      ]} />
    </div>
  );
}
