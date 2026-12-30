"use client";
import { MessageSquare, Plus, Send, Square, Wrench } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { ChatStreamEvent, RunMetrics, Source } from "@pkg/shared-types";
import { request } from "@/lib/api";
import { useOrg, useOrgQuery } from "@/lib/org";
import { num } from "@/lib/utils";
import { AgentAvatar } from "./agent-avatar";
import { Button } from "./ui/button";
import { Empty, ErrorState, Loading } from "./ui/display";
import { Textarea } from "./ui/form";

/** Shows https links, such as a tool's sign-in link, as clickable. */
function Linked({ text }: { text: string }) {
  return <>{text.split(/(https:\/\/[^\s<>"'()\[\]`*]+[^\s<>"'()\[\]`*.,;:!?])/).map((part, i) =>
    i % 2 ? <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-accent underline">{part}</a> : part)}</>;
}

interface Message { role: "user" | "assistant"; content: string; sources?: Source[]; metrics?: RunMetrics; tools?: { name: string; status: string }[]; error?: string }

/** A single chat for trying the agent's saved draft. */
export function TestChat({ agentId }: { agentId: string }) {
  const { org, path, can } = useOrg();
  const client = useQueryClient();
  const agent = useOrgQuery(`/agents/${agentId}`);
  const [conversationId, setConversationId] = useState<string>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  // Braces matter: newer browsers return a Promise here, which React would treat as the cleanup.
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [messages]);
  useEffect(() => () => abort.current?.abort(), []);

  async function send() {
    const message = draft.trim();
    if (!message || busy) return;
    setDraft(""); setBusy(true);
    setMessages((m) => [...m, { role: "user", content: message }, { role: "assistant", content: "" }]);
    const patch = (change: (m: Message) => Message) => setMessages((list) => list.map((m, i) => (i === list.length - 1 ? change(m) : m)));
    abort.current = new AbortController();
    try {
      const res = await request(path(`/agents/${agentId}/chat`), { method: "POST", signal: abort.current.signal, body: JSON.stringify({ message, conversationId }) });
      const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const parts = buffer.split("\n\n");
        buffer = parts.pop()!;
        for (const part of parts) {
          if (!part.startsWith("data: ")) continue;
          const e = JSON.parse(part.slice(6)) as ChatStreamEvent;
          if (e.type === "meta") { setConversationId(e.conversationId); patch((m) => ({ ...m, sources: e.sources })); }
          else if (e.type === "delta") patch((m) => ({ ...m, content: m.content + e.text }));
          else if (e.type === "tool") patch((m) => ({
            ...m,
            tools: e.status === "running" ? [...(m.tools ?? []), e] : (m.tools ?? []).map((t) => (t.name === e.name && t.status === "running" ? e : t)),
          }));
          else if (e.type === "done") patch((m) => ({ ...m, sources: e.sources, metrics: e.metrics }));
          else patch((m) => ({ ...m, error: e.message }));
        }
      }
    } catch (e: any) {
      patch((m) => ({ ...m, error: e.name === "AbortError" ? "Stopped" : e.message }));
    } finally {
      setBusy(false);
      // The reply used tokens (also when it failed part-way): refresh the meters now.
      for (const url of ["/providers", "/quota"]) void client.invalidateQueries({ queryKey: [org.id, url] });
    }
  }

  if (agent.error) return <ErrorState error={agent.error} />;
  if (!agent.data) return <Loading rows={6} />;
  if (!can("playground:use")) return <Empty title="Read-only access" text="Your role cannot run agents." />;

  return (
    <div className="flex h-[65vh] min-h-96 max-w-3xl flex-col overflow-hidden rounded-lg border bg-bg shadow-raise">
      <div className="flex min-h-14 items-center justify-between gap-3 border-b bg-surface px-4 py-2">
        <span className="flex min-w-0 items-center gap-2 font-semibold"><AgentAvatar avatar={agent.data.avatar} size="sm" /><span className="truncate">{agent.data.name}</span></span>
        <Button size="sm" variant="ghost" disabled={!messages.length || busy} onClick={() => { setMessages([]); setConversationId(undefined); }}><Plus />New chat</Button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        {!messages.length && <Empty icon={MessageSquare} title={agent.data.config.welcomeMessage || "Start a conversation"} text="Try your saved changes here before publishing." />}
        {messages.map((m, i) => m.role === "user" ? (
          <div key={i} className="ml-auto w-fit max-w-[85%] rounded-lg bg-primary-soft px-3 py-2 whitespace-pre-wrap">{m.content}</div>
        ) : (
          <div key={i} className="w-fit max-w-[85%] rounded-lg border bg-surface px-3 py-2">
            {m.tools?.map((t, j) => <p key={j} className="text-caption mb-1 flex items-center gap-1.5 text-subtle"><Wrench className="size-3.5" />{t.status === "running" ? "Using" : t.status === "done" ? "Used" : "Failed:"} {t.name}</p>)}
            <p className="break-words whitespace-pre-wrap">{m.content ? <Linked text={m.content} /> : (!m.error && <span className="animate-pulse text-subtle">Thinking…</span>)}</p>
            {m.error && <p role="alert" className="text-danger">{m.error}</p>}
            {!!m.sources?.some((s) => s.cited) && <p className="text-caption mt-1 text-subtle">{m.sources.filter((s) => s.cited).map((s) => `[${s.n}] ${s.filename}${s.page ? ` p.${s.page}` : ""}`).join(" · ")}</p>}
            {m.metrics && <p className="text-caption mt-1 text-subtle">{(m.metrics.latencyMs / 1000).toFixed(1)}s · {num(m.metrics.inputTokens + m.metrics.outputTokens)} tokens</p>}
          </div>
        ))}
        <div ref={end} />
      </div>
      <form className="flex items-end gap-2 border-t bg-surface p-3" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <Textarea aria-label="Message" rows={2} maxLength={4000} className="resize-none" placeholder="Ask your agent something…" value={draft} onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }} />
        {busy ? <Button size="icon" variant="secondary" aria-label="Stop" className="size-9" onClick={() => abort.current?.abort()}><Square /></Button>
          : <Button type="submit" size="icon" aria-label="Send" className="size-9" disabled={!draft.trim()}><Send /></Button>}
      </form>
    </div>
  );
}
