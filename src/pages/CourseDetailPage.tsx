import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Bookmark,
  Check,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HardDriveDownload,
  Presentation,
  Share2,
} from "lucide-react";
import type { ResourceCategory, ResourceItem } from "../../shared/types";
import { useApp } from "../context/AppContext";
import { ResourceViewerModal } from "../components/library/ResourceViewerModal";

const PAST_CATEGORIES: ResourceCategory[] = [
  "past_quiz",
  "past_test",
  "past_exam",
];
const MATERIAL_CATEGORIES: ResourceCategory[] = [
  "handout",
  "ppt",
  "project",
  "other",
];

const CATEGORY_LABEL: Record<ResourceCategory, string> = {
  past_quiz: "Quiz",
  past_test: "Test",
  past_exam: "Exam",
  handout: "Handout",
  ppt: "PPT Slides",
  project: "Project",
  other: "Document",
};

function CategoryIcon({ category }: { category: ResourceCategory }) {
  if (category === "ppt") return <Presentation className="h-5 w-5 text-[var(--highlight)]" />;
  if (category === "project") return <FileSpreadsheet className="h-5 w-5 text-[var(--accent)]" />;
  return <FileText className="h-5 w-5 text-[var(--accent)]" />;
}

export function CourseDetailPage() {
  const { courseId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    catalog,
    progress,
    toggleCourseSelection,
    togglePinResource,
    upsertExamDate,
  } = useApp();

  const course = catalog.courses.find((c) => c.id === courseId);
  const [tab, setTab] = useState<"past" | "materials">("past");
  const [subFilter, setSubFilter] = useState<string>("ALL");
  const [showDriveFolder, setShowDriveFolder] = useState(false);
  const [activeResource, setActiveResource] = useState<ResourceItem | null>(
    null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const courseResources = useMemo(
    () => catalog.resources.filter((r) => r.courseId === courseId),
    [catalog.resources, courseId]
  );

  // Auto-open item if linked via ?item=
  useEffect(() => {
    const itemId = searchParams.get("item");
    if (!itemId) return;
    const found = courseResources.find((r) => r.id === itemId);
    if (found) {
      setActiveResource(found);
      if (MATERIAL_CATEGORIES.includes(found.category)) {
        setTab("materials");
      }
    }
  }, [courseResources, searchParams]);

  if (!course) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
        <p className="text-base font-bold text-[var(--text)]">
          Course not found
        </p>
        <button
          type="button"
          onClick={() => navigate("/library")}
          className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Library
        </button>
      </div>
    );
  }

  const isSelected = progress.selectedCourseIds.includes(course.id);
  const currentExam = progress.exams.find((e) => e.courseId === course.id);

  const tabResources = courseResources.filter((r) =>
    tab === "past"
      ? PAST_CATEGORIES.includes(r.category)
      : MATERIAL_CATEGORIES.includes(r.category)
  );

  const visibleResources =
    subFilter === "ALL"
      ? tabResources
      : tabResources.filter((r) => r.category === subFilter);

  const subFilters: Array<{ key: string; label: string }> =
    tab === "past"
      ? [
          { key: "ALL", label: "All Past Qs" },
          { key: "past_quiz", label: "Quizzes" },
          { key: "past_test", label: "Tests" },
          { key: "past_exam", label: "Exams" },
        ]
      : [
          { key: "ALL", label: "All Materials" },
          { key: "handout", label: "Handouts" },
          { key: "ppt", label: "PPT Slides" },
          { key: "project", label: "Projects" },
        ];

  const handleCopyShare = async (res: ResourceItem) => {
    const url = `${window.location.origin}/library/${course.id}?item=${res.id}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(res.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => navigate("/library")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-4 w-4" /> All Courses
          </button>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-bold text-[var(--accent-soft-text)]">
              {course.code}
            </span>
            <span className="text-xs text-[var(--muted)]">
              {course.department} · {course.level}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-[var(--text)]">
            {course.title}
          </h1>
          {course.description && (
            <p className="mt-1 text-sm text-[var(--muted)]">
              {course.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleCourseSelection(course.id)}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              isSelected
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
            }`}
          >
            <Bookmark
              className="h-4 w-4"
              fill={isSelected ? "currentColor" : "none"}
            />
            {isSelected ? "In My Courses" : "Add to My Courses"}
          </button>
        </div>
      </div>

      {/* Exam Countdown Quick Setter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <div>
          <p className="text-xs font-semibold text-[var(--text)]">
            Exam Date Countdown
          </p>
          <p className="text-xs text-[var(--muted)]">
            Setting your exam date boosts {course.code} in your study timetable.
          </p>
        </div>
        <input
          type="date"
          aria-label="Exam Date"
          value={currentExam?.dateISO || ""}
          onChange={(e) => {
            if (!e.target.value) return;
            upsertExamDate({
              courseId: course.id,
              courseCode: course.code,
              title: course.title,
              dateISO: e.target.value,
            });
          }}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-medium text-[var(--text)]"
        />
      </div>

      {/* Linked Google Drive Folder Panel */}
      {course.driveFolderUrl && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
                <FolderOpen className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[var(--text)]">
                  Course Google Drive Folder
                </p>
                <p className="text-xs text-[var(--muted)]">
                  Browse shared handouts, slides, and past paper archives
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {course.driveFolderId && (
                <button
                  type="button"
                  onClick={() => setShowDriveFolder((v) => !v)}
                  className="min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-semibold text-[var(--text)]"
                >
                  {showDriveFolder ? "Hide Folder Preview" : "Browse Inside App"}
                </button>
              )}
              <a
                href={course.driveFolderUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-fg)]"
              >
                Open Drive <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {showDriveFolder && course.driveFolderId && (
            <div className="mt-4 overflow-hidden rounded-xl border border-[var(--border)] bg-white">
              <iframe
                title={`${course.code} Google Drive Folder`}
                src={`https://drive.google.com/embeddedfolderview?id=${course.driveFolderId}#list`}
                className="h-80 w-full border-0"
              />
            </div>
          )}
        </div>
      )}

      {/* Segmented Primary Switch: Past Questions vs Materials */}
      <div className="grid grid-cols-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-1">
        <button
          type="button"
          onClick={() => {
            setTab("past");
            setSubFilter("ALL");
          }}
          className={`min-h-[42px] rounded-xl text-sm font-semibold transition-colors ${
            tab === "past"
              ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
              : "text-[var(--muted)]"
          }`}
        >
          Past Questions
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("materials");
            setSubFilter("ALL");
          }}
          className={`min-h-[42px] rounded-xl text-sm font-semibold transition-colors ${
            tab === "materials"
              ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
              : "text-[var(--muted)]"
          }`}
        >
          Course Materials
        </button>
      </div>

      {/* Sub-Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {subFilters.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setSubFilter(f.key)}
            className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold ${
              subFilter === f.key
                ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                : "border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Resource Rows */}
      {visibleResources.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <p className="text-sm font-semibold text-[var(--text)]">
            No items in this section yet
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Admins can upload files directly or link Google Drive materials from Admin Desk.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleResources.map((res) => {
            const isPinned = progress.pinnedResourceIds.includes(res.id);
            const downloadHref = res.downloadUrl || res.previewUrl || res.driveUrl;
            return (
              <div
                key={res.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-2)]">
                    <CategoryIcon category={res.category} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                        {CATEGORY_LABEL[res.category]}
                      </span>
                      {res.yearOrTerm && (
                        <span className="text-xs text-[var(--muted)]">
                          {res.yearOrTerm}
                        </span>
                      )}
                      <span className="text-[11px] text-[var(--muted)]">
                        {res.source === "google_drive"
                          ? "Google Drive"
                          : res.source === "blob_upload"
                          ? "Direct File"
                          : "Sample"}
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-[var(--text)]">
                      {res.title}
                    </h3>
                    {res.description && (
                      <p className="mt-0.5 text-xs text-[var(--muted)]">
                        {res.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveResource(res)}
                    className="inline-flex min-h-[38px] items-center justify-center rounded-xl bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-fg)]"
                  >
                    Open & Practice
                  </button>

                  {downloadHref && (
                    <a
                      href={downloadHref}
                      target="_blank"
                      rel="noreferrer"
                      download={res.fileName || undefined}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
                      aria-label={`Download ${res.title}`}
                      title="Download"
                    >
                      <Download className="h-4 w-4" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => void togglePinResource(res)}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${
                      isPinned
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
                        : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                    }`}
                    aria-label={
                      isPinned ? "Unpin offline copy" : "Save offline"
                    }
                    title={isPinned ? "Saved offline" : "Save offline"}
                  >
                    <HardDriveDownload className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopyShare(res)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                    aria-label="Copy share link"
                    title="Copy link to share"
                  >
                    {copiedId === res.id ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Share2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ResourceViewerModal
        resource={activeResource}
        course={course}
        onClose={() => {
          setActiveResource(null);
          if (searchParams.has("item")) {
            searchParams.delete("item");
            setSearchParams(searchParams, { replace: true });
          }
        }}
      />
    </div>
  );
}
