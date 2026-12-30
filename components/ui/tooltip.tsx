"use client";
import { Tooltip as T } from "radix-ui";

export function Tip({ text, children }: { text: string; children: React.ReactNode }) {
  return (
    <T.Provider delayDuration={300}>
      <T.Root>
        <T.Trigger asChild>{children}</T.Trigger>
        <T.Portal><T.Content sideOffset={4} className="z-50 max-w-64 rounded-md bg-fg px-2 py-1 text-xs text-bg">{text}</T.Content></T.Portal>
      </T.Root>
    </T.Provider>
  );
}
