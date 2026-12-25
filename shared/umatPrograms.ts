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
      "Main Campus (Tarkwa) is not yet available. All current courses and past papers are for the Essikado Campus.",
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

export const ESSIKADO_PROGRAM_CODES = new Set([
  "CE",
  "EL",
  "MC",
  "GL",
  "GM",
  "ES",
  "MA",
  "GEN",
]);

export const UMAT_PROGRAMS: UmatProgramInfo[] = [
  {
    id: "CE",
    code: "CE",
    name: "Computer Science & Engineering",
    faculty: "Faculty of Computing & Mathematical Sciences",
  },
  {
    id: "EL",
    code: "EL",
    name: "Electrical & Electronic Engineering",
    faculty: "Faculty of Engineering",
  },
  {
    id: "MC",
    code: "MC",
    name: "Mechanical Engineering",
    faculty: "Faculty of Engineering",
  },
  {
    id: "GL",
    code: "GL",
    name: "Geological Engineering",
    faculty: "Faculty of Geosciences & Environmental Studies",
  },
  {
    id: "GM",
    code: "GM",
    name: "Geomatic Engineering",
    faculty: "Faculty of Geosciences & Environmental Studies",
  },
  {
    id: "ES",
    code: "ES",
    name: "Environmental & Safety Engineering",
    faculty: "Faculty of Geosciences & Environmental Studies",
  },
  {
    id: "MA",
    code: "MA",
    name: "Mathematics",
    faculty: "Faculty of Computing & Mathematical Sciences",
  },
  {
    id: "GEN",
    code: "GEN",
    name: "General & University Core",
    faculty: "University Core Courses",
  },
];

export const PROGRAM_BY_CODE: Record<string, UmatProgramInfo> = Object.fromEntries(
  UMAT_PROGRAMS.map((p) => [p.code, p])
);

// Baseline Essikado Campus (SRID) courses ensure every Essikado programme &
// Level 100-400 slot is navigable, each strictly scoped to its own programme.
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
      "DC/AC circuits, Ohm's and Kirchhoff's laws, network theorems, and single-phase power.",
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
      "Matrices, determinants, systems of linear equations, eigenvalues, and trigonometry.",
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
      "Orthographic projection, isometric views, sectioning, and engineering conventions.",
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
      "Descriptive geometry, tolerances, assembly drawings, and CAD fundamentals.",
  },
  {
    id: "umat-158-academic-writing",
    code: "GN 158",
    title: "Academic Writing & Communication",
    department: "General & University Core",
    campus: "essikado",
    programs: ["GEN"],
    level: "Level 100",
    semester: "Second Semester",
    description:
      "Technical communication, report writing, referencing, and academic literacy.",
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
      "Statics, force systems, equilibrium, centroids, friction, and particle kinematics.",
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
      "Vector algebra, dot/cross products, lines, planes, and conic sections.",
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
      "Multivariable calculus, partial differentiation, and multiple integrals.",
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
      "Ordinary and partial differential equations, Laplace transforms, and boundary problems.",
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
      "Probability distributions, estimation, hypothesis testing, and regression.",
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
      "Root finding, interpolation, numerical differentiation/integration, and linear solvers.",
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
      "Search algorithms, knowledge representation, machine learning, and engineering AI.",
  },
  {
    id: "umat-451-entrepreneurship",
    code: "GN 451",
    title: "Entrepreneurship & Enterprise Development",
    department: "General & University Core",
    campus: "essikado",
    programs: ["GEN"],
    level: "Level 400",
    semester: "First Semester",
    description:
      "Business planning, startup finance, innovation, and industrial management.",
  },
  {
    id: "umat-458-management",
    code: "GN 458",
    title: "Principles of Management",
    department: "General & University Core",
    campus: "essikado",
    programs: ["GEN"],
    level: "Level 400",
    semester: "Second Semester",
    description:
      "Organizational behavior, leadership, operations management, and strategy.",
  },
];
