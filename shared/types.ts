export type ResourceCategory =
  | "past_quiz"
  | "past_test"
  | "past_exam"
  | "handout"
  | "ppt"
  | "project"
  | "other";

export type ResourceSource = "google_drive" | "blob_upload" | "external_link";

export interface ResourceItem {
  id: string;
  courseId: string;
  title: string;
  category: ResourceCategory;
  yearOrTerm?: string;
  description?: string;
  source: ResourceSource;
  driveUrl?: string;
  driveFileId?: string;
  previewUrl?: string;
  downloadUrl?: string;
  blobKey?: string;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  createdAt: string;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  department: string;
  level: string;
  semester?: string;
  description?: string;
  driveFolderUrl?: string;
  driveFolderId?: string;
  createdAt: string;
}

export interface CatalogData {
  courses: Course[];
  resources: ResourceItem[];
  updatedAt: string;
}

export type AccentKey = "teal" | "navy" | "emerald" | "amber" | "crimson";

export interface LeaderBranding {
  enabled: boolean;
  appName: string;
  appSubtitle: string;
  attributionLabel: string;
  leaderName: string;
  leaderRole: string;
  portraitUrl: string;
  emblemUrl: string;
  accentKey: AccentKey;
  showNote: boolean;
  shortNote: string;
  updatedAt: string;
}

export type StudyTechnique =
  | "active_recall"
  | "past_paper"
  | "pomodoro"
  | "summary";

export interface StudyBlock {
  id: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
  startTime: string; // 'HH:MM' in 15-min increments
  durationMinutes: number;
  technique: StudyTechnique;
  completedDates: string[]; // 'YYYY-MM-DD'
  rescheduledTo?: string;
  notify: boolean;
}

export interface ExamDate {
  courseId: string;
  courseCode: string;
  title: string;
  dateISO: string; // 'YYYY-MM-DD'
}

export interface ReviewItem {
  id: string;
  resourceId: string;
  courseId: string;
  courseCode: string;
  title: string;
  note: string;
  difficulty: "hard" | "medium" | "mastered";
  nextReviewISO: string; // 'YYYY-MM-DD'
  repetitions: number;
}

export interface StudySessionLog {
  dateISO: string; // 'YYYY-MM-DD'
  minutes: number;
  courseId?: string;
  mode: string;
}

export interface StudentProgress {
  selectedCourseIds: string[];
  blocks: StudyBlock[];
  exams: ExamDate[];
  reviewQueue: ReviewItem[];
  studySessions: StudySessionLog[];
  pinnedResourceIds: string[];
  streakDays: number;
  lastStudyDateISO: string | null;
}

export interface PushReminderSlot {
  id: string;
  courseCode: string;
  courseTitle: string;
  dayOfWeek: number;
  startTime: string;
  technique: StudyTechnique;
}

export interface PushSubscriptionRecord {
  deviceId: string;
  subscription: {
    endpoint: string;
    expirationTime?: number | null;
    keys?: {
      p256dh: string;
      auth: string;
    };
  };
  timezoneOffsetMinutes: number;
  reminders: PushReminderSlot[];
  enabled: boolean;
  updatedAt: string;
}
