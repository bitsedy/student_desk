import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  HardDriveDownload,
  Presentation,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import type { ResourceCategory, ResourceItem } from "../../shared/types";
import { useApp } from "../context/AppContext";
import { cn } from "../lib/format";
import { trackEvent } from "../lib/analytics";
import {
  isResourceStrictlyForCourse,
  sanitizeDownloadFileName,
  sanitizeResourceTitleForCourse,
} from "../lib/courseSanitize";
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
  watch_out: "Watch Out",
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
  const [activeResource, setActiveResource] = useState<ResourceItem | null>(
    null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const courseResources = useMemo(
    () =>
      course
        ? catalog.resources.filter((r) => isResourceStrictlyForCourse(r, course))
        : [],
    [catalog.resources, course]
  );

  useEffect(() => {
    if (!course) return;
    trackEvent({
      type: "course_open",
      courseId: course.id,
      courseCode: course.code,
      campus: course.campus || "essikado",
    });
  }, [course?.id]);

  useEffect(() => {
    const itemId = searchParams.get("item");
    if (!itemId) return;
    const found = courseResources.find((r) => r.id === itemId);
    if (found) {
      setActiveResource(found);
      if (found.category === "watch_out") return;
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
          className="pressable mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Library
        </button>
      </div>
    );
  }

  const isSelected = progress.selectedCourseIds.includes(course.id);
  const currentExam = progress.exams.find((e) => e.courseId === course.id);

  const watchOutItems = courseResources.filter(
    (r) => r.category === "watch_out"
  );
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
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(res.id);
      toast.success("Course paper link copied.");
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      toast.error("Could not copy link automatically.");
    }
  };

  const handleToggleOfflinePin = async (res: ResourceItem) => {
    const pinned = await togglePinResource(res);
    toast.success(
      pinned
        ? "Saved for offline study."
        : "Removed from Offline Saved list."
    );
  };

  return (
    <div className="min-w-0 space-y-5">
      {/* Breadcrumb & Header */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => navigate("/library")}
          className="pressable inline-flex min-h-[44px] max-w-full items-center gap-1.5 text-left text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)] [overflow-wrap:anywhere]"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span className="min-w-0">
            Library · {course.department} · {course.level}
          </span>
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-bold text-[var(--accent-soft-text)]">
              {course.code}
            </span>
            <span className="text-xs text-[var(--muted)]">
              {course.level}
              {course.semester ? ` · ${course.semester}` : ""}
            </span>
          </div>

          <button
            type="button"
            onClick={() => toggleCourseSelection(course.id)}
            className={cn(
              "pressable inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold",
              isSelected
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)]"
            )}
          >
            <Bookmark
              className="h-4 w-4"
              fill={isSelected ? "currentColor" : "none"}
            />
            {isSelected ? "In My Courses" : "Pin Course"}
          </button>
        </div>

        <h1 className="text-2xl font-extrabold text-[var(--text)] [overflow-wrap:anywhere]">
          {course.title}
        </h1>
        {course.description && (
          <p className="text-sm text-[var(--muted)] [overflow-wrap:anywhere]">
            {course.description}
          </p>
        )}
      </div>

      {/* Exam Countdown Quick Setter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
        <div className="min-w-0">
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
            toast.success(`Exam date saved for ${course.code}.`);
          }}
          className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-medium text-[var(--text)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
        />
      </div>

      {/* Watch Out Spotlight Card (Possible Exam Questions) */}
      <section
        aria-label="Watch Out — Possible Exam Questions"
        className="rounded-3xl border-2 border-[var(--highlight)]/70 bg-[var(--highlight-soft)]/45 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--highlight)] text-white shadow-xs">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <h2 className="text-base font-extrabold text-[var(--text)] sm:text-lg">
              Watch Out
            </h2>
            <span className="rounded-full bg-[var(--highlight)]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--highlight)]">
              Possible Exam Questions
            </span>
          </div>
          <span className="tabular-nums inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-[var(--highlight)] px-2 text-xs font-extrabold text-white">
            {watchOutItems.length}
          </span>
        </div>

        <p className="mt-2 text-xs font-medium text-[var(--muted)] sm:text-sm">
          Possible occurring exam questions &amp; leaks posted by Admin for{" "}
          {course.code}.
        </p>

        {watchOutItems.length > 0 ? (
          <div className="mt-4 space-y-2.5">
            {watchOutItems.map((res) => {
              const displayTitle = sanitizeResourceTitleForCourse(
                res.title,
                course
              );
              const downloadFileName = sanitizeDownloadFileName(
                res.title,
                course,
                res.fileName
              );
              const downloadHref =
                res.downloadUrl || res.previewUrl || res.driveUrl;
              const hasAnswers = Boolean(
                res.answerPreviewUrl || res.answerText
              );
              return (
                <div
                  key={res.id}
                  className="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-[var(--highlight)]/35 bg-[var(--surface)] p-3.5 sm:flex-row sm:items-center sm:p-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {res.yearOrTerm && (
                        <span className="rounded-md bg-[var(--highlight-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--highlight)]">
                          {res.yearOrTerm}
                        </span>
                      )}
                      {hasAnswers && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-soft-text)]">
                          <CheckCircle2 className="h-3 w-3" />
                          Answers
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-[var(--text)] [overflow-wrap:anywhere]">
                      {displayTitle}
                    </h3>
                    {res.description && (
                      <p className="mt-0.5 text-xs text-[var(--muted)] [overflow-wrap:anywhere]">
                        {res.description}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveResource(res)}
                      className="pressable inline-flex min-h-[44px] flex-1 items-center justify-center whitespace-nowrap rounded-xl bg-[var(--highlight)] px-4 text-xs font-bold text-white sm:flex-none"
                    >
                      View Paper
                    </button>
                    {downloadHref && (
                      <a
                        href={downloadHref}
                        download={downloadFileName}
                        className="pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--highlight)]/40 bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--highlight)]"
                        aria-label={`Download ${displayTitle}`}
                        title="Download"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 rounded-2xl border border-dashed border-[var(--highlight)]/45 bg-[var(--surface)]/75 px-4 py-3 text-xs font-medium text-[var(--muted)] sm:text-sm">
            No possible exam questions posted by Admin for {course.code} yet.
            Check back closer to exam week.
          </p>
        )}
      </section>

      {/* 3-Way Segmented Switch: Past Exams | Past Quizzes | Materials */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-1">
        {(
          [
            { key: "exams", label: "Exams", fullLabel: "Past Exams", count: examItems.length },
            { key: "quizzes", label: "Quizzes", fullLabel: "Past Quizzes", count: quizItems.length },
            { key: "materials", label: "Files", fullLabel: "Materials", count: materialItems.length },
          ] as const
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              "pressable flex min-h-[44px] items-center justify-center gap-1 rounded-xl px-1.5 text-xs font-semibold sm:gap-1.5 sm:px-3 sm:text-sm",
              tab === item.key
                ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                : "text-[var(--muted)] hover:text-[var(--text)]"
            )}
          >
            <span className="sm:hidden">{item.label}</span>
            <span className="hidden sm:inline">{item.fullLabel}</span>
            <span className="tabular-nums rounded-full bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--muted)]">
              {item.count}
            </span>
          </button>
        ))}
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
                className={cn(
                  "pressable tabular-nums min-h-[44px] rounded-full px-3.5 text-xs font-semibold",
                  yearFilter === y
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)]"
                )}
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
            yearOrTerm:
              yearFilter !== "ALL" && yearFilter !== "Earlier"
                ? yearFilter
                : "2025",
          }}
        />
      ) : (
        <div className="space-y-3">
          {visibleResources.map((res) => {
            const isPinned = progress.pinnedResourceIds.includes(res.id);
            const displayTitle = sanitizeResourceTitleForCourse(
              res.title,
              course
            );
            const downloadFileName = sanitizeDownloadFileName(
              res.title,
              course,
              res.fileName
            );
            const hasAnswers = Boolean(res.answerPreviewUrl || res.answerText);
            const downloadHref =
              res.downloadUrl || res.previewUrl || res.driveUrl;
            return (
              <div
                key={res.id}
                className="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-2)]">
                    <CategoryIcon category={res.category} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                        {CATEGORY_LABEL[res.category]}
                      </span>
                      {hasAnswers && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent-soft-text)]">
                          <CheckCircle2 className="h-3 w-3" />
                          Answers
                        </span>
                      )}
                      {res.yearOrTerm && (
                        <span className="text-xs text-[var(--muted)]">
                          {res.yearOrTerm}
                        </span>
                      )}
                      {res.contributedBy && (
                        <span className="text-[11px] text-[var(--muted)] [overflow-wrap:anywhere]">
                          · Shared by {res.contributedBy}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-[var(--text)] [overflow-wrap:anywhere]">
                      {displayTitle}
                    </h3>
                    {res.description && (
                      <p className="mt-0.5 text-xs text-[var(--muted)] [overflow-wrap:anywhere]">
                        {res.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveResource(res)}
                    className="pressable inline-flex min-h-[44px] flex-1 items-center justify-center whitespace-nowrap rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)] sm:flex-none"
                  >
                    Open Paper
                  </button>

                  {downloadHref && (
                    <a
                      href={downloadHref}
                      download={downloadFileName}
                      className="pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent)]"
                      aria-label={`Download ${displayTitle}`}
                      title="Download"
                    >
                      <Download className="h-4 w-4" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => void handleToggleOfflinePin(res)}
                    className={cn(
                      "pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border",
                      isPinned
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
                        : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:border-[var(--accent)]"
                    )}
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
                    className="pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]"
                    aria-label="Copy share link"
                    title="Copy link to share"
                  >
                    {copiedId === res.id ? (
                      <Check className="h-4 w-4 text-[var(--success-text)]" />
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
