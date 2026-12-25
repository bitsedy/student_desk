import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Command } from "cmdk";
import {
  ArrowRight,
  Check,
  Copy,
  Download,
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
import { toast } from "sonner";
import { useApp } from "../../context/AppContext";
import { sanitizeResourceTitleForCourse } from "../../lib/courseSanitize";
import { isIOSDevice } from "../../lib/push";
import { DialogShell } from "../ui/DialogShell";

export function GlobalSearchModal() {
  const { searchOpen, setSearchOpen, catalog } = useApp();
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!searchOpen) setQuery("");
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(!searchOpen);
        return;
      }
      if (e.key === "/" && !searchOpen && !inInput) {
        e.preventDefault();
        setSearchOpen(true);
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

  return (
    <DialogShell
      open={searchOpen}
      onOpenChange={setSearchOpen}
      title="Global Search"
      maxWidthClassName="max-w-xl"
      hideHeader
      className="!p-0 overflow-hidden"
    >
      <Command shouldFilter={false} loop className="w-full">
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-2.5">
          <Search className="h-5 w-5 shrink-0 text-[var(--muted)]" />
          <Command.Input
            autoFocus
            value={query}
            onValueChange={setQuery}
            placeholder="Search courses, past exams, quizzes, handouts, PPTs..."
            className="h-10 w-full min-w-0 bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="pressable inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            aria-label="Close search"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <Command.List className="max-h-[65vh] overflow-y-auto p-3 sm:p-4">
          {courses.length === 0 && resources.length === 0 && (
            <Command.Empty className="py-8 text-center text-sm text-[var(--muted)]">
              No matching courses or materials found.
            </Command.Empty>
          )}

          {courses.length > 0 && (
            <Command.Group
              heading={
                <span className="mb-1.5 block px-2 text-xs font-semibold text-[var(--muted)]">
                  Courses
                </span>
              }
              className="mb-4"
            >
              <div className="space-y-1">
                {courses.map((course) => (
                  <Command.Item
                    key={course.id}
                    value={`course-${course.id}-${course.code}`}
                    onSelect={() => {
                      setSearchOpen(false);
                      navigate(`/library/${course.id}`);
                    }}
                    className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-transparent px-3 py-2 text-left transition-colors data-[selected=true]:border-[var(--border)] data-[selected=true]:bg-[var(--surface-2)] hover:bg-[var(--surface-2)]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--text)] [overflow-wrap:anywhere]">
                        {course.code} — {course.title}
                      </p>
                      <p className="text-xs text-[var(--muted)] [overflow-wrap:anywhere]">
                        {course.department} · {course.level}
                      </p>
                    </div>
                    <FolderOpen className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                  </Command.Item>
                ))}
              </div>
            </Command.Group>
          )}

          {resources.length > 0 && (
            <Command.Group
              heading={
                <span className="mb-1.5 block px-2 text-xs font-semibold text-[var(--muted)]">
                  Past Questions & Materials
                </span>
              }
            >
              <div className="space-y-1">
                {resources.map((res) => {
                  const course = catalog.courses.find(
                    (c) => c.id === res.courseId
                  );
                  return (
                    <Command.Item
                      key={res.id}
                      value={`res-${res.id}-${res.title}`}
                      onSelect={() => {
                        setSearchOpen(false);
                        navigate(`/library/${res.courseId}?item=${res.id}`);
                      }}
                      className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-transparent px-3 py-2 text-left transition-colors data-[selected=true]:border-[var(--border)] data-[selected=true]:bg-[var(--surface-2)] hover:bg-[var(--surface-2)]"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <FileText className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-[var(--text)] [overflow-wrap:anywhere]">
                            {sanitizeResourceTitleForCourse(res.title, course)}
                          </p>
                          <p className="text-xs text-[var(--muted)]">
                            {course?.code || "Course"} ·{" "}
                            {res.category.replace("_", " ")}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[var(--muted)]" />
                    </Command.Item>
                  );
                })}
              </div>
            </Command.Group>
          )}
        </Command.List>
      </Command>
    </DialogShell>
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

  return (
    <DialogShell
      open={installOpen}
      onOpenChange={setInstallOpen}
      title={`Install ${branding.appName}`}
      description="Works like a full-screen phone app with offline access"
      maxWidthClassName="max-w-md"
      headerLeading={
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
          <Smartphone className="h-5 w-5" />
        </span>
      }
    >
      <div className="mt-5 space-y-3 text-sm text-[var(--text)]">
        {isInstalled ? (
          <div className="rounded-xl border border-[var(--border)] bg-[var(--accent-soft)] p-4 text-[var(--accent-soft-text)]">
            You are already running the installed app version.
          </div>
        ) : canPromptInstall ? (
          <div className="space-y-3">
            <p className="text-[var(--muted)]">
              Install directly to your home screen for one-tap launch,
              full-screen study views, and phone push reminders.
            </p>
            <button
              type="button"
              onClick={async () => {
                const res = await triggerInstallPrompt();
                if (res === "accepted") setInstallOpen(false);
              }}
              className="pressable flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-fg)]"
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
                Tap the{" "}
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--text)]">
                  <Share className="h-3.5 w-3.5" /> Share
                </span>{" "}
                button in Safari.
              </li>
              <li>
                Scroll down and tap{" "}
                <span className="font-semibold text-[var(--text)]">
                  Add to Home Screen
                </span>
                .
              </li>
              <li>
                Open the app from your Home Screen to enable iOS push study
                reminders.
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
    </DialogShell>
  );
}

export function OfflineSavedModal() {
  const { offlineOpen, setOfflineOpen, catalog, progress, togglePinResource } =
    useApp();
  const navigate = useNavigate();

  const pinnedItems = catalog.resources.filter((r) =>
    progress.pinnedResourceIds.includes(r.id)
  );

  return (
    <DialogShell
      open={offlineOpen}
      onOpenChange={setOfflineOpen}
      title="Offline Saved Items"
      description="Pinned handouts & past papers ready without internet"
      maxWidthClassName="max-w-lg"
      headerLeading={
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
          <HardDrive className="h-5 w-5" />
        </span>
      }
    >
      <div className="mt-4 max-h-[55vh] space-y-2.5 overflow-y-auto">
        {pinnedItems.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-5 text-center text-sm text-[var(--muted)]">
            No items pinned yet. Open any course in Library and tap the offline
            save icon to store files for study without internet.
          </div>
        ) : (
          pinnedItems.map((res) => {
            const course = catalog.courses.find((c) => c.id === res.courseId);
            return (
              <div
                key={res.id}
                className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    setOfflineOpen(false);
                    navigate(`/library/${res.courseId}?item=${res.id}`);
                  }}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="text-sm font-semibold text-[var(--text)] [overflow-wrap:anywhere]">
                    {res.title}
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    {course?.code || "Course"} ·{" "}
                    {res.source === "blob_upload"
                      ? "Cached offline file"
                      : "Pinned shortcut"}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await togglePinResource(res);
                    toast("Removed from offline saved.");
                  }}
                  className="pressable inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-rose-400 hover:text-[var(--danger-text)]"
                  aria-label="Remove offline pin"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </DialogShell>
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

  const handleCopy = async () => {
    const code = exportBackupCode();
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success("Backup JSON copied to clipboard.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy automatically. Use Download JSON.");
    }
  };

  const handleDownloadBackup = () => {
    const code = exportBackupCode();
    const blob = new Blob([code], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "askoliver-backup.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded backup file.");
  };

  const handleRestore = () => {
    const result = importBackupCode(importText);
    setStatus(result);
    if (result.ok) {
      setImportText("");
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
  };

  return (
    <DialogShell
      open={backupOpen}
      onOpenChange={setBackupOpen}
      title="Backup & Restore Progress"
      description="No login required. Save your timetable, streak, and review queue before switching phones."
      maxWidthClassName="max-w-lg"
    >
      <div className="mt-5 space-y-4">
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="pressable inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-[var(--accent-fg)]"
          >
            {copied ? (
              <Check className="h-4 w-4" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
            {copied ? "Backup Copied" : "Copy Backup Code"}
          </button>
          <button
            type="button"
            onClick={handleDownloadBackup}
            className="pressable inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-sm font-semibold text-[var(--text)] hover:border-[var(--accent)]"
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
            className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          />
          {status && (
            <p
              className={`mt-2 text-xs font-medium ${
                status.ok
                  ? "text-[var(--success-text)]"
                  : "text-[var(--danger-text)]"
              }`}
            >
              {status.message}
            </p>
          )}
          <button
            type="button"
            onClick={handleRestore}
            disabled={!importText.trim()}
            className="pressable mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-sm font-semibold text-[var(--text)] hover:border-[var(--accent)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-text)]"
          >
            <Upload className="h-4 w-4" />
            Restore Progress
          </button>
        </div>
      </div>
    </DialogShell>
  );
}
