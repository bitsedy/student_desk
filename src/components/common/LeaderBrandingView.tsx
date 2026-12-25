import { useEffect, useState } from "react";
import { Award, UserRound } from "lucide-react";
import type { LeaderBranding } from "../../../shared/types";
import { DialogShell } from "../ui/DialogShell";
import { cn } from "../../lib/format";

export function PortraitAvatar({
  src,
  alt,
  className,
  fallbackIconClass = "h-4 w-4",
}: {
  src?: string;
  alt: string;
  className: string;
  fallbackIconClass?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center bg-[var(--accent-soft)] text-[var(--accent-soft-text)]",
          className
        )}
      >
        <UserRound className={fallbackIconClass} />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={cn("shrink-0 object-cover object-top", className)}
    />
  );
}

function EmblemImage({
  src,
  alt,
  className,
  fallbackIconClass = "h-4 w-4",
}: {
  src?: string;
  alt: string;
  className: string;
  fallbackIconClass?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center bg-[var(--surface-2)] text-[var(--accent)]",
          className
        )}
      >
        <Award className={fallbackIconClass} />
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={cn("shrink-0 object-contain", className)}
    />
  );
}

/**
 * Compact 44x44px touch-target button for mobile top header so brand title never gets squeezed or overlapped.
 */
export function LeaderAvatarButton({
  branding,
  onClick,
}: {
  branding: LeaderBranding;
  onClick: () => void;
}) {
  if (!branding.enabled || !branding.leaderName) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      className="pressable relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl hover:bg-[var(--surface-2)]"
      aria-label={`${branding.attributionLabel} ${branding.leaderName}`}
      title={`${branding.attributionLabel} ${branding.leaderName}`}
    >
      <PortraitAvatar
        src={branding.portraitUrl}
        alt={branding.leaderName}
        className="h-8 w-8 rounded-full ring-1 ring-[var(--border)]"
      />
      {branding.emblemUrl && (
        <EmblemImage
          src={branding.emblemUrl}
          alt=""
          className="absolute right-1 bottom-1 h-4 w-4 rounded-full bg-[var(--surface)] ring-1 ring-[var(--border)]"
          fallbackIconClass="h-2.5 w-2.5"
        />
      )}
    </button>
  );
}

export function LeaderInitiativePill({
  branding,
  onClick,
  compact = false,
  layout = "inline",
}: {
  branding: LeaderBranding;
  onClick: () => void;
  compact?: boolean;
  layout?: "inline" | "sidebar";
}) {
  if (!branding.enabled || !branding.leaderName) return null;

  if (layout === "sidebar") {
    return (
      <button
        type="button"
        onClick={onClick}
        className="pressable flex min-h-[48px] w-full items-center gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-left hover:border-[var(--accent)]"
        title={`${branding.attributionLabel} ${branding.leaderName}`}
      >
        <PortraitAvatar
          src={branding.portraitUrl}
          alt={branding.leaderName}
          className="h-8 w-8 rounded-full ring-1 ring-[var(--border)]"
        />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-medium leading-tight text-[var(--muted)]">
            {branding.attributionLabel}
          </p>
          <p className="mt-0.5 break-words text-xs font-bold leading-snug text-[var(--text)]">
            {branding.leaderName}
          </p>
        </div>
        {branding.emblemUrl && (
          <EmblemImage
            src={branding.emblemUrl}
            alt=""
            className="h-5 w-5 rounded-full"
            fallbackIconClass="h-3.5 w-3.5"
          />
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="pressable inline-flex min-h-[40px] max-w-[260px] items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-left hover:border-[var(--accent)]"
      title={`${branding.attributionLabel} ${branding.leaderName}`}
    >
      <PortraitAvatar
        src={branding.portraitUrl}
        alt={branding.leaderName}
        className="h-6 w-6 rounded-full ring-1 ring-[var(--border)]"
        fallbackIconClass="h-3.5 w-3.5"
      />
      <span className="min-w-0 truncate text-xs font-medium text-[var(--text)]">
        {compact
          ? branding.leaderName
          : `${branding.attributionLabel} ${branding.leaderName}`}
      </span>
      {branding.emblemUrl && (
        <EmblemImage
          src={branding.emblemUrl}
          alt=""
          className="h-4 w-4 rounded-xs"
          fallbackIconClass="h-3 w-3"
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
      <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <PortraitAvatar
            src={branding.portraitUrl}
            alt={branding.leaderName}
            className="h-14 w-14 rounded-2xl border border-[var(--border)]"
            fallbackIconClass="h-7 w-7"
          />

          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-[var(--muted)]">
              {branding.attributionLabel}
            </p>
            <h3 className="break-words text-base font-bold text-[var(--text)]">
              {branding.leaderName}
            </h3>
            {branding.leaderRole && (
              <p className="break-words text-xs text-[var(--muted)]">
                {branding.leaderRole}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2.5 border-t border-[var(--border)] pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
          <EmblemImage
            src={branding.emblemUrl}
            alt={`${branding.leaderName} emblem`}
            className="h-11 w-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1"
            fallbackIconClass="h-5 w-5"
          />
          <button
            type="button"
            onClick={onOpenModal}
            className="pressable min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
          >
            About Initiative
          </button>
        </div>
      </div>

      {branding.showNote && branding.shortNote && (
        <p className="mt-3 border-t border-[var(--border)] pt-3 text-xs leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">
          {branding.shortNote}
        </p>
      )}
    </section>
  );
}

export function LeaderMiniStrip({
  branding,
  onOpenModal,
}: {
  branding: LeaderBranding;
  onOpenModal: () => void;
}) {
  if (!branding.enabled || !branding.leaderName) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <PortraitAvatar
          src={branding.portraitUrl}
          alt={branding.leaderName}
          className="h-8 w-8 rounded-full object-cover object-top ring-1 ring-[var(--border)]"
          fallbackIconClass="h-4 w-4"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-[var(--text)]">
            {branding.attributionLabel} {branding.leaderName}
          </p>
          <p className="truncate text-[11px] text-[var(--muted)]">
            Essikado Academic Support
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenModal}
        className="pressable inline-flex min-h-[36px] shrink-0 items-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
      >
        About
      </button>
    </div>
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
  return (
    <DialogShell
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={branding.leaderName}
      description={branding.attributionLabel}
      maxWidthClassName="max-w-md"
      headerLeading={
        <EmblemImage
          src={branding.emblemUrl}
          alt="Patron Emblem"
          className="h-10 w-10 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1"
          fallbackIconClass="h-5 w-5"
        />
      }
    >
      <div className="mt-5 flex flex-col items-center rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-5 text-center">
        <PortraitAvatar
          src={branding.portraitUrl}
          alt={branding.leaderName}
          className="h-28 w-28 rounded-2xl border border-[var(--border)] shadow-xs"
          fallbackIconClass="h-12 w-12"
        />
        <p className="mt-3 text-base font-bold text-[var(--text)] [overflow-wrap:anywhere]">
          {branding.leaderName}
        </p>
        {branding.leaderRole && (
          <p className="mt-0.5 text-sm text-[var(--muted)] [overflow-wrap:anywhere]">
            {branding.leaderRole}
          </p>
        )}
      </div>

      {branding.showNote && branding.shortNote && (
        <p className="mt-4 rounded-xl bg-[var(--surface-2)] p-3.5 text-sm leading-relaxed text-[var(--text)] [overflow-wrap:anywhere]">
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
        className="pressable mt-5 min-h-[44px] w-full rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
      >
        Back to Studying
      </button>
    </DialogShell>
  );
}
