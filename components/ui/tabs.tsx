"use client";
import { Tabs as T } from "radix-ui";

/** With `fill`, on screens with room for it the tab list stays put and only the content below it scrolls. */
export function Tabs({ value, onChange, tabs, fill }: { fill?: boolean; value: string; onChange: (v: string) => void; tabs: { id: string; label: string; content: React.ReactNode }[] }) {
  return (
    <T.Root value={value} onValueChange={onChange} className={fill ? "tall:flex tall:min-h-0 tall:flex-1 tall:flex-col" : undefined}>
      <T.List className="mb-4 flex shrink-0 gap-1 overflow-x-auto overflow-y-hidden shadow-[inset_0_-1px_0_var(--border)]">
        {tabs.map((t) => (
          <T.Trigger key={t.id} value={t.id} className="border-b-2 border-transparent px-3 pb-3 pt-1 text-[13px] font-medium whitespace-nowrap text-subtle hover:text-fg data-[state=active]:border-primary data-[state=active]:text-fg">{t.label}</T.Trigger>
        ))}
      </T.List>
      {tabs.map((t) => <T.Content key={t.id} value={t.id} className={fill ? "tall:relative tall:min-h-0 tall:flex-1 tall:overflow-y-auto tall:pr-2" : undefined}>{t.content}</T.Content>)}
    </T.Root>
  );
}
