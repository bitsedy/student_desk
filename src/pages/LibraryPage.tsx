import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bookmark,
  ExternalLink,
  FolderOpen,
  RotateCcw,
  Search,
  UploadCloud,
} from "lucide-react";
import { UMAT_LEVELS, UMAT_SEMESTERS } from "../../shared/types";
import { PROGRAM_BY_CODE, UMAT_PROGRAMS } from "../../shared/umatPrograms";
import { useApp } from "../context/AppContext";
import { daysUntilISO } from "../lib/storage";
import { AvailableSoonCard } from "../components/common/AvailableSoonCard";

const PAGE_SIZE = 24;

export function LibraryPage() {
  const {
    catalog,
    progress,
    toggleCourseSelection,
    setAcademicProfile,
    openContributeModal,
  } = useApp();

  const [query, setQuery] = useState("");
  const [selectedProgram, setSelectedProgram] = useState<string>(
    progress.preferredProgram || "ALL"
  );
  const [selectedLevel, setSelectedLevel] = useState<string>(
    progress.preferredLevel || "ALL"
  );
  const [selectedSemester, setSelectedSemester] = useState<string>(
    progress.preferredSemester || "ALL"
  );
  const [typeFilter, setTypeFilter] = useState<
    "ALL" | "past_exam" | "past_quiz" | "materials"
  >("ALL");
  const [selectedYear, setSelectedYear] = useState<string>("ALL");
  const [onlyMine, setOnlyMine] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  useEffect(() => {
    setVisibleLimit(PAGE_SIZE);
  }, [
    query,
    selectedProgram,
    selectedLevel,
    selectedSemester,
    typeFilter,
    selectedYear,
    onlyMine,
  ]);

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const r of catalog.resources) {
      if (r.year) years.add(r.year);
    }
    return ["ALL", ...Array.from(years).sort((a, b) => b.localeCompare(a))];
  }, [catalog.resources]);

  // Index resource counts & filter matches per course
  const resourceStatsByCourse = useMemo(() => {
    const map = new Map<
      string,
      { exams: number; quizzes: number; materials: number; matchesFilter: boolean }
    >();

    const q = query.trim().toLowerCase();

    for (const r of catalog.resources) {
      const entry = map.get(r.courseId) || {
        exams: 0,
        quizzes: 0,
        materials: 0,
        matchesFilter: false,
      };

      if (r.category === "past_exam") entry.exams += 1;
      else if (r.category === "past_quiz" || r.category === "past_test")
        entry.quizzes += 1;
      else entry.materials += 1;

      const yearOk = selectedYear === "ALL" || r.year === selectedYear;
      const typeOk =
        typeFilter === "ALL" ||
        (typeFilter === "past_exam" && r.category === "past_exam") ||
        (typeFilter === "past_quiz" &&
          (r.category === "past_quiz" || r.category === "past_test")) ||
        (typeFilter === "materials" &&
          ["handout", "ppt", "project", "other"].includes(r.category));
      const textOk = !q || r.title.toLowerCase().includes(q);

      if (yearOk && typeOk && textOk) {
        entry.matchesFilter = true;
      }

      map.set(r.courseId, entry);
    }
    return map;
  }, [catalog.resources, query, selectedYear, typeFilter]);

  const filteredCourses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.courses.filter((c) => {
      if (onlyMine && !progress.selectedCourseIds.includes(c.id)) return false;
      if (
        selectedProgram !== "ALL" &&
        !c.programs?.includes(selectedProgram) &&
        !c.department
          .toLowerCase()
          .includes(
            (PROGRAM_BY_CODE[selectedProgram]?.name || "").toLowerCase()
          )
      ) {
        return false;
      }
      if (selectedLevel !== "ALL" && c.level !== selectedLevel) return false;
      if (selectedSemester !== "ALL" && c.semester !== selectedSemester)
        return false;

      const stats = resourceStatsByCourse.get(c.id);

      if (selectedYear !== "ALL" || typeFilter !== "ALL") {
        if (!stats || !stats.matchesFilter) return false;
      }

      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q) ||
        Boolean(stats?.matchesFilter)
      );
    });
  }, [
    catalog.courses,
    onlyMine,
    progress.selectedCourseIds,
    query,
    resourceStatsByCourse,
    selectedLevel,
    selectedProgram,
    selectedSemester,
    selectedYear,
    typeFilter,
  ]);

  const visibleCourses = filteredCourses.slice(0, visibleLimit);

  const activeProgName =
    selectedProgram === "ALL"
      ? "All UMaT Programmes"
      : `${selectedProgram} — ${PROGRAM_BY_CODE[selectedProgram]?.name || selectedProgram}`;

  const resetFilters = () => {
    setQuery("");
    setSelectedProgram("ALL");
    setSelectedLevel("ALL");
    setSelectedSemester("ALL");
    setTypeFilter("ALL");
    setSelectedYear("ALL");
    setOnlyMine(false);
    setAcademicProfile({
      preferredProgram: undefined,
      preferredLevel: undefined,
      preferredSemester: undefined,
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text)]">
            UMaT Course Pathfinder
          </h1>
          <p className="mt-0.5 text-sm text-[var(--muted)]">
            Step through Programme, Level, Semester, and Year to find past exams, quizzes, and materials.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {catalog.rootDriveFolderUrl && (
            <a
              href={catalog.rootDriveFolderUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
            >
              <FolderOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
              Drive Archive
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          <button
            type="button"
            onClick={() =>
              openContributeModal({
                program:
                  selectedProgram === "ALL" ? undefined : selectedProgram,
                level: selectedLevel === "ALL" ? undefined : selectedLevel,
                semester:
                  selectedSemester === "ALL" ? undefined : selectedSemester,
              })
            }
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-fg)]"
          >
            <UploadCloud className="h-3.5 w-3.5" />
            Contribute
          </button>
        </div>
      </div>

      {/* Step-by-Step Guided Filter Panel */}
      <section
        aria-label="Course Filters"
        className="space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
      >
        {/* Search Input */}
        <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-[var(--muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search course code, title, or past paper name (e.g. CE 171, Strength of Materials)..."
            className="w-full bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
          />
        </div>

        {/* Step 1: Programme & Year Dropdowns */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="lib-program"
              className="block text-[11px] font-bold text-[var(--muted)]"
            >
              1. Programme / Department
            </label>
            <select
              id="lib-program"
              value={selectedProgram}
              onChange={(e) => {
                setSelectedProgram(e.target.value);
                setAcademicProfile({
                  preferredProgram:
                    e.target.value === "ALL" ? undefined : e.target.value,
                });
              }}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-semibold text-[var(--text)]"
            >
              <option value="ALL">All UMaT Programmes</option>
              {UMAT_PROGRAMS.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="lib-year"
              className="block text-[11px] font-bold text-[var(--muted)]"
            >
              Year Filter
            </label>
            <select
              id="lib-year"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-semibold text-[var(--text)]"
            >
              <option value="ALL">All Years</option>
              {availableYears
                .filter((y) => y !== "ALL")
                .map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
            </select>
          </div>
        </div>

        {/* Step 2: Level Pills */}
        <div>
          <p className="text-[11px] font-bold text-[var(--muted)]">
            2. Academic Level
          </p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {["ALL", ...UMAT_LEVELS].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setSelectedLevel(lvl);
                  setAcademicProfile({
                    preferredLevel: lvl === "ALL" ? undefined : lvl,
                  });
                }}
                className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  selectedLevel === lvl
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                }`}
              >
                {lvl === "ALL" ? "All Levels" : lvl}
              </button>
            ))}
          </div>
        </div>

        {/* Step 3: Semester & Category Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
          <div className="flex flex-wrap gap-1.5">
            {["ALL", ...UMAT_SEMESTERS].map((sem) => (
              <button
                key={sem}
                type="button"
                onClick={() => {
                  setSelectedSemester(sem);
                  setAcademicProfile({
                    preferredSemester: sem === "ALL" ? undefined : sem,
                  });
                }}
                className={`min-h-[34px] rounded-full px-3 text-xs font-semibold ${
                  selectedSemester === sem
                    ? "bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
                    : "border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                }`}
              >
                {sem === "ALL" ? "All Semesters" : sem}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { k: "ALL", label: "All Types" },
                { k: "past_exam", label: "Past Exams" },
                { k: "past_quiz", label: "Past Quizzes" },
                { k: "materials", label: "Materials" },
              ] as const
            ).map((t) => (
              <button
                key={t.k}
                type="button"
                onClick={() => setTypeFilter(t.k)}
                className={`min-h-[34px] rounded-full px-3 text-xs font-semibold ${
                  typeFilter === t.k
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                }`}
              >
                {t.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setOnlyMine((v) => !v)}
              className={`min-h-[34px] rounded-full px-3 text-xs font-semibold ${
                onlyMine
                  ? "bg-[var(--highlight-soft)] text-[var(--highlight)]"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
              }`}
            >
              Pinned ({progress.selectedCourseIds.length})
            </button>
          </div>
        </div>
      </section>

      {/* Breadcrumb & Count Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--muted)]">
        <p>
          <span className="font-semibold text-[var(--text)]">
            {filteredCourses.length} course
            {filteredCourses.length === 1 ? "" : "s"}
          </span>{" "}
          in {activeProgName}
          {selectedLevel !== "ALL" ? ` · ${selectedLevel}` : ""}
          {selectedSemester !== "ALL" ? ` · ${selectedSemester}` : ""}
        </p>

        {(selectedProgram !== "ALL" ||
          selectedLevel !== "ALL" ||
          selectedSemester !== "ALL" ||
          typeFilter !== "ALL" ||
          selectedYear !== "ALL" ||
          query ||
          onlyMine) && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Filters
          </button>
        )}
      </div>

      {/* Course Results or "Will be available soon" */}
      {filteredCourses.length === 0 ? (
        <AvailableSoonCard
          scopeLabel={`${activeProgName} · ${
            selectedLevel === "ALL" ? "All Levels" : selectedLevel
          } · ${
            selectedSemester === "ALL" ? "All Semesters" : selectedSemester
          }${selectedYear !== "ALL" ? ` · ${selectedYear}` : ""}`}
          description="Past papers for this exact filter combination haven't been added yet. Reset filters to view related courses or contribute a file for admin review."
          preset={{
            program: selectedProgram === "ALL" ? "GEN" : selectedProgram,
            level: selectedLevel === "ALL" ? "Level 100" : selectedLevel,
            semester:
              selectedSemester === "ALL" ? "First Semester" : selectedSemester,
            category:
              typeFilter === "past_quiz"
                ? "past_quiz"
                : typeFilter === "materials"
                ? "handout"
                : "past_exam",
            yearOrTerm: selectedYear === "ALL" ? "2025" : selectedYear,
          }}
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {visibleCourses.map((course) => {
              const stats = resourceStatsByCourse.get(course.id) || {
                exams: 0,
                quizzes: 0,
                materials: 0,
              };
              const isSelected = progress.selectedCourseIds.includes(course.id);
              const exam = progress.exams.find(
                (e) => e.courseId === course.id
              );
              const examDays = exam ? daysUntilISO(exam.dateISO) : null;

              return (
                <div
                  key={course.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--accent)]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-bold text-[var(--accent-soft-text)]">
                          {course.code}
                        </span>
                        <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)]">
                          {course.level}
                        </span>
                        {course.semester && (
                          <span className="text-[11px] text-[var(--muted)]">
                            {course.semester === "Second Semester"
                              ? "Sem 2"
                              : "Sem 1"}
                          </span>
                        )}
                        {examDays !== null && examDays >= 0 && (
                          <span className="rounded-full bg-[var(--highlight-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--highlight)]">
                            Exam {examDays}d
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleCourseSelection(course.id)}
                        aria-label={
                          isSelected
                            ? "Remove from My Courses"
                            : "Add to My Courses"
                        }
                        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                          isSelected
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
                            : "border-[var(--border)] text-[var(--muted)]"
                        }`}
                      >
                        <Bookmark
                          className="h-4 w-4"
                          fill={isSelected ? "currentColor" : "none"}
                        />
                      </button>
                    </div>

                    <Link to={`/library/${course.id}`} className="mt-3 block">
                      <h2 className="text-base font-bold text-[var(--text)]">
                        {course.title}
                      </h2>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {course.department}
                      </p>
                    </Link>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3">
                    <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-[var(--muted)]">
                      <span>{stats.exams} Exams</span>
                      <span>
                        {stats.quizzes > 0 ? (
                          <strong className="text-[var(--accent)]">
                            {stats.quizzes} Quizzes
                          </strong>
                        ) : (
                          "Quizzes soon"
                        )}
                      </span>
                      <span>{stats.materials} Files</span>
                    </div>
                    <Link
                      to={`/library/${course.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                    >
                      Open <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {visibleCourses.length < filteredCourses.length && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((n) => n + PAGE_SIZE)}
                className="min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
              >
                Show More Courses ({filteredCourses.length - visibleCourses.length} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
