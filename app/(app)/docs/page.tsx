import { PageHeader } from "@/components/ui/display";

const sections: [string, string[]][] = [
  ["1. Connect a provider", ["Agents use Groq by default, on a one-time free tier that expires a few days after signup. To use your own key, open Integrations.", "For OpenAI, OpenRouter or Hugging Face add your own API key."]],
  ["2. Build an agent", ["Create an agent, write its instructions and choose a model.", "Each agent has its own documents: upload PDF, DOCX, TXT, CSV or Markdown files on its Knowledge tab. Scanned PDFs without a text layer cannot be read."]],
  ["3. Connect tools with MCP", ["Under Integrations, connect an MCP server that supports Streamable HTTP. Then, on an agent's MCP tools tab, switch on the servers that agent may use. It gets all their tools.", "Anyone who can chat with the agent can cause a tool from a switched-on server to run, so switch on only what is safe. The model you choose must support tool calling."]],
  ["4. Test", ["Use the Test button on an agent to try your saved changes, with cited sources and tool activity.", "Turn on “Answer only from knowledge” to return the fallback response when nothing relevant is found."]],
  ["5. Publish and embed", ["Publishing freezes a version, including which tools are enabled. Later edits reach visitors only when you publish again. Documents are always live, and removing an MCP server takes effect at once.", "On the Deployment tab, list the domains allowed to use the widget, then paste the script tag into your site."]],
];

const slug = (title: string) => title.toLowerCase().replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");

export default function Docs() {
  return (
    <>
      <PageHeader title="Documentation" description="From an empty workspace to an embedded agent." />
      <div className="grid gap-8 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <nav aria-label="On this page" className="hidden lg:block">
          <ul className="sticky top-0 space-y-1">{sections.map(([title]) => <li key={title}><a href={`#${slug(title)}`} className="block rounded-md px-2 py-1 text-[13px] text-subtle hover:bg-muted hover:text-fg">{title}</a></li>)}</ul>
        </nav>
        <article className="max-w-2xl divide-y">
          {sections.map(([title, lines]) => (
            <section key={title} id={slug(title)} className="scroll-mt-4 py-6 first:pt-0">
              <h2 className="text-base font-semibold">{title}</h2>
              {lines.map((line) => <p key={line} className="mt-2 leading-6 text-subtle">{line}</p>)}
            </section>
          ))}
        </article>
      </div>
    </>
  );
}
