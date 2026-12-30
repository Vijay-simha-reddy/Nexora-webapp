"use client";
import { AlertTriangle, LogIn, Plug, Plus, RotateCw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useOrg, useOrgMutation, useOrgQuery } from "@/lib/org";
import { ago } from "@/lib/utils";
import { Button } from "./ui/button";
import { Badge, Card, Empty, ErrorState, Loading, Status } from "./ui/display";
import { Field, Input, Switch } from "./ui/form";
import { Confirm, Dialog } from "./ui/overlay";

export interface McpServer { id: string; name: string; url: string; hasToken: boolean; signIn: boolean; signedIn: boolean; needsAuth: boolean; shareSignIn: boolean; lastError: string | null; lastCheckedAt: string; tools: { name: string; description: string }[]; on?: boolean }

const RESULTS: Record<string, string> = {
  expired: "The sign-in took too long or was already used. Try again.",
  denied: "Sign-in was not completed.",
  failed: "Signed in, but the server could not be used. See its error below.",
};

/** Integrations: connect a server once, then any agent can use it. */
export function McpIntegrations() {
  const { can } = useOrg();
  const servers = useOrgQuery<McpServer[]>("/mcp");
  const [adding, setAdding] = useState(false);
  // Some servers send the browser to their own sign-in page and back here afterwards.
  const connect = useOrgMutation((p, body: object) => api(p("/mcp"), "POST", body), undefined, (r) => {
    if (r.authorizationUrl) return window.location.assign(r.authorizationUrl);
    setAdding(false);
    toast.success("Server connected. Switch it on from an agent's MCP tools tab.");
  });
  const signIn = useOrgMutation((p, id: string) => api(p(`/mcp/${id}/sign-in`), "POST"), undefined, (r) => window.location.assign(r.authorizationUrl));
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    if (query.has("connected")) toast.success("Signed in. Switch it on from an agent's MCP tools tab.", { id: "mcp" });
    else if (query.has("error")) toast.error(RESULTS[query.get("error")!] ?? RESULTS.denied, { id: "mcp" });
    else return;
    window.history.replaceState(null, "", window.location.pathname);
  }, []);
  const refresh = useOrgMutation((p, id: string) => api(p(`/mcp/${id}/refresh`), "POST"));
  const remove = useOrgMutation((p, id: string) => api(p(`/mcp/${id}`), "DELETE"), "Server removed");
  const share = useOrgMutation((p, v: { id: string; shareSignIn: boolean }) => api(p(`/mcp/${v.id}`), "PATCH", { shareSignIn: v.shareSignIn }), "Saved");
  const manage = can("providers:manage");
  const add = manage && <Button size="sm" onClick={() => { connect.reset(); setAdding(true); }}><Plus />Connect server</Button>;

  return (
    <>
      {servers.error ? <ErrorState error={servers.error} retry={() => servers.refetch()} /> : !servers.data ? <Loading /> : !servers.data.length ? (
        <Card><Empty icon={Plug} title="No MCP servers connected" text="Connect a server so your agents can look things up or take actions." action={add} /></Card>
      ) : (
        <div className="space-y-3">
          <div className="flex justify-end">{add}</div>
          <Card>
            <ul className="divide-y">
              {servers.data.map((s) => (
                <li key={s.id} className="flex flex-wrap items-start gap-x-4 gap-y-3 p-4">
                  <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-md border bg-bg text-subtle"><Plug className="size-4" /></span>
                  <div className="min-w-0 flex-1 basis-56">
                    <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{s.name}</h2>{s.signIn && !s.signedIn ? <Badge>Sign-in needed</Badge> : <Status value={s.lastError ? "error" : "connected"} />}</div>
                    <p className="mt-1 break-all text-subtle">{s.url}</p>
                    <p className="mt-2 text-xs text-subtle">{s.lastCheckedAt ? `Checked ${ago(s.lastCheckedAt).toLowerCase()}` : ""}</p>
                    {s.tools.length > 0 && (
                      <details className="mt-2 rounded-md border">
                        <summary className="cursor-pointer px-3 py-2 text-[13px] font-medium select-none">{s.tools.length} tools</summary>
                        <ul className="max-h-72 divide-y overflow-y-auto border-t">
                          {s.tools.map((t) => <li key={t.name} className="px-3 py-2"><span className="block text-[13px] break-words">{t.name}</span><span className="line-clamp-2 text-xs text-subtle">{t.description}</span></li>)}
                        </ul>
                      </details>
                    )}
                    {signIn.error && signIn.variables === s.id && <p role="alert" className="mt-1 text-xs text-danger">{signIn.error.message}</p>}
                    {s.signIn && !s.signedIn ? <p className="mt-1 text-xs text-subtle">Users can sign in from the chat. Signing in here is optional.</p>
                      : s.lastError && <p role="alert" className="mt-1 text-xs text-danger">{s.lastError}</p>}
                    {s.needsAuth && (
                      <label className="mt-3 flex items-start gap-2 text-[13px]">
                        <input type="checkbox" className="mt-1" checked={s.shareSignIn} disabled={!manage || share.isPending} onChange={(e) => share.mutate({ id: s.id, shareSignIn: e.target.checked })} />
                        <span>Let website visitors use my sign-in
                          <span className={`block text-xs ${s.shareSignIn ? "text-warning" : "text-subtle"}`}>{s.shareSignIn
                            ? "On: visitors without their own token act on your account."
                            : "Off: each visitor needs their own token, passed to the widget by your website."}</span>
                        </span>
                      </label>
                    )}
                  </div>
                  {manage && (
                    <div className="flex w-full gap-2 pl-12 lg:w-auto lg:pl-0">
                      {s.signIn && <Button size="sm" variant={s.signedIn ? "ghost" : "primary"} loading={signIn.isPending && signIn.variables === s.id} onClick={() => signIn.mutate(s.id)}><LogIn />{s.signedIn ? "Sign in again" : "Sign in"}</Button>}
                      <Button size="sm" variant="secondary" loading={refresh.isPending && refresh.variables === s.id} onClick={() => refresh.mutate(s.id)}><RotateCw />Refresh</Button>
                      <Confirm trigger={<Button size="icon" variant="ghost" aria-label={`Remove ${s.name}`}><Trash2 /></Button>} title={`Remove ${s.name}?`} description="Every agent loses its tools immediately, including published ones." action="Remove" onConfirm={() => remove.mutateAsync(s.id)} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      )}
      <Dialog open={adding} onOpenChange={setAdding} title="Connect an MCP server" description="The server must support Streamable HTTP.">
        <form className="space-y-4" onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          connect.mutate({ name: f.get("name"), url: f.get("url"), token: String(f.get("token")).trim() || undefined });
        }}>
          <Field label="Name"><Input name="name" required minLength={2} placeholder="Order system" autoFocus /></Field>
          <Field label="Server URL"><Input name="url" type="url" required placeholder="https://example.com/mcp" /></Field>
          <Field label="Access token" hint="Leave empty if the server has its own sign-in page: you will be taken there."><Input name="token" type="password" autoComplete="off" /></Field>
          {connect.error && <p role="alert" className="text-[13px] text-danger">{connect.error.message}</p>}
          <div className="flex justify-end"><Button type="submit" loading={connect.isPending}>Connect</Button></div>
        </form>
      </Dialog>
    </>
  );
}

/** Agent Tools tab: switch connected servers on or off for this agent. */
export function AgentTools({ agentId }: { agentId: string }) {
  const { can } = useOrg();
  const base = `/agents/${agentId}/mcp`;
  const servers = useOrgQuery<McpServer[]>(base);
  const setTools = useOrgMutation((p, v: { id: string; enabled: string[] }) => api(p(`${base}/${v.id}/tools`), "PUT", { enabled: v.enabled }));
  const write = can("agents:write");

  if (servers.error) return <ErrorState error={servers.error} retry={() => servers.refetch()} />;
  if (!servers.data) return <Loading />;
  const manageLink = <Button asChild size="sm" variant="secondary"><Link href="/integrations/mcp"><Plug />Manage MCP servers</Link></Button>;
  if (!servers.data.length)
    return <Card><Empty icon={Plug} title="No MCP servers yet" text="Connect one under Integrations, then choose its tools here." action={manageLink} /></Card>;

  return (
    <div className="space-y-4">
      <p className="flex gap-2 rounded-lg border border-warning/20 bg-warning-soft p-3 text-[13px] text-warning">
        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
        Anyone who can chat with this agent, including website visitors, can cause an enabled tool to run. Visitors use their own token where the server needs one. Only switch on servers whose tools are all safe for them to use.
      </p>
      <div className="flex justify-end">{manageLink}</div>
      {servers.data.map((s) => {
        // A server with its own sign-in can be switched on before anyone has signed in.
        const ready = s.tools.length > 0 || s.signIn;
        const what = s.tools.length ? `all ${s.tools.length} tools` : "its tools";
        return (
          <Card key={s.id} className="space-y-3 p-4">
            <Switch label={s.name} checked={!!s.on} disabled={!write || setTools.isPending || !ready}
              hint={!ready ? "This server offers no tools" : `${s.on ? "On: the agent can use" : "Off:"} ${what}${s.signIn ? ". Each user signs in from the chat." : ""}${s.shareSignIn && s.signedIn ? " Visitors can use your sign-in." : ""}`}
              onChange={(value) => setTools.mutate({ id: s.id, enabled: value ? ["*"] : [] })} />
            {s.lastError && !(s.signIn && !s.signedIn) && <p role="alert" className="text-[13px] text-danger">{s.lastError}</p>}
            {!s.signIn && s.tools.some((t) => t.name === "login") && <p className="text-[13px] text-subtle">Each user signs in from the chat: the agent gives them the link.</p>}
          </Card>
        );
      })}
    </div>
  );
}
