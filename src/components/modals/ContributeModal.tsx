import React, { useEffect, useState } from "react";
import { CheckCircle2, Link2, ShieldAlert, Upload, X } from "lucide-react";
import {
  UMAT_LEVELS,
  UMAT_SEMESTERS,
  type ResourceCategory,
} from "../../../shared/types";
import { UMAT_PROGRAMS } from "../../../shared/umatPrograms";
import { useApp } from "../../context/AppContext";
import { fileToBase64 } from "../../lib/files";

export function ContributeModal() {
  const { contributeModalState, closeContributeModal, progress } = useApp();
  const { open, preset } = contributeModalState;

  const [program, setProgram] = useState(progress.preferredProgram || "GEN");
  const [level, setLevel] = useState(progress.preferredLevel || "Level 100");
  const [semester, setSemester] = useState(
    progress.preferredSemester || "First Semester"
  );
  const [courseCode, setCourseCode] = useState("");
  const [courseTitle, setCourseTitle] = useState("");
  const [category, setCategory] = useState<ResourceCategory>("past_quiz");
  const [title, setTitle] = useState("");
  const [yearOrTerm, setYearOrTerm] = useState("2025");
  const [mode, setMode] = useState<"file" | "link">("file");
  const [rawUrl, setRawUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [contributorName, setContributorName] = useState("");
  const [contributorNote, setContributorNote] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setProgram(preset?.program || progress.preferredProgram || "GEN");
    setLevel(preset?.level || progress.preferredLevel || "Level 100");
    setSemester(
      preset?.semester || progress.preferredSemester || "First Semester"
    );
    setCourseCode(preset?.courseCode || "");
    setCourseTitle(preset?.courseTitle || "");
    setCategory(preset?.category || "past_quiz");
    setYearOrTerm(preset?.yearOrTerm || "2025");
    setTitle("");
    setRawUrl("");
    setSelectedFile(null);
    setContributorNote("");
    setError(null);
    setSubmittedMsg(null);
  }, [
    open,
    preset,
    progress.preferredLevel,
    progress.preferredProgram,
    progress.preferredSemester,
  ]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!courseCode.trim() && !courseTitle.trim()) {
      setError("Please enter the course code or course title.");
      return;
    }

    const derivedTitle =
      title.trim() ||
      (selectedFile
        ? selectedFile.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ")
        : `${courseCode || courseTitle} ${category.replace("_", " ")}`);

    if (mode === "file" && !selectedFile) {
      setError("Please select a file to upload or switch to Google Drive link.");
      return;
    }

    if (mode === "link" && !rawUrl.trim()) {
      setError("Please paste a valid Google Drive or document link.");
      return;
    }

    setBusy(true);
    try {
      let filePayload:
        | { fileName: string; mimeType: string; dataBase64: string }
        | undefined;
      if (mode === "file" && selectedFile) {
        if (selectedFile.size > 4 * 1024 * 1024) {
          setError(
            "File exceeds 4 MB. Upload large documents to Google Drive and paste the link instead."
          );
          setBusy(false);
          return;
        }
        const dataBase64 = await fileToBase64(selectedFile);
        filePayload = {
          fileName: selectedFile.name,
          mimeType: selectedFile.type,
          dataBase64,
        };
      }

      const res = await fetch("/api/contributions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          program,
          level,
          semester,
          courseId: preset?.courseId,
          courseCode: courseCode.trim().toUpperCase(),
          courseTitle: courseTitle.trim() || courseCode.trim().toUpperCase(),
          title: derivedTitle,
          category,
          yearOrTerm: yearOrTerm.trim(),
          rawUrl: mode === "link" ? rawUrl.trim() : undefined,
          file: filePayload,
          contributorName: contributorName.trim() || undefined,
          contributorNote: contributorNote.trim() || undefined,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        message?: string;
      };
      if (!res.ok) {
        setError(data.error || "Could not submit your contribution.");
        return;
      }

      setSubmittedMsg(
        data.message ||
          "Thank you! Your submission was sent to the Admin for review before publishing."
      );
    } catch {
      setError("Network error while sending submission.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Contribute Past Question or Quiz"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--text)]">
              Contribute a Past Question or Quiz
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Help fellow UMaT students by sharing missing quizzes, tests, exams, or handouts.
            </p>
          </div>
          <button
            type="button"
            onClick={closeContributeModal}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--muted)]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs text-[var(--muted)]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
          <span>
            For quality and accuracy, contributions{" "}
            <strong className="text-[var(--text)]">
              do not appear immediately
            </strong>
            . Everything is reviewed first by the Admin before going live.
          </span>
        </div>

        {submittedMsg ? (
          <div className="mt-5 space-y-4 rounded-2xl border border-emerald-600/30 bg-emerald-50/70 p-5 text-center dark:bg-emerald-950/30">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <p className="text-sm font-bold text-[var(--text)]">
              Sent for Admin Review
            </p>
            <p className="text-xs text-[var(--muted)]">{submittedMsg}</p>
            <button
              type="button"
              onClick={closeContributeModal}
              className="min-h-[42px] w-full rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3">
            <div className="grid gap-2.5 sm:grid-cols-3">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--muted)]">
                  Programme
                </label>
                <select
                  value={program}
                  onChange={(e) => setProgram(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-2 text-xs font-semibold text-[var(--text)]"
                >
                  {UMAT_PROGRAMS.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.code} — {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--muted)]">
                  Level
                </label>
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-2 text-xs font-semibold text-[var(--text)]"
                >
                  {UMAT_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--muted)]">
                  Semester
                </label>
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-2 text-xs font-semibold text-[var(--text)]"
                >
                  {UMAT_SEMESTERS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                required
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="Course Code (e.g. CE 256)"
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-xs text-[var(--text)]"
              />
              <input
                type="text"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder="Course Name (e.g. Operating Systems)"
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-xs text-[var(--text)]"
              />
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as ResourceCategory)
                }
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-xs font-semibold text-[var(--text)]"
              >
                <option value="past_quiz">Past Quiz / Test</option>
                <option value="past_exam">Past Exam Paper</option>
                <option value="handout">Course Handout / Notes</option>
                <option value="ppt">PowerPoint / Slides</option>
                <option value="project">Project Presentation</option>
              </select>
              <input
                type="text"
                value={yearOrTerm}
                onChange={(e) => setYearOrTerm(e.target.value)}
                placeholder="Year (e.g. 2025)"
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-xs text-[var(--text)]"
              />
            </div>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Paper title (e.g. Quiz 1 - 2025 Mid-Sem)"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-xs text-[var(--text)]"
            />

            {/* Upload vs Link toggle */}
            <div className="grid grid-cols-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1">
              <button
                type="button"
                onClick={() => setMode("file")}
                className={`min-h-[36px] rounded-lg text-xs font-semibold ${
                  mode === "file"
                    ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                    : "text-[var(--muted)]"
                }`}
              >
                Upload File (≤ 4 MB)
              </button>
              <button
                type="button"
                onClick={() => setMode("link")}
                className={`min-h-[36px] rounded-lg text-xs font-semibold ${
                  mode === "link"
                    ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                    : "text-[var(--muted)]"
                }`}
              >
                Paste Drive Link
              </button>
            </div>

            {mode === "file" ? (
              <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[var(--border)] bg-[var(--surface-2)] p-4 text-center hover:border-[var(--accent)]">
                <Upload className="h-5 w-5 text-[var(--accent)]" />
                <span className="text-xs font-semibold text-[var(--text)]">
                  {selectedFile
                    ? `${selectedFile.name} (${Math.round(selectedFile.size / 1024)} KB)`
                    : "Choose PDF, Word, Slides, or Photo"}
                </span>
                <input
                  type="file"
                  accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp"
                  onChange={(e) =>
                    setSelectedFile(e.target.files?.[0] || null)
                  }
                  className="hidden"
                />
              </label>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2">
                <Link2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <input
                  type="url"
                  value={rawUrl}
                  onChange={(e) => setRawUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/..."
                  className="w-full bg-transparent text-xs text-[var(--text)] focus:outline-none"
                />
              </div>
            )}

            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                value={contributorName}
                onChange={(e) => setContributorName(e.target.value)}
                placeholder="Your name (optional credit)"
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)]"
              />
              <input
                type="text"
                value={contributorNote}
                onChange={(e) => setContributorNote(e.target.value)}
                placeholder="Note for admin (optional)"
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)]"
              />
            </div>

            {error && (
              <p className="text-xs font-semibold text-rose-600">{error}</p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] w-full rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-fg)] disabled:opacity-60"
            >
              {busy ? "Sending to Admin..." : "Submit for Admin Review"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
