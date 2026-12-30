import Script from "next/script";

/** A plain page that loads the published widget, for trying it before adding it to a real site. */
export default async function WidgetTest({ searchParams }: { searchParams: Promise<{ agent?: string }> }) {
  const { agent = "" } = await searchParams;
  const api = process.env.SERVER_URL || "http://localhost:4000";
  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <h1 className="text-xl font-semibold">Widget test page</h1>
      <p className="mt-2 text-subtle">The chat button appears bottom corner when this host is in the agent’s allowed domains and the agent is published.</p>
      {/^agt_[\w-]{10,40}$/.test(agent) && <Script src={`${api}/widget.js`} data-agent-id={agent} strategy="afterInteractive" />}
    </main>
  );
}
