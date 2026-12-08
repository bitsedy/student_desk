import React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../../lib/format";

export interface SelectFieldProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  containerClassName?: string;
}

/**
 * Vertically-centered, 44px touch-target native <select> wrapper with consistent custom chevron.
 * Prevents Chromium/Android top-pinned label distortion from min-height without height/appearance-none.
 */
export function SelectField({
  className,
  containerClassName,
  children,
  ...props
}: SelectFieldProps) {
  return (
    <div className={cn("relative w-full", containerClassName)}>
      <select
        {...props}
        className={cn(
          "h-11 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--surface-2)] pl-3.5 pr-9 text-xs font-semibold leading-normal text-[var(--text)] transition-colors hover:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-text)]",
          className
        )}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]"
      />
    </div>
  );
}
