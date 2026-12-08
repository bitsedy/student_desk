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
import { toast } from "sonner";
import { useApp } from "../context/AppContext";
import { cn } from "../lib/format";
import { localDateISO } from "../lib/storage";
import { SelectField } from "../components/ui/SelectField";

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
          toast.success(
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
      note:
        newTopicNote.trim() || "Review core explanation and solved example.",
      difficulty: "hard",
      nextReviewISO: todayISO,
    });
    setNewTopicTitle("");
    setNewTopicNote("");
    toast.success("Added topic to your spaced-repetition queue.");
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="min-w-0 space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--text)]">
          Learn & Focus
        </h1>
        <p className="mt-0.5 text-sm text-[var(--muted)]">
          Build daily focus habits, practice proven study methods, and review
          tough topics.
        </p>
      </div>

      {/* Segmented Navigation */}
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-1">
        <button
          type="button"
          onClick={() => {
            setTab("focus");
            setSearchParams({}, { replace: true });
          }}
          className={cn(
            "pressable min-h-[44px] rounded-xl px-1.5 text-xs font-semibold sm:text-sm",
            tab === "focus"
              ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
              : "text-[var(--muted)]"
          )}
        >
          Focus Timer
        </button>
        <button
          type="button"
          onClick={() => setTab("review")}
          className={cn(
            "pressable tabular-nums min-h-[44px] rounded-xl px-1.5 text-xs font-semibold sm:text-sm",
            tab === "review"
              ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
              : "text-[var(--muted)]"
          )}
        >
          Review ({progress.reviewQueue.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("playbook")}
          className={cn(
            "pressable min-h-[44px] rounded-xl px-1.5 text-xs font-semibold sm:text-sm",
            tab === "playbook"
              ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
              : "text-[var(--muted)]"
          )}
        >
          How to Learn
        </button>
      </div>

      {/* FOCUS STUDIO */}
      {tab === "focus" && (
        <section className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 text-center sm:p-6">
          <div className="mx-auto flex max-w-md flex-wrap justify-center gap-2">
            {(Object.keys(MODE_CONFIG) as FocusMode[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => switchMode(k)}
                className={cn(
                  "pressable min-h-[44px] rounded-full px-4 text-xs font-semibold",
                  mode === k
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:border-[var(--accent)]"
                )}
              >
                {MODE_CONFIG[k].label}
              </button>
            ))}
          </div>

          <div className="mx-auto mt-5 max-w-xs text-left">
            <label
              htmlFor="focus-course"
              className="mb-1.5 block text-center text-xs font-semibold text-[var(--muted)]"
            >
              Studying Course
            </label>
            <SelectField
              id="focus-course"
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
            >
              <option value="">General Study Session</option>
              {catalog.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.title}
                </option>
              ))}
            </SelectField>
          </div>

          <div className="my-7">
            <p className="tabular-nums text-5xl font-extrabold tracking-tight text-[var(--text)] sm:text-6xl">
              {mm}:{ss}
            </p>
            <p className="mx-auto mt-2 max-w-md text-xs text-[var(--muted)]">
              {MODE_CONFIG[mode].tip}
            </p>
          </div>

          <div className="mx-auto flex max-w-sm flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="pressable inline-flex min-h-[46px] min-w-[144px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-fg)]"
            >
              {running ? (
                <>
                  <Pause className="h-4 w-4 shrink-0" /> Pause
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 shrink-0" /> Start Focus
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(MODE_CONFIG[mode].minutes * 60);
              }}
              className="pressable inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]"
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
                toast.success(
                  `Logged ${elapsed} min! Keep returning daily to strengthen recall.`
                );
              }}
              className="pressable inline-flex min-h-[46px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
            >
              <Check className="h-4 w-4 shrink-0 text-[var(--success-text)]" />
              Log Done
            </button>
          </div>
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
                className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              />
              <input
                type="text"
                value={newTopicNote}
                onChange={(e) => setNewTopicNote(e.target.value)}
                placeholder="Quick cue or formula hint..."
                className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              />
            </div>
            <button
              type="button"
              onClick={handleAddManualReview}
              disabled={!newTopicTitle.trim()}
              className="pressable mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-text)]"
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
                While solving past questions in Library, flag tricky items to
                review them here automatically.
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
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-soft-text)]">
                            {item.courseCode}
                          </span>
                          <span
                            className={cn(
                              "text-[11px] font-semibold",
                              isDue
                                ? "text-[var(--highlight)]"
                                : "text-[var(--muted)]"
                            )}
                          >
                            {isDue
                              ? "Due for review"
                              : `Next: ${item.nextReviewISO}`}
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-sm font-bold text-[var(--text)] [overflow-wrap:anywhere]">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs text-[var(--muted)] [overflow-wrap:anywhere]">
                          {item.note}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          removeReviewItem(item.id);
                          toast("Removed from review queue.");
                        }}
                        className="pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--muted)] hover:border-rose-400 hover:text-[var(--danger-text)]"
                        aria-label="Delete review item"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2 border-t border-[var(--border)] pt-3">
                      <button
                        type="button"
                        onClick={() => gradeReviewItem(item.id, "hard")}
                        className="pressable min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
                      >
                        Still Hard (+1d)
                      </button>
                      <button
                        type="button"
                        onClick={() => gradeReviewItem(item.id, "medium")}
                        className="pressable min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
                      >
                        Good (+3d)
                      </button>
                      <button
                        type="button"
                        onClick={() => gradeReviewItem(item.id, "mastered")}
                        className="pressable min-h-[44px] rounded-xl bg-[var(--accent-soft)] px-3.5 text-xs font-semibold text-[var(--accent-soft-text)]"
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
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
                  {card.id === "five-min-rule" ? (
                    <Clock className="h-4.5 w-4.5" />
                  ) : card.id === "active-recall" ? (
                    <Brain className="h-4.5 w-4.5" />
                  ) : (
                    <Sparkles className="h-4.5 w-4.5" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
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
                    className="pressable mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent-soft)] px-4 text-xs font-semibold text-[var(--accent-soft-text)]"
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
