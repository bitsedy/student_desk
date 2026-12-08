import type { CatalogData, LeaderBranding } from "../../shared/types";

/**
 * Dev-only realistic worst-case data fixture (?data=worst) for UI stress-testing
 * long unspaced filenames, diacritics, 0/1 item pluralization, and broken media URLs.
 */
export const WORST_CASE_BRANDING: LeaderBranding = {
  brandingVersion: 3,
  enabled: true,
  appName: "AskOliver",
  appSubtitle:
    "UMaT Tarkwa Past Questions, Mid-Semester Quizzes, Course Handouts & Guided Exam Preparation Archive",
  attributionLabel: "An Initiative of",
  leaderName: "Oliver Opoku Bempah",
  leaderRole: "UMaT Student Academic Support Initiative — Mining & Mineral Engineering",
  portraitUrl: "/branding/non-existent-portrait-404.jpg",
  emblemUrl: "/branding/non-existent-emblem-404.svg",
  accentKey: "teal",
  showNote: false,
  shortNote: "",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

export const WORST_CASE_CATALOG: CatalogData = {
  catalogVersion: 3,
  courses: [
    {
      id: "worst-course-long",
      code: "MC/CE/EL/CV 499",
      title:
        "Advanced Metallurgical Thermodynamics, Heat & Mass Transfer Solutions Manual (Principles & Modern Applications)",
      department:
        "Department of Mechanical, Environmental, Safety & Geomatic Engineering Infrastructure",
      programs: ["MC", "CE", "EL", "CV"],
      level: "Level 400",
      semester: "First Semester",
      createdAt: "2025-01-01T00:00:00.000Z",
    },
    {
      id: "worst-course-single",
      code: "MN 101",
      title: "Introduction To Mining Engineering & Mineral Extraction",
      department: "Mining Engineering",
      programs: ["MN"],
      level: "Level 100",
      semester: "First Semester",
      createdAt: "2025-01-01T00:00:00.000Z",
    },
    {
      id: "worst-course-empty",
      code: "ES 256",
      title: "Hydrology & Environmental Impact Assessment",
      department: "Environmental & Safety Engineering",
      programs: ["ES"],
      level: "Level 200",
      semester: "Second Semester",
      createdAt: "2025-01-01T00:00:00.000Z",
    },
  ],
  resources: [
    {
      id: "worst-res-unspaced",
      courseId: "worst-course-long",
      title:
        "84_TOP_Strength_of_Materials_-_Answered^strength_of_materials_i_Gl_Quiz_1_-_2025_With_Answers__srid_FINAL_v12[approved].pdf",
      category: "past_exam",
      yearOrTerm: "2025 · Sem 1",
      year: "2025",
      semester: "First Semester",
      source: "google_drive",
      description:
        "<script>alert(1)</script> — Escaping check & ultra-long description that should wrap cleanly inside 320px viewports without stretching parent containers.",
      createdAt: "2025-01-01T00:00:00.000Z",
    },
    {
      id: "worst-res-quiz",
      courseId: "worst-course-single",
      title:
        "Quiz_1_-_Aug_2025__gl-es___tarkwa_^surface_and_underground_blasting_methods_answered",
      category: "past_quiz",
      yearOrTerm: "2025",
      year: "2025",
      semester: "First Semester",
      source: "google_drive",
      contributedBy: "Aleksandra Wiśniewska-Kowalczyk",
      createdAt: "2025-01-01T00:00:00.000Z",
    },
  ],
  updatedAt: "2026-01-01T00:00:00.000Z",
};
