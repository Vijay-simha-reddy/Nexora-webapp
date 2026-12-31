import type { ReactNode } from "react";

/**
 * Shows the small part of Markdown that agents use: bold, code, links, headings and lists.
 * Keep the rules in step with apps/widget/src/format.ts on the server, so a test looks like the widget.
 */
const INLINE = /\*\*(.+?)\*\*|`([^`]+)`|\[([^\]]+)\]\((https:\/\/[^\s)]+)\)|(https:\/\/[^\s<>"'()\[\]`*]+[^\s<>"'()\[\]`*.,;:!?])/g;

function inline(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let end = 0;
  for (const match of text.matchAll(INLINE)) {
    const [whole, bold, code, label, target, url] = match;
    const key = match.index;
    if (key > end) out.push(text.slice(end, key));
    if (bold) out.push(<strong key={key} className="font-semibold">{inline(bold)}</strong>);
    else if (code) out.push(<code key={key} className="rounded bg-muted px-1 py-0.5 text-[13px]">{code}</code>);
    else out.push(<a key={key} href={target ?? url} target="_blank" rel="noopener noreferrer" className="text-accent underline">{label ?? url}</a>);
    end = key + whole.length;
  }
  if (end < text.length) out.push(text.slice(end));
  return out;
}

type Item = { text: string; number?: number; nested: boolean };
type Block = { type: "heading"; text: string } | { type: "text"; text: string } | { type: "list"; ordered: boolean; items: Item[] };

function parse(text: string): Block[] {
  const blocks: Block[] = [];
  let blank = true;
  for (const raw of text.split("\n")) {
    let line = raw.trimEnd();
    // While a reply streams in, bold text may not be closed yet. Close it so the asterisks don't show.
    if ((line.match(/\*\*/g)?.length ?? 0) % 2) line = line.endsWith("**") ? line.slice(0, -2) : `${line}**`;
    if (!line.trim()) {
      blank = true;
      continue;
    }
    const last = blocks.at(-1);
    const heading = line.match(/^\s*#{1,6}\s+(.+)$/);
    const item = line.match(/^(\s*)(?:[-*•]|(\d+)[.)])\s+(.+)$/);
    if (heading) blocks.push({ type: "heading", text: heading[1]!.replace(/\*\*/g, "") });
    else if (item) {
      const ordered = !!item[2];
      const nested = item[1]!.length > 1 && last?.type === "list";
      const entry: Item = { text: item[3]!, number: ordered && !nested ? Number(item[2]) : undefined, nested };
      if (last?.type === "list" && (nested || last.ordered === ordered)) last.items.push(entry);
      else blocks.push({ type: "list", ordered, items: [entry] });
    } else if (last?.type === "text" && !blank) last.text += `\n${line}`;
    else blocks.push({ type: "text", text: line });
    blank = false;
  }
  return blocks;
}

export function Markdown({ text }: { text: string }) {
  return (
    <div className="space-y-2 break-words">
      {parse(text).map((block, i) => {
        if (block.type === "heading") return <p key={i} className="font-semibold">{inline(block.text)}</p>;
        if (block.type === "text") return <p key={i} className="whitespace-pre-wrap">{inline(block.text)}</p>;
        const List = block.ordered ? "ol" : "ul";
        return (
          <List key={i} className={`space-y-1 pl-5 ${block.ordered ? "list-decimal" : "list-disc"}`}>
            {block.items.map((item, j) => <li key={j} value={item.number} className={item.nested ? "ml-4 list-[circle]" : undefined}>{inline(item.text)}</li>)}
          </List>
        );
      })}
    </div>
  );
}
