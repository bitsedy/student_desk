import type { Course, ResourceItem } from "../../shared/types";

const KNOWN_EXTENSIONS_REGEX =
  /\.(pdf|docx|doc|pptx|ppt|xlsx|xls|txt|md|heic|png|jpg|jpeg)$/i;

const DEPT_CODES = [
  "MCEL",
  "SRID",
  "UEP",
  "MN",
  "MR",
  "MC",
  "EL",
  "CE",
  "GL",
  "GM",
  "ES",
  "MA",
  "PE",
  "NG",
  "PG",
  "RP",
  "CH",
  "RN",
  "CY",
  "IS",
  "SD",
  "LT",
  "EC",
  "LA",
  "GN",
  "CV",
  "DS",
  "RA",
  "PM",
] as const;

const DEPT_ALT = DEPT_CODES.join("|");

const COURSE_NUM_FROM_CODE_RE = /\b([1-4]\d{2})\b/;
const UMAT_NUM_SCAN_RE = /(?:^|[^0-9])([1-4][5-9]\d)(?=$|[^0-9])/g;

const PRESERVE_UPPER = new Set([
  "II",
  "III",
  "IV",
  "VI",
  "VII",
  "VIII",
  "IX",
  "PDF",
  "PPT",
  "MCQ",
  "UMAT",
  "CAD",
  "GIS",
  "PLC",
  "CNC",
  "HVAC",
  "SQL",
  "API",
  "CPU",
  "AC",
  "DC",
  "IC",
  "RF",
  "DSP",
  "EMI",
  "SEM",
  "XRD",
  "GPS",
  "UAV",
  "IOT",
  "AI",
  "ML",
  "QA",
  "QC",
  "IT",
  "HR",
  "ID",
]);

const SMALL_WORDS = new Set([
  "a",
  "an",
  "and",
  "as",
  "at",
  "by",
  "for",
  "in",
  "of",
  "on",
  "or",
  "the",
  "to",
  "with",
]);

function extractCourseNumber(code?: string): string | null {
  if (!code) return null;
  const match = code.match(COURSE_NUM_FROM_CODE_RE);
  return match ? match[1] : null;
}

/**
 * Strictly checks whether a resource belongs to the given course.
 * Filters out mismatched courseIds and resources whose title explicitly
 * references other 3-digit UMaT course numbers without referencing this course's number.
 */
export function isResourceStrictlyForCourse(
  resource: ResourceItem,
  course: Course
): boolean {
  if (resource.courseId !== course.id) return false;

  const courseNum = extractCourseNumber(course.code);
  if (!courseNum) return true;

  const foundNumbers: string[] = [];
  UMAT_NUM_SCAN_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = UMAT_NUM_SCAN_RE.exec(resource.title)) !== null) {
    foundNumbers.push(match[1]);
  }

  if (foundNumbers.length > 0 && !foundNumbers.includes(courseNum)) {
    return false;
  }

  return true;
}

function smartTitleCaseIfShouting(value: string): string {
  const letters = value.match(/[A-Za-z]/g) || [];
  if (letters.length < 6) return value;
  const upperCount = letters.filter((ch) => ch === ch.toUpperCase()).length;
  if (upperCount / letters.length <= 0.75) return value;

  let wordIndex = 0;
  return value.replace(/[A-Za-z]+/g, (word) => {
    const idx = wordIndex++;
    const upper = word.toUpperCase();
    if (PRESERVE_UPPER.has(upper)) return upper;
    const lower = word.toLowerCase();
    if (idx > 0 && SMALL_WORDS.has(lower)) return lower;
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  });
}

function stripDepartmentCodes(input: string): string {
  let out = input;

  // 1. Multi-code chains joined by explicit punctuation (comma/dot/slash/hyphen/etc.)
  //    e.g. "CE,EL,MC,", "GL.GM.ES", "CE/EL", "CE-EL", "UEP/SRID", "CE , EL"
  const punctMultiChainRe = new RegExp(
    `(^|[\\s,./\\\\&+;(\\[\\-:])(?:${DEPT_ALT})(?:\\s*[,./\\\\&+;-]+\\s*(?:${DEPT_ALT}))+(?=$|[\\s,./\\\\&+;)\\]\\d\\-:])`,
    "gi"
  );
  out = out.replace(punctMultiChainRe, "$1 ");

  // 1b. Concatenated multi-code tokens with no separators
  //     e.g. "GMGLESMCELCE", "ELMCCEMA", "Elmccema"
  const concatMultiChainRe = new RegExp(
    `(^|[\\s,./\\\\&+;(\\[\\-:])(?:${DEPT_ALT}){2,}(?=$|[\\s,./\\\\&+;)\\]\\d\\-:])`,
    "gi"
  );
  out = out.replace(concatMultiChainRe, "$1 ");

  // 2. Any department code directly attached to a 3-digit UMaT number (e.g. "CE363", "ma251")
  const attachedToNumRe = new RegExp(
    `(^|[\\s,./\\\\&+;(\\[\\-:])(?:${DEPT_ALT})(?=[1-4]\\d{2}(?:$|[^0-9]))`,
    "gi"
  );
  out = out.replace(attachedToNumRe, "$1");

  // 3. Long standalone codes (case-insensitive): MCEL, SRID, UEP
  const longStandaloneRe =
    /(^|[\s,./\\&+;(\[\-:])(?:MCEL|SRID|UEP)(?=$|[\s,./\\&+;)\]\d\-:])/gi;
  out = out.replace(longStandaloneRe, "$1 ");

  // 4. Standalone department codes ONLY when uppercase
  //    so lowercase English words like "is" or "la" are never stripped.
  const upperStandaloneRe = new RegExp(
    `(^|[\\s,./\\\\&+;(\\[\\-:])(?:${DEPT_ALT})(?=$|[\\s,./\\\\&+;)\\]\\d\\-:])`,
    "g"
  );
  out = out.replace(upperStandaloneRe, "$1 ");
  // Run once more in case stripping an adjacent code exposed another (e.g. "CE EL MC")
  out = out.replace(upperStandaloneRe, "$1 ");

  return out;
}

/**
 * Strips file extensions, noisy separators, department code chains, and foreign
 * 3-digit UMaT course numbers so titles always look scoped strictly to `course`.
 */
export function sanitizeResourceTitleForCourse(
  rawTitle: string,
  course?: Course
): string {
  const fallback = course
    ? `${course.code} — ${course.title}`
    : "Course Document";

  if (!rawTitle || !rawTitle.trim()) return fallback;

  let cleaned = rawTitle.trim();

  // Strip known file extensions
  cleaned = cleaned.replace(KNOWN_EXTENSIONS_REGEX, "");

  // Replace underscores and carets with spaces
  cleaned = cleaned.replace(/[_^]+/g, " ");

  // Strip department codes and multi-code chains
  cleaned = stripDepartmentCodes(cleaned);

  // If course is provided, remove any OTHER 3-digit UMaT course numbers ([1-4][5-9]\d)
  // along with any immediately preceding list separator left orphaned by stripping codes/numbers.
  const courseNum = extractCourseNumber(course?.code);
  if (course && courseNum) {
    cleaned = cleaned.replace(
      /(\s*[,/&+;-]\s*|\s+|^|([^0-9]))([1-4][5-9]\d)(?=$|[^0-9])/g,
      (full, prefix: string, _nonDigit: string | undefined, num: string) => {
        if (num === courseNum) return full;
        if (!prefix) return "";
        if (/^[\s,/&+;-]+$/.test(prefix)) return " ";
        return prefix;
      }
    );
  }

  // Remove empty brackets/parens left behind after stripping codes or numbers
  cleaned = cleaned.replace(/\([\s,./\\&+;:|-]*\)/g, " ");
  cleaned = cleaned.replace(/\[[\s,./\\&+;:|-]*\]/g, " ");
  cleaned = cleaned.replace(/\{[\s,./\\&+;:|-]*\}/g, " ");

  // Clean up dangling punctuation inside parens/brackets
  cleaned = cleaned.replace(/\([\s,./\\&+;:|-]+/g, "(");
  cleaned = cleaned.replace(/[\s,./\\&+;:|-]+\)/g, ")");
  cleaned = cleaned.replace(/\[[\s,./\\&+;:|-]+/g, "[");
  cleaned = cleaned.replace(/[\s,./\\&+;:|-]+\]/g, "]");

  // Clean up repeated separator clusters (e.g. ", ,", "- -", "/ /")
  cleaned = cleaned.replace(/\s*,\s*(?:,\s*)+/g, ", ");
  cleaned = cleaned.replace(/\s*-\s*(?:-\s*)+/g, " - ");
  cleaned = cleaned.replace(/\s*\/\s*(?:\/\s*)+/g, " ");
  cleaned = cleaned.replace(/\s*&\s*(?:&\s*)+/g, " ");

  // Remove leading/trailing punctuation and separators
  cleaned = cleaned.replace(/^[\s,.:;/\\&+\-–—|]+/, "");
  cleaned = cleaned.replace(/[\s,.:;/\\&+\-–—|]+$/, "");

  // Collapse whitespace
  cleaned = cleaned.replace(/\s+/g, " ").trim();

  if (cleaned.length < 3) return fallback;

  cleaned = smartTitleCaseIfShouting(cleaned);

  return cleaned.length < 3 ? fallback : cleaned;
}

/**
 * Produces a clean, course-scoped download filename preserving the extension.
 */
export function sanitizeDownloadFileName(
  rawTitle: string,
  course?: Course,
  originalFileName?: string
): string {
  const extMatch =
    originalFileName?.match(KNOWN_EXTENSIONS_REGEX) ||
    rawTitle.match(KNOWN_EXTENSIONS_REGEX);
  const ext = extMatch ? extMatch[0].toLowerCase() : ".pdf";

  const base = sanitizeResourceTitleForCourse(rawTitle, course)
    .replace(/[<>:"/\\|?*\x00-\x1F]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[. ]+$/, "");

  return `${base || "Course Document"}${ext}`;
}
