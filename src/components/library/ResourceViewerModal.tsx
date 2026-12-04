import { useEffect, useState } from "react";
import {
  BookmarkPlus,
  Check,
  Clock,
  Download,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  Share2,
  X,
} from "lucide-react";
import type { Course, ResourceItem } from "../../../shared/types";
import { useApp } from "../../context/AppContext";
import { addDaysISO, localDateISO } from "../../lib/storage";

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

  const [trickyNote, setTrickyNote] = useState("");
  const [addedToQueue, setAddedToQueue] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setExamMinutes(45);
    setSecondsLeft(45 * 60);
    setRunning(false);
    setTrickyNote("");
    setAddedToQueue(false);
  }, [resource?.id]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          logStudySession(examMinutes, course?.id, "Past Paper Practice");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, examMinutes, course?.id, logStudySession]);

  if (!resource) return null;

  const isPastQuestion =
    resource.category === "past_exam" ||
    resource.category === "past_test" ||
    resource.category === "past_quiz";

  const previewUrl = resource.previewUrl || resource.driveUrl || "";
  const downloadUrl = resource.downloadUrl || previewUrl;
  const isImage =
    resource.mimeType?.startsWith("image/") ||
    /\.(png|jpe?g|webp)$/i.test(resource.fileName || previewUrl);
  const isOfficeDoc =
    /\.(pptx?|docx?)$/i.test(resource.fileName || "") &&
    resource.source === "blob_upload";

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
    await navigator.clipboard.writeText(shareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[var(--bg)]"
      role="dialog"
      aria-modal="true"
      aria-label={resource.title}
    >
      {/* Top Action Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-[var(--accent)]">
            {course?.code || "Course"} · {resource.yearOrTerm || "Material"}
          </p>
          <h2 className="truncate text-base font-bold text-[var(--text)]">
            {resource.title}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleShare()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-semibold text-[var(--text)]"
          >
            {copiedLink ? (
              <Check className="h-4 w-4 text-emerald-600" />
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
              target="_blank"
              rel="noreferrer"
              download={resource.fileName || undefined}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-fg)]"
            >
              <Download className="h-4 w-4" />
              <span>Download</span>
            </a>
          )}

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
            aria-label="Close document viewer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Document Viewport */}
        <div className="min-h-[45vh] flex-1 bg-[var(--surface-2)]">
          {!previewUrl ? (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center">
              <p className="max-w-md text-sm font-semibold text-[var(--text)]">
                This starter sample item has no attached file yet.
              </p>
              <p className="mt-2 max-w-md text-xs text-[var(--muted)]">
                Open Admin Desk from the Menu to attach a Google Drive link or upload a PDF/PPT directly.
              </p>
            </div>
          ) : isImage ? (
            <div className="flex h-full items-center justify-center overflow-auto p-4">
              <img
                src={previewUrl}
                alt={resource.title}
                className="max-h-full max-w-full rounded-xl border border-[var(--border)] object-contain"
              />
            </div>
          ) : isOfficeDoc ? (
            <div className="flex h-full flex-col items-center justify-center p-8 text-center">
              <p className="max-w-md text-sm font-semibold text-[var(--text)]">
                {resource.fileName} is ready to download
              </p>
              <p className="mt-1.5 max-w-md text-xs text-[var(--muted)]">
                PowerPoint & Word files download straight to your phone. (Tip: host slides on Google Drive / Slides for instant inline slide preview.)
              </p>
              <a
                href={downloadUrl}
                download={resource.fileName}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
              >
                <Download className="h-4 w-4" />
                Download {resource.fileName}
              </a>
            </div>
          ) : (
            <div className="relative h-full w-full">
              <iframe
                src={previewUrl}
                title={resource.title}
                className="h-full w-full border-0"
                allow="autoplay"
              />
              {resource.driveUrl && (
                <a
                  href={resource.driveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] shadow-md"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open in Google Drive
                </a>
              )}
            </div>
          )}
        </div>

        {/* Study & Exam Practice Companion Panel */}
        <aside className="w-full shrink-0 overflow-y-auto border-t border-[var(--border)] bg-[var(--surface)] p-4 lg:w-80 lg:border-l lg:border-t-0">
          <div className="space-y-5">
            {/* Timed Practice Mode */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text)]">
                  <Clock className="h-4 w-4 text-[var(--accent)]" />
                  {isPastQuestion ? "Past-Paper Exam Timer" : "Reading Timer"}
                </span>
                <span className="tabular-nums text-lg font-bold text-[var(--text)]">
                  {mm}:{ss}
                </span>
              </div>

              <div className="mt-3 flex gap-1.5">
                {[15, 30, 45, 60].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setRunning(false);
                      setExamMinutes(m);
                      setSecondsLeft(m * 60);
                    }}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
                      examMinutes === m
                        ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-fg)]"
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
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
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
                Anything you struggle with goes straight into your Learn Review Queue for tomorrow.
              </p>
              <textarea
                rows={3}
                value={trickyNote}
                onChange={(e) => setTrickyNote(e.target.value)}
                placeholder="e.g., Q3b: Derive time complexity of merge sort..."
                className="mt-2.5 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs text-[var(--text)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleSaveTricky}
                disabled={!trickyNote.trim()}
                className="mt-2.5 inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] disabled:opacity-50"
              >
                {addedToQueue ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" /> Added to Review Queue
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="h-4 w-4 text-[var(--accent)]" /> Save for Review Tomorrow
                  </>
                )}
              </button>
            </div>

            {resource.description && (
              <div className="text-xs leading-relaxed text-[var(--muted)]">
                <span className="font-semibold text-[var(--text)]">Notes: </span>
                {resource.description}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
