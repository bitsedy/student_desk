import type {
  CatalogData,
  Course,
  ExamDate,
  LeaderBranding,
  ReviewItem,
  StudentProgress,
  StudyBlock,
  StudyTechnique,
} from "../../shared/types";
import { DEFAULT_BRANDING, DEFAULT_CATALOG } from "../../shared/seedData";

const KEYS = {
  catalog: "sgd_catalog_cache_v1",
  branding: "sgd_branding_cache_v1",
  progress: "sgd_student_progress_v1",
  theme: "sgd_theme_v1",
  deviceId: "sgd_device_id_v1",
  adminPasskey: "sgd_admin_passkey_v1",
};

export const OFFLINE_PINS_CACHE = "sgd-offline-pins";

export const EMPTY_PROGRESS: StudentProgress = {
  selectedCourseIds: [],
  preferredCampus: "essikado",
  blocks: [],
  exams: [],
  reviewQueue: [],
  studySessions: [],
  pinnedResourceIds: [],
  streakDays: 0,
  lastStudyDateISO: null,
};

export function localDateISO(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return localDateISO(dt);
}

export function daysUntilISO(targetISO: string): number {
  const today = localDateISO();
  const [ty, tm, td] = today.split("-").map(Number);
  const [ey, em, ed] = targetISO.split("-").map(Number);
  const start = new Date(ty, tm - 1, td).getTime();
  const end = new Date(ey, em - 1, ed).getTime();
  return Math.round((end - start) / 86_400_000);
}

export const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const FULL_DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const TECHNIQUE_LABELS: Record<StudyTechnique, string> = {
  active_recall: "Active Recall",
  past_paper: "Past Paper Drill",
  pomodoro: "Focused 25/5",
  summary: "Teach & Summarize",
};

export function getOrCreateDeviceId(): string {
  const existing = localStorage.getItem(KEYS.deviceId);
  if (existing && existing.length >= 6) return existing;
  const fresh =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `dev_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem(KEYS.deviceId, fresh);
  return fresh;
}

export function loadCachedCatalog(): CatalogData {
  try {
    const raw = localStorage.getItem(KEYS.catalog);
    if (!raw) return DEFAULT_CATALOG;
    const parsed = JSON.parse(raw) as CatalogData;
    if (
      Array.isArray(parsed.courses) &&
      Array.isArray(parsed.resources) &&
      (parsed.catalogVersion || 1) >= 5
    ) {
      return parsed;
    }
  } catch {
    // Fallback below
  }
  return DEFAULT_CATALOG;
}

export function saveCachedCatalog(data: CatalogData): void {
  try {
    localStorage.setItem(KEYS.catalog, JSON.stringify(data));
  } catch {
    // Ignore quota issues
  }
}

export function loadCachedBranding(): LeaderBranding {
  try {
    const raw = localStorage.getItem(KEYS.branding);
    if (!raw) return DEFAULT_BRANDING;
    const parsed = JSON.parse(raw) as LeaderBranding;
    if ((parsed.brandingVersion || 1) < 4) {
      return DEFAULT_BRANDING;
    }
    return { ...DEFAULT_BRANDING, ...parsed };
  } catch {
    return DEFAULT_BRANDING;
  }
}

export function saveCachedBranding(data: LeaderBranding): void {
  try {
    localStorage.setItem(KEYS.branding, JSON.stringify(data));
  } catch {
    // Ignore quota issues
  }
}

export function loadProgress(): StudentProgress {
  try {
    const raw = localStorage.getItem(KEYS.progress);
    if (!raw) return structuredClone(EMPTY_PROGRESS);
    const parsed = JSON.parse(raw) as Partial<StudentProgress>;
    return {
      ...EMPTY_PROGRESS,
      ...parsed,
      preferredCampus:
        parsed.preferredCampus === "main" || parsed.preferredCampus === "essikado"
          ? parsed.preferredCampus
          : "essikado",
      selectedCourseIds: Array.isArray(parsed.selectedCourseIds)
        ? parsed.selectedCourseIds
        : [],
      blocks: Array.isArray(parsed.blocks) ? parsed.blocks : [],
      exams: Array.isArray(parsed.exams) ? parsed.exams : [],
      reviewQueue: Array.isArray(parsed.reviewQueue) ? parsed.reviewQueue : [],
      studySessions: Array.isArray(parsed.studySessions)
        ? parsed.studySessions
        : [],
      pinnedResourceIds: Array.isArray(parsed.pinnedResourceIds)
        ? parsed.pinnedResourceIds
        : [],
    };
  } catch {
    return structuredClone(EMPTY_PROGRESS);
  }
}

export function saveProgress(progress: StudentProgress): void {
  try {
    localStorage.setItem(KEYS.progress, JSON.stringify(progress));
  } catch {
    // Ignore quota errors
  }
}

export function loadTheme(): "light" | "dark" {
  const saved = localStorage.getItem(KEYS.theme);
  if (saved === "dark" || saved === "light") return saved;
  return "light";
}

export function saveTheme(theme: "light" | "dark"): void {
  localStorage.setItem(KEYS.theme, theme);
}

export function loadSessionPasskey(): string {
  return sessionStorage.getItem(KEYS.adminPasskey) || "";
}

export function saveSessionPasskey(key: string): void {
  if (key) {
    sessionStorage.setItem(KEYS.adminPasskey, key);
  } else {
    sessionStorage.removeItem(KEYS.adminPasskey);
  }
}

export type StudyWindow = "morning" | "afternoon" | "evening" | "night";

const WINDOW_SLOTS: Record<StudyWindow, string[]> = {
  morning: ["07:00", "08:30", "10:00"],
  afternoon: ["13:30", "15:00", "16:30"],
  evening: ["18:00", "19:30", "20:45"],
  night: ["20:30", "21:30", "22:15"],
};

const TECHNIQUE_CYCLE: StudyTechnique[] = [
  "active_recall",
  "past_paper",
  "pomodoro",
  "summary",
];

export function generateTimetableBlocks(opts: {
  courses: Course[];
  selectedCourseIds: string[];
  exams: ExamDate[];
  preferredWindow: StudyWindow;
  sessionsPerDay: 1 | 2;
  durationMinutes: number;
}): StudyBlock[] {
  const chosen = opts.courses.filter((c) =>
    opts.selectedCourseIds.includes(c.id)
  );
  const pool = chosen.length > 0 ? chosen : opts.courses.slice(0, 3);
  if (pool.length === 0) return [];

  // Prioritize courses with nearer upcoming exams by giving them extra slots
  const weightedPool: Course[] = [];
  for (const course of pool) {
    weightedPool.push(course);
    const exam = opts.exams.find((e) => e.courseId === course.id);
    if (exam) {
      const days = daysUntilISO(exam.dateISO);
      if (days >= 0 && days <= 14) {
        weightedPool.push(course);
      }
    }
  }

  const timeSlots = WINDOW_SLOTS[opts.preferredWindow];
  const studyDays = [1, 2, 3, 4, 5, 6]; // Mon-Sat, leaving Sun for light rest/catch-up
  const blocks: StudyBlock[] = [];
  let cursor = 0;

  for (const dayOfWeek of studyDays) {
    for (let slotIdx = 0; slotIdx < opts.sessionsPerDay; slotIdx++) {
      const course = weightedPool[cursor % weightedPool.length];
      const technique = TECHNIQUE_CYCLE[cursor % TECHNIQUE_CYCLE.length];
      blocks.push({
        id: `blk-${dayOfWeek}-${slotIdx}-${course.id.slice(-4)}-${cursor}`,
        courseId: course.id,
        courseCode: course.code,
        courseTitle: course.title,
        dayOfWeek,
        startTime: timeSlots[slotIdx] || "19:00",
        durationMinutes: opts.durationMinutes,
        technique,
        completedDates: [],
        notify: true,
      });
      cursor += 1;
    }
  }

  return blocks;
}

export function computeStreakUpdate(
  progress: StudentProgress,
  dateISO = localDateISO()
): { streakDays: number; lastStudyDateISO: string } {
  const prev = progress.lastStudyDateISO;
  if (!prev) {
    return { streakDays: 1, lastStudyDateISO: dateISO };
  }
  if (prev === dateISO) {
    return {
      streakDays: Math.max(1, progress.streakDays),
      lastStudyDateISO: dateISO,
    };
  }
  const yesterday = addDaysISO(dateISO, -1);
  if (prev === yesterday) {
    return {
      streakDays: Math.max(1, progress.streakDays) + 1,
      lastStudyDateISO: dateISO,
    };
  }
  return { streakDays: 1, lastStudyDateISO: dateISO };
}

export function calculateWeeklyCommitment(blocks: StudyBlock[]): {
  completedCount: number;
  totalCount: number;
  percentage: number;
} {
  if (blocks.length === 0) {
    return { completedCount: 0, totalCount: 0, percentage: 0 };
  }
  const now = new Date();
  const day = now.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const weekDates = new Set<string>();
  const base = localDateISO(now);
  for (let i = 0; i < 7; i++) {
    weekDates.add(addDaysISO(base, mondayOffset + i));
  }

  let completedCount = 0;
  for (const block of blocks) {
    if (block.completedDates.some((d) => weekDates.has(d))) {
      completedCount += 1;
    }
  }
  const percentage = Math.round((completedCount / blocks.length) * 100);
  return { completedCount, totalCount: blocks.length, percentage };
}

export function gradeReviewSchedule(
  item: ReviewItem,
  rating: "hard" | "medium" | "mastered"
): ReviewItem {
  const today = localDateISO();
  if (rating === "hard") {
    return {
      ...item,
      difficulty: "hard",
      repetitions: item.repetitions + 1,
      nextReviewISO: addDaysISO(today, 1),
    };
  }
  if (rating === "medium") {
    return {
      ...item,
      difficulty: "medium",
      repetitions: item.repetitions + 1,
      nextReviewISO: addDaysISO(today, 3),
    };
  }
  return {
    ...item,
    difficulty: "mastered",
    repetitions: item.repetitions + 1,
    nextReviewISO: addDaysISO(today, 7),
  };
}

export async function pinUrlOffline(url: string): Promise<boolean> {
  if (
    !("caches" in window) ||
    (!url.startsWith("/api/files/") && !url.startsWith("/api/doc/"))
  ) {
    return false;
  }
  try {
    const cache = await caches.open(OFFLINE_PINS_CACHE);
    const res = await fetch(url);
    if (!res.ok) return false;
    await cache.put(url, res);
    return true;
  } catch {
    return false;
  }
}

export async function unpinUrlOffline(url: string): Promise<void> {
  if (!("caches" in window)) return;
  try {
    const cache = await caches.open(OFFLINE_PINS_CACHE);
    await cache.delete(url);
  } catch {
    // Ignore
  }
}
