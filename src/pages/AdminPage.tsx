import React, { useEffect, useState } from "react";
import {
  Activity,
  Award,
  Check,
  ExternalLink,
  FolderPlus,
  Inbox,
  KeyRound,
  Link2,
  Lock,
  Plus,
  Server,
  ShieldCheck,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  UMAT_LEVELS,
  UMAT_SEMESTERS,
  type AccentKey,
  type CatalogData,
  type ContributionSubmission,
  type LeaderBranding,
  type ResourceCategory,
} from "../../shared/types";
import { UMAT_PROGRAMS } from "../../shared/umatPrograms";
import { useApp } from "../context/AppContext";
import { cn } from "../lib/format";
import { fileToBase64 } from "../lib/files";
import { LogoLoader } from "../components/common/BrandMark";
import {
  LeaderAttributionCard,
  LeaderInitiativePill,
} from "../components/common/LeaderBrandingView";
import { SelectField } from "../components/ui/SelectField";

interface VerifyStatus {
  usingDefaultPasskey: boolean;
  prodFailClosed?: boolean;
  expiresAt?: string;
  driveApiConfigured: boolean;
  vapidConfigured: boolean;
  geminiConfigured?: boolean;
}

interface AdminAnalyticsPayload {
  analytics: {
    updatedAt: string | null;
    totals: Record<string, number>;
    uniqueVisitors14d: number;
    daily: Array<{
      date: string;
      views: number;
      docs: number;
      downloads: number;
      answers: number;
      watchOut: number;
      uniqueSessions: number;
    }>;
    topCourses: Array<{ id: string; code: string; count: number }>;
    topResources: Array<{ id: string; title: string; courseCode?: string; count: number }>;
    recent: Array<{ at: string; type: string; label: string; campus?: string }>;
  };
  auditLogs: Array<{
    id: string;
    at: string;
    action: string;
    status: "ok" | "denied" | "rate_limited";
    ip: string;
    detail: string;
  }>;
  security: {
    httpOnlyCookieSession: boolean;
    bruteForceLockout: boolean;
    csrfOriginCheck: boolean;
    prodFailClosed: boolean;
    usingDefaultPasskey: boolean;
    sessionExpiresAt: string | null;
  };
}

const ACCENTS: Array<{ key: AccentKey; label: string; swatch: string }> = [
  { key: "teal", label: "Academic Teal", swatch: "#0F766E" },
  { key: "navy", label: "Royal Navy", swatch: "#1D4ED8" },
  { key: "emerald", label: "Civic Emerald", swatch: "#047857" },
  { key: "amber", label: "Warm Gold", swatch: "#B45309" },
  { key: "crimson", label: "Heritage Crimson", swatch: "#BE123C" },
];

export function AdminPage() {
  const { catalog, branding, setCatalogDirect, setBrandingDirect } = useApp();

  const [passInput, setPassInput] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [status, setStatus] = useState<VerifyStatus | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [analyticsData, setAnalyticsData] = useState<AdminAnalyticsPayload | null>(null);

  const [tab, setTab] = useState<
    "submissions" | "analytics" | "courses" | "materials" | "branding" | "system"
  >("submissions");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Pending student contributions
  const [submissions, setSubmissions] = useState<ContributionSubmission[]>([]);

  // Course state
  const [courseCode, setCourseCode] = useState("");
  const [courseTitle, setCourseTitle] = useState("");
  const [courseProgram, setCourseProgram] = useState("CE");
  const [courseLevel, setCourseLevel] = useState<string>("Level 200");
  const [courseSemester, setCourseSemester] =
    useState<string>("First Semester");
  const [courseDesc, setCourseDesc] = useState("");
  const [courseDriveUrl, setCourseDriveUrl] = useState("");

  // Drive folder attach/import state
  const [importCourseId, setImportCourseId] = useState(
    catalog.courses[0]?.id || ""
  );
  const [importFolderUrl, setImportFolderUrl] = useState("");
  const [importDefaultCat, setImportDefaultCat] =
    useState<ResourceCategory>("handout");

  // Resource upload / link state
  const [resCourseId, setResCourseId] = useState(catalog.courses[0]?.id || "");
  const [resTitle, setResTitle] = useState("");
  const [resCategory, setResCategory] =
    useState<ResourceCategory>("past_exam");
  const [resYear, setResYear] = useState("2025");
  const [resDesc, setResDesc] = useState("");
  const [resLinkUrl, setResLinkUrl] = useState("");
  const [resAnswerUrl, setResAnswerUrl] = useState("");
  const [resAnswerText, setResAnswerText] = useState("");
  const [resAnswerBlobKey, setResAnswerBlobKey] = useState("");
  const [resAnswerFileName, setResAnswerFileName] = useState("");
  const [resAnswerMimeType, setResAnswerMimeType] = useState("");
  const [bulkLinksText, setBulkLinksText] = useState("");
  const [filterCourseId, setFilterCourseId] = useState("ALL");

  // Branding draft
  const [brandDraft, setBrandDraft] = useState<LeaderBranding>(branding);

  useEffect(() => {
    setBrandDraft(branding);
  }, [branding]);

  useEffect(() => {
    if (catalog.courses.length === 0) return;
    if (!resCourseId || !catalog.courses.some((c) => c.id === resCourseId)) {
      setResCourseId(catalog.courses[0].id);
    }
    if (
      !importCourseId ||
      !catalog.courses.some((c) => c.id === importCourseId)
    ) {
      setImportCourseId(catalog.courses[0].id);
    }
  }, [catalog.courses, resCourseId, importCourseId]);

  const notifyResult = (msg: string, isError = false) => {
    setFeedback(msg);
    if (isError) toast.error(msg);
    else toast.success(msg);
  };

  const loadSubmissions = async () => {
    try {
      const res = await fetch("/api/admin/contributions", {
        credentials: "same-origin",
      });
      if (res.ok) {
        const data = (await res.json()) as {
          contributions?: ContributionSubmission[];
        };
        setSubmissions(data.contributions || []);
      }
    } catch {
      // Ignore transient error
    }
  };

  const loadAnalytics = async () => {
    try {
      const res = await fetch("/api/admin/analytics", {
        credentials: "same-origin",
      });
      if (res.ok) {
        const data = (await res.json()) as AdminAnalyticsPayload;
        setAnalyticsData(data);
      }
    } catch {
      // Ignore transient error
    }
  };

  const verifyKey = async (keyToVerify: string) => {
    setBusy(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/admin/verify", {
        method: "POST",
        credentials: "same-origin",
        headers: { "x-admin-passkey": keyToVerify },
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setAuthError(err.error || "Invalid admin passkey.");
        setUnlocked(false);
        return;
      }
      const data = (await res.json()) as VerifyStatus;
      setPassInput("");
      setStatus(data);
      setUnlocked(true);
      void loadSubmissions();
      void loadAnalytics();
    } catch {
      setAuthError("Could not reach admin verification endpoint.");
    } finally {
      setBusy(false);
    }
  };

  const handleLockAdmin = async () => {
    try {
      await fetch("/api/admin/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } catch {
      // Ignore network error on logout
    }
    setUnlocked(false);
    setPassInput("");
    setStatus(null);
    setAnalyticsData(null);
    setSubmissions([]);
  };

  const adminHeaders = {
    "Content-Type": "application/json",
  };

  const handleModerateSubmission = async (
    id: string,
    action: "approve" | "reject"
  ) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/contributions", {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify({ id, action }),
      });
      const data = (await res.json()) as {
        error?: string;
        catalog?: CatalogData;
        contributions?: ContributionSubmission[];
      };
      if (!res.ok) {
        notifyResult(data.error || "Moderation action failed.", true);
        return;
      }
      if (data.catalog) setCatalogDirect(data.catalog);
      if (data.contributions) setSubmissions(data.contributions);
      notifyResult(
        action === "approve"
          ? "Submission approved and published live to students."
          : "Submission rejected and removed."
      );
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admin/verify", { method: "GET", credentials: "same-origin" })
      .then(async (res) => {
        if (!active || !res.ok) return;
        const data = (await res.json()) as VerifyStatus;
        setStatus(data);
        setUnlocked(true);
        void loadSubmissions();
        void loadAnalytics();
      })
      .catch(() => {
        // Not logged in
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const progObj = UMAT_PROGRAMS.find((p) => p.code === courseProgram);
    try {
      const res = await fetch("/api/admin/courses", {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify({
          code: courseCode,
          title: courseTitle,
          department: progObj?.name || "General & University Core",
          campus: "essikado",
          programs: [courseProgram],
          level: courseLevel,
          semester: courseSemester,
          description: courseDesc,
          driveFolderUrl: courseDriveUrl,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        course?: { id: string };
        catalog?: CatalogData;
      };
      if (!res.ok) {
        notifyResult(data.error || "Failed to save course.", true);
        return;
      }
      if (data.catalog) setCatalogDirect(data.catalog);
      if (data.course?.id) setResCourseId(data.course.id);
      setCourseCode("");
      setCourseTitle("");
      setCourseDesc("");
      setCourseDriveUrl("");
      notifyResult("Course saved successfully.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCourse = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch(
        `/api/admin/courses?id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          credentials: "same-origin",
        }
      );
      const data = (await res.json()) as { catalog?: CatalogData };
      if (res.ok && data.catalog) {
        setCatalogDirect(data.catalog);
        notifyResult("Course removed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleImportDriveFolder = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/import-drive", {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify({
          courseId: importCourseId,
          folderUrl: importFolderUrl,
          defaultCategory: importDefaultCat,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        message?: string;
        catalog?: CatalogData;
      };
      if (!res.ok) {
        notifyResult(data.error || "Drive folder attach failed.", true);
        return;
      }
      if (data.catalog) setCatalogDirect(data.catalog);
      setImportFolderUrl("");
      notifyResult(data.message || "Google Drive folder attached.");
    } finally {
      setBusy(false);
    }
  };

  const uploadAdminFile = async (
    file: File,
    purpose: "resource" | "branding_portrait" | "branding_emblem"
  ) => {
    const dataBase64 = await fileToBase64(file);
    const uploadRes = await fetch("/api/admin/upload", {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        fileName: file.name,
        mimeType: file.type,
        purpose,
        dataBase64,
      }),
    });
    return {
      ok: uploadRes.ok,
      data: (await uploadRes.json()) as {
        error?: string;
        blobKey?: string;
        url?: string;
        fileName?: string;
        mimeType?: string;
        fileSize?: number;
      },
    };
  };

  const clearAnswerFields = () => {
    setResAnswerUrl("");
    setResAnswerText("");
    setResAnswerBlobKey("");
    setResAnswerFileName("");
    setResAnswerMimeType("");
  };

  const getAnswerPayload = () => ({
    answerRawUrl: resAnswerUrl.trim() || undefined,
    answerText: resAnswerText.trim() || undefined,
    answerBlobKey: resAnswerBlobKey || undefined,
    answerFileName: resAnswerFileName || undefined,
    answerMimeType: resAnswerMimeType || undefined,
  });

  const handleAnswerFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setFeedback(null);
    try {
      const { ok, data: uploadData } = await uploadAdminFile(file, "resource");
      if (!ok || !uploadData.blobKey) {
        notifyResult(uploadData.error || "Answer file upload failed.", true);
        return;
      }
      setResAnswerBlobKey(uploadData.blobKey);
      setResAnswerFileName(uploadData.fileName || file.name);
      setResAnswerMimeType(uploadData.mimeType || file.type);
      notifyResult(`Answer file "${file.name}" attached and ready to save.`);
    } finally {
      e.target.value = "";
      setBusy(false);
    }
  };

  const handleDirectFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setFeedback(null);
    try {
      const { ok, data: uploadData } = await uploadAdminFile(file, "resource");
      if (!ok || !uploadData.blobKey) {
        notifyResult(uploadData.error || "Upload failed.", true);
        return;
      }

      const saveRes = await fetch("/api/admin/resources", {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify({
          courseId: resCourseId,
          title:
            resTitle.trim() ||
            file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
          category: resCategory,
          yearOrTerm: resYear,
          description: resDesc,
          source: "blob_upload",
          blobKey: uploadData.blobKey,
          fileName: uploadData.fileName,
          mimeType: uploadData.mimeType,
          fileSize: uploadData.fileSize,
          ...getAnswerPayload(),
        }),
      });
      const saveData = (await saveRes.json()) as {
        error?: string;
        catalog?: CatalogData;
      };
      if (!saveRes.ok) {
        notifyResult(saveData.error || "Could not attach uploaded file.", true);
        return;
      }
      if (saveData.catalog) setCatalogDirect(saveData.catalog);
      setResTitle("");
      setResDesc("");
      clearAnswerFields();
      notifyResult(`Uploaded "${file.name}" directly to AskOliver.`);
    } finally {
      e.target.value = "";
      setBusy(false);
    }
  };

  const handleAddDriveOrLink = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resLinkUrl.trim()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/resources", {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify({
          courseId: resCourseId,
          title: resTitle.trim() || "Course Material",
          category: resCategory,
          yearOrTerm: resYear,
          description: resDesc,
          rawUrl: resLinkUrl.trim(),
          ...getAnswerPayload(),
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        catalog?: CatalogData;
      };
      if (!res.ok) {
        notifyResult(data.error || "Could not add link.", true);
        return;
      }
      if (data.catalog) setCatalogDirect(data.catalog);
      setResTitle("");
      setResLinkUrl("");
      setResDesc("");
      clearAnswerFields();
      notifyResult("Resource link saved.");
    } finally {
      setBusy(false);
    }
  };

  const handleBulkAddLinks = async () => {
    const lines = bulkLinksText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    setBusy(true);
    setFeedback(null);
    let added = 0;
    try {
      let latestCatalog = catalog;
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const parts = line.split("|").map((p) => p.trim());
        const title =
          parts.length >= 2 ? parts[0] : `Drive Resource ${i + 1}`;
        const rawUrl = parts.length >= 2 ? parts[1] : parts[0];

        const res = await fetch("/api/admin/resources", {
          method: "POST",
          headers: adminHeaders,
          body: JSON.stringify({
            courseId: resCourseId,
            title,
            category: resCategory,
            yearOrTerm: resYear,
            rawUrl,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { catalog?: CatalogData };
          if (data.catalog) latestCatalog = data.catalog;
          added += 1;
        }
      }
      setCatalogDirect(latestCatalog);
      setBulkLinksText("");
      notifyResult(`Added ${added} Google Drive resource(s).`);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteResource = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch(
        `/api/admin/resources?id=${encodeURIComponent(id)}`,
        {
          method: "DELETE",
          credentials: "same-origin",
        }
      );
      const data = (await res.json()) as { catalog?: CatalogData };
      if (res.ok && data.catalog) {
        setCatalogDirect(data.catalog);
        notifyResult("Resource deleted.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleBrandingImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    purpose: "branding_portrait" | "branding_emblem"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setFeedback(null);
    try {
      const { ok, data } = await uploadAdminFile(file, purpose);
      if (!ok || !data.url) {
        notifyResult(data.error || "Image upload failed.", true);
        return;
      }
      setBrandDraft((prev) => ({
        ...prev,
        [purpose === "branding_portrait" ? "portraitUrl" : "emblemUrl"]:
          data.url!,
      }));
      notifyResult("Image uploaded. Click Save Leader Branding to publish.");
    } finally {
      e.target.value = "";
      setBusy(false);
    }
  };

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/branding", {
        method: "POST",
        headers: adminHeaders,
        body: JSON.stringify(brandDraft),
      });
      const data = (await res.json()) as { branding?: LeaderBranding };
      if (res.ok && data.branding) {
        setBrandingDirect(data.branding);
        notifyResult("Leader branding published across the app.");
      } else {
        notifyResult("Could not update branding.", true);
      }
    } finally {
      setBusy(false);
    }
  };

  if (!unlocked) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent-soft-text)]">
            <Lock className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold text-[var(--text)]">
              Admin Desk
            </h1>
            <p className="text-xs text-[var(--muted)]">
              Students never sign in. Only admins unlock this desk to upload
              files or update branding.
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void verifyKey(passInput);
          }}
          className="mt-5 space-y-3"
        >
          <label
            htmlFor="admin-passkey"
            className="block text-xs font-semibold text-[var(--muted)]"
          >
            Admin Passkey
          </label>
          <input
            id="admin-passkey"
            type="password"
            value={passInput}
            onChange={(e) => setPassInput(e.target.value)}
            placeholder="Enter admin passkey..."
            className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          />
          {authError && (
            <p className="text-xs font-semibold text-[var(--danger-text)]">
              {authError}
            </p>
          )}
          <button
            type="submit"
            disabled={busy || !passInput.trim()}
            className="pressable inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[var(--accent-fg)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-text)]"
          >
            <KeyRound className="h-4 w-4" />
            Unlock Admin Desk
          </button>
        </form>

        {import.meta.env.DEV && (
          <p className="mt-4 text-xs leading-relaxed text-[var(--muted)]">
            Local dev passkey when <code>ADMIN_PASSKEY</code> env var is unset:{" "}
            <code className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[var(--text)]">
              student-desk-admin
            </code>
          </p>
        )}
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          Protected by HMAC HttpOnly cookie session, brute-force lockout &amp; audit logs.
        </p>
        {checkingSession && (
          <p className="mt-2 text-[11px] text-[var(--muted)]">Checking active session...</p>
        )}
      </div>
    );
  }

  const filteredResources =
    filterCourseId === "ALL"
      ? catalog.resources
      : catalog.resources.filter((r) => r.courseId === filterCourseId);

  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {busy && <LogoLoader size="sm" />}
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold text-[var(--text)]">
              Admin Desk
            </h1>
            <p className="mt-0.5 text-sm text-[var(--muted)]">
              Review student contributions, upload papers & quizzes, link Drive,
              and manage leader branding.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleLockAdmin()}
          className="pressable min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]"
        >
          Lock Admin
        </button>
      </div>

      {status?.usingDefaultPasskey && (
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--warning-soft)] p-3.5 text-xs text-[var(--warning-text)]">
          <strong>Security reminder:</strong> Set a custom{" "}
          <code>ADMIN_PASSKEY</code> environment variable in Netlify before
          sharing this site publicly.
        </div>
      )}

      {feedback && (
        <div className="rounded-2xl border border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-3 text-xs font-semibold text-[var(--accent-soft-text)] [overflow-wrap:anywhere]">
          {feedback}
        </div>
      )}

      {/* Clean Admin Tabs */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-1 sm:grid-cols-6">
        {[
          {
            key: "submissions",
            label: `Submissions (${
              submissions.filter((s) => s.status === "pending").length
            })`,
          },
          { key: "analytics", label: "Analytics & Logs" },
          { key: "materials", label: "Upload & Files" },
          { key: "courses", label: "Courses & Drive" },
          { key: "branding", label: "Leader Branding" },
          { key: "system", label: "System Status" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => {
              setTab(t.key as typeof tab);
              if (t.key === "analytics") void loadAnalytics();
            }}
            className={cn(
              "pressable min-h-[44px] rounded-xl px-2 text-xs font-semibold",
              tab === t.key
                ? "bg-[var(--surface)] text-[var(--text)] shadow-xs"
                : "text-[var(--muted)] hover:text-[var(--text)]"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB: USAGE ANALYTICS & SECURITY AUDIT LOGS */}
      {tab === "analytics" && (
        <div className="space-y-5">
          <section className="space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
                  <Activity className="h-4.5 w-4.5 shrink-0 text-[var(--accent)]" />
                  Usage Analytics (SRID Essikado)
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Privacy-safe anonymous metrics — no student logins or PII stored.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadAnalytics()}
                className="pressable min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
              >
                Refresh Analytics
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: "Page Views", val: analyticsData?.analytics.totals.page_view || 0 },
                { label: "Visitors (14d)", val: analyticsData?.analytics.uniqueVisitors14d || 0 },
                { label: "Doc Opens", val: analyticsData?.analytics.totals.doc_view || 0 },
                { label: "Downloads", val: analyticsData?.analytics.totals.doc_download || 0 },
                { label: "Answers Views", val: analyticsData?.analytics.totals.answers_view || 0 },
                { label: "Watch Out Opens", val: analyticsData?.analytics.totals.watch_out_open || 0 },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-3"
                >
                  <p className="text-[11px] font-medium text-[var(--muted)]">{kpi.label}</p>
                  <p className="tabular-nums mt-1 text-xl font-extrabold text-[var(--text)]">
                    {kpi.val.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>

            {/* 7-Day Activity Bar Chart */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
              <p className="text-xs font-bold text-[var(--text)]">Last 7 Days Activity</p>
              {!analyticsData?.analytics.daily.length ? (
                <p className="mt-2 text-xs text-[var(--muted)]">
                  Activity will appear here as students browse SRID courses and papers.
                </p>
              ) : (
                <div className="mt-3 grid grid-cols-7 gap-2 items-end h-32">
                  {analyticsData.analytics.daily.map((d) => {
                    const maxViews = Math.max(
                      1,
                      ...analyticsData.analytics.daily.map(
                        (x) => x.views + x.docs + x.downloads
                      )
                    );
                    const total = d.views + d.docs + d.downloads;
                    const pct = Math.max(6, Math.round((total / maxViews) * 100));
                    return (
                      <div key={d.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                        <span className="tabular-nums text-[10px] font-semibold text-[var(--muted)]">
                          {total}
                        </span>
                        <div
                          className="w-full max-w-[28px] rounded-t-lg bg-[var(--accent)] transition-all"
                          style={{ height: `${pct}%` }}
                          title={`${d.date}: ${d.views} views, ${d.docs} docs, ${d.downloads} downloads, ${d.uniqueSessions} visitors`}
                        />
                        <span className="text-[10px] text-[var(--muted)]">
                          {d.date.slice(5)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Top Courses & Papers */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
                <p className="text-xs font-bold text-[var(--text)]">Top SRID Courses</p>
                {!analyticsData?.analytics.topCourses.length ? (
                  <p className="mt-2 text-xs text-[var(--muted)]">No course opens yet.</p>
                ) : (
                  <div className="mt-2 space-y-1.5 text-xs">
                    {analyticsData.analytics.topCourses.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface)] px-2.5 py-1.5"
                      >
                        <span className="truncate font-semibold text-[var(--text)]">
                          {c.code}
                        </span>
                        <span className="tabular-nums font-bold text-[var(--accent)]">
                          {c.count}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
                <p className="text-xs font-bold text-[var(--text)]">Top Papers &amp; Docs</p>
                {!analyticsData?.analytics.topResources.length ? (
                  <p className="mt-2 text-xs text-[var(--muted)]">No document opens yet.</p>
                ) : (
                  <div className="mt-2 space-y-1.5 text-xs">
                    {analyticsData.analytics.topResources.map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-[var(--surface)] px-2.5 py-1.5"
                      >
                        <span className="truncate text-[var(--text)]">
                          {r.courseCode ? `${r.courseCode} · ` : ""}
                          {r.title}
                        </span>
                        <span className="tabular-nums shrink-0 font-bold text-[var(--accent)]">
                          {r.count}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Security & Admin Audit Logs */}
          <section className="space-y-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
                <ShieldCheck className="h-4.5 w-4.5 shrink-0 text-[var(--accent)]" />
                Security &amp; Admin Audit Logs
              </h2>
              <span className="text-[11px] text-[var(--muted)]">
                Latest {analyticsData?.auditLogs.length || 0} events
              </span>
            </div>

            {!analyticsData?.auditLogs.length ? (
              <p className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface-2)] p-5 text-center text-xs text-[var(--muted)]">
                No audit events logged yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[11px] text-[var(--muted)]">
                      <th className="py-2 pr-3 font-semibold">Time</th>
                      <th className="py-2 pr-3 font-semibold">Action</th>
                      <th className="py-2 pr-3 font-semibold">Status</th>
                      <th className="py-2 pr-3 font-semibold">IP</th>
                      <th className="py-2 font-semibold">Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {analyticsData.auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="tabular-nums py-2 pr-3 whitespace-nowrap text-[var(--muted)]">
                          {new Date(log.at).toLocaleString()}
                        </td>
                        <td className="py-2 pr-3 font-mono text-[11px] font-semibold text-[var(--text)]">
                          {log.action}
                        </td>
                        <td className="py-2 pr-3">
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                              log.status === "ok"
                                ? "bg-[var(--success-soft)] text-[var(--success-text)]"
                                : log.status === "rate_limited"
                                ? "bg-[var(--warning-soft)] text-[var(--warning-text)]"
                                : "bg-[var(--danger-soft)] text-[var(--danger-text)]"
                            )}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="tabular-nums py-2 pr-3 font-mono text-[11px] text-[var(--muted)]">
                          {log.ip}
                        </td>
                        <td className="py-2 text-[var(--text)] [overflow-wrap:anywhere]">
                          {log.detail}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 0: ADMIN MODERATION FOR VISITOR CONTRIBUTIONS */}
      {tab === "submissions" && (
        <section className="space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text)]">
                <Inbox className="h-4.5 w-4.5 shrink-0 text-[var(--accent)]" />
                Pending Student Contributions
              </h2>
              <p className="text-xs text-[var(--muted)]">
                Visitor submissions stay hidden from students until you inspect
                and click Approve & Publish.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadSubmissions()}
              className="pressable min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
            >
              Refresh Queue
            </button>
          </div>

          {submissions.filter((s) => s.status === "pending").length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface-2)] p-7 text-center text-xs text-[var(--muted)]">
              No pending student contributions right now.
            </div>
          ) : (
            <div className="space-y-3">
              {submissions
                .filter((s) => s.status === "pending")
                .map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-soft-text)]">
                            {sub.courseCode}
                          </span>
                          <span className="rounded-md bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text)]">
                            {sub.category.replace("_", " ")}
                          </span>
                          <span className="text-[11px] text-[var(--muted)]">
                            {sub.program} · {sub.level} · {sub.semester}
                            {sub.yearOrTerm ? ` · ${sub.yearOrTerm}` : ""}
                          </span>
                        </div>
                        <h3 className="mt-1.5 text-sm font-bold text-[var(--text)] [overflow-wrap:anywhere]">
                          {sub.title}
                        </h3>
                        <p className="mt-0.5 text-xs text-[var(--muted)] [overflow-wrap:anywhere]">
                          Course: {sub.courseTitle}
                          {sub.contributorName
                            ? ` · Contributed by ${sub.contributorName}`
                            : ""}
                        </p>
                        {sub.contributorNote && (
                          <p className="mt-1 text-xs italic text-[var(--muted)] [overflow-wrap:anywhere]">
                            “{sub.contributorNote}”
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        {(sub.previewUrl || sub.driveUrl) && (
                          <a
                            href={sub.previewUrl || sub.driveUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="pressable inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text)]"
                          >
                            Inspect <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleModerateSubmission(sub.id, "approve")
                          }
                          className="pressable inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-[var(--accent)] px-3.5 text-xs font-semibold text-[var(--accent-fg)]"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve & Publish
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleModerateSubmission(sub.id, "reject")
                          }
                          className="pressable inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--danger-soft)] px-3 text-xs font-semibold text-[var(--danger-text)]"
                        >
                          <X className="h-3.5 w-3.5" />
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 1: UPLOAD & RESOURCES */}
      {tab === "materials" && (
        <div className="space-y-5">
          {/* Upload Direct + Single Link */}
          <section className="space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <h2 className="text-base font-bold text-[var(--text)]">
              Add Script, Past Question, Handout, or PPT
            </h2>

            <div className="grid gap-3 sm:grid-cols-3">
              <SelectField
                aria-label="Select course"
                value={resCourseId}
                onChange={(e) => setResCourseId(e.target.value)}
              >
                {catalog.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </SelectField>

              <SelectField
                aria-label="Select category"
                value={resCategory}
                onChange={(e) =>
                  setResCategory(e.target.value as ResourceCategory)
                }
              >
                <option value="past_quiz">Past Quiz</option>
                <option value="past_test">Past Test / CA</option>
                <option value="past_exam">Past Exam</option>
                <option value="watch_out">Watch Out (Possible Exam Questions)</option>
                <option value="handout">Course Handout</option>
                <option value="ppt">PowerPoint / Slides</option>
                <option value="project">Project Presentation</option>
              </SelectField>

              <input
                type="text"
                value={resYear}
                onChange={(e) => setResYear(e.target.value)}
                placeholder="Year / Term (e.g. 2025)"
                className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)]"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                placeholder="Title (optional for direct file upload)"
                className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)]"
              />
              <input
                type="text"
                value={resDesc}
                onChange={(e) => setResDesc(e.target.value)}
                placeholder="Short description..."
                className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)]"
              />
            </div>

            {/* Optional Answers Section */}
            <details className="rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
              <summary className="cursor-pointer select-none text-xs font-bold text-[var(--text)]">
                Attach Answers (Optional)
                {(resAnswerUrl.trim() ||
                  resAnswerBlobKey ||
                  resAnswerText.trim()) && (
                  <span className="ml-2 rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent-soft-text)]">
                    Attached
                  </span>
                )}
              </summary>
              <div className="mt-3 space-y-3">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="url"
                    value={resAnswerUrl}
                    onChange={(e) => setResAnswerUrl(e.target.value)}
                    placeholder="Answer Google Drive / File URL..."
                    className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)]"
                  />
                  <label className="pressable inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--accent)] hover:border-[var(--accent)]">
                    <Upload className="h-3.5 w-3.5" />
                    {resAnswerBlobKey ? "Replace Answer File" : "Upload Answer File"}
                    <input
                      type="file"
                      disabled={busy}
                      onChange={(e) => void handleAnswerFileUpload(e)}
                      accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp"
                      className="hidden"
                    />
                  </label>
                </div>

                {resAnswerBlobKey && (
                  <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[11px]">
                    <span className="truncate font-semibold text-[var(--text)]">
                      Uploaded answer file: {resAnswerFileName || resAnswerBlobKey}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setResAnswerBlobKey("");
                        setResAnswerFileName("");
                        setResAnswerMimeType("");
                      }}
                      className="shrink-0 font-semibold text-[var(--danger-text)] hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                )}

                <textarea
                  rows={3}
                  value={resAnswerText}
                  onChange={(e) => setResAnswerText(e.target.value)}
                  placeholder="Optional written answers, marking scheme notes, or solution hints..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-xs text-[var(--text)] placeholder:text-[var(--muted)]"
                />
              </div>
            </details>

            {/* Direct Upload Zone */}
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--surface-2)] p-5 text-center transition-colors hover:border-[var(--accent)]">
              <Upload className="h-6 w-6 text-[var(--accent)]" />
              <span className="text-xs font-bold text-[var(--text)]">
                Direct Upload File Into Site (PDF, PPT, PPTX, DOC, DOCX, TXT,
                Image — max 4 MB)
              </span>
              <span className="text-[11px] text-[var(--muted)]">
                Stored in Netlify Blobs for immediate student access & offline
                pinning
              </span>
              <input
                type="file"
                disabled={busy}
                onChange={(e) => void handleDirectFileUpload(e)}
                accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp"
                className="hidden"
              />
            </label>

            {/* Google Drive / Link Attach */}
            <form
              onSubmit={(e) => void handleAddDriveOrLink(e)}
              className="flex flex-col gap-2.5 border-t border-[var(--border)] pt-4 sm:flex-row"
            >
              <input
                type="url"
                value={resLinkUrl}
                onChange={(e) => setResLinkUrl(e.target.value)}
                placeholder="Or paste Google Drive file / Slides / Docs link..."
                className="h-11 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)]"
              />
              <button
                type="submit"
                disabled={busy || !resLinkUrl.trim()}
                className="pressable inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-text)]"
              >
                <Link2 className="h-4 w-4" />
                Save Drive Link
              </button>
            </form>

            {/* Bulk Paste */}
            <details className="border-t border-[var(--border)] pt-3">
              <summary className="cursor-pointer text-xs font-semibold text-[var(--accent)]">
                Bulk Paste Multiple Google Drive Links
              </summary>
              <div className="mt-3 space-y-2.5">
                <textarea
                  rows={4}
                  value={bulkLinksText}
                  onChange={(e) => setBulkLinksText(e.target.value)}
                  placeholder={`One per line. Optional title:\nCSC 201 2024 Exam | https://drive.google.com/file/d/...\nWeek 3 Slides | https://docs.google.com/presentation/d/...`}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs text-[var(--text)]"
                />
                <button
                  type="button"
                  disabled={busy || !bulkLinksText.trim()}
                  onClick={() => void handleBulkAddLinks()}
                  className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 text-xs font-semibold text-[var(--text)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-text)]"
                >
                  <Plus className="h-4 w-4" /> Import Links
                </button>
              </div>
            </details>
          </section>

          {/* Existing Resources List */}
          <section className="space-y-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-[var(--text)]">
                Published Resources ({filteredResources.length.toLocaleString()})
              </h3>
              <div className="w-full sm:w-56">
                <SelectField
                  aria-label="Filter resources by course"
                  value={filterCourseId}
                  onChange={(e) => setFilterCourseId(e.target.value)}
                >
                  <option value="ALL">All Courses</option>
                  {catalog.courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>

            <div className="space-y-2">
              {filteredResources.slice(0, 60).map((r) => {
                const c = catalog.courses.find((x) => x.id === r.courseId);
                return (
                  <div
                    key={r.id}
                    className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-xs font-bold text-[var(--text)] [overflow-wrap:anywhere]">
                          {r.title}
                        </p>
                        {r.category === "watch_out" && (
                          <span className="rounded-md bg-[var(--highlight-soft)] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[var(--highlight)]">
                            WATCH OUT
                          </span>
                        )}
                        {(r.answerPreviewUrl || r.answerText) && (
                          <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--accent-soft-text)]">
                            Answers
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--muted)]">
                        {c?.code || "Course"} · {r.category} · {r.source}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteResource(r.id)}
                      className="pressable inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--danger-text)]"
                      aria-label="Delete resource"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: COURSES & GOOGLE DRIVE FOLDER */}
      {tab === "courses" && (
        <div className="space-y-5">
          {/* Attach / Index Google Drive Folder */}
          <section className="space-y-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <h2 className="text-base font-bold text-[var(--text)]">
              Connect Public Google Drive Folder to a Course
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Share your Drive folder with{" "}
              <strong>Anyone with the link can view</strong> and paste its URL
              below.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <SelectField
                aria-label="Course for Drive import"
                value={importCourseId}
                onChange={(e) => setImportCourseId(e.target.value)}
              >
                {catalog.courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} — {c.title}
                  </option>
                ))}
              </SelectField>

              <SelectField
                aria-label="Default category for imported files"
                value={importDefaultCat}
                onChange={(e) =>
                  setImportDefaultCat(e.target.value as ResourceCategory)
                }
              >
                <option value="handout">Default: Handout</option>
                <option value="past_exam">Default: Past Exam</option>
                <option value="ppt">Default: PPT Slides</option>
              </SelectField>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                type="url"
                value={importFolderUrl}
                onChange={(e) => setImportFolderUrl(e.target.value)}
                placeholder="https://drive.google.com/drive/folders/..."
                className="h-11 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)]"
              />
              <button
                type="button"
                disabled={busy || !importFolderUrl.trim()}
                onClick={() => void handleImportDriveFolder()}
                className="pressable inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)] disabled:cursor-not-allowed disabled:bg-[var(--disabled-bg)] disabled:text-[var(--disabled-text)]"
              >
                <FolderPlus className="h-4 w-4" />
                Attach / Index Folder
              </button>
            </div>
          </section>

          {/* Add Course */}
          <form
            onSubmit={(e) => void handleCreateCourse(e)}
            className="space-y-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--text)]">
                Create New Course
              </h2>
              <span className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent-soft-text)]">
                Essikado Campus (SRID)
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                type="text"
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value)}
                placeholder="Course Code (e.g. CE 256)"
                className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)]"
              />
              <input
                required
                type="text"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder="Course Title"
                className="h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)]"
              />
              <SelectField
                aria-label="Course programme"
                value={courseProgram}
                onChange={(e) => setCourseProgram(e.target.value)}
              >
                {UMAT_PROGRAMS.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </SelectField>
              <div className="grid grid-cols-2 gap-2">
                <SelectField
                  aria-label="Course level"
                  value={courseLevel}
                  onChange={(e) => setCourseLevel(e.target.value)}
                >
                  {UMAT_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </SelectField>
                <SelectField
                  aria-label="Course semester"
                  value={courseSemester}
                  onChange={(e) => setCourseSemester(e.target.value)}
                >
                  {UMAT_SEMESTERS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </SelectField>
              </div>
            </div>
            <input
              type="url"
              value={courseDriveUrl}
              onChange={(e) => setCourseDriveUrl(e.target.value)}
              placeholder="Optional Google Drive Folder URL..."
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)]"
            />
            <input
              type="text"
              value={courseDesc}
              onChange={(e) => setCourseDesc(e.target.value)}
              placeholder="Brief course summary..."
              className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)]"
            />
            <button
              type="submit"
              disabled={busy}
              className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 text-xs font-semibold text-[var(--accent-fg)]"
            >
              <Plus className="h-4 w-4" /> Save Course
            </button>
          </form>

          {/* Existing Courses */}
          <section className="space-y-2 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <h3 className="text-sm font-bold text-[var(--text)]">
              Courses ({catalog.courses.length.toLocaleString()})
            </h3>
            {catalog.courses.map((c) => (
              <div
                key={c.id}
                className="flex min-w-0 items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[var(--text)] [overflow-wrap:anywhere]">
                    {c.code} — {c.title}
                  </p>
                  <p className="text-[11px] text-[var(--muted)]">
                    {c.department} · {c.level}
                    {c.driveFolderUrl ? " · Drive attached" : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteCourse(c.id)}
                  className="pressable inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--danger-text)]"
                  aria-label={`Delete ${c.code}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </section>
        </div>
      )}

      {/* TAB 3: POLITICAL LEADER / INITIATIVE BRANDING */}
      {tab === "branding" && (
        <div className="space-y-5">
          <form
            onSubmit={(e) => void handleSaveBranding(e)}
            className="space-y-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-[var(--text)]">
                  Leader & Initiative Branding
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Keep the AskOliver app identity crisp while clearly displaying
                  Oliver Opoku Bempah&apos;s photo and personal emblem as the
                  initiative behind it.
                </p>
              </div>
              <label className="inline-flex min-h-[36px] items-center gap-2 text-xs font-semibold text-[var(--text)]">
                <input
                  type="checkbox"
                  checked={brandDraft.enabled}
                  onChange={(e) =>
                    setBrandDraft((p) => ({ ...p, enabled: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                Show Attribution
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[var(--muted)]">
                  Attribution Label
                </label>
                <input
                  type="text"
                  value={brandDraft.attributionLabel}
                  onChange={(e) =>
                    setBrandDraft((p) => ({
                      ...p,
                      attributionLabel: e.target.value,
                    }))
                  }
                  placeholder="An Initiative of"
                  className="mt-1 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--muted)]">
                  Leader Name
                </label>
                <input
                  type="text"
                  value={brandDraft.leaderName}
                  onChange={(e) =>
                    setBrandDraft((p) => ({ ...p, leaderName: e.target.value }))
                  }
                  placeholder="Oliver Opoku Bempah"
                  className="mt-1 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--muted)]">
                  Title / Initiative Subtitle
                </label>
                <input
                  type="text"
                  value={brandDraft.leaderRole}
                  onChange={(e) =>
                    setBrandDraft((p) => ({ ...p, leaderRole: e.target.value }))
                  }
                  placeholder="UMaT Student Academic Support Initiative"
                  className="mt-1 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--muted)]">
                  App Name (Website Identity)
                </label>
                <input
                  type="text"
                  value={brandDraft.appName}
                  onChange={(e) =>
                    setBrandDraft((p) => ({ ...p, appName: e.target.value }))
                  }
                  className="mt-1 h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-xs text-[var(--text)]"
                />
              </div>
            </div>

            {/* Portrait & Personal Emblem Uploads */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text)]">
                    <UserRound className="h-4 w-4 text-[var(--accent)]" />
                    Leader Portrait Photo
                  </span>
                  <label className="pressable inline-flex min-h-[36px] cursor-pointer items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[11px] font-semibold text-[var(--accent)]">
                    Upload Photo
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,.svg"
                      onChange={(e) =>
                        void handleBrandingImageUpload(e, "branding_portrait")
                      }
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={brandDraft.portraitUrl}
                  onChange={(e) =>
                    setBrandDraft((p) => ({
                      ...p,
                      portraitUrl: e.target.value,
                    }))
                  }
                  placeholder="Or paste photo URL..."
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--text)]"
                />
              </div>

              <div className="space-y-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text)]">
                    <Award className="h-4 w-4 text-[var(--accent)]" />
                    Leader Personal Emblem / Logo
                  </span>
                  <label className="pressable inline-flex min-h-[36px] cursor-pointer items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[11px] font-semibold text-[var(--accent)]">
                    Upload Emblem
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,.webp,.svg"
                      onChange={(e) =>
                        void handleBrandingImageUpload(e, "branding_emblem")
                      }
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={brandDraft.emblemUrl}
                  onChange={(e) =>
                    setBrandDraft((p) => ({ ...p, emblemUrl: e.target.value }))
                  }
                  placeholder="Or paste emblem URL..."
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs text-[var(--text)]"
                />
              </div>
            </div>

            {/* Accent Color Presets */}
            <div>
              <p className="text-xs font-semibold text-[var(--muted)]">
                Theme Accent Color
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {ACCENTS.map((a) => (
                  <button
                    key={a.key}
                    type="button"
                    onClick={() =>
                      setBrandDraft((p) => ({ ...p, accentKey: a.key }))
                    }
                    className={cn(
                      "pressable inline-flex min-h-[40px] items-center gap-2 rounded-xl border px-3 text-xs font-semibold",
                      brandDraft.accentKey === a.key
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-soft-text)]"
                        : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
                    )}
                  >
                    <span
                      className="h-3.5 w-3.5 rounded-full"
                      style={{ backgroundColor: a.swatch }}
                    />
                    {a.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Note Toggle (Off by default) */}
            <div className="border-t border-[var(--border)] pt-3">
              <label className="inline-flex min-h-[36px] items-center gap-2 text-xs font-semibold text-[var(--text)]">
                <input
                  type="checkbox"
                  checked={brandDraft.showNote}
                  onChange={(e) =>
                    setBrandDraft((p) => ({ ...p, showNote: e.target.checked }))
                  }
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                Include optional short dedication note (off by default)
              </label>
              {brandDraft.showNote && (
                <textarea
                  rows={2}
                  value={brandDraft.shortNote}
                  onChange={(e) =>
                    setBrandDraft((p) => ({ ...p, shortNote: e.target.value }))
                  }
                  placeholder="Brief initiative dedication..."
                  className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs text-[var(--text)]"
                />
              )}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="pressable inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--accent-fg)]"
            >
              <Check className="h-4 w-4" /> Save Leader Branding
            </button>
          </form>

          {/* Live Preview */}
          <div className="space-y-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs font-semibold text-[var(--muted)]">
              Live Student View Preview
            </p>
            <div>
              <LeaderInitiativePill branding={brandDraft} onClick={() => {}} />
            </div>
            <LeaderAttributionCard
              branding={brandDraft}
              onOpenModal={() => {}}
            />
          </div>
        </div>
      )}

      {/* TAB 4: SYSTEM STATUS */}
      {tab === "system" && (
        <section className="space-y-3 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center gap-2.5">
            <Server className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="text-base font-bold text-[var(--text)]">
              Netlify Environment & Capabilities
            </h2>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5">
              <span>
                Admin Passkey (<code>ADMIN_PASSKEY</code>)
              </span>
              <span className="font-semibold">
                {status?.usingDefaultPasskey
                  ? "Using dev default"
                  : "Custom secret configured"}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5">
              <span>
                Google Drive Auto-Indexing (<code>GOOGLE_DRIVE_API_KEY</code>)
              </span>
              <span className="font-semibold">
                {status?.driveApiConfigured
                  ? "Active (1-click folder sync)"
                  : "Optional (embed + direct links active)"}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5">
              <span>
                Background Phone Push (<code>VAPID_PUBLIC_KEY</code> /{" "}
                <code>VAPID_PRIVATE_KEY</code>)
              </span>
              <span className="font-semibold">
                {status?.vapidConfigured
                  ? "Configured"
                  : "Pending VAPID env vars on Netlify"}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5">
              <span>
                AI Worked Solutions (<code>GEMINI_API_KEY</code>)
              </span>
              <span className="font-semibold">
                {status?.geminiConfigured
                  ? "Active (1-tap Answers enabled)"
                  : "Add GEMINI_API_KEY in Netlify to enable"}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5">
              <span>Session Auth (HMAC-SHA256 HttpOnly Cookie)</span>
              <span className="font-semibold text-[var(--success-text)]">Active (2h TTL)</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5">
              <span>Brute-Force Rate Limit &amp; Lockout</span>
              <span className="font-semibold text-[var(--success-text)]">Active (5 tries / 15m)</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5">
              <span>CSRF Origin Check &amp; Fail-Closed Prod Auth</span>
              <span className="font-semibold text-[var(--success-text)]">Active</span>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[var(--muted)]">
            Run <code>npx web-push generate-vapid-keys</code> locally and paste{" "}
            <code>VAPID_PUBLIC_KEY</code>, <code>VAPID_PRIVATE_KEY</code>, and{" "}
            <code>VAPID_SUBJECT</code> into Netlify Site Configuration →
            Environment Variables.
          </p>
        </section>
      )}
    </div>
  );
}
