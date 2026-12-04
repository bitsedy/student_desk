import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  FolderOpen,
  Search,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { daysUntilISO } from "../lib/storage";

export function LibraryPage() {
  const { catalog, progress, toggleCourseSelection } = useApp();
  const [query, setQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("ALL");
  const [onlyMine, setOnlyMine] = useState(false);

  const departments = useMemo(() => {
    const set = new Set(catalog.courses.map((c) => c.department));
    return ["ALL", ...Array.from(set)];
  }, [catalog.courses]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.courses.filter((c) => {
      if (onlyMine && !progress.selectedCourseIds.includes(c.id)) return false;
      if (selectedDept !== "ALL" && c.department !== selectedDept) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q)
      );
    });
  }, [catalog.courses, onlyMine, progress.selectedCourseIds, query, selectedDept]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--text)]">
          Course Library
        </h1>
        <p className="mt-0.5 text-sm text-[var(--muted)]">
          Past quizzes, tests, exams, handouts, PPT slides, and project guides.
        </p>
      </div>

      {/* Page-Level Control Bar */}
      <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-[var(--muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by course code, title, or department..."
            className="w-full bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyMine((v) => !v)}
            className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition-colors ${
              onlyMine
                ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
            }`}
          >
            My Courses ({progress.selectedCourseIds.length})
          </button>

          {departments.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => setSelectedDept(dept)}
              className={`min-h-[36px] rounded-full px-3.5 text-xs font-semibold transition-colors ${
                selectedDept === dept
                  ? "bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
              }`}
            >
              {dept === "ALL" ? "All Departments" : dept}
            </button>
          ))}
        </div>
      </div>

      {/* Course List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-[var(--muted)]" />
          <p className="mt-3 text-sm font-semibold text-[var(--text)]">
            No matching courses found
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Clear filters or ask your admin to add courses in Admin Desk.
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((course) => {
            const items = catalog.resources.filter(
              (r) => r.courseId === course.id
            );
            const pastCount = items.filter((r) =>
              ["past_quiz", "past_test", "past_exam"].includes(r.category)
            ).length;
            const matCount = items.length - pastCount;
            const isSelected = progress.selectedCourseIds.includes(course.id);
            const exam = progress.exams.find((e) => e.courseId === course.id);
            const examDays = exam ? daysUntilISO(exam.dateISO) : null;

            return (
              <div
                key={course.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--accent)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-bold text-[var(--accent-soft-text)]">
                        {course.code}
                      </span>
                      <span className="text-xs text-[var(--muted)]">
                        {course.level}
                      </span>
                      {examDays !== null && examDays >= 0 && (
                        <span className="rounded-full bg-[var(--highlight-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--highlight)]">
                          Exam in {examDays}d
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleCourseSelection(course.id)}
                      aria-label={
                        isSelected ? "Remove from My Courses" : "Add to My Courses"
                      }
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${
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
                      {course.semester ? ` · ${course.semester}` : ""}
                    </p>
                  </Link>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3">
                  <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
                    <span>{pastCount} Past Qs</span>
                    <span>{matCount} Materials</span>
                    {course.driveFolderUrl && (
                      <span className="inline-flex items-center gap-1 text-[var(--accent)]">
                        <FolderOpen className="h-3.5 w-3.5" /> Drive
                      </span>
                    )}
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
      )}
    </div>
  );
}
