import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Brain,
  Check,
  Clock,
  Layers,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import { localDateISO } from "../lib/storage";

type FocusMode = "warmup" | "pomodoro" | "deep";

const MODE_CONFIG: Record<
  FocusMode,
  { label: string; minutes: number; tip: string }
> = {
  warmup: {
    label: "5-Min Warmup",
    minutes: 5,
    tip: "Beat procrastination: tell yourself you only have to study for 5 minutes.",
  },
  pomodoro: {
    label: "Pomodoro (25m)",
    minutes: 25,
    tip: "25 minutes focused study, then take a 5-minute stretch away from your screen.",
  },
  deep: {
    label: "Deep Study (50m)",
    minutes: 50,
    tip: "Ideal for solving full past exam papers under quiet test conditions.",
  },
};

const PLAYBOOK_CARDS = [
  {
    id: "active-recall",
    title: "Active Recall (Stop Re-Reading)",
    summary:
      "Close your handout after reading a section and write down every key idea from memory. Only check notes to fill gaps.",
    actionLabel: "Start 25m Active Recall",
    actionType: "focus" as const,
    mode: "pomodoro" as FocusMode,
  },
  {
    id: "past-papers",
    title: "Past-Paper Reverse Engineering",
    summary:
      "Attempt past quiz and exam questions before revising. Questions reveal what examiners actually emphasize.",
    actionLabel: "Open Course Past Questions",
    actionType: "library" as const,
    mode: "deep" as FocusMode,
  },
  {
    id: "spaced-rep",
    title: "Spaced Repetition (1d → 3d → 7d)",
    summary:
      "Flag hard questions while solving past papers and review them tomorrow, then 3 days later, then next week.",
    actionLabel: "Open My Review Queue",
    actionType: "review" as const,
    mode: "warmup" as FocusMode,
  },
  {
    id: "feynman",
    title: "Feynman Teach-Back Method",
    summary:
      "Explain a tough concept out loud in plain words as if teaching a classmate. Wherever you hesitate is what to re-study.",
    actionLabel: "Practice Now",
    actionType: "focus" as const,
    mode: "pomodoro" as FocusMode,
  },
  {
    id: "five-min-rule",
    title: "5-Minute Anti-Procrastination Rule",
    summary:
      "Low energy? Commit to just 5 minutes with the Warmup Timer. Starting is the hardest step—momentum follows.",
    actionLabel: "Start 5-Min Warmup",
    actionType: "focus" as const,
    mode: "warmup" as FocusMode,
  },
];

function playSoftChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.55);
  } catch {
    // Ignore audio context block
  }
}

export function LearnPage() {
  const {
    catalog,
    progress,
    logStudySession,
    addReviewItem,
    gradeReviewItem,
    removeReviewItem,
  } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialTab =
    searchParams.get("tab") === "review"
      ? "review"
      : searchParams.get("tab") === "playbook"
      ? "playbook"
      : "focus";
  const initialMode: FocusMode =
    searchParams.get("warmup") === "1" ? "warmup" : "pomodoro";

  const [tab, setTab] = useState<"focus" | "review" | "playbook">(initialTab);
  const [mode, setMode] = useState<FocusMode>(initialMode);
  const [courseId, setCourseId] = useState<string>(
    searchParams.get("course") || catalog.courses[0]?.id || ""
  );
  const [secondsLeft, setSecondsLeft] = useState(
    MODE_CONFIG[initialMode].minutes * 60
  );
  const [running, setRunning] = useState(false);
  const [sessionToast, setSessionToast] = useState<string | null>(null);

  // Manual Review Item Form
  const [newTopicTitle, setNewTopicTitle] = useState("");
  const [newTopicNote, setNewTopicNote] = useState("");

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "review" || t === "playbook" || t === "focus") {
      setTab(t);
    }
    if (searchParams.get("warmup") === "1") {
      setTab("focus");
      setMode("warmup");
      setSecondsLeft(MODE_CONFIG.warmup.minutes * 60);
    }
    const c = searchParams.get("course");
    if (c) setCourseId(c);
  }, [searchParams]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playSoftChime();
          logStudySession(
            MODE_CONFIG[mode].minutes,
            courseId || undefined,
            MODE_CONFIG[mode].label
          );
          setSessionToast(
            `Logged ${MODE_CONFIG[mode].minutes} min! Your study streak is updated.`
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, courseId, logStudySession]);

  const switchMode = (next: FocusMode) => {
    setRunning(false);
    setMode(next);
    setSecondsLeft(MODE_CONFIG[next].minutes * 60);
    setSessionToast(null);
  };

  const todayISO = localDateISO();
  const sortedReviews = useMemo(() => {
    return [...progress.reviewQueue].sort((a, b) =>
      a.nextReviewISO.localeCompare(b.nextReviewISO)
    );
  }, [progress.reviewQueue]);

  const handleAddManualReview = () => {
    if (!newTopicTitle.trim()) return;
    const course = catalog.courses.find((c) => c.id === courseId);
    addReviewItem({
      resourceId: "manual",
      courseId: course?.id || "general",
      courseCode: course?.code || "Study",
      title: newTopicTitle.trim(),
      note: newTopicNote.trim() || "Review core explanation and solved example.",
      difficulty: "hard",
      nextReviewISO: todayISO,
    });
    setNewTopicTitle("");
    setNewTopicNote("");
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--text)]">
          Learn & Focus
        </h1>
        <p className="mt-0.5 text-sm text-[var(--muted)]">
          Build daily focus habits, practice proven study methods, and review tough topics.
        </p>
      </div>

      {/* Segmented Navigation */}
      <div className="grid grid-cols-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-1">
        <button
          type="button"
          onClick={() => {
            setTab("focus");
            setSearchParams({}, { replace: true });
          }}
          className={`min-h-[42px] rounded-xl text-xs font-semibold sm:text-sm ${
            tab === "focus"
              ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
              : "text-[var(--muted)]"
          }`}
        >
          Focus Timer
        </button>
        <button
          type="button"
          onClick={() => setTab("review")}
          className={`min-h-[42px] rounded-xl text-xs font-semibold sm:text-sm ${
            tab === "review"
              ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
              : "text-[var(--muted)]"
          }`}
        >
          Review ({progress.reviewQueue.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("playbook")}
          className={`min-h-[42px] rounded-xl text-xs font-semibold sm:text-sm ${
            tab === "playbook"
              ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
              : "text-[var(--muted)]"
          }`}
        >
          How to Learn
        </button>
      </div>

      {/* FOCUS STUDIO */}
      {tab === "focus" && (
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 text-center">
          <div className="mx-auto flex max-w-md flex-wrap justify-center gap-2">
            {(Object.keys(MODE_CONFIG) as FocusMode[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => switchMode(k)}
                className={`min-h-[38px] rounded-full px-4 text-xs font-semibold ${
                  mode === k
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
                }`}
              >
                {MODE_CONFIG[k].label}
              </button>
            ))}
          </div>

          <div className="mx-auto mt-5 max-w-xs">
            <label
              htmlFor="focus-course"
              className="block text-xs font-semibold text-[var(--muted)]"
            >
              Studying Course
            </label>
            <select
              id="focus-course"
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-xs font-semibold text-[var(--text)]"
            >
              <option value="">General Study Session</option>
              {catalog.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="my-7">
            <p className="tabular-nums text-6xl font-extrabold tracking-tight text-[var(--text)]">
              {mm}:{ss}
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs text-[var(--muted)]">
              {MODE_CONFIG[mode].tip}
            </p>
          </div>

          <div className="mx-auto flex max-w-sm flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 text-sm font-semibold text-[var(--accent-fg)]"
            >
              {running ? (
                <>
                  <Pause className="h-4 w-4" /> Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" /> Start Focus
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(MODE_CONFIG[mode].minutes * 60);
              }}
              className="inline-flex h-[46px] w-[46px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)]"
              aria-label="Reset timer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setRunning(false);
                const elapsed = Math.max(
                  1,
                  Math.round(
                    (MODE_CONFIG[mode].minutes * 60 - secondsLeft) / 60
                  ) || MODE_CONFIG[mode].minutes
                );
                logStudySession(
                  elapsed,
                  courseId || undefined,
                  MODE_CONFIG[mode].label
                );
                setSessionToast(
                  `Logged ${elapsed} min! Keep returning daily to strengthen recall.`
                );
              }}
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 text-xs font-semibold text-[var(--text)]"
            >
              <Check className="h-4 w-4 text-emerald-600" /> Log Done
            </button>
          </div>

          {sessionToast && (
            <p className="mt-4 text-xs font-semibold text-emerald-600">
              {sessionToast}
            </p>
          )}
        </section>
      )}

      {/* SPACED REPETITION REVIEW QUEUE */}
      {tab === "review" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-sm font-bold text-[var(--text)]">
              Add a Tough Topic or Question to Remember
            </p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                value={newTopicTitle}
                onChange={(e) => setNewTopicTitle(e.target.value)}
                placeholder="Topic or Past Question (e.g. Bayes Theorem Q4)"
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-xs text-[var(--text)]"
              />
              <input
                type="text"
                value={newTopicNote}
                onChange={(e) => setNewTopicNote(e.target.value)}
                placeholder="Quick cue or formula hint..."
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-xs text-[var(--text)]"
              />
            </div>
            <button
              type="button"
              onClick={handleAddManualReview}
              disabled={!newTopicTitle.trim()}
              className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" /> Add to Review Queue
            </button>
          </div>

          {sortedReviews.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
              <Layers className="mx-auto h-8 w-8 text-[var(--muted)]" />
              <p className="mt-3 text-sm font-semibold text-[var(--text)]">
                Your review queue is clear
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                While solving past questions in Library, flag tricky items to review them here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {sortedReviews.map((item) => {
                const isDue = item.nextReviewISO <= todayISO;
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-soft-text)]">
                            {item.courseCode}
                          </span>
                          <span
                            className={`text-[11px] font-semibold ${
                              isDue
                                ? "text-[var(--highlight)]"
                                : "text-[var(--muted)]"
                            }`}
                          >
                            {isDue
                              ? "Due for review"
                              : `Next: ${item.nextReviewISO}`}
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-sm font-bold text-[var(--text)]">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs text-[var(--muted)]">
                          {item.note}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeReviewItem(item.id)}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] hover:text-rose-600"
                        aria-label="Delete review item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--border)] pt-3">
                      <button
                        type="button"
                        onClick={() => gradeReviewItem(item.id, "hard")}
                        className="min-h-[36px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-semibold text-[var(--text)]"
                      >
                        Still Hard (+1d)
                      </button>
                      <button
                        type="button"
                        onClick={() => gradeReviewItem(item.id, "medium")}
                        className="min-h-[36px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-xs font-semibold text-[var(--text)]"
                      >
                        Good (+3d)
                      </button>
                      <button
                        type="button"
                        onClick={() => gradeReviewItem(item.id, "mastered")}
                        className="min-h-[36px] rounded-xl bg-[var(--accent-soft)] px-3 text-xs font-semibold text-[var(--accent-soft-text)]"
                      >
                        Mastered (+7d)
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* HOW TO LEARN PLAYBOOK */}
      {tab === "playbook" && (
        <div className="space-y-3">
          {PLAYBOOK_CARDS.map((card) => (
            <article
              key={card.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              <div className="flex items-start gap-3">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
                  {card.id === "five-min-rule" ? (
                    <Clock className="h-4.5 w-4.5" />
                  ) : card.id === "active-recall" ? (
                    <Brain className="h-4.5 w-4.5" />
                  ) : (
                    <Sparkles className="h-4.5 w-4.5" />
                  )}
                </span>
                <div className="flex-1">
                  <h2 className="text-base font-bold text-[var(--text)]">
                    {card.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                    {card.summary}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (card.actionType === "library") {
                        navigate("/library");
                      } else if (card.actionType === "review") {
                        setTab("review");
                      } else {
                        switchMode(card.mode);
                        setTab("focus");
                      }
                    }}
                    className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-3.5 text-xs font-semibold text-[var(--accent-soft-text)]"
                  >
                    {card.actionLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
