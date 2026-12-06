import type { CatalogData, LeaderBranding } from "./types.ts";
import { UMAT_ROOT_DRIVE_URL } from "./umatPrograms.ts";

export const DEFAULT_BRANDING: LeaderBranding = {
  brandingVersion: 2,
  enabled: true,
  appName: "Student Guide Desk",
  appSubtitle: "UMaT Past Questions, Quizzes, Materials & Study System",
  attributionLabel: "An Initiative of",
  leaderName: "Oliver Opoku Bempah",
  leaderRole: "UMaT Student Academic Support Initiative",
  portraitUrl: "/branding/leader-portrait.jpg",
  emblemUrl: "/branding/leader-emblem.svg",
  accentKey: "teal",
  showNote: false,
  shortNote: "",
  updatedAt: "2026-12-06T00:00:00.000Z",
};

// Compact client fallback while /api/catalog or /data/umatCatalog.json loads.
export const DEFAULT_CATALOG: CatalogData = {
  catalogVersion: 3,
  rootDriveFolderUrl: UMAT_ROOT_DRIVE_URL,
  updatedAt: "2026-12-06T00:00:00.000Z",
  courses: [],
  resources: [],
};
