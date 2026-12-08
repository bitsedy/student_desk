import React, { useMemo } from "react";
import { Select } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "../../lib/format";

export interface SelectFieldProps {
  id?: string;
  name?: string;
  value?: string | number;
  defaultValue?: string | number;
  disabled?: boolean;
  required?: boolean;
  "aria-label"?: string;
  onChange?: (event: { target: { value: string } }) => void;
  className?: string;
  containerClassName?: string;
  children?: React.ReactNode;
}

interface ParsedOption {
  value: string;
  label: string;
  disabled?: boolean;
}

function extractNodeText(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") {
    return "";
  }
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractNodeText).join("");
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractNodeText(node.props.children);
  }
  return "";
}

function collectOptions(
  children: React.ReactNode,
  out: ParsedOption[] = []
): ParsedOption[] {
  React.Children.forEach(children, (child) => {
    if (!child) return;
    if (Array.isArray(child)) {
      collectOptions(child, out);
      return;
    }
    if (!React.isValidElement(child)) return;
    if (child.type === React.Fragment) {
      const fragProps = child.props as { children?: React.ReactNode };
      collectOptions(fragProps.children, out);
      return;
    }
    if (child.type === "option") {
      const optProps = child.props as {
        value?: string | number;
        disabled?: boolean;
        children?: React.ReactNode;
      };
      const label = extractNodeText(optProps.children).trim();
      const rawVal =
        optProps.value !== undefined ? String(optProps.value) : label;
      out.push({
        value: rawVal,
        label: label || rawVal,
        disabled: Boolean(optProps.disabled),
      });
    } else {
      const nestedProps = child.props as { children?: React.ReactNode };
      if (nestedProps?.children) {
        collectOptions(nestedProps.children, out);
      }
    }
  });
  return out;
}

/**
 * Accessible custom select powered by @base-ui/react/select with single crisp chevron,
 * centered single-line trigger text, and consistent Light/Dark styling across every OS & browser.
 */
export function SelectField({
  id,
  name,
  value,
  defaultValue,
  disabled,
  required,
  "aria-label": ariaLabel,
  onChange,
  className,
  containerClassName,
  children,
}: SelectFieldProps) {
  const options = useMemo(() => collectOptions(children), [children]);

  const normalizedValue =
    value !== undefined ? String(value) : undefined;
  const normalizedDefault =
    defaultValue !== undefined ? String(defaultValue) : undefined;

  const selectedOption = useMemo(() => {
    const activeVal = normalizedValue ?? normalizedDefault;
    if (activeVal === undefined) return options[0];
    return options.find((opt) => opt.value === activeVal);
  }, [options, normalizedValue, normalizedDefault]);

  return (
    <div className={cn("relative w-full min-w-0", containerClassName)}>
      <Select.Root
        id={id}
        name={name}
        value={normalizedValue}
        defaultValue={normalizedDefault}
        disabled={disabled}
        required={required}
        onValueChange={(next) => {
          if (typeof next === "string" && onChange) {
            onChange({ target: { value: next } });
          }
        }}
      >
        <Select.Trigger
          aria-label={ariaLabel}
          className={cn(
            "pressable flex h-11 w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-left text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--accent)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-text)]",
            className
          )}
        >
          <span className="min-w-0 flex-1 truncate">
            {selectedOption?.label ?? "Select..."}
          </span>
          <Select.Icon className="inline-flex shrink-0 items-center justify-center text-[var(--muted)]">
            <ChevronDown className="h-4 w-4" />
          </Select.Icon>
        </Select.Trigger>

        <Select.Portal>
          <Select.Positioner
            sideOffset={6}
            alignItemWithTrigger={false}
            className="z-[70]"
          >
            <Select.Popup className="sgd-dialog-popup max-h-72 w-[var(--anchor-width)] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--text)] shadow-xl outline-none">
              <Select.List className="space-y-0.5">
                {options.map((opt) => (
                  <Select.Item
                    key={opt.value}
                    value={opt.value}
                    disabled={opt.disabled}
                    className="flex min-h-[40px] cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[var(--text)] outline-none select-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[highlighted]:bg-[var(--surface-2)] data-[selected]:bg-[var(--accent-soft)] data-[selected]:font-semibold data-[selected]:text-[var(--accent-soft-text)]"
                  >
                    <Select.ItemText className="min-w-0 flex-1 break-words leading-snug">
                      {opt.label}
                    </Select.ItemText>
                    <Select.ItemIndicator className="inline-flex shrink-0 items-center text-[var(--accent)]">
                      <Check className="h-3.5 w-3.5" />
                    </Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}
