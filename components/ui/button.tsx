import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { Slot } from "radix-ui";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Tip } from "./tooltip";

const button = cva(
  "inline-flex items-center justify-center gap-2 rounded-md text-[13px] font-medium whitespace-nowrap transition-[color,background-color,border-color,transform] active:translate-y-px disabled:opacity-50 disabled:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-white shadow-raise hover:bg-primary-hover active:bg-primary-active",
        secondary: "border border-border-strong bg-surface shadow-raise hover:bg-muted active:bg-border",
        ghost: "text-subtle hover:bg-muted hover:text-fg active:bg-border",
        danger: "bg-danger text-white hover:bg-danger-hover dark:bg-danger-hover",
      },
      size: { sm: "h-8 px-3", md: "h-9 px-4", icon: "size-8" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export function Button({ className, variant, size, asChild, loading, children, disabled, ...props }: React.ComponentProps<"button"> & VariantProps<typeof button> & { asChild?: boolean; loading?: boolean }) {
  const classes = cn(button({ variant, size }), className);
  const element = asChild ? (
    <Slot.Root className={classes} {...props}>{children}</Slot.Root>
  ) : (
    <button type="button" className={classes} disabled={disabled || loading} {...props}>
      {loading && <Loader2 className="animate-spin" />}
      {loading && size === "icon" ? null : children}
    </button>
  );
  // Icon-only buttons always explain themselves.
  const label = props["aria-label"];
  return size === "icon" && label ? <Tip text={label}>{element}</Tip> : element;
}
