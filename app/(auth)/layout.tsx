import { Bot, Code2, LibraryBig, Plug } from "lucide-react";
import { Suspense } from "react";

const POINTS = [
  { icon: LibraryBig, title: "Answers from your documents", text: "Upload files and get replies with cited sources." },
  { icon: Plug, title: "Connect your tools", text: "Add MCP servers so agents can look things up and take actions." },
  { icon: Code2, title: "Embed anywhere", text: "One script tag, restricted to the domains you allow." },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const brand = <span className="flex items-center gap-2 text-sm font-semibold"><span className="grid size-8 place-items-center rounded-md bg-fg text-bg"><Bot className="size-4" /></span>Agent Platform</span>;
  return (
    <div className="grid min-h-dvh bg-bg lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden flex-col justify-between border-r bg-canvas p-12 lg:flex">
        {brand}
        <div className="max-w-sm">
          <p className="text-title">Build AI agents your company can rely on.</p>
          <ul className="mt-8 space-y-6">
            {POINTS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-md border bg-surface text-subtle"><Icon className="size-4" /></span>
                <span><span className="block font-medium">{title}</span><span className="text-[13px] text-subtle">{text}</span></span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-caption text-subtle">Your provider keys are encrypted and never sent back to the browser.</p>
      </aside>
      <main className="flex flex-col items-center justify-center px-4 py-8">
        <div className="mb-8 lg:hidden">{brand}</div>
        <div className="w-full max-w-sm"><Suspense>{children}</Suspense></div>
      </main>
    </div>
  );
}
