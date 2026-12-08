import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  BellOff,
  CalendarClock,
  Check,
  CheckCircle2,
  Play,
  Plus,
  RefreshCw,
  Search,
  Share,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { UMAT_LEVELS, type StudyTechnique } from "../../shared/types";
import { useApp } from "../context/AppContext";
import { cn, pluralize } from "../lib/format";
import {
  DAY_NAMES,
  FULL_DAY_NAMES,
  TECHNIQUE_LABELS,
  generateTimetableBlocks,
  localDateISO,
  type StudyWindow,
} from "../lib/storage";
import {
  isIOSDevice,
  isStandaloneMode,
  sendTestReminderNotification,
  subscribeDeviceToPush,
} from "../lib/push";
import { SelectField } from "../components/ui/SelectField";

const QUARTER_HOUR_TIMES = Array.from({ length: 18 * 4 }, (_, idx) => {
  const totalMin = 6 * 60 + idx * 15; // 06:00 to 23:45
  const h = String(Math.floor(totalMin / 60)).padStart(2, "0");
  const m = String(totalMin % 60).padStart(2, "0");
  return `${h}:${m}`;
});

const PICKER_CAP = 40;

export function TimetablePage() {
  const {
    catalog,
    progress,
    deviceId,
    toggleCourseSelection,
    setTimetableBlocks,
    toggleBlockDone,
    rescheduleBlock,
    toggleBlockNotify,
    deleteBlock,
    setInstallOpen,
  } = useApp();
  const navigate = useNavigate();

  const todayDow = new Date().getDay();
  const todayISO = localDateISO();

  const [selectedDay, setSelectedDay] = useState<number>(todayDow);
  const [showBuilder, setShowBuilder] = useState(progress.blocks.length === 0);
  const [courseSearch, setCourseSearch] = useState("");
  const [pickerLevel, setPickerLevel] = useState<string>(
    progress.preferredLevel || "ALL"
  );
  const [pickerLimit, setPickerLimit] = useState(PICKER_CAP);

  const [preferredWindow, setPreferredWindow] =
    useState<StudyWindow>("evening");
  const [sessionsPerDay, setSessionsPerDay] = useState<1 | 2>(1);
  const [durationMinutes, setDurationMinutes] = useState<number>(45);

  const [showAddCustom, setShowAddCustom] = useState(false);
  const [customCourseId, setCustomCourseId] = useState(
    catalog.courses[0]?.id || ""
  );
  const [customTime, setCustomTime] = useState("19:00");
  const [customTechnique, setCustomTechnique] =
    useState<StudyTechnique>("active_recall");

  const [pushMessage, setPushMessage] = useState<string | null>(null);
  const [pushBusy, setPushBusy] = useState(false);

  const iosBrowser = isIOSDevice() && !isStandaloneMode();

  const pickerCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    const list = catalog.courses.filter((c) => {
      if (pickerLevel !== "ALL" && c.level !== pickerLevel) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.department.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      const aSel = progress.selectedCourseIds.includes(a.id) ? 0 : 1;
      const bSel = progress.selectedCourseIds.includes(b.id) ? 0 : 1;
      return aSel - bSel;
    });
  }, [
    catalog.courses,
    courseSearch,
    pickerLevel,
    progress.selectedCourseIds,
  ]);

  const dayBlocks = useMemo(() => {
    return progress.blocks
      .filter((b) => b.dayOfWeek === selectedDay)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [progress.blocks, selectedDay]);

  const handleGenerate = () => {
    const blocks = generateTimetableBlocks({
      courses: catalog.courses,
      selectedCourseIds: progress.selectedCourseIds,
      exams: progress.exams,
      preferredWindow,
      sessionsPerDay,
      durationMinutes,
    });
    setTimetableBlocks(blocks);
    setShowBuilder(false);
    toast.success(
      `Generated ${pluralize(blocks.length, "study slot")} for your week.`
    );
  };

  const handleAddCustom = () => {
    const course = catalog.courses.find((c) => c.id === customCourseId);
    if (!course) return;
    const nextBlock = {
      id: `blk-custom-${Date.now().toString(36)}`,
      courseId: course.id,
      courseCode: course.code,
      courseTitle: course.title,
      dayOfWeek: selectedDay,
      startTime: customTime,
      durationMinutes,
      technique: customTechnique,
      completedDates: [],
      notify: true,
    };
    setTimetableBlocks([...progress.blocks, nextBlock]);
    setShowAddCustom(false);
    toast.success(
      `Added ${course.code} on ${FULL_DAY_NAMES[selectedDay]} at ${customTime}.`
    );
  };

  const handleEnablePush = async () => {
    setPushBusy(true);
    try {
      const result = await subscribeDeviceToPush({
        deviceId,
        blocks: progress.blocks,
      });
      setPushMessage(result.message);
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    } finally {
      setPushBusy(false);
    }
  };

  const handleTestPush = async () => {
    setPushBusy(true);
    try {
      const result = await sendTestReminderNotification(deviceId);
      setPushMessage(result.message);
      if (result.ok) toast.success(result.message);
      else toast.error(result.message);
    } finally {
      setPushBusy(false);
    }
  };

  return (
    <div className="min-w-0 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold text-[var(--text)]">
            Study Timetable
          </h1>
          <p className="mt-0.5 text-sm text-[var(--muted)]">
            Stay committed to your weekly study slots with zero-guilt recovery.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowBuilder((v) => !v)}
            className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
          >
            <Sparkles className="h-4 w-4 text-[var(--accent)]" />
            {showBuilder ? "Hide Builder" : "Auto-Build"}
          </button>
          <button
            type="button"
            onClick={() => setShowAddCustom((v) => !v)}
            className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-fg)]"
          >
            <Plus className="h-4 w-4" />
            Add Slot
          </button>
        </div>
      </div>

      {/* Guided Timetable Builder (Searchable Course Picker replaces 195-pill wall) */}
      {showBuilder && (
        <section
          aria-label="Timetable Builder"
          className="space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[var(--text)]">
                  1. Pick Courses You Want to Study
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Courses with upcoming exam dates automatically get extra weekly
                  priority.
                </p>
              </div>
              <span className="tabular-nums shrink-0 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-soft-text)]">
                {progress.selectedCourseIds.length} selected
              </span>
            </div>

            {/* Search & Level Filter */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex h-11 flex-1 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 focus-within:border-[var(--accent)]">
                <Search className="h-4 w-4 shrink-0 text-[var(--muted)]" />
                <input
                  type="search"
                  value={courseSearch}
                  onChange={(e) => {
                    setCourseSearch(e.target.value);
                    setPickerLimit(PICKER_CAP);
                  }}
                  placeholder="Filter courses by code or name..."
                  className="w-full min-w-0 bg-transparent text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {["ALL", ...UMAT_LEVELS].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setPickerLevel(lvl);
                      setPickerLimit(PICKER_CAP);
                    }}
                    className={cn(
                      "pressable min-h-[38px] rounded-full px-3 text-[11px] font-semibold",
                      pickerLevel === lvl
                        ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:border-[var(--accent)]"
                    )}
                  >
                    {lvl === "ALL" ? "All" : lvl.replace("Level ", "L")}
                  </button>
                ))}
              </div>
            </div>

            {/* Contained Scrollable Course Picker */}
            <div className="max-h-64 divide-y divide-[var(--border)] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]">
              {pickerCourses.length === 0 ? (
                <p className="p-4 text-center text-xs text-[var(--muted)]">
                  No courses match your search filter.
                </p>
              ) : (
                pickerCourses.slice(0, pickerLimit).map((c) => {
                  const active = progress.selectedCourseIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleCourseSelection(c.id)}
                      className={cn(
                        "flex min-h-[44px] w-full items-center justify-between gap-3 px-3.5 py-2 text-left transition-colors",
                        active
                          ? "bg-[var(--accent-soft)]/70 text-[var(--text)]"
                          : "hover:bg-[var(--surface)]"
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-[var(--accent)]">
                            {c.code}
                          </span>
                          <span className="text-[11px] text-[var(--muted)]">
                            {c.level}
                          </span>
                        </div>
                        <p className="truncate text-xs font-semibold text-[var(--text)]">
                          {c.title}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border",
                          active
                            ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                            : "border-[var(--border)] bg-[var(--surface)] text-transparent"
                        )}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  );
                })
              )}
              {pickerCourses.length > pickerLimit && (
                <button
                  type="button"
                  onClick={() => setPickerLimit((n) => n + PICKER_CAP)}
                  className="w-full py-2.5 text-center text-xs font-semibold text-[var(--accent)] hover:bg-[var(--surface)]"
                >
                  Show more ({pickerCourses.length - pickerLimit} remaining)
                </button>
              )}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                Preferred Study Window
              </label>
              <SelectField
                value={preferredWindow}
                onChange={(e) =>
                  setPreferredWindow(e.target.value as StudyWindow)
                }
              >
                <option value="morning">Morning (07:00 – 10:00)</option>
                <option value="afternoon">Afternoon (13:30 – 16:30)</option>
                <option value="evening">Evening (18:00 – 20:45)</option>
                <option value="night">Night (20:30 – 22:15)</option>
              </SelectField>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                Daily Sessions
              </label>
              <SelectField
                value={sessionsPerDay}
                onChange={(e) =>
                  setSessionsPerDay(Number(e.target.value) as 1 | 2)
                }
              >
                <option value={1}>1 focused block / day</option>
                <option value={2}>2 focused blocks / day</option>
              </SelectField>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--muted)]">
                Block Length
              </label>
              <SelectField
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
              >
                <option value={25}>25 minutes (Pomodoro)</option>
                <option value={45}>45 minutes (Standard)</option>
                <option value={60}>60 minutes (Deep Study)</option>
              </SelectField>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            className="pressable inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
          >
            <CalendarClock className="h-4 w-4" />
            Generate Weekly Timetable
          </button>
        </section>
      )}

      {/* Custom Slot Form */}
      {showAddCustom && (
        <section className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-sm font-bold text-[var(--text)]">
            Add Block on {FULL_DAY_NAMES[selectedDay]}
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <SelectField
              aria-label="Course for custom block"
              value={customCourseId}
              onChange={(e) => setCustomCourseId(e.target.value)}
            >
              {catalog.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </SelectField>

            <SelectField
              aria-label="Start time"
              value={customTime}
              onChange={(e) => setCustomTime(e.target.value)}
            >
              {QUARTER_HOUR_TIMES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </SelectField>

            <SelectField
              aria-label="Study technique"
              value={customTechnique}
              onChange={(e) =>
                setCustomTechnique(e.target.value as StudyTechnique)
              }
            >
              {Object.entries(TECHNIQUE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </SelectField>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddCustom(false)}
              className="pressable min-h-[44px] rounded-xl border border-[var(--border)] px-4 text-xs font-semibold text-[var(--muted)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAddCustom}
              className="pressable min-h-[44px] rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
            >
              Save Slot
            </button>
          </div>
        </section>
      )}

      {/* Day Tabs (Mon-Sun) — Clean 7-column week strip without horizontal scrollbar */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5">
        <div className="grid grid-cols-7 gap-1">
          {[1, 2, 3, 4, 5, 6, 0].map((dow) => {
            const count = progress.blocks.filter(
              (b) => b.dayOfWeek === dow
            ).length;
            const active = selectedDay === dow;
            return (
              <button
                key={dow}
                type="button"
                onClick={() => setSelectedDay(dow)}
                aria-label={`${FULL_DAY_NAMES[dow]} (${count > 0 ? pluralize(count, "slot") : "Rest"})`}
                className={cn(
                  "pressable flex min-h-[52px] min-w-0 flex-col items-center justify-center rounded-xl px-0.5 text-[11px] font-semibold sm:px-1.5 sm:text-xs",
                  active
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "text-[var(--muted)] hover:bg-[var(--surface-2)]"
                )}
              >
                <span className="truncate">{DAY_NAMES[dow]}</span>
                <span
                  className={cn(
                    "tabular-nums mt-0.5 text-[10px]",
                    active ? "opacity-95" : "text-[var(--muted)]"
                  )}
                >
                  <span className="sm:hidden">
                    {count > 0 ? count : "·"}
                  </span>
                  <span className="hidden sm:inline">
                    {count > 0 ? pluralize(count, "slot") : "Rest"}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Day Schedule */}
      <div className="space-y-3">
        {dayBlocks.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-7 text-center">
            <p className="text-sm font-semibold text-[var(--text)]">
              No sessions scheduled on {FULL_DAY_NAMES[selectedDay]}
            </p>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Use Rest days for catch-up, or tap Add Slot to schedule a study
              block.
            </p>
          </div>
        ) : (
          dayBlocks.map((block) => {
            const doneToday =
              selectedDay === todayDow &&
              block.completedDates.includes(todayISO);
            const nextDow = (block.dayOfWeek + 1) % 7;

            return (
              <div
                key={block.id}
                className="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tabular-nums rounded-lg bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--accent-soft-text)]">
                      {block.startTime}
                    </span>
                    <span className="text-xs font-semibold text-[var(--muted)]">
                      {block.durationMinutes} min ·{" "}
                      {TECHNIQUE_LABELS[block.technique]}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-base font-bold text-[var(--text)] [overflow-wrap:anywhere]">
                    {block.courseCode} — {block.courseTitle}
                  </h3>
                </div>

                <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/learn?course=${block.courseId}`)}
                      className="pressable inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)] sm:flex-none"
                    >
                      <Play className="h-3.5 w-3.5" /> Start
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        toggleBlockDone(block.id, todayISO);
                        toast.success(
                          doneToday
                            ? "Marked session incomplete."
                            : "Checked in! Streak updated."
                        );
                      }}
                      className={cn(
                        "pressable inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold sm:flex-none",
                        doneToday
                          ? "border-transparent bg-[var(--success-soft)] text-[var(--success-text)]"
                          : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent)]"
                      )}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {doneToday ? "Done" : "Check In"}
                    </button>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        rescheduleBlock(block.id, nextDow);
                        toast.success(`Moved slot to ${FULL_DAY_NAMES[nextDow]}.`);
                      }}
                      title={`Move to ${DAY_NAMES[nextDow]}`}
                      className="pressable inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]"
                      aria-label={`Reschedule to ${DAY_NAMES[nextDow]}`}
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleBlockNotify(block.id)}
                      title={
                        block.notify
                          ? "Push reminder active"
                          : "Push reminder paused"
                      }
                      className={cn(
                        "pressable inline-flex h-11 w-11 items-center justify-center rounded-xl border",
                        block.notify
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
                          : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                      )}
                      aria-label="Toggle push reminder for block"
                    >
                      {block.notify ? (
                        <Bell className="h-4 w-4" />
                      ) : (
                        <BellOff className="h-4 w-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        deleteBlock(block.id);
                        toast("Study block removed.");
                      }}
                      className="pressable inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:border-rose-400 hover:text-[var(--danger-text)]"
                      aria-label="Delete block"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Phone Push Notification Setup */}
      <section
        id="reminders"
        aria-label="Phone Push Reminders"
        className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5"
      >
        <div className="flex items-start gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
            <Bell className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold text-[var(--text)]">
              Phone Study Push Reminders
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
              Receive reminders on your phone when a timetable session begins
              (checked every 15 minutes on published deploys).
            </p>

            {iosBrowser && (
              <div className="mt-3 rounded-xl border border-[var(--border)] bg-[var(--highlight-soft)] p-3 text-xs text-[var(--text)]">
                <p className="font-semibold">
                  iPhone / iPad Notice: Install First to Unlock Push
                </p>
                <p className="mt-1 text-[var(--muted)]">
                  Tap <Share className="inline h-3.5 w-3.5" /> Share →{" "}
                  <strong>Add to Home Screen</strong>, then launch AskOliver
                  from your Home Screen.{" "}
                  <button
                    type="button"
                    onClick={() => setInstallOpen(true)}
                    className="font-semibold text-[var(--accent)] underline"
                  >
                    Show Install Steps
                  </button>
                </p>
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={pushBusy}
                onClick={() => void handleEnablePush()}
                className="pressable inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-text)]"
              >
                <Bell className="h-4 w-4" />
                Enable Phone Push Alerts
              </button>

              <button
                type="button"
                disabled={pushBusy}
                onClick={() => void handleTestPush()}
                className="pressable inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-text)]"
              >
                Send Test Notification
              </button>
            </div>

            {pushMessage && (
              <p className="mt-3 text-xs font-medium text-[var(--accent)]">
                {pushMessage}
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
