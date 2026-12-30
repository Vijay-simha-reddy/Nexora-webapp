"use client";
import { Boxes, Route, Sparkle, Zap, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, ErrorState, Loading, PageHeader, Status } from "@/components/ui/display";
import { Field, Input } from "@/components/ui/form";
import { Confirm, Dialog } from "@/components/ui/overlay";
import { api } from "@/lib/api";
import { useOrg, useOrgMutation, useOrgQuery } from "@/lib/org";
import { ago } from "@/lib/utils";

const ICON: Record<string, LucideIcon> = { groq: Zap, openai: Sparkle, openrouter: Route, huggingface: Boxes };

function ProviderCard({ p }: { p: any }) {
  const { can } = useOrg();
  const [editing, setEditing] = useState(false);
  const [showModels, setShowModels] = useState(false);
  const models = useOrgQuery<{ id: string }[]>(`/providers/${p.id}/models`, { enabled: showModels });
  const save = useOrgMutation((path, apiKey: string) => api(path(`/providers/${p.id}/key`), "PUT", { apiKey }), "API key verified and saved", () => setEditing(false));
  const remove = useOrgMutation((path, _v: void) => api(path(`/providers/${p.id}/key`), "DELETE"), "API key removed");
  const test = useOrgMutation((path, _v: void) => api(path(`/providers/${p.id}/test`), "POST"), undefined, (r) => (r.ok ? toast.success(r.message) : toast.error(r.message)));
  const manage = can("providers:manage");
  const Icon = ICON[p.id]!;
  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-3 p-4">
      <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-md border bg-bg text-subtle"><Icon className="size-4" /></span>
      <div className="min-w-0 flex-1 basis-56">
        <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{p.name}</h2><Status value={p.status === "platform" ? "not_configured" : p.status} /></div>
        <p className="mt-1 text-subtle">{p.description}</p>
        <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-subtle">
          <div>API key: <span className="text-fg">{p.keyHint ?? "Not set"}</span></div>
          {p.lastTestedAt && <div>Last checked {ago(p.lastTestedAt)}</div>}
        </dl>
        {p.lastError && <p className="mt-1 text-xs text-danger">{p.lastError}</p>}
      </div>
      <div className="flex w-full flex-wrap gap-2 pl-12 lg:w-auto lg:pl-0">
        <Button size="sm" variant="ghost" onClick={() => setShowModels(true)}>Models</Button>
        {manage && p.hasKey && <Confirm trigger={<Button size="sm" variant="ghost">Remove</Button>} title={`Remove ${p.name} key?`} description="Agents using this provider will stop working unless another key is available." action="Remove key" onConfirm={() => remove.mutateAsync()} />}
        {manage && <Button size="sm" variant="secondary" loading={test.isPending} onClick={() => test.mutate()}>Test connection</Button>}
        {manage && <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>{p.hasKey ? "Update key" : "Add API key"}</Button>}
      </div>
      <Dialog open={editing} onOpenChange={setEditing} title={`${p.name} API key`} description="The key is checked with the provider, encrypted, and never shown again.">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(String(new FormData(e.currentTarget).get("key"))); }}>
          <Field label="API key"><Input name="key" type="password" required minLength={8} autoComplete="off" autoFocus /></Field>
          <div className="flex justify-end"><Button type="submit" loading={save.isPending}>Verify and save</Button></div>
        </form>
      </Dialog>
      <Dialog open={showModels} onOpenChange={setShowModels} title={`${p.name} models`} description="Fetched live from the provider.">
        {models.error ? <ErrorState error={models.error} retry={() => models.refetch()} /> : !models.data ? <Loading /> : models.data.length ? (
          <ul className="max-h-80 overflow-auto rounded-md border text-[13px]">{models.data.map((m) => <li key={m.id} className="border-b px-3 py-1.5 font-mono last:border-0">{m.id}</li>)}</ul>
        ) : <p className="text-subtle">No models available.</p>}
      </Dialog>
    </li>
  );
}

export default function Providers() {
  const { data, error, refetch } = useOrgQuery<any[]>("/providers");
  return (
    <>
      <PageHeader title="AI providers" description="The models your agents answer with. Keys are encrypted per organization." />
      {error ? <ErrorState error={error} retry={() => refetch()} /> : !data ? <Loading /> : (
        <Card><ul className="divide-y">{data.map((p) => <ProviderCard key={p.id} p={p} />)}</ul></Card>
      )}
    </>
  );
}
