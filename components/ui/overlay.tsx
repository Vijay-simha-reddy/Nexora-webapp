"use client";
import { X } from "lucide-react";
import { Dialog as D, DropdownMenu as M } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";

export function Dialog({ open, onOpenChange, title, description, children, trigger, wide }: {
  open?: boolean; onOpenChange?: (o: boolean) => void; title: string; description?: string; children: React.ReactNode; trigger?: React.ReactNode; wide?: boolean;
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <D.Trigger asChild>{trigger}</D.Trigger>}
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-40 bg-overlay" />
        <D.Content className={cn("fixed top-1/2 left-1/2 z-50 max-h-[88vh] w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border bg-surface p-6 shadow-pop", wide ? "max-w-2xl" : "max-w-md")}>
          <D.Title className="text-base font-semibold">{title}</D.Title>
          <D.Description className={description ? "mt-1 text-sm text-subtle" : "sr-only"}>{description ?? title}</D.Description>
          <D.Close aria-label="Close" className="absolute top-4 right-4 rounded p-1 text-subtle hover:bg-muted"><X className="size-4" /></D.Close>
          <div className="mt-4">{children}</div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

export function Confirm({ trigger, title, description, action = "Delete", onConfirm }: {
  trigger: React.ReactNode; title: string; description: string; action?: string; onConfirm: () => Promise<unknown> | unknown;
}) {
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen} title={title} description={description} trigger={trigger}>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
        <Button variant="danger" loading={busy} onClick={async () => {
          setBusy(true);
          try { await onConfirm(); setOpen(false); } catch { /* reported by the mutation */ } finally { setBusy(false); }
        }}>{action}</Button>
      </div>
    </Dialog>
  );
}

export function Menu({ trigger, items, header, align = "end" }: {
  trigger: React.ReactNode; header?: React.ReactNode; align?: "start" | "end";
  items: ({ label: React.ReactNode; onSelect: () => void; danger?: boolean } | false)[];
}) {
  return (
    <M.Root modal={false}>
      <M.Trigger asChild>{trigger}</M.Trigger>
      <M.Portal>
        <M.Content align={align} sideOffset={4} className="z-50 min-w-48 rounded-lg border bg-surface p-1 shadow-pop">
          {header && <div className="border-b px-2 py-1.5 text-xs text-subtle">{header}</div>}
          {items.filter((i) => !!i).map((item, i) => (
            <M.Item key={i} onSelect={item.onSelect} className={cn("flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm outline-none data-highlighted:bg-muted [&_svg]:size-4", item.danger && "text-danger")}>
              {item.label}
            </M.Item>
          ))}
        </M.Content>
      </M.Portal>
    </M.Root>
  );
}

