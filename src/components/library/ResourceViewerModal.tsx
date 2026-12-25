import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Share2,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Course, ResourceItem } from "../../../shared/types";
import { useApp } from "../../context/AppContext";
import { cn } from "../../lib/format";
import { trackEvent } from "../../lib/analytics";
import {
  sanitizeDownloadFileName,
  sanitizeResourceTitleForCourse,
} from "../../lib/courseSanitize";
import { LogoLoader } from "../common/BrandMark";
import { DialogShell } from "../ui/DialogShell";
import { InAppDocumentViewer } from "./InAppDocumentViewer";

interface ResourceViewerModalProps {
  resource: ResourceItem | null;
  course?: Course;
  onClose: () => void;
}

interface AiAnswerState {
  checked: boolean;
  loading: boolean;
  generating: boolean;
  configured: boolean | null;
  answers: string | null;
  generatedAt: string | null;
  error: string | null;
}

const INITIAL_AI_STATE: AiAnswerState = {
  checked: false,
  loading: false,
  generating: false,
  configured: null,
  answers: null,
  generatedAt: null,
  error: null,
};

function detectKindFromResource(resource: ResourceItem): string {
  const m = (resource.previewUrl || "").match(/[?&]kind=([a-z]+)/i);
  if (m) return m[1].toLowerCase();
  const fn = (resource.fileName || "").toLowerCase();
  if (/\.(docx?|rtf)$/.test(fn)) return "doc";
  if (/\.(pptx?|odp)$/.test(fn)) return "slides";
  if (/\.(xlsx?|csv)$/.test(fn)) return "sheet";
  if (/\.(txt|md)$/.test(fn)) return "text";
  return "pdf";
}

function renderInlineBold(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[var(--text)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function FormattedAnswers({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  return (
    <div className="space-y-2 text-sm leading-relaxed text-[var(--text)] [overflow-wrap:anywhere]">
      {lines.map((raw, i) => {
        const line = raw.trimEnd();
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={i} className="h-1.5" />;
        }
        if (/^###\s+/.test(trimmed)) {
          return (
            <h4
              key={i}
              className="mt-4 text-sm font-bold text-[var(--accent)]"
            >
              {renderInlineBold(trimmed.replace(/^###\s+/, ""))}
            </h4>
          );
        }
        if (/^##\s+/.test(trimmed)) {
          return (
            <h3
              key={i}
              className="mt-5 border-b border-[var(--border)] pb-1 text-base font-extrabold text-[var(--text)]"
            >
              {renderInlineBold(trimmed.replace(/^##\s+/, ""))}
            </h3>
          );
        }
        if (/^#\s+/.test(trimmed)) {
          return (
            <h2
              key={i}
              className="mt-5 text-lg font-extrabold text-[var(--text)]"
            >
              {renderInlineBold(trimmed.replace(/^#\s+/, ""))}
            </h2>
          );
        }
        if (/^[-*]\s+/.test(trimmed)) {
          return (
            <div key={i} className="flex gap-2 pl-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
              <p className="min-w-0 flex-1">
                {renderInlineBold(trimmed.replace(/^[-*]\s+/, ""))}
              </p>
            </div>
          );
        }
        return (
          <p key={i} className="whitespace-pre-wrap">
            {renderInlineBold(line)}
          </p>
        );
      })}
    </div>
  );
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
  const [aiState, setAiState] = useState<AiAnswerState>(INITIAL_AI_STATE);

  useEffect(() => {
    setActiveSection("document");
    setCopiedLink(false);
    setAiState(INITIAL_AI_STATE);
    if (resource) {
      trackEvent({
        type: resource.category === "watch_out" ? "watch_out_open" : "doc_view",
        courseId: course?.id || resource.courseId,
        courseCode: course?.code,
        resourceId: resource.id,
        resourceTitle: sanitizeResourceTitleForCourse(resource.title, course),
        campus: course?.campus || "essikado",
      });
    }
  }, [resource?.id]);

  // Track Answers tab open & query cached AI worked solutions
  useEffect(() => {
    if (resource && activeSection === "answers") {
      trackEvent({
        type: "answers_view",
        courseId: course?.id || resource.courseId,
        courseCode: course?.code,
        resourceId: resource.id,
        resourceTitle: sanitizeResourceTitleForCourse(resource.title, course),
        campus: course?.campus || "essikado",
      });
    }
    if (
      !resource ||
      activeSection !== "answers" ||
      resource.answerPreviewUrl ||
      resource.answerText ||
      aiState.checked ||
      aiState.loading
    ) {
      return;
    }

    const controller = new AbortController();
    setAiState((prev) => ({ ...prev, loading: true, error: null }));

    fetch(`/api/answers?resourceId=${encodeURIComponent(resource.id)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error("Could not check worked solutions status.");
        }
        return (await res.json()) as {
          found?: boolean;
          configured?: boolean;
          answers?: string;
          generatedAt?: string;
        };
      })
      .then((data) => {
        if (controller.signal.aborted) return;
        setAiState({
          checked: true,
          loading: false,
          generating: false,
          configured:
            typeof data.configured === "boolean" ? data.configured : null,
          answers: data.found && data.answers ? data.answers : null,
          generatedAt: data.generatedAt || null,
          error: null,
        });
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setAiState({
          checked: true,
          loading: false,
          generating: false,
          configured: null,
          answers: null,
          generatedAt: null,
          error: null,
        });
      });

    return () => controller.abort();
  }, [activeSection, aiState.checked, aiState.loading, resource]);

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
  const hasAdminAnswers = Boolean(
    resource.answerPreviewUrl || resource.answerText
  );
  const hasAnyAnswers = hasAdminAnswers || Boolean(aiState.answers);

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

  const handleGenerateSolutions = async () => {
    setAiState((prev) => ({ ...prev, generating: true, error: null }));
    try {
      const res = await fetch("/api/answers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resourceId: resource.id,
          courseCode: course?.code,
          courseTitle: course?.title,
          title: cleanTitle,
          driveFileId: resource.driveFileId,
          kind: detectKindFromResource(resource),
          blobKey: resource.blobKey,
        }),
      });
      const data = (await res.json()) as {
        found?: boolean;
        configured?: boolean;
        answers?: string;
        generatedAt?: string;
        error?: string;
      };

      if (!res.ok || !data.answers) {
        setAiState((prev) => ({
          ...prev,
          checked: true,
          generating: false,
          configured:
            typeof data.configured === "boolean"
              ? data.configured
              : prev.configured,
          error:
            data.error || "Could not generate worked solutions for this paper.",
        }));
        if (res.status !== 503) {
          toast.error(data.error || "Could not generate worked solutions.");
        }
        return;
      }

      setAiState({
        checked: true,
        loading: false,
        generating: false,
        configured: true,
        answers: data.answers,
        generatedAt: data.generatedAt || new Date().toISOString(),
        error: null,
      });
      toast.success("Worked solutions ready and saved for everyone.");
    } catch {
      setAiState((prev) => ({
        ...prev,
        generating: false,
        error: "Network error while generating worked solutions.",
      }));
    }
  };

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
              onClick={() =>
                trackEvent({
                  type: "doc_download",
                  courseId: course?.id || resource.courseId,
                  courseCode: course?.code,
                  resourceId: resource.id,
                  resourceTitle: cleanTitle,
                  campus: course?.campus || "essikado",
                })
              }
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
          {hasAnyAnswers && (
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
              driveFileId: resource.answerDriveFileId,
              fileName:
                resource.answerFileName || `${cleanTitle} - Answers.pdf`,
              mimeType: resource.answerMimeType || "application/pdf",
            }}
            course={course}
          />
        ) : resource.answerText ? (
          <div className="h-full overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto max-w-3xl space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--success-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--success-text)]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Verified Answers
                </span>
              </div>
              <FormattedAnswers text={resource.answerText} />
            </div>
          </div>
        ) : aiState.loading || aiState.generating ? (
          <div className="flex h-full min-h-[320px] flex-col items-center justify-center p-8 text-center">
            <LogoLoader
              size="lg"
              label={
                aiState.generating
                  ? "Solving paper questions..."
                  : "Checking for worked solutions..."
              }
            />
            {aiState.generating && (
              <p className="mt-3 max-w-sm text-xs text-[var(--muted)]">
                Reading the exam paper and writing step-by-step solutions inside
                AskOliver. Once saved, all students get them instantly.
              </p>
            )}
          </div>
        ) : aiState.answers ? (
          <div className="h-full overflow-y-auto p-4 sm:p-6">
            <div className="mx-auto max-w-3xl space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[11px] font-bold text-[var(--accent-soft-text)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Worked Solutions
                </span>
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
                  className="text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  Upload Official Marking Scheme
                </button>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-[var(--border)] bg-[var(--highlight-soft)]/50 p-3 text-xs text-[var(--muted)]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--highlight)]" />
                <span>
                  Generated automatically from this paper to help you study
                  inside AskOliver. Always verify final derivations and steps
                  against your lecturer&apos;s notes.
                </span>
              </div>

              <FormattedAnswers text={aiState.answers} />
            </div>
          </div>
        ) : (
          <div className="flex h-full min-h-[320px] flex-col items-center justify-center p-6 text-center">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--accent)]">
              <Sparkles className="h-6 w-6" />
            </span>

            {aiState.configured === false ? (
              <>
                <p className="mt-3 max-w-md text-sm font-bold text-[var(--text)] sm:text-base">
                  Instant Worked Solutions Ready to Activate
                </p>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[var(--muted)]">
                  No marking scheme has been uploaded for{" "}
                  <strong className="text-[var(--text)]">
                    {course?.code || "this course"}
                  </strong>{" "}
                  yet. Admin can add a{" "}
                  <code className="rounded bg-[var(--surface)] px-1.5 py-0.5 text-[var(--text)]">
                    GEMINI_API_KEY
                  </code>{" "}
                  in Netlify Environment Variables to enable one-tap worked
                  solutions right inside this tab, or upload an answer sheet.
                </p>
              </>
            ) : (
              <>
                <p className="mt-3 max-w-md text-sm font-bold text-[var(--text)] sm:text-base">
                  Get Step-by-Step Worked Solutions
                </p>
                <p className="mt-1 max-w-md text-xs text-[var(--muted)]">
                  Generate worked answers for{" "}
                  <strong className="text-[var(--text)]">{cleanTitle}</strong>{" "}
                  without leaving AskOliver, or contribute an official marking
                  scheme.
                </p>
                {aiState.error && (
                  <p className="mt-2.5 max-w-md rounded-xl border border-[var(--border)] bg-[var(--danger-soft)] px-3 py-2 text-xs font-medium text-[var(--danger-text)]">
                    {aiState.error}
                  </p>
                )}
              </>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {aiState.configured !== false && (
                <button
                  type="button"
                  onClick={() => void handleGenerateSolutions()}
                  className="pressable inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
                >
                  <Sparkles className="h-4 w-4" />
                  Generate Worked Solutions
                </button>
              )}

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
                className="pressable inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
              >
                <UploadCloud className="h-4 w-4 text-[var(--accent)]" />
                Contribute Answer Sheet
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
