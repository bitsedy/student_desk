import { Clock, UploadCloud } from "lucide-react";
import type { ResourceCategory } from "../../../shared/types";
import { useApp } from "../../context/AppContext";

interface AvailableSoonCardProps {
  title?: string;
  scopeLabel: string;
  description?: string;
  preset?: {
    program?: string;
    level?: string;
    semester?: string;
    courseId?: string;
    courseCode?: string;
    courseTitle?: string;
    category?: ResourceCategory;
    yearOrTerm?: string;
  };
}

export function AvailableSoonCard({
  title = "Will be available soon",
  scopeLabel,
  description = "No past papers or tests have been uploaded for this selection yet.",
  preset,
}: AvailableSoonCardProps) {
  const { openContributeModal } = useApp();

  return (
    <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-6 text-center">
      <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--highlight-soft)] text-[var(--highlight)]">
        <Clock className="h-5 w-5" />
      </span>

      <div className="mt-3 flex justify-center">
        <span className="rounded-full bg-[var(--highlight-soft)] px-3 py-0.5 text-[11px] font-bold text-[var(--highlight)]">
          Will be available soon
        </span>
      </div>

      <h3 className="mt-2 text-base font-bold text-[var(--text)] [overflow-wrap:anywhere]">
        {title}
      </h3>
      <p className="mt-1 text-xs font-semibold text-[var(--accent)] [overflow-wrap:anywhere]">
        {scopeLabel}
      </p>
      <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--muted)]">
        {description}
      </p>

      <div className="mt-4 flex justify-center">
        <button
          type="button"
          onClick={() => openContributeModal(preset)}
          className="pressable inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)]"
        >
          <UploadCloud className="h-4 w-4 shrink-0" />
          Have this? Contribute for Admin Review
        </button>
      </div>
    </div>
  );
}
