import { useEffect, useState } from "react";
import {
  BookmarkPlus,
  Check,
  Clock,
  Download,
  FileText,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Timer,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Course, ResourceItem } from "../../../shared/types";
import { useApp } from "../../context/AppContext";
import { cn } from "../../lib/format";
import { addDaysISO, localDateISO } from "../../lib/storage";
import { DialogShell } from "../ui/DialogShell";
import { InAppDocumentViewer } from "./InAppDocumentViewer";

interface ResourceViewerModalProps {
  resource: ResourceItem | null;
  course?: Course;
  onClose: () => void;
}

export function ResourceViewerModal({
  resource,
  course,
  onClose,
}: ResourceViewerModalProps) {
  const { addReviewItem, logStudySession } = useApp();

  const [examMinutes, setExamMinutes] = useState(45);
  const [secondsLeft, setSecondsLeft] = useState(45 * 60);
  const [running, setRunning] = useState(false);
  const [mobilePane, setMobilePane] = useState<"document" | "companion">(
    "document"
  );

  const [trickyNote, setTrickyNote] = useState("");
  const [addedToQueue, setAddedToQueue] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setExamMinutes(45);
    setSecondsLeft(45 * 60);
    setRunning(false);
    setMobilePane("document");
    setTrickyNote("");
    setAddedToQueue(false);
    setCopiedLink(false);
  }, [resource?.id]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          logStudySession(examMinutes, course?.id, "Past Paper Practice");
          toast.success(
            `Logged ${examMinutes} min past-paper practice! Streak updated.`
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, examMinutes, course?.id, logStudySession]);

  if (!resource) {
    return (
      <DialogShell
        open={false}
        onOpenChange={(next) => {
          if (!next) onClose();
        }}
        title="Document Viewer"
        variant="fullscreen"
        hideHeader
      >
        <div />
      </DialogShell>
    );
  }

  const isPastQuestion =
    resource.category === "past_exam" ||
    resource.category === "past_test" ||
    resource.category === "past_quiz";

  const downloadUrl = resource.downloadUrl || resource.previewUrl || "";

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  const handleSaveTricky = () => {
    if (!trickyNote.trim()) return;
    addReviewItem({
      resourceId: resource.id,
      courseId: resource.courseId,
      courseCode: course?.code || "Course",
      title: resource.title,
      note: trickyNote.trim(),
      difficulty: "hard",
      nextReviewISO: addDaysISO(localDateISO(), 1),
    });
    setTrickyNote("");
    setAddedToQueue(true);
    toast.success("Added to tomorrow's spaced-repetition review queue.");
    setTimeout(() => setAddedToQueue(false), 2500);
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/library/${resource.courseId}?item=${resource.id}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${course?.code || ""} — ${resource.title}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      toast.success("Direct study link copied.");
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error("Could not copy link automatically.");
    }
  };

  return (
    <DialogShell
      open={Boolean(resource)}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={resource.title}
      variant="fullscreen"
      hideHeader
    >
      {/* Top Action Bar */}
      <header className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 sm:px-4 sm:py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-[var(--accent)]">
            {course?.code || "Course"} · {resource.yearOrTerm || "Material"}
          </p>
          <h2 className="truncate text-sm font-bold text-[var(--text)] sm:text-base">
            {resource.title}
          </h2>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => void handleShare()}
            className="pressable inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] sm:px-3"
            aria-label="Share document link"
          >
            {copiedLink ? (
              <Check className="h-4 w-4 text-[var(--success-text)]" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {copiedLink ? "Copied" : "Share"}
            </span>
          </button>

          {downloadUrl && (
            <a
              href={downloadUrl}
              download={resource.fileName || `${resource.title}.pdf`}
              className="pressable inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-fg)] sm:px-3.5"
              aria-label={`Download ${resource.title}`}
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Download</span>
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            className="pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]"
            aria-label="Close document viewer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Mobile View Switcher so Document Viewport fills phone screen cleanly */}
      <div className="grid grid-cols-2 gap-1 border-b border-[var(--border)] bg-[var(--surface)] p-1.5 lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePane("document")}
          className={cn(
            "pressable inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold",
            mobilePane === "document"
              ? "bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
              : "text-[var(--muted)]"
          )}
        >
          <FileText className="h-3.5 w-3.5 shrink-0" />
          <span>Document</span>
        </button>

        <button
          type="button"
          onClick={() => setMobilePane("companion")}
          className={cn(
            "pressable inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold",
            mobilePane === "companion"
              ? "bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
              : "text-[var(--muted)]"
          )}
        >
          <Timer className="h-3.5 w-3.5 shrink-0" />
          <span>Timer & Notes</span>
          <span
            className={cn(
              "tabular-nums rounded-md px-1.5 py-0.5 text-[10px] font-bold",
              running
                ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                : "bg-[var(--surface-2)] text-[var(--muted)]"
            )}
          >
            {mm}:{ss}
          </span>
        </button>
      </div>

      {/* Main Content */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* In-App Native Document Viewport */}
        <div
          className={cn(
            "min-h-0 min-w-0 flex-1 overflow-hidden bg-[var(--surface-2)]",
            mobilePane === "companion" ? "hidden lg:block" : "flex flex-col"
          )}
        >
          <InAppDocumentViewer resource={resource} course={course} />
        </div>

        {/* Study & Exam Practice Companion Panel */}
        <aside
          className={cn(
            "w-full shrink-0 overflow-y-auto border-t border-[var(--border)] bg-[var(--surface)] p-4 pb-20 lg:block lg:w-80 lg:border-l lg:border-t-0 lg:pb-6",
            mobilePane === "document" ? "hidden" : "flex-1"
          )}
        >
          <div className="space-y-5">
            {/* Timed Practice Mode */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text)]">
                  <Clock className="h-4 w-4 text-[var(--accent)]" />
                  {isPastQuestion ? "Past-Paper Exam Timer" : "Reading Timer"}
                </span>
                <span className="tabular-nums text-lg font-bold text-[var(--text)]">
                  {mm}:{ss}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-4 gap-1.5">
                {[15, 30, 45, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setRunning(false);
                      setExamMinutes(m);
                      setSecondsLeft(m * 60);
                    }}
                    className={cn(
                      "pressable min-h-[40px] rounded-xl text-xs font-semibold",
                      examMinutes === m
                        ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                    )}
                  >
                    {m}m
                  </button>
                ))}
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="pressable inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-fg)]"
                >
                  {running ? (
                    <>
                      <Pause className="h-4 w-4" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" /> Start Practice
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setSecondsLeft(examMinutes * 60);
                  }}
                  className="pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)]"
                  aria-label="Reset timer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Spaced Repetition Quick Capture */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
              <p className="text-xs font-semibold text-[var(--text)]">
                Mark a Tricky Question / Concept
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Anything you struggle with goes straight into your Learn Review
                Queue for tomorrow.
              </p>
              <textarea
                rows={3}
                value={trickyNote}
                onChange={(e) => setTrickyNote(e.target.value)}
                placeholder="e.g., Q3b: Derive time complexity of merge sort..."
                className="mt-2.5 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              />
              <button
                type="button"
                onClick={handleSaveTricky}
                disabled={!trickyNote.trim()}
                className="pressable mt-2.5 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-text)]"
              >
                {addedToQueue ? (
                  <>
                    <Check className="h-4 w-4 text-[var(--success-text)]" />{" "}
                    Added to Review Queue
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-4 w-4 text-[var(--accent)]" />{" "}
                    Save for Review Tomorrow
                  </>
                )}
              </button>
            </div>

            {resource.description && (
              <div className="text-xs leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">
                <span className="font-semibold text-[var(--text)]">Notes: </span>
                {resource.description}
              </div>
            )}
          </div>
        </aside>
      </div>
    </DialogShell>
  );
}
