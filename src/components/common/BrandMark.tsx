import { BookOpenCheck } from "lucide-react";

interface BrandMarkProps {
  size?: "sm" | "md";
}

export function BrandMark({ size = "md" }: BrandMarkProps) {
  const dim = size === "sm" ? "h-8 w-8 rounded-lg" : "h-9 w-9 rounded-xl";
  const iconDim = size === "sm" ? "h-4 w-4" : "h-5 w-5";

  return (
    <span
      className={`${dim} inline-flex shrink-0 items-center justify-center bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs`}
      aria-hidden="true"
    >
      <BookOpenCheck className={iconDim} strokeWidth={2} />
    </span>
  );
}
