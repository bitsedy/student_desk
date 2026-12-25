import { ArrowRight, Building2, MapPin, UploadCloud } from "lucide-react";
import type { UmatCampus } from "../../../shared/types";
import { UMAT_CAMPUSES } from "../../../shared/umatPrograms";
import { cn } from "../../lib/format";

export function CampusSelector({
  value,
  onChange,
  compact = false,
}: {
  value: UmatCampus;
  onChange: (campus: UmatCampus) => void;
  compact?: boolean;
}) {
  const campuses = [UMAT_CAMPUSES.essikado, UMAT_CAMPUSES.main];

  return (
    <div
      role="radiogroup"
      aria-label="Select UMaT Campus"
      className={cn(
        "grid grid-cols-1 gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-1.5 sm:grid-cols-2",
        compact ? "max-w-xl" : "w-full"
      )}
    >
      {campuses.map((campus) => {
        const active = value === campus.id;
        return (
          <button
            key={campus.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(campus.id)}
            className={cn(
              "pressable flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-xl px-3.5 py-2 text-left transition-colors",
              active
                ? "border border-[var(--border)] bg-[var(--surface)] shadow-xs"
                : "border border-transparent text-[var(--muted)] hover:bg-[var(--surface)]/60 hover:text-[var(--text)]"
            )}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-2 w-2 shrink-0 rounded-full",
                    campus.available
                      ? active
                        ? "bg-emerald-500 ring-4 ring-emerald-500/15"
                        : "bg-emerald-500/70"
                      : active
                      ? "bg-[var(--highlight)] ring-4 ring-[var(--highlight-soft)]"
                      : "bg-[var(--muted)]/50"
                  )}
                />
                <span
                  className={cn(
                    "truncate text-xs font-bold sm:text-[13px]",
                    active ? "text-[var(--text)]" : "text-[var(--text)]/80"
                  )}
                >
                  {campus.name}
                </span>
              </div>
              <p className="mt-0.5 truncate pl-4 text-[11px] text-[var(--muted)]">
                {campus.available
                  ? `${campus.location} · Active`
                  : `${campus.location} · Not yet available`}
              </p>
            </div>

            {campus.available ? (
              <span
                className={cn(
                  "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
                    : "bg-[var(--surface)] text-[var(--muted)]"
                )}
              >
                Live
              </span>
            ) : (
              <span className="shrink-0 rounded-full bg-[var(--highlight-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--highlight)]">
                Soon
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function MainCampusUnavailableCard({
  onSwitchToEssikado,
  onContribute,
}: {
  onSwitchToEssikado: () => void;
  onContribute?: () => void;
}) {
  return (
    <section
      aria-label="Main Campus Availability"
      className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-7"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--highlight-soft)] text-[var(--highlight)]">
          <Building2 className="h-6 w-6" />
        </span>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--highlight-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--highlight)]">
              <MapPin className="h-3 w-3" />
              Not yet available
            </span>
          </div>

          <h2 className="text-lg font-extrabold text-[var(--text)] sm:text-xl">
            UMaT Main Campus (Tarkwa) is not yet available
          </h2>

          <p className="max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
            All courses, past exams, quizzes, handouts, and Watch Out materials
            currently served on this desk are exclusively for the{" "}
            <strong className="font-semibold text-[var(--text)]">
              Essikado Campus (SRID)
            </strong>{" "}
            in Sekondi-Takoradi. Switch back to Essikado Campus to browse active
            materials, or help us expand by contributing Tarkwa past papers.
          </p>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <button
              type="button"
              onClick={onSwitchToEssikado}
              className="pressable inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
            >
              Switch to Essikado Campus
              <ArrowRight className="h-4 w-4 shrink-0" />
            </button>

            {onContribute && (
              <button
                type="button"
                onClick={onContribute}
                className="pressable inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] hover:border-[var(--accent)]"
              >
                <UploadCloud className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                Contribute Main Campus Papers
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
