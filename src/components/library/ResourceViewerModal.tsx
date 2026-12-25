import { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Download,
  FileText,
  Share2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Course, ResourceItem } from "../../../shared/types";
import { useApp } from "../../context/AppContext";
import { cn } from "../../lib/format";
import {
  sanitizeDownloadFileName,
  sanitizeResourceTitleForCourse,
} from "../../lib/courseSanitize";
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
  const { openContributeModal } = useApp();

  const [activeSection, setActiveSection] = useState<"document" | "answers">(
    "document"
  );
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setActiveSection("document");
    setCopiedLink(false);
  }, [resource?.id]);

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

  const cleanTitle = sanitizeResourceTitleForCourse(resource.title, course);
  const hasAnswers = Boolean(resource.answerPreviewUrl || resource.answerText);

  const questionDownloadUrl = resource.downloadUrl || resource.previewUrl || "";
  const answerDownloadUrl =
    resource.answerDownloadUrl || resource.answerPreviewUrl || "";

  const isAnswerDownload =
    activeSection === "answers" && Boolean(answerDownloadUrl);
  const headerDownloadUrl = isAnswerDownload
    ? answerDownloadUrl
    : questionDownloadUrl;
  const headerDownloadFileName = isAnswerDownload
    ? sanitizeDownloadFileName(
        `${cleanTitle} - Answers`,
        course,
        resource.answerFileName
      )
    : sanitizeDownloadFileName(resource.title, course, resource.fileName);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/library/${resource.courseId}?item=${resource.id}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${course?.code || ""} — ${cleanTitle}`,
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
      title={cleanTitle}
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
            {cleanTitle}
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

          {headerDownloadUrl && (
            <a
              href={headerDownloadUrl}
              download={headerDownloadFileName}
              className="pressable inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 text-xs font-semibold text-[var(--accent-fg)] sm:px-3.5"
              aria-label={`Download ${
                isAnswerDownload ? `${cleanTitle} Answers` : cleanTitle
              }`}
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

      {/* 2-Section Switcher visible on BOTH mobile and desktop */}
      <div className="grid grid-cols-2 gap-1.5 border-b border-[var(--border)] bg-[var(--surface)] p-2">
        <button
          type="button"
          onClick={() => setActiveSection("document")}
          className={cn(
            "pressable inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold sm:text-sm",
            activeSection === "document"
              ? "bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
              : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
          )}
        >
          <FileText className="h-4 w-4 shrink-0" />
          <span className="truncate">Document (Questions)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection("answers")}
          className={cn(
            "pressable inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold sm:text-sm",
            activeSection === "answers"
              ? "bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
              : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
          )}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>Answers</span>
          {hasAnswers && (
            <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent-fg)]">
              Available
            </span>
          )}
        </button>
      </div>

      {/* Main Content — Full Viewport */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[var(--surface-2)]">
        {activeSection === "document" ? (
          <InAppDocumentViewer resource={resource} course={course} />
        ) : resource.answerPreviewUrl ? (
          <InAppDocumentViewer
            resource={{
              ...resource,
              id: `${resource.id}-answer`,
              title: `${cleanTitle} — Answers`,
              previewUrl: resource.answerPreviewUrl,
              downloadUrl:
                resource.answerDownloadUrl || resource.answerPreviewUrl,
              fileName:
                resource.answerFileName || `${cleanTitle} - Answers.pdf`,
              mimeType: resource.answerMimeType || "application/pdf",
            }}
            course={course}
          />
        ) : resource.answerText ? (
          <div className="h-full overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto max-w-3xl whitespace-pre-wrap rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-sm leading-relaxed text-[var(--text)] [overflow-wrap:anywhere] sm:p-6">
              {resource.answerText}
            </div>
          </div>
        ) : (
          <div className="flex h-full min-h-[320px] flex-col items-center justify-center p-6 text-center">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface)] text-[var(--muted)] border border-[var(--border)]">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <p className="mt-3 max-w-md text-sm font-bold text-[var(--text)] sm:text-base">
              Answers for this paper have not been uploaded yet.
            </p>
            <p className="mt-1 max-w-md text-xs text-[var(--muted)]">
              If you have worked solutions or a marking scheme for{" "}
              {course?.code || "this course"}, contribute them for admin review.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  openContributeModal({
                    program: course?.programs?.[0] || "GEN",
                    level: course?.level || "Level 100",
                    semester: course?.semester || "First Semester",
                    courseId: course?.id,
                    courseCode: course?.code,
                    courseTitle: course?.title,
                    category: resource.category,
                    yearOrTerm: resource.yearOrTerm,
                  })
                }
                className="pressable inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
              >
                <UploadCloud className="h-4 w-4" />
                Contribute Answers
              </button>
              <button
                type="button"
                onClick={() => setActiveSection("document")}
                className="pressable inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
              >
                <FileText className="h-4 w-4" />
                Back to Document (Questions)
              </button>
            </div>
          </div>
        )}
      </div>
    </DialogShell>
  );
}
