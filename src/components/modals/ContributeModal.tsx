import React, { useEffect, useState } from "react";
import { CheckCircle2, Link2, ShieldAlert, Upload } from "lucide-react";
import { toast } from "sonner";
import {
  UMAT_LEVELS,
  UMAT_SEMESTERS,
  type ResourceCategory,
} from "../../../shared/types";
import { UMAT_PROGRAMS } from "../../../shared/umatPrograms";
import { useApp } from "../../context/AppContext";
import { cn } from "../../lib/format";
import { fileToBase64 } from "../../lib/files";
import { DialogShell } from "../ui/DialogShell";
import { SelectField } from "../ui/SelectField";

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

      const successText =
        data.message ||
        "Thank you! Your submission was sent to the Admin for review before publishing.";
      setSubmittedMsg(successText);
      toast.success("Submitted for Admin review.");
    } catch {
      setError("Network error while sending submission.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <DialogShell
      open={open}
      onOpenChange={(next) => {
        if (!next) closeContributeModal();
      }}
      title="Contribute a Past Question or Quiz"
      description="Help fellow UMaT Essikado Campus students by sharing missing quizzes, tests, exams, watch out questions, or handouts."
      maxWidthClassName="max-w-lg"
    >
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
        <div className="mt-5 space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--success-soft)] p-5 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--success-text)]" />
          <p className="text-sm font-bold text-[var(--text)]">
            Sent for Admin Review
          </p>
          <p className="text-xs text-[var(--success-text)]">{submittedMsg}</p>
          <button
            type="button"
            onClick={closeContributeModal}
            className="pressable min-h-[44px] w-full rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
          >
            Done
          </button>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                Programme
              </label>
              <SelectField
                value={program}
                onChange={(e) => setProgram(e.target.value)}
              >
                {UMAT_PROGRAMS.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </SelectField>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                Level
              </label>
              <SelectField
                value={level}
                onChange={(e) => setLevel(e.target.value)}
              >
                {UMAT_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </SelectField>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[var(--muted)]">
                Semester
              </label>
              <SelectField
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
              >
                {UMAT_SEMESTERS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </SelectField>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              required
              value={courseCode}
              onChange={(e) => setCourseCode(e.target.value)}
              placeholder="Course Code (e.g. CE 256)"
              className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            />
            <input
              type="text"
              value={courseTitle}
              onChange={(e) => setCourseTitle(e.target.value)}
              placeholder="Course Name (e.g. Operating Systems)"
              className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <SelectField
              aria-label="Material category"
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as ResourceCategory)
              }
            >
              <option value="past_quiz">Past Quiz / Test</option>
              <option value="past_exam">Past Exam Paper</option>
              <option value="watch_out">Watch Out / Possible Exam Questions</option>
              <option value="handout">Course Handout / Notes</option>
              <option value="ppt">PowerPoint / Slides</option>
              <option value="project">Project Presentation</option>
            </SelectField>
            <input
              type="text"
              value={yearOrTerm}
              onChange={(e) => setYearOrTerm(e.target.value)}
              placeholder="Year (e.g. 2025)"
              className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            />
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Paper title (e.g. Quiz 1 - 2025 Mid-Sem)"
            className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          />

          {/* Upload vs Link toggle */}
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-1">
            <button
              type="button"
              onClick={() => setMode("file")}
              className={cn(
                "pressable min-h-[40px] rounded-lg text-xs font-semibold",
                mode === "file"
                  ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                  : "text-[var(--muted)]"
              )}
            >
              Upload File (≤ 4 MB)
            </button>
            <button
              type="button"
              onClick={() => setMode("link")}
              className={cn(
                "pressable min-h-[40px] rounded-lg text-xs font-semibold",
                mode === "link"
                  ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                  : "text-[var(--muted)]"
              )}
            >
              Paste Drive Link
            </button>
          </div>

          {mode === "file" ? (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[var(--border)] bg-[var(--surface-2)] p-4 text-center transition-colors hover:border-[var(--accent)]">
              <Upload className="h-5 w-5 text-[var(--accent)]" />
              <span className="text-xs font-semibold text-[var(--text)] [overflow-wrap:anywhere]">
                {selectedFile
                  ? `${selectedFile.name} (${Math.round(selectedFile.size / 1024)} KB)`
                  : "Choose PDF, Word, Slides, or Photo"}
              </span>
              <input
                type="file"
                accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          ) : (
            <div className="flex h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 focus-within:border-[var(--accent)]">
              <Link2 className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <input
                type="url"
                value={rawUrl}
                onChange={(e) => setRawUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/..."
                className="w-full min-w-0 bg-transparent text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
              />
            </div>
          )}

          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              value={contributorName}
              onChange={(e) => setContributorName(e.target.value)}
              placeholder="Your name (optional credit)"
              className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            />
            <input
              type="text"
              value={contributorNote}
              onChange={(e) => setContributorNote(e.target.value)}
              placeholder="Note for admin (optional)"
              className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            />
          </div>

          {error && (
            <p className="text-xs font-semibold text-[var(--danger-text)]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="pressable min-h-[44px] w-full rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-fg)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-text)]"
          >
            {busy ? "Sending to Admin..." : "Submit for Admin Review"}
          </button>
        </form>
      )}
    </DialogShell>
  );
}
