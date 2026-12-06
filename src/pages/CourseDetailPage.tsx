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
import { AvailableSoonCard } from "../components/common/AvailableSoonCard";

const QUIZ_CATEGORIES: ResourceCategory[] = ["past_quiz", "past_test"];
const MATERIAL_CATEGORIES: ResourceCategory[] = [
  "handout",
  "ppt",
  "project",
  "other",
];

const CATEGORY_LABEL: Record<ResourceCategory, string> = {
  past_quiz: "Past Quiz",
  past_test: "Test",
  past_exam: "Past Exam",
  handout: "Handout",
  ppt: "PPT Slides",
  project: "Project",
  other: "Document",
};

const YEAR_SLOTS = ["ALL", "2025", "2024", "2023", "2022", "Earlier"] as const;

function CategoryIcon({ category }: { category: ResourceCategory }) {
  if (category === "ppt")
    return <Presentation className="h-5 w-5 text-[var(--highlight)]" />;
  if (category === "project")
    return <FileSpreadsheet className="h-5 w-5 text-[var(--accent)]" />;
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
  const initialTab =
    searchParams.get("tab") === "quizzes"
      ? "quizzes"
      : searchParams.get("tab") === "materials"
      ? "materials"
      : "exams";

  const [tab, setTab] = useState<"exams" | "quizzes" | "materials">(initialTab);
  const [yearFilter, setYearFilter] = useState<string>("ALL");
  const [showDriveFolder, setShowDriveFolder] = useState(false);
  const [activeResource, setActiveResource] = useState<ResourceItem | null>(
    null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const courseResources = useMemo(
    () => catalog.resources.filter((r) => r.courseId === courseId),
    [catalog.resources, courseId]
  );

  useEffect(() => {
    const itemId = searchParams.get("item");
    if (!itemId) return;
    const found = courseResources.find((r) => r.id === itemId);
    if (found) {
      setActiveResource(found);
      if (QUIZ_CATEGORIES.includes(found.category)) setTab("quizzes");
      else if (MATERIAL_CATEGORIES.includes(found.category)) setTab("materials");
      else setTab("exams");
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

  const examItems = courseResources.filter((r) => r.category === "past_exam");
  const quizItems = courseResources.filter((r) =>
    QUIZ_CATEGORIES.includes(r.category)
  );
  const materialItems = courseResources.filter((r) =>
    MATERIAL_CATEGORIES.includes(r.category)
  );

  const visibleExams =
    yearFilter === "ALL"
      ? examItems
      : yearFilter === "Earlier"
      ? examItems.filter(
          (r) => !r.year || !["2025", "2024", "2023", "2022"].includes(r.year)
        )
      : examItems.filter((r) => r.year === yearFilter);

  const visibleResources =
    tab === "exams"
      ? visibleExams
      : tab === "quizzes"
      ? quizItems
      : materialItems;

  const handleCopyShare = async (res: ResourceItem) => {
    const url = `${window.location.origin}/library/${course.id}?item=${res.id}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(res.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="space-y-5">
      {/* Breadcrumb & Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <button
            type="button"
            onClick={() => navigate("/library")}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-4 w-4" /> Library · {course.department} ·{" "}
            {course.level}
          </button>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-bold text-[var(--accent-soft-text)]">
              {course.code}
            </span>
            <span className="text-xs text-[var(--muted)]">
              {course.level}
              {course.semester ? ` · ${course.semester}` : ""}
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
          {isSelected ? "In My Courses" : "Pin Course"}
        </button>
      </div>

      {/* Exam Countdown Quick Setter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <div>
          <p className="text-xs font-semibold text-[var(--text)]">
            Exam Date Countdown
          </p>
          <p className="text-xs text-[var(--muted)]">
            Setting your exam date prioritizes {course.code} in your timetable.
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

      {/* Linked Google Drive Folder */}
      {course.driveFolderUrl && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
                <FolderOpen className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-[var(--text)]">
                  UMaT Google Drive Folder
                </p>
                <p className="text-xs text-[var(--muted)]">
                  Browse the shared source folder directly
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
                  {showDriveFolder ? "Hide Preview" : "Browse Inside App"}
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

      {/* 3-Way Segmented Switch: Past Exams | Past Quizzes (Tests) | Course Materials */}
      <div className="grid grid-cols-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-1">
        <button
          type="button"
          onClick={() => setTab("exams")}
          className={`min-h-[42px] rounded-xl text-xs font-semibold transition-colors sm:text-sm ${
            tab === "exams"
              ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
              : "text-[var(--muted)]"
          }`}
        >
          Past Exams ({examItems.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("quizzes")}
          className={`min-h-[42px] rounded-xl text-xs font-semibold transition-colors sm:text-sm ${
            tab === "quizzes"
              ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
              : "text-[var(--muted)]"
          }`}
        >
          Past Quizzes ({quizItems.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("materials")}
          className={`min-h-[42px] rounded-xl text-xs font-semibold transition-colors sm:text-sm ${
            tab === "materials"
              ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
              : "text-[var(--muted)]"
          }`}
        >
          Materials ({materialItems.length})
        </button>
      </div>

      {/* Year Filter Strip on Past Exams */}
      {tab === "exams" && (
        <div className="flex flex-wrap gap-2">
          {YEAR_SLOTS.map((y) => {
            const count =
              y === "ALL"
                ? examItems.length
                : y === "Earlier"
                ? examItems.filter(
                    (r) =>
                      !r.year || !["2025", "2024", "2023", "2022"].includes(r.year)
                  ).length
                : examItems.filter((r) => r.year === y).length;
            return (
              <button
                key={y}
                type="button"
                onClick={() => setYearFilter(y)}
                className={`min-h-[34px] rounded-full px-3.5 text-xs font-semibold ${
                  yearFilter === y
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                }`}
              >
                {y === "ALL" ? "All Years" : y} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Resource Rows or "Will be available soon" + Contribute */}
      {visibleResources.length === 0 ? (
        <AvailableSoonCard
          title={
            tab === "quizzes"
              ? "Past Quizzes & Tests will be available soon"
              : tab === "exams"
              ? `${yearFilter === "ALL" ? "Exam" : yearFilter} Past Questions will be available soon`
              : "Course Materials will be available soon"
          }
          scopeLabel={`${course.code} · ${course.title} · ${course.level}${
            course.semester ? ` · ${course.semester}` : ""
          }`}
          description={
            tab === "quizzes"
              ? "Past quizzes and mid-semester tests for this course haven't been uploaded yet. Contribute one below and it will be published after admin verification."
              : "No items are available for this selection yet. Have a copy? Contribute it for admin review."
          }
          preset={{
            program: course.programs?.[0] || "GEN",
            level: course.level,
            semester: course.semester || "First Semester",
            courseId: course.id,
            courseCode: course.code,
            courseTitle: course.title,
            category:
              tab === "quizzes"
                ? "past_quiz"
                : tab === "materials"
                ? "handout"
                : "past_exam",
            yearOrTerm: yearFilter !== "ALL" && yearFilter !== "Earlier" ? yearFilter : "2025",
          }}
        />
      ) : (
        <div className="space-y-3">
          {visibleResources.map((res) => {
            const isPinned = progress.pinnedResourceIds.includes(res.id);
            const downloadHref =
              res.downloadUrl || res.previewUrl || res.driveUrl;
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
                      {res.contributedBy && (
                        <span className="text-[11px] text-[var(--muted)]">
                          · Shared by {res.contributedBy}
                        </span>
                      )}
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
