import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  CatalogData,
  ExamDate,
  LeaderBranding,
  ResourceCategory,
  ResourceItem,
  ReviewItem,
  StudentProgress,
  StudyBlock,
  UmatCampus,
} from "../../shared/types";
import {
  computeStreakUpdate,
  getOrCreateDeviceId,
  gradeReviewSchedule,
  loadCachedBranding,
  loadCachedCatalog,
  loadProgress,
  loadTheme,
  localDateISO,
  pinUrlOffline,
  saveCachedBranding,
  saveCachedCatalog,
  saveProgress,
  saveTheme,
  unpinUrlOffline,
} from "../lib/storage";
import {
  isStandaloneMode,
  syncPushRemindersIfSubscribed,
} from "../lib/push";
import {
  WORST_CASE_BRANDING,
  WORST_CASE_CATALOG,
} from "../lib/worstCaseFixture";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export interface ContributePreset {
  program?: string;
  level?: string;
  semester?: string;
  courseId?: string;
  courseCode?: string;
  courseTitle?: string;
  category?: ResourceCategory;
  yearOrTerm?: string;
}

interface AppContextValue {
  catalog: CatalogData;
  branding: LeaderBranding;
  loading: boolean;
  offlineMode: boolean;
  progress: StudentProgress;
  theme: "light" | "dark";
  deviceId: string;
  isInstalled: boolean;
  canPromptInstall: boolean;
  searchOpen: boolean;
  drawerOpen: boolean;
  initiativeOpen: boolean;
  installOpen: boolean;
  offlineOpen: boolean;
  backupOpen: boolean;
  contributeModalState: { open: boolean; preset?: ContributePreset };
  setSearchOpen: (v: boolean) => void;
  setDrawerOpen: (v: boolean) => void;
  setInitiativeOpen: (v: boolean) => void;
  setInstallOpen: (v: boolean) => void;
  setOfflineOpen: (v: boolean) => void;
  setBackupOpen: (v: boolean) => void;
  openContributeModal: (preset?: ContributePreset) => void;
  closeContributeModal: () => void;
  toggleTheme: () => void;
  refreshCatalog: () => Promise<void>;
  refreshBranding: () => Promise<void>;
  setCatalogDirect: (next: CatalogData) => void;
  setBrandingDirect: (next: LeaderBranding) => void;
  setAcademicProfile: (profile: {
    preferredCampus?: UmatCampus;
    preferredProgram?: string;
    preferredLevel?: string;
    preferredSemester?: string;
  }) => void;
  toggleCourseSelection: (courseId: string) => void;
  setTimetableBlocks: (blocks: StudyBlock[]) => void;
  toggleBlockDone: (blockId: string, dateISO?: string) => void;
  rescheduleBlock: (blockId: string, targetDayOfWeek: number) => void;
  toggleBlockNotify: (blockId: string) => void;
  deleteBlock: (blockId: string) => void;
  upsertExamDate: (exam: ExamDate) => void;
  removeExamDate: (courseId: string) => void;
  addReviewItem: (item: Omit<ReviewItem, "id" | "repetitions">) => void;
  gradeReviewItem: (id: string, rating: "hard" | "medium" | "mastered") => void;
  removeReviewItem: (id: string) => void;
  logStudySession: (minutes: number, courseId: string | undefined, mode: string) => void;
  togglePinResource: (resource: ResourceItem) => Promise<boolean>;
  exportBackupCode: () => string;
  importBackupCode: (raw: string) => { ok: boolean; message: string };
  triggerInstallPrompt: () => Promise<"accepted" | "dismissed" | "manual">;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const isWorstCaseMode =
    import.meta.env.DEV &&
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("data") === "worst";

  const [catalog, setCatalog] = useState<CatalogData>(() =>
    isWorstCaseMode ? WORST_CASE_CATALOG : loadCachedCatalog()
  );
  const [branding, setBranding] = useState<LeaderBranding>(() =>
    isWorstCaseMode ? WORST_CASE_BRANDING : loadCachedBranding()
  );
  const [progress, setProgress] = useState<StudentProgress>(() => loadProgress());
  const [theme, setTheme] = useState<"light" | "dark">(() => loadTheme());
  const [loading, setLoading] = useState(true);
  const [offlineMode, setOfflineMode] = useState(!navigator.onLine);
  const [deviceId] = useState(() => getOrCreateDeviceId());

  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(() => isStandaloneMode());

  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [initiativeOpen, setInitiativeOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const [offlineOpen, setOfflineOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [contributeModalState, setContributeModalState] = useState<{
    open: boolean;
    preset?: ContributePreset;
  }>({ open: false });

  const refreshCatalog = useCallback(async () => {
    try {
      const res = await fetch("/api/catalog");
      if (res.ok) {
        const data = (await res.json()) as CatalogData;
        if (Array.isArray(data.courses) && data.courses.length > 0) {
          setCatalog(data);
          saveCachedCatalog(data);
          return;
        }
      }
    } catch {
      // Fallback to static UMaT snapshot below
    }

    try {
      const staticRes = await fetch("/data/umatCatalog.json");
      if (staticRes.ok) {
        const data = (await staticRes.json()) as CatalogData;
        setCatalog(data);
        saveCachedCatalog(data);
      }
    } catch {
      // Cached data remains active offline
    }
  }, []);

  const refreshBranding = useCallback(async () => {
    try {
      const res = await fetch("/api/branding");
      if (res.ok) {
        const data = (await res.json()) as LeaderBranding;
        setBranding(data);
        saveCachedBranding(data);
      }
    } catch {
      // Cached branding remains active offline
    }
  }, []);

  useEffect(() => {
    if (isWorstCaseMode) {
      setLoading(false);
      return;
    }
    let active = true;
    Promise.all([refreshCatalog(), refreshBranding()]).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [isWorstCaseMode, refreshCatalog, refreshBranding]);

  useEffect(() => {
    const onOnline = () => setOfflineMode(false);
    const onOffline = () => setOfflineMode(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.accent = branding.accentKey || "teal";
    if (branding.appName) {
      document.title = branding.appName;
    }
  }, [branding.accentKey, branding.appName]);

  const updateProgress = useCallback(
    (updater: (prev: StudentProgress) => StudentProgress) => {
      setProgress((prev) => {
        const next = updater(prev);
        saveProgress(next);
        return next;
      });
    },
    []
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }, []);

  const setCatalogDirect = useCallback((next: CatalogData) => {
    setCatalog(next);
    saveCachedCatalog(next);
  }, []);

  const setBrandingDirect = useCallback((next: LeaderBranding) => {
    setBranding(next);
    saveCachedBranding(next);
  }, []);

  const openContributeModal = useCallback((preset?: ContributePreset) => {
    setContributeModalState({ open: true, preset });
  }, []);

  const closeContributeModal = useCallback(() => {
    setContributeModalState({ open: false });
  }, []);

  const setAcademicProfile = useCallback(
    (profile: {
      preferredCampus?: UmatCampus;
      preferredProgram?: string;
      preferredLevel?: string;
      preferredSemester?: string;
    }) => {
      updateProgress((prev) => ({
        ...prev,
        ...profile,
      }));
    },
    [updateProgress]
  );

  const toggleCourseSelection = useCallback(
    (courseId: string) => {
      updateProgress((prev) => {
        const exists = prev.selectedCourseIds.includes(courseId);
        const selectedCourseIds = exists
          ? prev.selectedCourseIds.filter((id) => id !== courseId)
          : [...prev.selectedCourseIds, courseId];
        return { ...prev, selectedCourseIds };
      });
    },
    [updateProgress]
  );

  const setTimetableBlocks = useCallback(
    (blocks: StudyBlock[]) => {
      updateProgress((prev) => ({ ...prev, blocks }));
      void syncPushRemindersIfSubscribed(deviceId, blocks);
    },
    [deviceId, updateProgress]
  );

  const toggleBlockDone = useCallback(
    (blockId: string, dateISO = localDateISO()) => {
      updateProgress((prev) => {
        let markedComplete = false;
        const blocks = prev.blocks.map((block) => {
          if (block.id !== blockId) return block;
          const hasDate = block.completedDates.includes(dateISO);
          markedComplete = !hasDate;
          return {
            ...block,
            completedDates: hasDate
              ? block.completedDates.filter((d) => d !== dateISO)
              : [...block.completedDates, dateISO],
          };
        });

        if (markedComplete) {
          const streak = computeStreakUpdate(prev, dateISO);
          return { ...prev, blocks, ...streak };
        }
        return { ...prev, blocks };
      });
    },
    [updateProgress]
  );

  const rescheduleBlock = useCallback(
    (blockId: string, targetDayOfWeek: number) => {
      updateProgress((prev) => {
        const blocks = prev.blocks.map((block) =>
          block.id === blockId
            ? {
                ...block,
                dayOfWeek: targetDayOfWeek,
                rescheduledTo: localDateISO(),
              }
            : block
        );
        void syncPushRemindersIfSubscribed(deviceId, blocks);
        return { ...prev, blocks };
      });
    },
    [deviceId, updateProgress]
  );

  const toggleBlockNotify = useCallback(
    (blockId: string) => {
      updateProgress((prev) => {
        const blocks = prev.blocks.map((block) =>
          block.id === blockId ? { ...block, notify: !block.notify } : block
        );
        void syncPushRemindersIfSubscribed(deviceId, blocks);
        return { ...prev, blocks };
      });
    },
    [deviceId, updateProgress]
  );

  const deleteBlock = useCallback(
    (blockId: string) => {
      updateProgress((prev) => {
        const blocks = prev.blocks.filter((b) => b.id !== blockId);
        void syncPushRemindersIfSubscribed(deviceId, blocks);
        return { ...prev, blocks };
      });
    },
    [deviceId, updateProgress]
  );

  const upsertExamDate = useCallback(
    (exam: ExamDate) => {
      updateProgress((prev) => {
        const filtered = prev.exams.filter((e) => e.courseId !== exam.courseId);
        return { ...prev, exams: [...filtered, exam] };
      });
    },
    [updateProgress]
  );

  const removeExamDate = useCallback(
    (courseId: string) => {
      updateProgress((prev) => ({
        ...prev,
        exams: prev.exams.filter((e) => e.courseId !== courseId),
      }));
    },
    [updateProgress]
  );

  const addReviewItem = useCallback(
    (item: Omit<ReviewItem, "id" | "repetitions">) => {
      updateProgress((prev) => {
        const id = `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        return {
          ...prev,
          reviewQueue: [{ ...item, id, repetitions: 0 }, ...prev.reviewQueue],
        };
      });
    },
    [updateProgress]
  );

  const gradeReviewItem = useCallback(
    (id: string, rating: "hard" | "medium" | "mastered") => {
      updateProgress((prev) => {
        const streak = computeStreakUpdate(prev);
        return {
          ...prev,
          ...streak,
          reviewQueue: prev.reviewQueue.map((item) =>
            item.id === id ? gradeReviewSchedule(item, rating) : item
          ),
        };
      });
    },
    [updateProgress]
  );

  const removeReviewItem = useCallback(
    (id: string) => {
      updateProgress((prev) => ({
        ...prev,
        reviewQueue: prev.reviewQueue.filter((item) => item.id !== id),
      }));
    },
    [updateProgress]
  );

  const logStudySession = useCallback(
    (minutes: number, courseId: string | undefined, mode: string) => {
      const today = localDateISO();
      updateProgress((prev) => {
        const streak = computeStreakUpdate(prev, today);
        return {
          ...prev,
          ...streak,
          studySessions: [
            { dateISO: today, minutes, courseId, mode },
            ...prev.studySessions.slice(0, 99),
          ],
        };
      });
    },
    [updateProgress]
  );

  const togglePinResource = useCallback(
    async (resource: ResourceItem): Promise<boolean> => {
      const isPinned = progress.pinnedResourceIds.includes(resource.id);
      if (isPinned) {
        if (
          resource.previewUrl?.startsWith("/api/files/") ||
          resource.previewUrl?.startsWith("/api/doc/")
        ) {
          await unpinUrlOffline(resource.previewUrl);
        }
        updateProgress((prev) => ({
          ...prev,
          pinnedResourceIds: prev.pinnedResourceIds.filter(
            (id) => id !== resource.id
          ),
        }));
        return false;
      }

      if (
        resource.previewUrl?.startsWith("/api/files/") ||
        resource.previewUrl?.startsWith("/api/doc/")
      ) {
        await pinUrlOffline(resource.previewUrl);
      }
      updateProgress((prev) => ({
        ...prev,
        pinnedResourceIds: [resource.id, ...prev.pinnedResourceIds],
      }));
      return true;
    },
    [progress.pinnedResourceIds, updateProgress]
  );

  const exportBackupCode = useCallback(() => {
    return JSON.stringify(
      {
        version: 1,
        exportedAt: new Date().toISOString(),
        progress,
      },
      null,
      2
    );
  }, [progress]);

  const importBackupCode = useCallback(
    (raw: string): { ok: boolean; message: string } => {
      try {
        const parsed = JSON.parse(raw) as { progress?: Partial<StudentProgress> };
        const incoming = parsed.progress || (parsed as Partial<StudentProgress>);
        if (!incoming || !Array.isArray(incoming.blocks)) {
          return { ok: false, message: "Invalid backup JSON format." };
        }
        updateProgress((prev) => ({
          ...prev,
          ...incoming,
        }));
        return { ok: true, message: "Study progress restored successfully." };
      } catch {
        return {
          ok: false,
          message: "Could not read backup text. Paste the full JSON backup.",
        };
      }
    },
    [updateProgress]
  );

  const triggerInstallPrompt = useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setIsInstalled(true);
      }
      setDeferredPrompt(null);
      return choice.outcome;
    }
    setInstallOpen(true);
    return "manual";
  }, [deferredPrompt]);

  const value = useMemo<AppContextValue>(
    () => ({
      catalog,
      branding,
      loading,
      offlineMode,
      progress,
      theme,
      deviceId,
      isInstalled,
      canPromptInstall: Boolean(deferredPrompt),
      searchOpen,
      drawerOpen,
      initiativeOpen,
      installOpen,
      offlineOpen,
      backupOpen,
      contributeModalState,
      setSearchOpen,
      setDrawerOpen,
      setInitiativeOpen,
      setInstallOpen,
      setOfflineOpen,
      setBackupOpen,
      openContributeModal,
      closeContributeModal,
      toggleTheme,
      refreshCatalog,
      refreshBranding,
      setCatalogDirect,
      setBrandingDirect,
      setAcademicProfile,
      toggleCourseSelection,
      setTimetableBlocks,
      toggleBlockDone,
      rescheduleBlock,
      toggleBlockNotify,
      deleteBlock,
      upsertExamDate,
      removeExamDate,
      addReviewItem,
      gradeReviewItem,
      removeReviewItem,
      logStudySession,
      togglePinResource,
      exportBackupCode,
      importBackupCode,
      triggerInstallPrompt,
    }),
    [
      catalog,
      branding,
      loading,
      offlineMode,
      progress,
      theme,
      deviceId,
      isInstalled,
      deferredPrompt,
      searchOpen,
      drawerOpen,
      initiativeOpen,
      installOpen,
      offlineOpen,
      backupOpen,
      contributeModalState,
      openContributeModal,
      closeContributeModal,
      toggleTheme,
      refreshCatalog,
      refreshBranding,
      setCatalogDirect,
      setBrandingDirect,
      setAcademicProfile,
      toggleCourseSelection,
      setTimetableBlocks,
      toggleBlockDone,
      rescheduleBlock,
      toggleBlockNotify,
      deleteBlock,
      upsertExamDate,
      removeExamDate,
      addReviewItem,
      gradeReviewItem,
      removeReviewItem,
      logStudySession,
      togglePinResource,
      exportBackupCode,
      importBackupCode,
      triggerInstallPrompt,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
