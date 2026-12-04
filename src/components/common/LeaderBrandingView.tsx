import { Award, UserRound, X } from "lucide-react";
import type { LeaderBranding } from "../../../shared/types";

export function LeaderInitiativePill({
  branding,
  onClick,
  compact = false,
}: {
  branding: LeaderBranding;
  onClick: () => void;
  compact?: boolean;
}) {
  if (!branding.enabled || !branding.leaderName) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-[36px] max-w-[220px] items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-left transition-transform active:scale-[0.98] hover:border-[var(--accent)]"
      title={`${branding.attributionLabel} ${branding.leaderName}`}
    >
      {branding.portraitUrl ? (
        <img
          src={branding.portraitUrl}
          alt={branding.leaderName}
          className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-[var(--border)]"
        />
      ) : (
        <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
          <UserRound className="h-3.5 w-3.5" />
        </span>
      )}
      <span className="min-w-0 truncate text-xs font-medium text-[var(--text)]">
        {compact ? branding.leaderName : `${branding.attributionLabel} ${branding.leaderName}`}
      </span>
      {branding.emblemUrl && (
        <img
          src={branding.emblemUrl}
          alt=""
          className="h-4 w-4 shrink-0 rounded-xs object-contain"
        />
      )}
    </button>
  );
}

export function LeaderAttributionCard({
  branding,
  onOpenModal,
}: {
  branding: LeaderBranding;
  onOpenModal: () => void;
}) {
  if (!branding.enabled || !branding.leaderName) return null;

  return (
    <section
      aria-label="Initiative Attribution"
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3.5">
          {branding.portraitUrl ? (
            <img
              src={branding.portraitUrl}
              alt={branding.leaderName}
              className="h-14 w-14 shrink-0 rounded-2xl border border-[var(--border)] object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
              <UserRound className="h-7 w-7" />
            </div>
          )}

          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--muted)]">
              {branding.attributionLabel}
            </p>
            <h3 className="truncate text-base font-bold text-[var(--text)]">
              {branding.leaderName}
            </h3>
            {branding.leaderRole && (
              <p className="truncate text-xs text-[var(--muted)]">
                {branding.leaderRole}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          {branding.emblemUrl ? (
            <img
              src={branding.emblemUrl}
              alt={`${branding.leaderName} emblem`}
              className="h-11 w-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] object-contain p-1"
            />
          ) : (
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-2)] text-[var(--muted)]">
              <Award className="h-5 w-5" />
            </span>
          )}
          <button
            type="button"
            onClick={onOpenModal}
            className="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] transition-transform active:scale-[0.98] hover:border-[var(--accent)]"
          >
            About Initiative
          </button>
        </div>
      </div>

      {branding.showNote && branding.shortNote && (
        <p className="mt-3 border-t border-[var(--border)] pt-3 text-xs leading-relaxed text-[var(--muted)]">
          {branding.shortNote}
        </p>
      )}
    </section>
  );
}

export function InitiativeModal({
  open,
  onClose,
  branding,
}: {
  open: boolean;
  onClose: () => void;
  branding: LeaderBranding;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="About This Student Initiative"
    >
      <div className="w-full max-w-md rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {branding.emblemUrl ? (
              <img
                src={branding.emblemUrl}
                alt="Patron Emblem"
                className="h-10 w-10 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] object-contain p-1"
              />
            ) : (
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
                <Award className="h-5 w-5" />
              </span>
            )}
            <div>
              <p className="text-xs font-medium text-[var(--muted)]">
                {branding.attributionLabel}
              </p>
              <h2 className="text-lg font-bold text-[var(--text)]">
                {branding.leaderName}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-5 text-center">
          {branding.portraitUrl ? (
            <img
              src={branding.portraitUrl}
              alt={branding.leaderName}
              className="h-28 w-28 rounded-2xl border border-[var(--border)] object-cover shadow-xs"
            />
          ) : (
            <div className="flex h-24 w-24 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
              <UserRound className="h-12 w-12" />
            </div>
          )}
          <p className="mt-3 text-base font-bold text-[var(--text)]">
            {branding.leaderName}
          </p>
          {branding.leaderRole && (
            <p className="mt-0.5 text-sm text-[var(--muted)]">
              {branding.leaderRole}
            </p>
          )}
        </div>

        {branding.showNote && branding.shortNote && (
          <p className="mt-4 rounded-xl bg-[var(--surface-2)] p-3.5 text-sm leading-relaxed text-[var(--text)]">
            {branding.shortNote}
          </p>
        )}

        <p className="mt-4 text-xs leading-relaxed text-[var(--muted)]">
          {branding.appName} provides open, login-free access to course past
          questions, handouts, slide decks, and structured study habits for
          students.
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 min-h-[44px] w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-transform active:scale-[0.98]"
        >
          Back to Studying
        </button>
      </div>
    </div>
  );
}
