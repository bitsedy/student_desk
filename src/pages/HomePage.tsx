import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  GraduationCap,
  Play,
  RefreshCw,
  Sparkles,
  Timer,
} from "lucide-react";
import { UMAT_LEVELS } from "../../shared/types";
import { UMAT_PROGRAMS } from "../../shared/umatPrograms";
import { useApp } from "../context/AppContext";
import {
  DAY_NAMES,
  TECHNIQUE_LABELS,
  addDaysISO,
  calculateWeeklyCommitment,
  daysUntilISO,
  localDateISO,
} from "../lib/storage";
import { LeaderAttributionCard } from "../components/common/LeaderBrandingView";

export function HomePage() {
  const {
    catalog,
    branding,
    progress,
    isInstalled,
    triggerInstallPrompt,
    toggleBlockDone,
    rescheduleBlock,
    setInitiativeOpen,
    setAcademicProfile,
  } = useApp();
  const navigate = useNavigate();

  const today = localDateISO();
  const now = new Date();
  const todayDow = now.getDay();
  const yesterdayDow = (todayDow + 6) % 7;
  const yesterdayISO = addDaysISO(today, -1);

  const selectedProgram = progress.preferredProgram || "ALL";
  const selectedLevel = progress.preferredLevel || "ALL";

  const commitment = useMemo(
    () => calculateWeeklyCommitment(progress.blocks),
    [progress.blocks]
  );

  const nearestExam = useMemo(() => {
    const upcoming = progress.exams
      .map((e) => ({ ...e, days: daysUntilISO(e.dateISO) }))
      .filter((e) => e.days >= 0)
      .sort((a, b) => a.days - b.days);
    return upcoming[0] || null;
  }, [progress.exams]);

  const nextBlock = useMemo(() => {
    if (progress.blocks.length === 0) return null;
    const todayRemaining = progress.blocks
      .filter(
        (b) => b.dayOfWeek === todayDow && !b.completedDates.includes(today)
      )
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    if (todayRemaining.length > 0) {
      return { block: todayRemaining[0], isToday: true };
    }

    for (let offset = 1; offset <= 6; offset++) {
      const dow = (todayDow + offset) % 7;
      const upcoming = progress.blocks
        .filter((b) => b.dayOfWeek === dow)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
      if (upcoming.length > 0) {
        return { block: upcoming[0], isToday: false };
      }
    }
    return null;
  }, [progress.blocks, today, todayDow]);

  const missedBlock = useMemo(() => {
    return (
      progress.blocks.find(
        (b) =>
          b.dayOfWeek === yesterdayDow &&
          !b.completedDates.includes(yesterdayISO) &&
          b.rescheduledTo !== today
      ) || null
    );
  }, [progress.blocks, yesterdayDow, yesterdayISO, today]);

  const dueReviews = useMemo(
    () =>
      progress.reviewQueue.filter(
        (r) => r.nextReviewISO <= today && r.difficulty !== "mastered"
      ),
    [progress.reviewQueue, today]
  );

  const featuredCourses = useMemo(() => {
    const pinned = catalog.courses.filter((c) =>
      progress.selectedCourseIds.includes(c.id)
    );
    if (pinned.length > 0) return pinned.slice(0, 4);

    const matchingProfile = catalog.courses.filter((c) => {
      if (selectedLevel !== "ALL" && c.level !== selectedLevel) return false;
      if (
        selectedProgram !== "ALL" &&
        !c.programs?.includes(selectedProgram)
      ) {
        return false;
      }
      return true;
    });
    return (matchingProfile.length > 0
      ? matchingProfile
      : catalog.courses
    ).slice(0, 4);
  }, [
    catalog.courses,
    progress.selectedCourseIds,
    selectedLevel,
    selectedProgram,
  ]);

  return (
    <div className="space-y-6">
      {/* Header & Install Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--text)]">
            Study Desk
          </h1>
          <p className="mt-0.5 text-sm text-[var(--muted)]">
            {branding.appSubtitle ||
              "UMaT past questions, quizzes, handouts & guided study system."}
          </p>
        </div>

        {!isInstalled && (
          <button
            type="button"
            onClick={() => void triggerInstallPrompt()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
          >
            Install as App
          </button>
        )}
      </div>

      {/* Quick UMaT Profile Selector (Zero Login) */}
      <section
        aria-label="Your UMaT Programme & Level"
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
      >
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--text)]">
          <GraduationCap className="h-4 w-4 text-[var(--accent)]" />
          <span>My UMaT Study Path (Instant Personalization — No Login)</span>
        </div>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
          <select
            aria-label="Select your UMaT Programme"
            value={selectedProgram}
            onChange={(e) =>
              setAcademicProfile({
                preferredProgram:
                  e.target.value === "ALL" ? undefined : e.target.value,
              })
            }
            className="min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-semibold text-[var(--text)]"
          >
            <option value="ALL">All UMaT Programmes</option>
            {UMAT_PROGRAMS.map((p) => (
              <option key={p.code} value={p.code}>
                {p.code} — {p.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Select your Level"
            value={selectedLevel}
            onChange={(e) =>
              setAcademicProfile({
                preferredLevel:
                  e.target.value === "ALL" ? undefined : e.target.value,
              })
            }
            className="min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-semibold text-[var(--text)]"
          >
            <option value="ALL">All Levels (100 – 400)</option>
            {UMAT_LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <Link
            to="/library"
            className="flex min-h-[44px] items-center justify-between rounded-xl bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs font-bold text-[var(--accent-soft-text)] hover:opacity-95"
          >
            <span className="inline-flex items-center gap-2">
              <BookOpen className="h-4 w-4" />
              Past Exams & Handouts
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>

          <Link
            to="/quizzes"
            className="flex min-h-[44px] items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs font-bold text-[var(--text)] hover:border-[var(--accent)]"
          >
            <span className="inline-flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-[var(--highlight)]" />
              Past Quizzes (Tests)
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Primary Focus Zone */}
      {nextBlock ? (
        <section
          aria-label="Next Study Block"
          className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-soft-text)]">
              <CalendarClock className="h-3.5 w-3.5" />
              {nextBlock.isToday
                ? `Today at ${nextBlock.block.startTime}`
                : `${DAY_NAMES[nextBlock.block.dayOfWeek]} at ${nextBlock.block.startTime}`}
            </span>
            <span className="text-xs font-medium text-[var(--muted)]">
              {TECHNIQUE_LABELS[nextBlock.block.technique]} ·{" "}
              {nextBlock.block.durationMinutes} min
            </span>
          </div>

          <h2 className="mt-3 text-xl font-bold text-[var(--text)]">
            {nextBlock.block.courseCode} — {nextBlock.block.courseTitle}
          </h2>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() =>
                navigate(`/learn?course=${nextBlock.block.courseId}`)
              }
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-transform active:scale-[0.98] sm:flex-none"
            >
              <Play className="h-4 w-4" />
              Start Session
            </button>

            <button
              type="button"
              onClick={() =>
                navigate(
                  `/learn?warmup=1&course=${nextBlock.block.courseId}`
                )
              }
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm font-semibold text-[var(--text)] transition-transform active:scale-[0.98]"
            >
              <Timer className="h-4 w-4 text-[var(--highlight)]" />
              5-Min Warmup
            </button>

            {nextBlock.isToday && (
              <button
                type="button"
                onClick={() => toggleBlockDone(nextBlock.block.id, today)}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 text-xs font-semibold text-[var(--muted)] hover:border-emerald-600 hover:text-emerald-600"
              >
                <CheckCircle2 className="h-4 w-4" />
                Mark Done
              </button>
            )}
          </div>
        </section>
      ) : (
        <section
          aria-label="Get Started"
          className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-soft-text)]">
            <Sparkles className="h-3.5 w-3.5" />
            Guided Study System
          </span>
          <h2 className="mt-3 text-xl font-bold text-[var(--text)]">
            Build your weekly study timetable in 60 seconds
          </h2>
          <p className="mt-1.5 max-w-xl text-sm text-[var(--muted)]">
            Pick your UMaT courses and exam dates. We generate a balanced weekly
            study plan with active recall prompts and phone push reminders.
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/timetable")}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-fg)] transition-transform active:scale-[0.98]"
            >
              Create Study Timetable
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate("/learn?tab=playbook")}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-sm font-semibold text-[var(--text)]"
            >
              Learn Study Techniques
            </button>
          </div>
        </section>
      )}

      {/* Consistency Strip */}
      <section
        aria-label="Consistency Summary"
        className="grid grid-cols-3 gap-3"
      >
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
            <Flame className="h-4 w-4 text-[var(--highlight)]" />
            <span>Streak</span>
          </div>
          <p className="tabular-nums mt-1.5 text-xl font-bold text-[var(--text)]">
            {progress.streakDays}d
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
            <CheckCircle2 className="h-4 w-4 text-[var(--accent)]" />
            <span>This Week</span>
          </div>
          <p className="tabular-nums mt-1.5 text-xl font-bold text-[var(--text)]">
            {commitment.totalCount > 0 ? `${commitment.percentage}%` : "—"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/timetable")}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 text-left hover:border-[var(--accent)]"
        >
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
            <CalendarClock className="h-4 w-4 text-[var(--accent)]" />
            <span>Next Exam</span>
          </div>
          <p className="tabular-nums mt-1.5 truncate text-xl font-bold text-[var(--text)]">
            {nearestExam
              ? nearestExam.days === 0
                ? "Today"
                : `${nearestExam.days}d`
              : "Set date"}
          </p>
        </button>
      </section>

      {/* No-Guilt Missed Session Recovery */}
      {missedBlock && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--highlight-soft)] p-4">
          <div>
            <p className="text-xs font-semibold text-[var(--text)]">
              Missed {missedBlock.courseCode} yesterday?
            </p>
            <p className="text-xs text-[var(--muted)]">
              Shift it to today without losing momentum.
            </p>
          </div>
          <button
            type="button"
            onClick={() => rescheduleBlock(missedBlock.id, todayDow)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] shadow-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Move to Today
          </button>
        </section>
      )}

      {/* Due Review Queue */}
      {dueReviews.length > 0 && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div>
            <p className="text-sm font-bold text-[var(--text)]">
              {dueReviews.length} tricky topic{dueReviews.length > 1 ? "s" : ""}{" "}
              ready for quick review
            </p>
            <p className="text-xs text-[var(--muted)]">
              Short 3-minute recall prevents forgetting before exam week.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/learn?tab=review")}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-4 py-2 text-xs font-semibold text-[var(--accent-soft-text)]"
          >
            Review Now
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      )}

      {/* Quick Course Shelf */}
      <section aria-label="Courses">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold text-[var(--text)]">
            {progress.selectedCourseIds.length > 0
              ? "My Pinned Courses"
              : selectedLevel !== "ALL" || selectedProgram !== "ALL"
              ? "Recommended UMaT Courses"
              : "UMaT Course Highlights"}
          </h2>
          <Link
            to="/library"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            Browse All ({catalog.courses.length}) <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {featuredCourses.map((course) => {
            const count = catalog.resources.filter(
              (r) => r.courseId === course.id
            ).length;
            return (
              <Link
                key={course.id}
                to={`/library/${course.id}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--accent)]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="inline-block rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent)]">
                      {course.code}
                    </span>
                    <span className="text-[11px] text-[var(--muted)]">
                      {course.level}
                    </span>
                  </div>
                  <h3 className="mt-1.5 truncate text-sm font-bold text-[var(--text)]">
                    {course.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    {count > 0
                      ? `${count} past paper${count > 1 ? "s" : ""} & files`
                      : "Will be available soon"}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[var(--muted)]" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Leader Initiative Attribution Card */}
      <LeaderAttributionCard
        branding={branding}
        onOpenModal={() => setInitiativeOpen(true)}
      />
    </div>
  );
}
