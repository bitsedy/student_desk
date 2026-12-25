import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ClipboardCheck,
  Clock,
  FileText,
  Search,
  UploadCloud,
} from "lucide-react";
import {
  UMAT_LEVELS,
  UMAT_SEMESTERS,
  type ResourceItem,
  type UmatCampus,
} from "../../shared/types";
import { PROGRAM_BY_CODE, UMAT_PROGRAMS } from "../../shared/umatPrograms";
import { useApp } from "../context/AppContext";
import { cn, pluralize } from "../lib/format";
import { ResourceViewerModal } from "../components/library/ResourceViewerModal";
import { AvailableSoonCard } from "../components/common/AvailableSoonCard";
import {
  CampusSelector,
  MainCampusUnavailableCard,
} from "../components/common/CampusSelector";
import { LeaderMiniStrip } from "../components/common/LeaderBrandingView";
import { SelectField } from "../components/ui/SelectField";

const COURSE_PAGE_SIZE = 24;

export function QuizzesPage() {
  const {
    catalog,
    branding,
    progress,
    setAcademicProfile,
    openContributeModal,
    setInitiativeOpen,
  } = useApp();

  const selectedCampus: UmatCampus = progress.preferredCampus || "essikado";

  const [selectedLevel, setSelectedLevel] = useState<string>(
    progress.preferredLevel &&
      UMAT_LEVELS.includes(
        progress.preferredLevel as (typeof UMAT_LEVELS)[number]
      )
      ? progress.preferredLevel
      : "Level 100"
  );
  const [selectedProgram, setSelectedProgram] = useState<string>(
    progress.preferredProgram || "ALL"
  );
  const [selectedSemester, setSelectedSemester] = useState<string>(
    progress.preferredSemester || "ALL"
  );
  const [query, setQuery] = useState("");
  const [visibleLimit, setVisibleLimit] = useState(COURSE_PAGE_SIZE);
  const [activeResource, setActiveResource] = useState<ResourceItem | null>(
    null
  );

  useEffect(() => {
    setVisibleLimit(COURSE_PAGE_SIZE);
  }, [selectedLevel, selectedProgram, selectedSemester, query]);

  const essikadoCourses = useMemo(
    () =>
      catalog.courses.filter((c) => (c.campus || "essikado") === "essikado"),
    [catalog.courses]
  );

  const coursesInScope = useMemo(() => {
    if (selectedCampus !== "essikado") return [];
    const q = query.trim().toLowerCase();
    return essikadoCourses.filter((c) => {
      if (c.level !== selectedLevel) return false;
      if (selectedProgram !== "ALL") {
        const matchesProgram =
          selectedProgram === "GEN"
            ? Boolean(c.programs?.includes("GEN")) ||
              c.code.startsWith("GN ") ||
              c.code.startsWith("UMaT ")
            : c.code
                .toUpperCase()
                .startsWith(`${selectedProgram.toUpperCase()} `) ||
              (c.programs?.length === 1 && c.programs[0] === selectedProgram);
        if (!matchesProgram) return false;
      }
      if (selectedSemester !== "ALL" && c.semester !== selectedSemester) {
        return false;
      }
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q)
      );
    });
  }, [
    essikadoCourses,
    selectedCampus,
    query,
    selectedLevel,
    selectedProgram,
    selectedSemester,
  ]);

  const quizzesByCourse = useMemo(() => {
    const map = new Map<string, ResourceItem[]>();
    for (const r of catalog.resources) {
      if (r.category !== "past_quiz" && r.category !== "past_test") continue;
      const list = map.get(r.courseId) || [];
      list.push(r);
      map.set(r.courseId, list);
    }
    return map;
  }, [catalog.resources]);

  const availableQuizEntries = useMemo(() => {
    const entries: Array<{
      resource: ResourceItem;
      course: (typeof catalog.courses)[number];
    }> = [];
    for (const c of coursesInScope) {
      const list = quizzesByCourse.get(c.id) || [];
      for (const r of list) {
        entries.push({ resource: r, course: c });
      }
    }
    return entries;
  }, [coursesInScope, quizzesByCourse]);

  const visibleCourses = coursesInScope.slice(0, visibleLimit);

  const activeProgLabel =
    selectedProgram === "ALL"
      ? "All Essikado Programmes"
      : PROGRAM_BY_CODE[selectedProgram]?.name || selectedProgram;

  return (
    <div className="min-w-0 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold text-[var(--text)]">
            Past Quizzes & Tests
          </h1>
          <p className="mt-0.5 text-sm text-[var(--muted)]">
            Mid-semester tests and class quizzes organized across UMaT Levels
            100–400.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            openContributeModal({
              program: selectedProgram === "ALL" ? "GEN" : selectedProgram,
              level: selectedLevel,
              semester:
                selectedSemester === "ALL" ? "First Semester" : selectedSemester,
              category: "past_quiz",
            })
          }
          className="pressable inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
        >
          <UploadCloud className="h-4 w-4" />
          Contribute Quiz / Test
        </button>
      </div>

      {/* Campus & Level Filter Panel */}
      <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <CampusSelector
          value={selectedCampus}
          onChange={(campus) =>
            setAcademicProfile({ preferredCampus: campus })
          }
        />

        {selectedCampus === "essikado" && (
          <>
            {/* Level 100-400 Selector Tabs */}
            <div className="grid grid-cols-4 gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1">
              {UMAT_LEVELS.map((lvl) => {
                const active = selectedLevel === lvl;
                const shortCode = lvl.replace("Level ", "L");
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setSelectedLevel(lvl);
                      setAcademicProfile({ preferredLevel: lvl });
                    }}
                    className={cn(
                      "pressable min-h-[44px] rounded-lg px-1 text-xs font-bold",
                      active
                        ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "text-[var(--muted)] hover:bg-[var(--surface)]"
                    )}
                  >
                    <span className="min-[360px]:hidden">{shortCode}</span>
                    <span className="hidden min-[360px]:inline">{lvl}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <SelectField
                aria-label="Filter quizzes by Essikado Programme"
                value={selectedProgram}
                onChange={(e) => {
                  setSelectedProgram(e.target.value);
                  setAcademicProfile({
                    preferredProgram:
                      e.target.value === "ALL" ? undefined : e.target.value,
                  });
                }}
              >
                <option value="ALL">All Essikado Programmes</option>
                {UMAT_PROGRAMS.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </SelectField>

              <div className="flex h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 focus-within:border-[var(--accent)]">
                <Search className="h-4 w-4 shrink-0 text-[var(--muted)]" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search course code or quiz..."
                  className="w-full min-w-0 bg-transparent text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {["ALL", ...UMAT_SEMESTERS].map((sem) => (
                <button
                  key={sem}
                  type="button"
                  onClick={() => setSelectedSemester(sem)}
                  className={cn(
                    "pressable min-h-[44px] rounded-full px-3.5 text-xs font-semibold",
                    selectedSemester === sem
                      ? "bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
                      : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:border-[var(--accent)]"
                  )}
                >
                  {sem === "ALL" ? "All Semesters" : sem}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {selectedCampus === "main" ? (
        <MainCampusUnavailableCard
          onSwitchToEssikado={() =>
            setAcademicProfile({ preferredCampus: "essikado" })
          }
          onContribute={() =>
            openContributeModal({
              program: selectedProgram === "ALL" ? "GEN" : selectedProgram,
              level: selectedLevel,
              semester:
                selectedSemester === "ALL"
                  ? "First Semester"
                  : selectedSemester,
              category: "past_quiz",
            })
          }
        />
      ) : (
        <>
          {/* Available Past Quizzes in this Level/Programme */}
      <section aria-label="Available Quizzes" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex min-w-0 items-center gap-2 text-base font-bold text-[var(--text)]">
            <ClipboardCheck className="h-4.5 w-4.5 shrink-0 text-[var(--accent)]" />
            <span className="min-w-0">
              Available {selectedLevel} Quizzes & Tests
            </span>
          </h2>
          <span className="tabular-nums shrink-0 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-soft-text)]">
            {availableQuizEntries.length}
          </span>
        </div>

        {availableQuizEntries.length === 0 ? (
          <AvailableSoonCard
            title="Past Quizzes & Tests will be available soon"
            scopeLabel={`${selectedLevel} · ${activeProgLabel}${
              selectedSemester !== "ALL" ? ` · ${selectedSemester}` : ""
            }`}
            description="No past quizzes or mid-semester tests are published for this filter yet. If you have a past quiz paper or snapshot, submit it below for Admin review."
            preset={{
              program: selectedProgram === "ALL" ? "GEN" : selectedProgram,
              level: selectedLevel,
              semester:
                selectedSemester === "ALL" ? "First Semester" : selectedSemester,
              category: "past_quiz",
            }}
          />
        ) : (
          <div className="space-y-2.5">
            {availableQuizEntries.map(({ resource, course }) => (
              <div
                key={resource.id}
                className="flex min-w-0 flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
                    <FileText className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent)]">
                        {course.code}
                      </span>
                      {resource.yearOrTerm && (
                        <span className="text-[11px] text-[var(--muted)]">
                          {resource.yearOrTerm}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 line-clamp-2 text-sm font-bold text-[var(--text)] [overflow-wrap:anywhere]">
                      {resource.title}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveResource(resource)}
                  className="pressable inline-flex min-h-[44px] w-full shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)] sm:w-auto"
                >
                  Open & Practice
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Course-by-Course Quiz Status Directory */}
      <section aria-label="Course Quiz Directory" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[var(--text)]">
            {selectedLevel} Courses
          </h2>
          <span className="tabular-nums rounded-full bg-[var(--surface-2)] px-2.5 py-0.5 text-xs font-semibold text-[var(--muted)]">
            {coursesInScope.length}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {visibleCourses.map((course) => {
            const quizCount = (quizzesByCourse.get(course.id) || []).length;
            return (
              <div
                key={course.id}
                className="hover-lift flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 hover:border-[var(--accent)]"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-soft-text)]">
                      {course.code}
                    </span>
                    {quizCount > 0 ? (
                      <span className="tabular-nums rounded-full bg-[var(--success-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--success-text)]">
                        {pluralize(quizCount, "Quiz", "Quizzes")}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--highlight-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--highlight)]">
                        <Clock className="h-3 w-3 shrink-0" /> Will be available
                        soon
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-[var(--text)] [overflow-wrap:anywhere]">
                    {course.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--muted)] [overflow-wrap:anywhere]">
                    {course.department} · {course.semester || "Semester 1"}
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                  <button
                    type="button"
                    onClick={() =>
                      openContributeModal({
                        program:
                          selectedProgram === "ALL"
                            ? course.programs?.[0] || "GEN"
                            : selectedProgram,
                        level: course.level,
                        semester: course.semester || "First Semester",
                        courseId: course.id,
                        courseCode: course.code,
                        courseTitle: course.title,
                        category: "past_quiz",
                      })
                    }
                    className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)]"
                  >
                    <UploadCloud className="h-3.5 w-3.5 text-[var(--accent)]" />
                    Contribute Quiz
                  </button>

                  <Link
                    to={`/library/${course.id}?tab=quizzes`}
                    className="pressable inline-flex min-h-[44px] shrink-0 items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    View Course <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {visibleCourses.length < coursesInScope.length && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => setVisibleLimit((n) => n + COURSE_PAGE_SIZE)}
              className="pressable min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
            >
              Show More Courses ({coursesInScope.length - visibleCourses.length}{" "}
              remaining)
            </button>
          </div>
        )}
      </section>
        </>
      )}

      <LeaderMiniStrip
        branding={branding}
        onOpenModal={() => setInitiativeOpen(true)}
      />

      <ResourceViewerModal
        resource={activeResource}
        course={catalog.courses.find((c) => c.id === activeResource?.courseId)}
        onClose={() => setActiveResource(null)}
      />
    </div>
  );
}
