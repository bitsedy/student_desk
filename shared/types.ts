export const UMAT_LEVELS = [
  "Level 100",
  "Level 200",
  "Level 300",
  "Level 400",
] as const;

export const UMAT_SEMESTERS = [
  "First Semester",
  "Second Semester",
] as const;

export type UmatLevel = (typeof UMAT_LEVELS)[number];
export type UmatSemester = (typeof UMAT_SEMESTERS)[number];
export type UmatCampus = "essikado" | "main";

export type ResourceCategory =
  | "past_quiz"
  | "past_test"
  | "past_exam"
  | "handout"
  | "ppt"
  | "project"
  | "watch_out"
  | "other";

export type ResourceSource = "google_drive" | "blob_upload" | "external_link";

export interface ResourceItem {
  id: string;
  courseId: string;
  title: string;
  category: ResourceCategory;
  yearOrTerm?: string;
  year?: string;
  semester?: UmatSemester;
  level?: UmatLevel | string;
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
  answerPreviewUrl?: string;
  answerDownloadUrl?: string;
  answerFileName?: string;
  answerMimeType?: string;
  answerBlobKey?: string;
  answerDriveFileId?: string;
  answerText?: string;
  contributedBy?: string;
  createdAt: string;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  department: string;
  campus?: UmatCampus;
  programs?: string[];
  level: string;
  semester?: string;
  description?: string;
  driveFolderUrl?: string;
  driveFolderId?: string;
  createdAt: string;
}

export interface CatalogData {
  catalogVersion?: number;
  rootDriveFolderUrl?: string;
  courses: Course[];
  resources: ResourceItem[];
  updatedAt: string;
}

export type AccentKey = "teal" | "navy" | "emerald" | "amber" | "crimson";

export interface LeaderBranding {
  brandingVersion?: number;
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

export interface ContributionSubmission {
  id: string;
  status: "pending" | "approved" | "rejected";
  program: string;
  level: string;
  semester: string;
  courseId?: string;
  courseCode: string;
  courseTitle: string;
  title: string;
  category: ResourceCategory;
  yearOrTerm?: string;
  description?: string;
  source: ResourceSource;
  rawUrl?: string;
  driveUrl?: string;
  driveFileId?: string;
  previewUrl?: string;
  downloadUrl?: string;
  blobKey?: string;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  contributorName?: string;
  contributorNote?: string;
  createdAt: string;
  reviewedAt?: string;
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
  preferredCampus?: UmatCampus;
  preferredProgram?: string;
  preferredLevel?: string;
  preferredSemester?: string;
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
