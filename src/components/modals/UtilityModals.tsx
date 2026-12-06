import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  HardDrive,
  Search,
  Share,
  Smartphone,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useApp } from "../../context/AppContext";
import { isIOSDevice } from "../../lib/push";

export function GlobalSearchModal() {
  const {
    searchOpen,
    setSearchOpen,
    catalog,
  } = useApp();
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!searchOpen) setQuery("");
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !searchOpen && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === "Escape" && searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [searchOpen, setSearchOpen]);

  const { courses, resources } = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return {
        courses: catalog.courses.slice(0, 4),
        resources: catalog.resources.slice(0, 5),
      };
    }
    return {
      courses: catalog.courses
        .filter(
          (c) =>
            c.code.toLowerCase().includes(q) ||
            c.title.toLowerCase().includes(q) ||
            c.department.toLowerCase().includes(q) ||
            c.level.toLowerCase().includes(q)
        )
        .slice(0, 8),
      resources: catalog.resources
        .filter(
          (r) =>
            r.title.toLowerCase().includes(q) ||
            r.category.toLowerCase().includes(q) ||
            (r.yearOrTerm || "").toLowerCase().includes(q) ||
            (r.description || "").toLowerCase().includes(q)
        )
        .slice(0, 10),
    };
  }, [catalog.courses, catalog.resources, query]);

  if (!searchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-14"
      role="dialog"
      aria-modal="true"
      aria-label="Global Search"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl">
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-5 w-5 shrink-0 text-[var(--muted)]" />
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search courses, past exams, quizzes, handouts, PPTs..."
            className="w-full bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            aria-label="Close search"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
          <div>
            <p className="mb-2 text-xs font-semibold text-[var(--muted)]">
              Courses
            </p>
            {courses.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">No matching courses.</p>
            ) : (
              <div className="space-y-1.5">
                {courses.map((course) => (
                  <button
                    key={course.id}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(`/library/${course.id}`);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-transparent px-3 py-2.5 text-left hover:border-[var(--border)] hover:bg-[var(--surface-2)]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--text)]">
                        {course.code} — {course.title}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        {course.department} · {course.level}
                      </p>
                    </div>
                    <FolderOpen className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-[var(--muted)]">
              Past Questions & Materials
            </p>
            {resources.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">No matching files.</p>
            ) : (
              <div className="space-y-1.5">
                {resources.map((res) => {
                  const course = catalog.courses.find(
                    (c) => c.id === res.courseId
                  );
                  return (
                    <button
                      key={res.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(`/library/${res.courseId}?item=${res.id}`);
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left hover:border-[var(--border)] hover:bg-[var(--surface-2)]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[var(--text)]">
                            {res.title}
                          </p>
                          <p className="text-xs text-[var(--muted)]">
                            {course?.code || "Course"} · {res.category.replace("_", " ")}
                          </p>
                        </div>
                      </div>
                      <ExternalLink className="h-4 w-4 shrink-0 text-[var(--muted)]" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function InstallAppModal() {
  const {
    installOpen,
    setInstallOpen,
    isInstalled,
    canPromptInstall,
    triggerInstallPrompt,
    branding,
  } = useApp();
  const ios = isIOSDevice();

  if (!installOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Install App"
    >
      <div className="w-full max-w-md rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
              <Smartphone className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-[var(--text)]">
                Install {branding.appName}
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Works like a full-screen phone app with offline access
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setInstallOpen(false)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--muted)]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3 text-sm text-[var(--text)]">
          {isInstalled ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--accent-soft)] p-4 text-[var(--accent-soft-text)]">
              You are already running the installed app version.
            </div>
          ) : canPromptInstall ? (
            <div className="space-y-3">
              <p className="text-[var(--muted)]">
                Install directly to your home screen for one-tap launch, full-screen study views, and phone push reminders.
              </p>
              <button
                type="button"
                onClick={async () => {
                  const res = await triggerInstallPrompt();
                  if (res === "accepted") setInstallOpen(false);
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
              >
                <Download className="h-4 w-4" />
                Install App Now
              </button>
            </div>
          ) : ios ? (
            <div className="space-y-3 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
              <p className="font-semibold">On iPhone / iPad (Safari):</p>
              <ol className="list-decimal space-y-2 pl-5 text-[var(--muted)]">
                <li>
                  Tap the <span className="inline-flex items-center gap-1 font-semibold text-[var(--text)]"><Share className="h-3.5 w-3.5" /> Share</span> button in Safari.
                </li>
                <li>
                  Scroll down and tap <span className="font-semibold text-[var(--text)]">Add to Home Screen</span>.
                </li>
                <li>
                  Open the app from your Home Screen to enable iOS push study reminders.
                </li>
              </ol>
            </div>
          ) : (
            <div className="space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
              <p className="font-semibold">Install via Browser Menu:</p>
              <p className="text-[var(--muted)]">
                Open your browser menu (Chrome / Edge) and choose{" "}
                <span className="font-semibold text-[var(--text)]">
                  Install app
                </span>{" "}
                or{" "}
                <span className="font-semibold text-[var(--text)]">
                  Add to Home screen
                </span>
                .
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function OfflineSavedModal() {
  const { offlineOpen, setOfflineOpen, catalog, progress, togglePinResource } =
    useApp();
  const navigate = useNavigate();

  if (!offlineOpen) return null;

  const pinnedItems = catalog.resources.filter((r) =>
    progress.pinnedResourceIds.includes(r.id)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Offline Saved Materials"
    >
      <div className="w-full max-w-lg rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
              <HardDrive className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-[var(--text)]">
                Offline Saved Items
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Pinned handouts & past papers ready without internet
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOfflineOpen(false)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--muted)]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 max-h-[55vh] space-y-2.5 overflow-y-auto">
          {pinnedItems.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-5 text-center text-sm text-[var(--muted)]">
              No items pinned yet. Open any course in Library and tap the bookmark pin icon to save files offline.
            </div>
          ) : (
            pinnedItems.map((res) => {
              const course = catalog.courses.find((c) => c.id === res.courseId);
              return (
                <div
                  key={res.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setOfflineOpen(false);
                      navigate(`/library/${res.courseId}?item=${res.id}`);
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-sm font-semibold text-[var(--text)]">
                      {res.title}
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      {course?.code || "Course"} · {res.source === "blob_upload" ? "Cached offline file" : "Pinned shortcut"}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => void togglePinResource(res)}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-rose-600"
                    aria-label="Remove offline pin"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export function BackupRestoreModal() {
  const { backupOpen, setBackupOpen, exportBackupCode, importBackupCode } =
    useApp();
  const [importText, setImportText] = useState("");
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(
    null
  );

  if (!backupOpen) return null;

  const handleCopy = async () => {
    const code = exportBackupCode();
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadBackup = () => {
    const code = exportBackupCode();
    const blob = new Blob([code], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "student-guide-desk-backup.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestore = () => {
    const result = importBackupCode(importText);
    setStatus(result);
    if (result.ok) {
      setImportText("");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Backup and Restore Study Progress"
    >
      <div className="w-full max-w-lg rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl sm:rounded-3xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--text)]">
              Backup & Restore Progress
            </h2>
            <p className="text-xs text-[var(--muted)]">
              No login required. Save your timetable, streak, and review queue before switching phones.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setBackupOpen(false)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] text-[var(--muted)]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? "Backup Copied" : "Copy Backup Code"}
            </button>
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-sm font-semibold text-[var(--text)]"
            >
              <Download className="h-4 w-4" />
              Download JSON
            </button>
          </div>

          <div className="border-t border-[var(--border)] pt-4">
            <label
              htmlFor="backup-restore-input"
              className="block text-xs font-semibold text-[var(--muted)]"
            >
              Paste Backup JSON to Restore
            </label>
            <textarea
              id="backup-restore-input"
              rows={4}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder='{"version": 1, "progress": ...}'
              className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs text-[var(--text)] focus:outline-none"
            />
            {status && (
              <p
                className={`mt-2 text-xs font-medium ${
                  status.ok ? "text-emerald-600" : "text-rose-600"
                }`}
              >
                {status.message}
              </p>
            )}
            <button
              type="button"
              onClick={handleRestore}
              disabled={!importText.trim()}
              className="mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-sm font-semibold text-[var(--text)] disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              Restore Progress
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
