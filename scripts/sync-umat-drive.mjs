import fs from "node:fs";
import path from "node:path";
import {
  UMAT_BASELINE_COURSES,
  PROGRAM_BY_CODE,
  ESSIKADO_PROGRAM_CODES,
} from "../shared/umatPrograms.ts";
import { buildInternalDocUrls, detectProxyDocKind } from "../shared/drive.ts";

const ROOT_FOLDER_ID = "1h4iOLT6ZpQvURAoPkYakCjxD2zbp9BVj";
const ROOT_FOLDER_URL = `https://drive.google.com/drive/folders/${ROOT_FOLDER_ID}`;

// Files verified as password-encrypted, temp lock files, or unsupported formats
const BLOCKED_DRIVE_IDS = new Set([
  "1kKdRGrHQdpXfmgLXNqY-ATawFwDdJjHN", // encrypted docx
  "1pkB-YwrHUQhRuWcnqU1fxKT8C2zd_gRz", // encrypted docx
  "146ZJPA5IokY0E7o28Ew88EFIqOjInwTI", // encrypted docx
  "19hS4V8F0haigkzcOAqWVNURgzjb_W3NT", // encrypted docx
  "1q6icM42duN0exk4Mv3qBKNPqZq6TgcMi", // encrypted docx
  "1n8kILu8THShppeHzwcx8i1d4ShxOyAkq", // ~$ temp docx lock
  "1pglCJlZyMIrKADQZ5RAyUUwtdBPVWhEA", // encrypted PDF (/Encrypt)
]);

const PREFIX_LIST = [
  "SRID",
  "MCEL",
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
];

// All department/campus code tokens that must never leak into another course's title/fileName
const ALL_CODE_TOKENS = new Set([
  ...PREFIX_LIST,
  "GEN",
  "UMAT",
]);

const TWO_LETTER_CODES = [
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
];

const TWO_LETTER_ALT = TWO_LETTER_CODES.join("|");
const ANSWER_FILE_RE = /\b(answers?|solutions?|marking\s*scheme|solved)\b/i;

function decodeHtml(str) {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/%20/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchFolderEntries(folderId) {
  const url = `https://drive.google.com/embeddedfolderview?id=${folderId}#list`;
  const res = await fetch(url, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; StudentGuideDesk/4.0)" },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch folder ${folderId}: ${res.status}`);
  }
  const html = await res.text();
  const entries = [];
  const regex =
    /id="entry-([^"]+)"[\s\S]*?href="([^"]+)"[\s\S]*?flip-entry-title">([^<]+)</g;
  let match;
  while ((match = regex.exec(html)) !== null) {
    entries.push({
      entryId: match[1],
      href: decodeHtml(match[2]),
      title: decodeHtml(match[3]),
    });
  }
  return entries;
}

function parseDriveLinks(href, rawTitle) {
  const folderMatch = href.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch) {
    return {
      isFolder: true,
      id: folderMatch[1],
      openUrl: `https://drive.google.com/drive/folders/${folderMatch[1]}`,
    };
  }
  const fileMatch = href.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) {
    const id = fileMatch[1];
    const docKind = detectProxyDocKind(rawTitle, undefined, "drive_file");
    const { previewUrl, downloadUrl } = buildInternalDocUrls(id, docKind, rawTitle);
    return {
      isFolder: false,
      id,
      docKind,
      openUrl: `https://drive.google.com/file/d/${id}/view`,
      previewUrl,
      downloadUrl,
    };
  }
  const docMatch = href.match(/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (docMatch) {
    const id = docMatch[1];
    const { previewUrl, downloadUrl } = buildInternalDocUrls(id, "doc", rawTitle);
    return {
      isFolder: false,
      id,
      docKind: "doc",
      openUrl: `https://docs.google.com/document/d/${id}/edit`,
      previewUrl,
      downloadUrl,
    };
  }
  const presMatch = href.match(/docs\.google\.com\/presentation\/d\/([a-zA-Z0-9_-]+)/);
  if (presMatch) {
    const id = presMatch[1];
    const { previewUrl, downloadUrl } = buildInternalDocUrls(id, "slides", rawTitle);
    return {
      isFolder: false,
      id,
      docKind: "slides",
      openUrl: `https://docs.google.com/presentation/d/${id}/edit`,
      previewUrl,
      downloadUrl,
    };
  }
  const sheetMatch = href.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (sheetMatch) {
    const id = sheetMatch[1];
    const { previewUrl, downloadUrl } = buildInternalDocUrls(id, "sheet", rawTitle);
    return {
      isFolder: false,
      id,
      docKind: "sheet",
      openUrl: `https://docs.google.com/spreadsheets/d/${id}/edit`,
      previewUrl,
      downloadUrl,
    };
  }
  return { isFolder: false, id: "", openUrl: href, previewUrl: href, downloadUrl: href };
}

/**
 * Extract explicit department prefixes from text.
 * - MCEL expands to MC and EL (both Essikado)
 * - UEP expands to ES only (drop MN)
 * - SRID is an Essikado Campus marker (not a department prefix code)
 * - GN normalizes to GEN
 * Returns { allPrefixes: string[], essikadoPrefixes: string[], isSridMarked: boolean }.
 */
function extractPrefixes(text) {
  const upper = text.toUpperCase();
  const allFound = new Set();
  const isSridMarked = /\bSRID\b/.test(upper);

  if (/\bMCEL\b/.test(upper)) {
    allFound.add("MC");
    allFound.add("EL");
  }
  if (/\bUEP\b/.test(upper)) {
    allFound.add("ES");
  }

  for (const p of PREFIX_LIST) {
    if (p === "MCEL" || p === "UEP" || p === "SRID") continue;
    const re = new RegExp(`(?:^|[^A-Z])${p}(?:[^A-Z]|$)`);
    if (re.test(upper)) {
      allFound.add(p === "GN" ? "GEN" : p);
    }
  }

  // Handle combined dotted/slashed/hyphenated tokens like CE.EL.MC.151 or GL.GM.ES
  const combo = upper.match(/\b([A-Z]{2})(?:[.,_/-]([A-Z]{2}))+/g);
  if (combo) {
    for (const part of combo) {
      for (const tok of part.split(/[.,_/-]/)) {
        if (tok === "GN") allFound.add("GEN");
        else if (TWO_LETTER_CODES.includes(tok)) allFound.add(tok);
      }
    }
  }

  const allPrefixes = Array.from(allFound);
  const essikadoPrefixes = allPrefixes.filter((code) => ESSIKADO_PROGRAM_CODES.has(code));
  return { allPrefixes, essikadoPrefixes, isSridMarked };
}

function extractCourseNumber(title) {
  // Prefer explicit UMaT course numbering [1-4][5-9]\d (e.g. 151..499)
  const umatMatch = title.match(/(?:^|[^0-9])([1-4][5-9]\d)(?:[^0-9]|$)/);
  if (umatMatch) return umatMatch[1];

  // Fallback: prefix immediately followed by 3 digits (e.g. CE 171, ES 277)
  const prefixNum = title.match(
    new RegExp(`\\b(?:${TWO_LETTER_ALT})\\s*[-_.]?\\s*([1-4]\\d{2})\\b`, "i")
  );
  if (prefixNum) return prefixNum[1];

  // Fallback: leading 3-digit code in 100..499 excluding years/known non-codes
  const lead = title.match(/^([1-4]\d{2})(?:[^0-9]|$)/);
  if (lead && lead[1] !== "150") return lead[1];

  return null;
}

function extractYear(title, folderTrail) {
  const match = title.match(/\b(201[5-9]|202[0-6])\b/);
  if (match) return match[1];
  const trailMatch = folderTrail.join(" ").match(/\b(201[5-9]|202[0-6])\b/);
  if (trailMatch) return trailMatch[1];
  return undefined;
}

function inferSemester(title, courseNum, folderTrail) {
  const combined = `${title} ${folderTrail.join(" ")}`.toLowerCase();
  if (
    combined.includes("2nd sem") ||
    combined.includes("sem 2") ||
    combined.includes("sem_2") ||
    combined.includes("sem2") ||
    combined.includes("second sem") ||
    combined.includes("aug 202") ||
    combined.includes("sepoct")
  ) {
    return "Second Semester";
  }
  if (
    combined.includes("1st sem") ||
    combined.includes("sem 1") ||
    combined.includes("sem1") ||
    combined.includes("first sem") ||
    combined.includes("april, 202") ||
    combined.includes("april 202")
  ) {
    return "First Semester";
  }
  if (courseNum) {
    const lastDigit = Number(courseNum[2]);
    return lastDigit % 2 === 0 ? "Second Semester" : "First Semester";
  }
  return "First Semester";
}

function inferLevel(title, courseNum) {
  if (courseNum) {
    return `Level ${courseNum[0]}00`;
  }
  const lower = title.toLowerCase();
  if (
    lower.includes("400") ||
    lower.includes("460") ||
    lower.includes("corporate social") ||
    lower.includes("entrepreneurship") ||
    lower.includes("management")
  ) {
    return "Level 400";
  }
  if (
    lower.includes("300") ||
    lower.includes("prob") ||
    lower.includes("operations research") ||
    lower.includes("separation") ||
    lower.includes("numerical") ||
    lower.includes("research methods")
  ) {
    return "Level 300";
  }
  if (
    lower.includes("200") ||
    lower.includes("strength of materials") ||
    lower.includes("fluid") ||
    lower.includes("thermo") ||
    lower.includes("soil") ||
    lower.includes("differen")
  ) {
    return "Level 200";
  }
  return "Level 100";
}

function inferCategory(title) {
  const lower = title.toLowerCase();
  if (/\bquiz\b|quizzes|mid[- ]?sem|\bca\s*\d|\btest\s*\d/.test(lower)) {
    return "past_quiz";
  }
  if (/\.(pptx?|key|odp)$/i.test(lower) || lower.includes("slides")) {
    return "ppt";
  }
  if (
    lower.includes("handout") ||
    lower.includes("lecture note") ||
    lower.includes("standardnormaltable") ||
    lower.includes("revised") ||
    lower.includes("manual")
  ) {
    return "handout";
  }
  if (lower.includes("project") || lower.includes("seminar")) {
    return "project";
  }
  return "past_exam";
}

function isAnswerFile(rawTitle) {
  return ANSWER_FILE_RE.test(rawTitle);
}

function extractAssessmentTag(rawTitle) {
  const quizMatch = rawTitle.match(/\bquiz\s*(\d+)\b/i);
  if (quizMatch) return `Quiz ${quizMatch[1]}`;
  if (/\bquizzes\b/i.test(rawTitle)) return "Quizzes";
  const testMatch = rawTitle.match(/\btest\s*(\d+)\b/i);
  if (testMatch) return `Test ${testMatch[1]}`;
  if (/\bmid[- ]?sem(?:ester)?\b/i.test(rawTitle)) return "Mid-Sem";
  if (/\bquiz\b/i.test(rawTitle)) return "Quiz";
  return null;
}

/**
 * Remove all department prefixes/codes, combined code lists, and mismatched 3-digit course numbers.
 */
function stripAllCourseCodes(input, keepCourseNum) {
  let s = input;

  // Strip combined code lists (e.g. "CE,EL,MC,", "GL.GM.ES", "CE-EL", "CE/EL/MC")
  s = s.replace(/\b([A-Za-z]{2,4})(?:\s*[,._/&+-]\s*[A-Za-z]{2,4})+[,._/&+-]?(?=\s|$|\d|[()[\]])/g, (match) => {
    const tokens = match.split(/[\s,._/&+-]+/).filter(Boolean);
    if (tokens.length >= 2 && tokens.every((t) => ALL_CODE_TOKENS.has(t.toUpperCase()))) {
      return " ";
    }
    return match;
  });

  // Strip concatenated multi-department prefixes with no separators
  // (e.g. "GMGLESMCELCE", "ELMCCEMA", "Elmccema", "Esgl")
  const concatCodeRe = new RegExp(
    `(?:^|[^A-Za-z])(?:${TWO_LETTER_ALT}|MCEL|SRID|UEP){2,}(?=[^A-Za-z]|$)`,
    "gi"
  );
  s = s.replace(concatCodeRe, " ");

  // Strip case-insensitive prefix+number patterns like "ce363", "el_151", "gn-158"
  s = s.replace(
    new RegExp(
      `(?:^|[^A-Za-z0-9])(?:${TWO_LETTER_ALT}|GEN|SRID|MCEL|UEP|UMaT)\\s*[-_.]?\\s*([1-4]\\d{2})(?=[^0-9]|$)`,
      "gi"
    ),
    " "
  );

  // Strip standalone multi-char markers case-insensitively
  s = s.replace(/(?:^|[^A-Za-z0-9])(SRID|MCEL|UEP|GEN|UMaT)(?=[^A-Za-z0-9]|$)/gi, " ");

  // Strip standalone 2-letter department codes (case-sensitive to protect words like "is", "in")
  s = s.replace(new RegExp(`(?:^|[^A-Za-z])(?:${TWO_LETTER_ALT})(?=[^A-Za-z]|$)`, "g"), " ");

  // Also strip mixed-case CV / DS prefixes like "Cv" or "Ds"
  s = s.replace(/(?:^|[^A-Za-z])(?:Cv|Ds)(?=[^A-Za-z]|$)/g, " ");

  // Strip lowercase 2-letter codes only when directly in punctuation-delimited code position (e.g. "ce," or "_el_")
  s = s.replace(
    new RegExp(`(?:^|[,._/-])(?:${TWO_LETTER_ALT.toLowerCase()})(?=[,._/-]|\\s*\\d)`, "g"),
    " "
  );

  // Strip all mismatched 3-digit UMaT course numbers [1-4][5-9]\d
  s = s.replace(/\b([1-4][5-9]\d)\b/g, (match) => {
    if (keepCourseNum && match === keepCourseNum) return " ";
    return " ";
  });

  return s;
}

function cleanSubjectTitle(rawTitle, courseNum) {
  let s = rawTitle
    .replace(/\.(pdf|docx?|pptx?|xlsx?|heic|png|jpe?g|txt|md)$/i, "")
    .replace(/\.pdf$/i, "")
    .replace(/[_^]+/g, " ")
    .replace(/\[[^\]]*\]/g, " ");

  s = stripAllCourseCodes(s, courseNum);

  s = s
    .replace(/\b(201[5-9]|202[0-6])\b/g, " ")
    .replace(
      /\b(END OF SEM(ESTER)?|FIRST SEM(ESTER)?|SECOND SEM(ESTER)?|1ST SEM|2ND SEM|SEM\s*[12]|EXAMS?|QUIZ\s*\d*|QUIZZES|MID[- ]?SEM|TEST\s*\d*|FINAL DRAFT|FINAL|SRID|ESSIKADO CAMPUS|ESIKADO CAMPUS|TARKWA|MR ELLIS|ACQUAH|Eben\.Ellis|IDP|LAMLA DOCS|LAMLA|ANSWERS?|ANSWERED|SOLUTIONS?|SOLVED|MARKING SCHEME|REVIEW QUESTIONS|BY|APRIL|AUG|SEP|OCT|NEW|REV|REVISED)\b/gi,
      " "
    )
    .replace(/^[A-C][-\s]+(?=END|BASIC|FRENCH)/i, " ")
    .replace(/^\d+\s+TOP\s+(SOT\s+MCQS\s*)?/i, " ")
    .replace(/[()[\],._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (courseNum) {
    s = s.replace(new RegExp(`\\b${courseNum}\\b`, "g"), "").replace(/\s+/g, " ").trim();
  }

  // Final pass to guarantee zero stray uppercase code tokens remain
  s = stripAllCourseCodes(s, courseNum).replace(/\s+/g, " ").trim();

  const lower = s.toLowerCase();
  if (lower.includes("french") && (lower.includes("ii") || lower.includes("2")))
    return "Basic French II";
  if (lower.includes("french")) return "Basic French I";
  if (lower.includes("strength of material")) return "Strength of Materials";
  if (lower.includes("applied electricity")) return "Applied Electricity";
  if (lower.includes("applied electronics")) return "Applied Electronics";
  if (lower.includes("applied thermo")) return "Applied Thermodynamics";
  if (lower.includes("fluid mechanic")) return "Fluid Mechanics";
  if (lower.includes("probability") || lower.includes("prob and stats"))
    return "Probability & Statistics";
  if (lower.includes("calculus")) return "Calculus";
  if (lower.includes("numerical analysis")) return "Numerical Analysis";
  if (lower.includes("entrepreneur")) return "Entrepreneurship & Enterprise Development";
  if (/^additional file/i.test(rawTitle) || !s || s.length < 3) {
    return /^additional file/i.test(rawTitle)
      ? "Supplementary Past Questions"
      : "Past Questions & Study Material";
  }

  // Title-case gently if all caps or lowercase
  if (s === s.toUpperCase() || s === s.toLowerCase()) {
    s = s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return s.replace(/\bIi\b/g, "II").replace(/\bIii\b/g, "III");
}

function formatSingleCourseResource(rawTitle, course, year, isAnswer, courseNum) {
  const extMatch = rawTitle.match(/(\.[a-zA-Z0-9]{2,5})$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : "";

  const subject = cleanSubjectTitle(rawTitle, courseNum);
  const tag = extractAssessmentTag(rawTitle);

  // Use clean subject (prefer course.title if subject is generic fallback)
  const baseLabel =
    subject === "Past Questions & Study Material" && course.title ? course.title : subject;

  const qualifiers = [];
  if (tag && !baseLabel.toLowerCase().includes(tag.toLowerCase())) {
    qualifiers.push(tag);
  }
  if (isAnswer) {
    qualifiers.push("Answers");
  }

  const qualifierStr = qualifiers.length > 0 ? ` (${qualifiers.join(" · ")})` : "";
  const yearStr = year ? ` — ${year}` : "";

  // Prefix only when it is a non-GEN Essikado course with a real course number
  // (for GEN courses omit prefix so no unrelated code token like GN appears).
  const isGen = course.programs?.[0] === "GEN" || course.code.startsWith("GN ");
  const codePrefix =
    !isGen && courseNum && ESSIKADO_PROGRAM_CODES.has(course.programs?.[0])
      ? `${course.programs[0]} ${courseNum} `
      : "";

  const title = `${codePrefix}${baseLabel}${qualifierStr}${yearStr}`.replace(/\s+/g, " ").trim();
  const fileStem = `${codePrefix}${baseLabel}${qualifierStr}${year ? ` - ${year}` : ""}`
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return {
    title,
    fileName: `${fileStem}${ext}`,
  };
}

function inferEssikadoProgramsFromKeywords(title) {
  const set = new Set();
  const lower = title.toLowerCase();

  if (
    lower.includes("french") ||
    lower.includes("academic writing") ||
    lower.includes("psychology") ||
    lower.includes("entrepreneur") ||
    lower.includes("management") ||
    lower.includes("public relations") ||
    lower.includes("corporate social") ||
    lower.includes("research methods") ||
    lower.includes("communication")
  ) {
    set.add("GEN");
  } else if (
    lower.includes("civil") ||
    lower.includes("structures") ||
    lower.includes("structural analysis") ||
    lower.includes("concrete")
  ) {
    set.add("CV");
  } else if (
    lower.includes("data science") ||
    lower.includes("big data") ||
    lower.includes("cloud computing") ||
    lower.includes("r programming") ||
    lower.includes("analytics")
  ) {
    set.add("DS");
  } else if (lower.includes("railway") || lower.includes("permanent way") || lower.includes("rolling stock")) {
    set.add("RA");
  } else if (lower.includes("plant maintenance") || lower.includes("maintenance engineering")) {
    set.add("PM");
  } else if (lower.includes("logistics") || lower.includes("supply chain") || lower.includes("transport planning")) {
    set.add("LT");
  } else if (lower.includes("cyber") || lower.includes("forensics") || lower.includes("cryptograph")) {
    set.add("CY");
  } else if (lower.includes("information systems") || lower.includes("enterprise system")) {
    set.add("IS");
  } else if (lower.includes("economics")) {
    set.add("EC");
  } else if (
    lower.includes("strength of materials") ||
    lower.includes("fluid") ||
    lower.includes("thermo") ||
    lower.includes("drawing") ||
    lower.includes("mechanics")
  ) {
    set.add("MC");
  } else if (
    lower.includes("calculus") ||
    lower.includes("linear algebra") ||
    lower.includes("differential") ||
    lower.includes("vectors") ||
    lower.includes("numerical") ||
    lower.includes("prob") ||
    lower.includes("statistics") ||
    lower.includes("standardnormaltable")
  ) {
    set.add("MA");
  } else if (
    lower.includes("programming") ||
    lower.includes("software") ||
    lower.includes("algorithm") ||
    lower.includes("computer") ||
    lower.includes("data structure") ||
    lower.includes("database") ||
    lower.includes("artificial intelligence")
  ) {
    set.add("CE");
  } else if (
    lower.includes("instrumentation") ||
    lower.includes("electronics") ||
    lower.includes("electricity") ||
    lower.includes("circuit") ||
    lower.includes("optics") ||
    lower.includes("signal")
  ) {
    set.add("EL");
  } else if (lower.includes("geolog") || lower.includes("mineralog") || lower.includes("stratigraph")) {
    set.add("GL");
  } else if (lower.includes("geomat") || lower.includes("survey") || lower.includes("gis") || lower.includes("photogram")) {
    set.add("GM");
  } else if (lower.includes("environment") || lower.includes("safety") || lower.includes("health")) {
    set.add("ES");
  } else {
    set.add("GEN");
  }

  return Array.from(set).filter((code) => ESSIKADO_PROGRAM_CODES.has(code) && Boolean(PROGRAM_BY_CODE[code]));
}

function isJunkOrUnsupported(title, id) {
  if (!id || BLOCKED_DRIVE_IDS.has(id)) return true;
  const lower = title.toLowerCase().trim();
  if (lower.startsWith("~$")) return true;
  if (
    lower === ".ds_store" ||
    lower === "desktop.ini" ||
    lower.endsWith(".ini") ||
    lower.endsWith(".heic")
  ) {
    return true;
  }
  return false;
}

async function verifyFileAccessible(file) {
  const { id, docKind } = file;
  let checkUrl = `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
  if (docKind === "doc") {
    checkUrl = `https://docs.google.com/document/d/${id}/export?format=pdf`;
  } else if (docKind === "slides") {
    checkUrl = `https://docs.google.com/presentation/d/${id}/export/pdf`;
  } else if (docKind === "sheet") {
    checkUrl = `https://docs.google.com/spreadsheets/d/${id}/export?format=pdf`;
  }

  try {
    const res = await fetch(checkUrl, {
      method: "HEAD",
      redirect: "manual",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; StudentGuideDesk/4.0)" },
    });
    const loc = res.headers.get("location") || "";
    if (
      res.status === 401 ||
      res.status === 403 ||
      res.status === 404 ||
      res.status === 432 ||
      loc.includes("accounts.google.com") ||
      loc.includes("ServiceLogin")
    ) {
      return false;
    }
    return res.status === 200 || res.status === 302 || res.status === 303 || res.status === 307;
  } catch {
    return false;
  }
}

async function crawlDriveTree() {
  const visitedFolders = new Set();
  const seenFiles = new Set();
  const rawFiles = [];
  const folders = [];

  async function walk(folderId, trail) {
    if (visitedFolders.has(folderId)) return;
    visitedFolders.add(folderId);
    const entries = await fetchFolderEntries(folderId);
    for (const entry of entries) {
      const parsed = parseDriveLinks(entry.href, entry.title);
      if (parsed.isFolder && parsed.id) {
        folders.push({ id: parsed.id, title: entry.title, openUrl: parsed.openUrl, trail });
        await walk(parsed.id, [...trail, entry.title]);
      } else if (parsed.id && !seenFiles.has(parsed.id)) {
        seenFiles.add(parsed.id);
        if (isJunkOrUnsupported(entry.title, parsed.id)) {
          continue;
        }
        rawFiles.push({
          ...parsed,
          rawTitle: entry.title,
          folderId,
          folderTrail: trail,
        });
      }
    }
  }

  await walk(ROOT_FOLDER_ID, ["UMaT Essikado Archive"]);

  // Verify accessibility across all discovered files so zero locked files remain
  const verified = [];
  let cursor = 0;
  let skippedLocked = 0;
  async function worker() {
    while (cursor < rawFiles.length) {
      const item = rawFiles[cursor++];
      const ok = await verifyFileAccessible(item);
      if (ok) verified.push(item);
      else {
        skippedLocked += 1;
        console.log(`Skipped restricted/locked file: ${item.rawTitle} (${item.id})`);
      }
    }
  }
  await Promise.all(Array.from({ length: 20 }, () => worker()));
  console.log(`Accessibility check: ${verified.length} accessible, ${skippedLocked} skipped.`);

  return { files: verified, folders };
}

function pairAnswerResources(resources) {
  const isAnsByIndex = resources.map((r) => Boolean(r._isAnswer));
  const pairedAnswerIndices = new Set();

  for (let i = 0; i < resources.length; i++) {
    if (!isAnsByIndex[i]) continue;
    const ans = resources[i];

    // Candidate non-answer papers in the exact same courseId
    const candidates = [];
    for (let j = 0; j < resources.length; j++) {
      if (isAnsByIndex[j]) continue;
      const q = resources[j];
      if (q.courseId !== ans.courseId) continue;
      if (q.answerPreviewUrl) continue; // already paired

      // Year must match if both have year (or ans has year)
      if (ans.year && q.year !== ans.year) continue;
      if (!ans.year && q.year) {
        // Still allow only if no year-less candidate exists; give lower score
      }

      let score = 0;
      if (ans.year && q.year === ans.year) score += 100;
      if (!ans.year && !q.year) score += 50;
      if (q.category === ans.category) score += 30;
      if (ans._tag && q._tag && ans._tag.toLowerCase() === q._tag.toLowerCase()) {
        score += 40;
      } else if (ans._tag && q._tag && ans._tag.toLowerCase() !== q._tag.toLowerCase()) {
        // Don't pair Quiz 1 Answers with Quiz 2
        continue;
      }
      if (ans._subjectSlug && q._subjectSlug && ans._subjectSlug === q._subjectSlug) {
        score += 20;
      }

      candidates.push({ j, score });
    }

    if (candidates.length > 0) {
      candidates.sort((a, b) => b.score - a.score);
      const best = resources[candidates[0].j];
      best.answerPreviewUrl = ans.previewUrl;
      best.answerDownloadUrl = ans.downloadUrl;
      best.answerFileName = ans.fileName;
      best.answerMimeType = ans.mimeType;
      best.answerDriveFileId = ans.driveFileId;
      pairedAnswerIndices.add(i);
    }
  }

  let pairedCount = 0;
  const finalResources = [];
  for (let i = 0; i < resources.length; i++) {
    if (pairedAnswerIndices.has(i)) {
      pairedCount += 1;
      continue;
    }
    const { _isAnswer, _tag, _subjectSlug, ...clean } = resources[i];
    finalResources.push(clean);
  }
  return { resources: finalResources, pairedCount };
}

function buildCatalog(crawled) {
  const now = new Date().toISOString();
  const coursesMap = new Map();

  // 1. Seed baseline Essikado UMaT courses first
  for (const base of UMAT_BASELINE_COURSES) {
    coursesMap.set(base.id, {
      ...base,
      campus: "essikado",
      createdAt: "2026-12-01T00:00:00.000Z",
    });
  }

  // Strictly match or create a course scoped to a SINGLE Essikado program prefix
  function findOrCreateCourseForProgram(prog, file, courseNum, level, semester, subject, subjectSlug) {
    const codePrefix = prog === "GEN" ? "GN" : prog;
    const targetCode = courseNum ? `${codePrefix} ${courseNum}` : null;

    // 1. Exact match by (programPrefix, courseNum) => existing.code === "${codePrefix} ${courseNum}"
    if (targetCode) {
      for (const existing of coursesMap.values()) {
        if (existing.code === targetCode && existing.programs?.[0] === prog) {
          return existing;
        }
      }
    } else {
      // 2. When no course number is present, match by (programPrefix, level, subjectSlug)
      for (const existing of coursesMap.values()) {
        const existingSlug = existing.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        if (
          existing.programs?.[0] === prog &&
          existing.level === level &&
          existingSlug === subjectSlug
        ) {
          return existing;
        }
      }
    }

    const normKey = courseNum
      ? `umat-${courseNum}-${prog.toLowerCase()}`
      : `umat-${prog.toLowerCase()}-${level.replace(/\s+/g, "").toLowerCase()}-${subjectSlug.slice(0, 32)}`;

    if (coursesMap.has(normKey)) {
      return coursesMap.get(normKey);
    }

    const deptInfo = PROGRAM_BY_CODE[prog] || PROGRAM_BY_CODE.GEN;
    const shortCode = courseNum
      ? `${codePrefix} ${courseNum}`
      : `${codePrefix === "GN" ? "UMaT" : codePrefix} ${level.replace("Level ", "")}`;

    const newCourse = {
      id: normKey,
      code: shortCode,
      title: subject,
      department: deptInfo.name,
      campus: "essikado",
      programs: [prog],
      level,
      semester,
      description: `UMaT Essikado Campus · ${deptInfo.name} (${level}, ${semester}) study materials & past questions.`,
      createdAt: "2026-12-01T00:00:00.000Z",
    };
    coursesMap.set(normKey, newCourse);
    return newCourse;
  }

  const rawResources = [];
  let skippedTarkwaOnly = 0;

  for (const file of crawled.files) {
    const { allPrefixes, essikadoPrefixes } = extractPrefixes(file.rawTitle);

    // If file has explicit department prefixes and NONE are in Essikado, skip it!
    if (allPrefixes.length > 0 && essikadoPrefixes.length === 0) {
      skippedTarkwaOnly += 1;
      continue;
    }

    const targetPrograms =
      essikadoPrefixes.length > 0
        ? essikadoPrefixes
        : inferEssikadoProgramsFromKeywords(file.rawTitle);

    const courseNum = extractCourseNumber(file.rawTitle);
    const year = extractYear(file.rawTitle, file.folderTrail);
    const semester = inferSemester(file.rawTitle, courseNum, file.folderTrail);
    const level = inferLevel(file.rawTitle, courseNum);
    const category = inferCategory(file.rawTitle);
    const subject = cleanSubjectTitle(file.rawTitle, courseNum);
    const subjectSlug = subject
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const ansFlag = isAnswerFile(file.rawTitle);
    const tag = extractAssessmentTag(file.rawTitle);

    for (const prog of targetPrograms) {
      const course = findOrCreateCourseForProgram(
        prog,
        file,
        courseNum,
        level,
        semester,
        subject,
        subjectSlug
      );

      const { title, fileName } = formatSingleCourseResource(
        file.rawTitle,
        course,
        year,
        ansFlag,
        courseNum
      );

      const urls = buildInternalDocUrls(file.id, file.docKind, fileName);

      rawResources.push({
        id: `drv-${file.id.slice(0, 12)}-${prog.toLowerCase()}`,
        courseId: course.id,
        title,
        category,
        yearOrTerm: year
          ? `${year} · ${semester === "First Semester" ? "Sem 1" : "Sem 2"}`
          : semester,
        year,
        semester,
        level: course.level,
        source: "google_drive",
        driveFileId: file.id,
        previewUrl: urls.previewUrl,
        downloadUrl: urls.downloadUrl,
        fileName,
        mimeType: file.docKind === "text" ? "text/plain" : "application/pdf",
        createdAt: "2026-12-01T00:00:00.000Z",
        _isAnswer: ansFlag,
        _tag: tag,
        _subjectSlug: subjectSlug,
      });
    }
  }

  console.log(`Filtered out ${skippedTarkwaOnly} Tarkwa-only files.`);

  const { resources, pairedCount } = pairAnswerResources(rawResources);
  console.log(`Paired ${pairedCount} answer/solution files with question papers.`);

  const baselineIds = new Set(UMAT_BASELINE_COURSES.map((c) => c.id));
  const usedCourseIds = new Set(resources.map((r) => r.courseId));
  const courses = Array.from(coursesMap.values())
    .filter((c) => baselineIds.has(c.id) || usedCourseIds.has(c.id))
    .sort(
      (a, b) => a.level.localeCompare(b.level) || a.code.localeCompare(b.code)
    );

  return {
    catalogVersion: 5,
    rootDriveFolderUrl: ROOT_FOLDER_URL,
    courses,
    resources,
    updatedAt: now,
  };
}

const crawled = await crawlDriveTree();
console.log(
  `Crawled ${crawled.files.length} unique files across ${crawled.folders.length + 1} Drive folders.`
);

const catalog = buildCatalog(crawled);

const outShared = path.resolve("shared/umatCatalog.json");
const outPublic = path.resolve("public/data/umatCatalog.json");
fs.mkdirSync(path.dirname(outPublic), { recursive: true });
const json = JSON.stringify(catalog);
fs.writeFileSync(outShared, json);
fs.writeFileSync(outPublic, json);

const byLevel = {};
const byCat = {};
const byProg = {};
for (const r of catalog.resources) {
  byLevel[r.level] = (byLevel[r.level] || 0) + 1;
  byCat[r.category] = (byCat[r.category] || 0) + 1;
}
for (const c of catalog.courses) {
  const p = c.programs?.[0] || "UNKNOWN";
  byProg[p] = (byProg[p] || 0) + 1;
}
const attachedAnswers = catalog.resources.filter((r) => Boolean(r.answerPreviewUrl)).length;
console.log(
  `Catalog built: ${catalog.courses.length} courses, ${catalog.resources.length} resources, ${attachedAnswers} with attached answers (${Math.round(json.length / 1024)} KB)`
);
console.log("By Level:", byLevel);
console.log("By Category:", byCat);
console.log("Courses by Programme:", byProg);
