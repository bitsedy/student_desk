import type { Course, UmatCampus } from "./types.ts";

export interface UmatCampusInfo {
  id: UmatCampus;
  name: string;
  shortName: string;
  location: string;
  available: boolean;
  statusMessage?: string;
}

export const UMAT_CAMPUSES: Record<UmatCampus, UmatCampusInfo> = {
  essikado: {
    id: "essikado",
    name: "Essikado Campus",
    shortName: "Essikado (SRID)",
    location: "Sekondi-Takoradi",
    available: true,
  },
  main: {
    id: "main",
    name: "Main Campus",
    shortName: "Main Campus (Tarkwa)",
    location: "Tarkwa",
    available: false,
    statusMessage:
      "Main Campus (Tarkwa) is not yet available. All current courses and past papers are strictly for the School of Railways & Infrastructure Development (SRID), Essikado Campus.",
  },
};

export interface UmatProgramInfo {
  id: string;
  code: string;
  name: string;
  faculty: string;
}

export const UMAT_ROOT_DRIVE_URL =
  "https://drive.google.com/drive/folders/1h4iOLT6ZpQvURAoPkYakCjxD2zbp9BVj";

// Strictly programmes under the School of Railways & Infrastructure Development (SRID) — Essikado Campus only.
export const ESSIKADO_PROGRAM_CODES = new Set([
  "CE",
  "DS",
  "MA",
  "MC",
  "EL",
  "CV",
  "GM",
  "GL",
  "ES",
  "GEN",
]);

export const UMAT_PROGRAMS: UmatProgramInfo[] = [
  {
    id: "CE",
    code: "CE",
    name: "Computer Science & Engineering",
    faculty: "Dept. of Computing & Data Analytics · SRID",
  },
  {
    id: "DS",
    code: "DS",
    name: "Data Science & Analytics",
    faculty: "Dept. of Computing & Data Analytics · SRID",
  },
  {
    id: "MA",
    code: "MA",
    name: "Mathematics",
    faculty: "Dept. of Computing & Data Analytics · SRID",
  },
  {
    id: "MC",
    code: "MC",
    name: "Mechanical Engineering",
    faculty: "Dept. of Mechanical & Electrical Engineering · SRID",
  },
  {
    id: "EL",
    code: "EL",
    name: "Electrical & Electronic Engineering",
    faculty: "Dept. of Mechanical & Electrical Engineering · SRID",
  },
  {
    id: "CV",
    code: "CV",
    name: "Civil Engineering",
    faculty: "Dept. of Geomatic & Civil Engineering · SRID",
  },
  {
    id: "GM",
    code: "GM",
    name: "Geomatic Engineering",
    faculty: "Dept. of Geomatic & Civil Engineering · SRID",
  },
  {
    id: "GL",
    code: "GL",
    name: "Geological Engineering",
    faculty: "Dept. of Geological, Environmental & Safety Engineering · SRID",
  },
  {
    id: "ES",
    code: "ES",
    name: "Environmental & Safety Engineering",
    faculty: "Dept. of Geological, Environmental & Safety Engineering · SRID",
  },
  {
    id: "GEN",
    code: "GEN",
    name: "Technical Communication & SRID Core",
    faculty: "Dept. of Technical Communication · SRID",
  },
];

export const PROGRAM_BY_CODE: Record<string, UmatProgramInfo> = Object.fromEntries(
  UMAT_PROGRAMS.map((p) => [p.code, p])
);

// Baseline courses strictly under SRID (Essikado Campus) departments.
export const UMAT_BASELINE_COURSES: Array<
  Omit<Course, "createdAt"> & { programs: string[]; campus: UmatCampus }
> = [
  {
    id: "umat-151-applied-electricity",
    code: "EL 151",
    title: "Applied Electricity",
    department: "Electrical & Electronic Engineering",
    campus: "essikado",
    programs: ["EL"],
    level: "Level 100",
    semester: "First Semester",
    description:
      "SRID · DC/AC circuits, Ohm's and Kirchhoff's laws, network theorems, and single-phase power.",
  },
  {
    id: "umat-153-linear-algebra",
    code: "MA 153",
    title: "Linear Algebra & Trigonometry",
    department: "Mathematics",
    campus: "essikado",
    programs: ["MA"],
    level: "Level 100",
    semester: "First Semester",
    description:
      "SRID · Matrices, determinants, systems of linear equations, eigenvalues, and trigonometry.",
  },
  {
    id: "umat-155-technical-drawing",
    code: "MC 155",
    title: "Technical Drawing",
    department: "Mechanical Engineering",
    campus: "essikado",
    programs: ["MC"],
    level: "Level 100",
    semester: "First Semester",
    description:
      "SRID · Orthographic projection, isometric views, sectioning, and engineering conventions.",
  },
  {
    id: "umat-156-engineering-drawing",
    code: "MC 156",
    title: "Engineering Drawing & AutoCAD",
    department: "Mechanical Engineering",
    campus: "essikado",
    programs: ["MC"],
    level: "Level 100",
    semester: "Second Semester",
    description:
      "SRID · Descriptive geometry, tolerances, assembly drawings, and CAD fundamentals.",
  },
  {
    id: "umat-158-academic-writing",
    code: "GN 158",
    title: "Academic Writing & Communication",
    department: "Technical Communication & SRID Core",
    campus: "essikado",
    programs: ["GEN"],
    level: "Level 100",
    semester: "Second Semester",
    description:
      "SRID · Technical communication, report writing, referencing, and academic literacy.",
  },
  {
    id: "umat-167-basic-mechanics",
    code: "MC 167",
    title: "Basic Mechanics",
    department: "Mechanical Engineering",
    campus: "essikado",
    programs: ["MC"],
    level: "Level 100",
    semester: "First Semester",
    description:
      "SRID · Statics, force systems, equilibrium, centroids, friction, and particle kinematics.",
  },
  {
    id: "umat-173-vectors-geometry",
    code: "MA 173",
    title: "Vectors & Geometry",
    department: "Mathematics",
    campus: "essikado",
    programs: ["MA"],
    level: "Level 100",
    semester: "First Semester",
    description:
      "SRID · Vector algebra, dot/cross products, lines, planes, and conic sections.",
  },
  {
    id: "umat-255-math-methods",
    code: "MA 255",
    title: "Mathematical Methods",
    department: "Mathematics",
    campus: "essikado",
    programs: ["MA"],
    level: "Level 200",
    semester: "First Semester",
    description:
      "SRID · Multivariable calculus, partial differentiation, and multiple integrals.",
  },
  {
    id: "umat-265-diff-eq",
    code: "MA 265",
    title: "Differential Equations",
    department: "Mathematics",
    campus: "essikado",
    programs: ["MA"],
    level: "Level 200",
    semester: "First Semester",
    description:
      "SRID · Ordinary and partial differential equations, Laplace transforms, and boundary problems.",
  },
  {
    id: "umat-361-prob-stats",
    code: "MA 361",
    title: "Probability & Statistics",
    department: "Mathematics",
    campus: "essikado",
    programs: ["MA"],
    level: "Level 300",
    semester: "First Semester",
    description:
      "SRID · Probability distributions, estimation, hypothesis testing, and regression.",
  },
  {
    id: "umat-363-numerical-analysis",
    code: "CE 363",
    title: "Numerical Analysis",
    department: "Computer Science & Engineering",
    campus: "essikado",
    programs: ["CE"],
    level: "Level 300",
    semester: "First Semester",
    description:
      "SRID · Root finding, interpolation, numerical differentiation/integration, and linear solvers.",
  },
  {
    id: "umat-367-ai-engineering",
    code: "CE 367",
    title: "Artificial Intelligence in Engineering",
    department: "Computer Science & Engineering",
    campus: "essikado",
    programs: ["CE"],
    level: "Level 300",
    semester: "First Semester",
    description:
      "SRID · Search algorithms, knowledge representation, machine learning, and engineering AI.",
  },
  {
    id: "umat-451-entrepreneurship",
    code: "GN 451",
    title: "Entrepreneurship & Enterprise Development",
    department: "Technical Communication & SRID Core",
    campus: "essikado",
    programs: ["GEN"],
    level: "Level 400",
    semester: "First Semester",
    description:
      "SRID · Business planning, startup finance, innovation, and industrial management.",
  },
  {
    id: "umat-458-management",
    code: "GN 458",
    title: "Principles of Management",
    department: "Technical Communication & SRID Core",
    campus: "essikado",
    programs: ["GEN"],
    level: "Level 400",
    semester: "Second Semester",
    description:
      "SRID · Organizational behavior, leadership, operations management, and strategy.",
  },
  {
    id: "umat-cv-171-intro-civil",
    code: "CV 171",
    title: "Introduction to Civil Engineering",
    department: "Civil Engineering",
    campus: "essikado",
    programs: ["CV"],
    level: "Level 100",
    semester: "First Semester",
    description:
      "SRID · Fundamentals of civil engineering, infrastructure systems, materials, and practice.",
  },
  {
    id: "umat-cv-273-theory-structures",
    code: "CV 273",
    title: "Theory of Structures",
    department: "Civil Engineering",
    campus: "essikado",
    programs: ["CV"],
    level: "Level 200",
    semester: "First Semester",
    description:
      "SRID · Structural equilibrium, determinate trusses, beams, frames, and influence lines.",
  },
  {
    id: "umat-ds-155-data-science-r",
    code: "DS 155",
    title: "Foundations of Data Science",
    department: "Data Science & Analytics",
    campus: "essikado",
    programs: ["DS"],
    level: "Level 100",
    semester: "First Semester",
    description:
      "SRID · Data wrangling, exploratory data analysis, visualization, and reproducible analytics.",
  },
  {
    id: "umat-ds-173-cloud-computing",
    code: "DS 173",
    title: "Introduction to Cloud Computing & Analytics",
    department: "Data Science & Analytics",
    campus: "essikado",
    programs: ["DS"],
    level: "Level 100",
    semester: "First Semester",
    description:
      "SRID · Cloud platforms, distributed data storage, and scalable analytics pipelines.",
  },
];
