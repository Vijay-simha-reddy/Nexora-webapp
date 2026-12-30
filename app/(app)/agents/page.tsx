"use client";
import { Bot, Copy, MoreHorizontal, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { AgentAvatar } from "@/components/agent-avatar";
import { Button } from "@/components/ui/button";
import { Card, Empty, ErrorState, Loading, PageHeader, Segmented, Status } from "@/components/ui/display";
import { Input } from "@/components/ui/form";
import { Dialog, Menu } from "@/components/ui/overlay";
import { api } from "@/lib/api";
import { useOrg, useOrgMutation, useOrgQuery } from "@/lib/org";
import { ago } from "@/lib/utils";

export default function Agents() {
  const { can } = useOrg();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<any>(null);
  const { data, error, refetch } = useOrgQuery(`/agents?page=${page}&search=${encodeURIComponent(search)}${status === "all" ? "" : `&status=${status}`}`);
  const duplicate = useOrgMutation((p, id: string) => api(p(`/agents/${id}/duplicate`), "POST"), "Agent duplicated");
  const remove = useOrgMutation((p, id: string) => api(p(`/agents/${id}`), "DELETE"), "Agent deleted", () => setDeleting(null));
  const create = can("agents:write") && <Button asChild><Link href="/agents/new"><Plus />Create agent</Link></Button>;
  const filtered = search || status !== "all";
  return (
    <>
      <PageHeader title="Agents" description="Build, test and publish AI agents.">{create}</PageHeader>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Status" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={[{ value: "all", label: "All" }, { value: "published", label: "Published" }, { value: "draft", label: "Draft" }, { value: "disabled", label: "Disabled" }]} />
        <span className="relative w-full sm:w-64">
          <Search aria-hidden className="absolute top-2 left-2.5 size-4 text-subtle" />
          <Input aria-label="Search agents" placeholder="Search agents…" className="h-8 pl-8" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </span>
      </div>
      {error ? <ErrorState error={error} retry={() => refetch()} /> : !data ? <Loading /> : !data.items.length ? (
        <Card><Empty icon={Bot} title={filtered ? "No matching agents" : "No agents yet"} text={filtered ? undefined : "An agent combines instructions, a model and your knowledge."} action={!filtered && create} /></Card>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.items.map((a: any) => (
            <li key={a.id}>
              {/* The name link covers the whole card; the menu sits above it. */}
              <Card className="relative flex h-full flex-col gap-4 p-4 transition-colors hover:border-primary/40">
                <div className="flex items-start gap-3">
                  <AgentAvatar avatar={a.avatar} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/agents/${a.id}`} className="block truncate font-semibold after:absolute after:inset-0 after:rounded-lg">{a.name}</Link>
                    <p className="text-xs text-subtle">{a.category}</p>
                  </div>
                  {can("agents:write") && (
                    <div className="relative">
                      <Menu trigger={<Button size="icon" variant="ghost" aria-label={`Actions for ${a.name}`}><MoreHorizontal /></Button>} items={[
                        { label: <><Copy />Duplicate</>, onSelect: () => duplicate.mutate(a.id) },
                        can("agents:delete") && { label: <><Trash2 />Delete</>, danger: true, onSelect: () => setDeleting(a) },
                      ]} />
                    </div>
                  )}
                </div>
                <p className="line-clamp-2 flex-1 text-[13px] text-subtle">{a.description || "No description"}</p>
                <div className="flex items-center justify-between gap-2 border-t pt-3 text-xs text-subtle"><Status value={a.status} /><span>{ago(a.updatedAt)}</span></div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {data && data.total > data.limit && (
        <div className="mt-3 flex items-center justify-end gap-2 text-xs text-subtle">
          {data.total} agents
          <Button size="sm" variant="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button size="sm" variant="secondary" disabled={page * data.limit >= data.total} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)} title={`Delete ${deleting?.name}?`} description="Its documents, tools, versions, conversations and widget are permanently removed.">
        <div className="flex justify-end gap-2"><Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button><Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate(deleting.id)}>Delete</Button></div>
      </Dialog>
    </>
  );
}
