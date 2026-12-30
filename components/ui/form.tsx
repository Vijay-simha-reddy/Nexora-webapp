"use client";
import { Check, ChevronDown } from "lucide-react";
import { Select as S, Switch as Sw } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";

const field = "w-full rounded-md border border-border-strong bg-surface px-3 text-sm shadow-raise transition-colors placeholder:text-subtle/70 enabled:hover:border-subtle focus-visible:border-primary disabled:bg-muted disabled:opacity-60 aria-invalid:border-danger";

export const Input = ({ className, ...props }: React.ComponentProps<"input">) => <input className={cn(field, "h-9", className)} {...props} />;
export const Textarea = ({ className, ...props }: React.ComponentProps<"textarea">) => <textarea className={cn(field, "py-2 leading-relaxed", className)} rows={3} {...props} />;

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-2", className)}>
      <span className="text-[13px] font-medium">{label}</span>
      {children}
      {error ? <span role="alert" className="block text-xs text-danger">{error}</span> : hint && <span className="block text-xs text-subtle">{hint}</span>}
    </label>
  );
}

export function Select({ value, onChange, options, placeholder = "Select…", className, disabled, label }: {
  value: string | undefined; onChange: (v: string) => void; options: { value: string; label: string }[];
  placeholder?: string; className?: string; disabled?: boolean; label?: string;
}) {
  return (
    <S.Root value={value ?? ""} onValueChange={onChange} disabled={disabled}>
      <S.Trigger aria-label={label} className={cn(field, "inline-flex h-9 items-center justify-between gap-2 text-left", className)}>
        <span className="truncate"><S.Value placeholder={placeholder} /></span>
        <S.Icon><ChevronDown className="size-4 text-subtle" /></S.Icon>
      </S.Trigger>
      <S.Portal>
        <S.Content position="popper" sideOffset={4} className="z-50 max-h-72 min-w-(--radix-select-trigger-width) overflow-hidden rounded-md border bg-surface shadow-pop">
          <S.Viewport className="p-1">
            {options.map((o) => (
              <S.Item key={o.value} value={o.value} className="flex cursor-pointer items-center justify-between gap-3 rounded px-2 py-1.5 text-sm outline-none data-highlighted:bg-muted">
                <S.ItemText>{o.label}</S.ItemText>
                <S.ItemIndicator><Check className="size-3.5" /></S.ItemIndicator>
              </S.Item>
            ))}
          </S.Viewport>
        </S.Content>
      </S.Portal>
    </S.Root>
  );
}

export function Switch({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  const id = React.useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id}>
        <span className="block text-[13px] font-medium">{label}</span>
        {hint && <span className="block text-xs text-subtle">{hint}</span>}
      </label>
      <Sw.Root id={id} checked={checked} onCheckedChange={onChange} disabled={disabled} className="relative h-5 w-9 shrink-0 rounded-full bg-border-strong transition-colors data-[state=checked]:bg-primary disabled:opacity-50">
        <Sw.Thumb className="block size-4 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-4.5" />
      </Sw.Root>
    </div>
  );
}
