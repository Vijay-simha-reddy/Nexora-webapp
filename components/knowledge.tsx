"use client";
import { Download, FileText, Globe, MessageCircleQuestion, Plus, RotateCw, Trash2, Type, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { useOrg, useOrgMutation, useOrgQuery } from "@/lib/org";
import { ago, bytes, cn } from "@/lib/utils";
import { Button } from "./ui/button";
import { Empty, ErrorState, Loading, Section, Status, Table } from "./ui/display";
import { Field, Input, Switch, Textarea } from "./ui/form";
import { Confirm, Dialog } from "./ui/overlay";
import { Tabs } from "./ui/tabs";

export const ACCEPT = ".pdf,.docx,.txt,.csv,.md";

export function Dropzone({ onFiles, busy, hint }: { onFiles: (files: File[]) => void; busy?: boolean; hint: string }) {
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const send = (list: FileList | null) => list?.length && onFiles([...list].slice(0, 10));
  return (
    <div onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
      onDrop={(e) => { e.preventDefault(); setDragging(false); send(e.dataTransfer.files); }}
      className={cn("flex flex-col items-center rounded-lg border border-dashed bg-surface p-6 text-center", dragging && "border-primary bg-primary-soft")}>
      <UploadCloud className="size-6 text-subtle" />
      <p className="mt-2 font-medium">Drop files here</p>
      <p className="text-xs text-subtle">{hint}</p>
      <Button size="sm" variant="secondary" className="mt-3" loading={busy} onClick={() => input.current?.click()}>Choose files</Button>
      <input ref={input} type="file" multiple hidden accept={ACCEPT} onChange={(e) => { send(e.target.files); e.target.value = ""; }} />
    </div>
  );
}

function DocumentDetails({ base, docId, onClose }: { base: string; docId: string; onClose: () => void }) {
  const { data, error } = useOrgQuery(`${base}/${docId}`);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title={data?.filename ?? "Document"} wide>
      {error ? <ErrorState error={error} /> : !data ? <Loading /> : (
        <>
          <p className="text-xs text-subtle">{bytes(data.size)} · {data.chunkCount} chunks · {data.characterCount} characters{data.pageCount ? ` · ${data.pageCount} pages` : ""}</p>
          {data.error && <p className="mt-2 text-sm text-danger">{data.error}</p>}
          <div className="mt-3 max-h-96 space-y-2 overflow-auto">
            {data.preview.length ? data.preview.map((c: any) => (
              <div key={c.index} className="rounded-md border p-3 text-[13px] whitespace-pre-wrap"><p className="mb-1 text-xs text-subtle">Chunk {c.index + 1}{c.page ? ` · page ${c.page}` : ""}</p>{c.text}</div>
            )) : <p className="text-subtle">No indexed text yet.</p>}
          </div>
        </>
      )}
    </Dialog>
  );
}

type SourceType = "file" | "website" | "qa" | "text";

const KINDS = {
  file: { label: "Documents", icon: FileText, title: "Documents", empty: "No documents yet", hint: "Upload files and this agent answers from them." },
  website: { label: "Website", icon: Globe, title: "Web pages", empty: "No web pages yet", hint: "Add an address and this agent answers from the page." },
  qa: { label: "Q&A", icon: MessageCircleQuestion, title: "Questions and answers", empty: "No questions yet", hint: "Add the questions people ask, with the answer you want given." },
  text: { label: "Text", icon: Type, title: "Text", empty: "No text yet", hint: "Paste policies, notes or anything else the agent should know." },
};

/** The sources of one kind, with their processing state. */
function SourceList({ base, type }: { base: string; type: SourceType }) {
  const { can, path } = useOrg();
  const kind = KINDS[type];
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<string | null>(null);
  const docs = useOrgQuery(`${base}?type=${type}&page=${page}&search=${encodeURIComponent(search)}`, {
    // Poll while anything is still being processed.
    refetchInterval: (q: any) => (q.state.data?.items.some((d: any) => d.status === "queued" || d.status === "processing") ? 1500 : false),
  });
  const retry = useOrgMutation((p, docId: string) => api(p(`${base}/${docId}/retry`), "POST"), type === "website" ? "Reading the page again" : "Retrying");
  const remove = useOrgMutation((p, docId: string) => api(p(`${base}/${docId}`), "DELETE"), "Removed from knowledge");
  const write = can("knowledge:write");

  return (
    <div className="space-y-4">
      <Section title={kind.title} description="Changes apply to the live agent straight away" flush action={<Input aria-label="Search" placeholder="Search…" className="h-8 w-52" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />}>
        {docs.error ? <ErrorState error={docs.error} retry={() => docs.refetch()} /> : !docs.data ? <Loading /> : !docs.data.items.length ? (
          <Empty icon={kind.icon} title={search ? "No matches" : kind.empty} text={search ? undefined : kind.hint} />
        ) : (
          <Table head={["Name", "Status", "Size", "Added", ""]}>
            {docs.data.items.map((d: any) => (
              <tr key={d.id}>
                <td><button className="max-w-72 truncate text-left font-medium hover:text-primary-text" onClick={() => setViewing(d.id)}>{d.filename}</button>{d.sourceUrl && <span className="block max-w-72 truncate text-xs text-subtle">{d.sourceUrl}</span>}{d.error && <span className="block text-xs text-danger">{d.error}</span>}</td>
                <td>
                  <Status value={d.status} />
                  {(d.status === "processing" || d.status === "queued") && <div role="progressbar" aria-valuenow={d.progress} className="mt-1 h-1 w-24 rounded bg-muted"><div className="h-1 rounded bg-primary" style={{ width: `${d.progress}%` }} /></div>}
                </td>
                <td className="text-subtle">{bytes(d.size)}</td>
                <td className="text-subtle">{ago(d.createdAt)}</td>
                <td className="text-right whitespace-nowrap">
                  {(d.status === "failed" || (type === "website" && d.status === "ready")) && write && <Button size="icon" variant="ghost" aria-label={type === "website" ? "Read the page again" : "Retry"} onClick={() => retry.mutate(d.id)}><RotateCw /></Button>}
                  <Button size="icon" variant="ghost" aria-label="Download" asChild><a href={`/api${path(`${base}/${d.id}/download`)}`}><Download /></a></Button>
                  {can("knowledge:delete") && <Confirm trigger={<Button size="icon" variant="ghost" aria-label="Delete"><Trash2 /></Button>} title={`Delete ${d.filename}?`} description="It is permanently removed from this agent's knowledge." onConfirm={() => remove.mutateAsync(d.id)} />}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Section>
      {docs.data && docs.data.total > docs.data.limit && (
        <div className="flex justify-end gap-2">
          <Button size="sm" variant="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <Button size="sm" variant="secondary" disabled={page * docs.data.limit >= docs.data.total} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}
      {viewing && <DocumentDetails base={base} docId={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}

function UploadForm({ base }: { base: string }) {
  const upload = useOrgMutation(
    (p, files: File[]) => {
      const form = new FormData();
      files.forEach((f) => form.append("files", f));
      return api(p(base), "POST", form);
    },
    undefined,
    (r) => {
      if (r.accepted.length) toast.success(`${r.accepted.length} file(s) queued for processing`);
      r.rejected.forEach((x: any) => toast.error(`${x.filename}: ${x.reason}`));
    },
  );
  return <Dropzone busy={upload.isPending} onFiles={(files) => upload.mutate(files)} hint="PDF, DOCX, TXT, CSV, Markdown · 10 at a time" />;
}

/** Website, Q&A and text are all a small form posted to their own address. */
function AddForm({ base, type }: { base: string; type: "website" | "qa" | "text" }) {
  const [crawl, setCrawl] = useState(false);
  const add = useOrgMutation((p, body: object) => api(p(`${base}/${type}`), "POST", body), "Added. It is being processed.");
  return (
    <Section title={type === "website" ? "Add a web page" : type === "qa" ? "Add a question" : "Add text"}>
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fields = Object.fromEntries(new FormData(form));
        add.mutate(type === "website" ? { url: fields.url, crawl } : fields, { onSuccess: () => form.reset() });
      }}>
        {type === "website" && (
          <>
            <Field label="Page address" hint="Public pages only. Pages built entirely by JavaScript cannot be read."><Input name="url" type="url" required placeholder="https://example.com/help" /></Field>
            <Switch label="Also add linked pages" hint="Up to 20 pages from the same site" checked={crawl} onChange={setCrawl} />
          </>
        )}
        {type === "qa" && (
          <>
            <Field label="Question"><Input name="question" required minLength={3} maxLength={500} placeholder="What is your return policy?" /></Field>
            <Field label="Answer"><Textarea name="answer" required maxLength={10000} rows={4} /></Field>
          </>
        )}
        {type === "text" && (
          <>
            <Field label="Title"><Input name="title" required minLength={2} maxLength={120} placeholder="Shipping policy" /></Field>
            <Field label="Content"><Textarea name="content" required minLength={10} maxLength={50000} rows={8} /></Field>
          </>
        )}
        {add.error && <p role="alert" className="text-[13px] text-danger">{add.error.message}</p>}
        <div className="flex justify-end"><Button type="submit" loading={add.isPending}><Plus />Add</Button></div>
      </form>
    </Section>
  );
}

/** What this agent, and only this agent, can search and cite: documents, web pages, Q&A and text. */
export function AgentKnowledge({ agentId }: { agentId: string }) {
  const { can } = useOrg();
  const [type, setType] = useState<SourceType>("file");
  const base = `/agents/${agentId}/documents`;
  return (
    <div className="max-w-4xl">
      <Tabs value={type} onChange={(t) => setType(t as SourceType)} tabs={(Object.keys(KINDS) as SourceType[]).map((id) => ({
        id,
        label: KINDS[id].label,
        content: (
          <div className="space-y-4">
            {can("knowledge:write") && (id === "file" ? <UploadForm base={base} /> : <AddForm base={base} type={id} />)}
            <SourceList base={base} type={id} />
          </div>
        ),
      }))} />
    </div>
  );
}
