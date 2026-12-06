import fs from "node:fs";
import path from "node:path";
import { UMAT_BASELINE_COURSES, UMAT_ROOT_DRIVE_URL, PROGRAM_BY_CODE } from "../shared/umatPrograms.ts";

const ROOT_FOLDER_ID = "1GS6nd9jEupzPjC0ULTnuEn5VFCiA_0aA";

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
];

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
    headers: { "User-Agent": "Mozilla/5.0 (compatible; StudentGuideDesk/2.0)" },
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

function parseDriveLinks(href) {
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
    return {
      isFolder: false,
      id,
      openUrl: `https://drive.google.com/file/d/${id}/view`,
      previewUrl: `https://drive.google.com/file/d/${id}/preview`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
    };
  }
  const docMatch = href.match(/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (docMatch) {
    const id = docMatch[1];
    return {
      isFolder: false,
      id,
      openUrl: `https://docs.google.com/document/d/${id}/edit`,
      previewUrl: `https://docs.google.com/document/d/${id}/preview`,
      downloadUrl: `https://docs.google.com/document/d/${id}/export?format=pdf`,
    };
  }
  const presMatch = href.match(/docs\.google\.com\/presentation\/d\/([a-zA-Z0-9_-]+)/);
  if (presMatch) {
    const id = presMatch[1];
    return {
      isFolder: false,
      id,
      openUrl: `https://docs.google.com/presentation/d/${id}/edit`,
      previewUrl: `https://docs.google.com/presentation/d/${id}/preview`,
      downloadUrl: `https://docs.google.com/presentation/d/${id}/export/pptx`,
    };
  }
  const sheetMatch = href.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (sheetMatch) {
    const id = sheetMatch[1];
    return {
      isFolder: false,
      id,
      openUrl: `https://docs.google.com/spreadsheets/d/${id}/edit`,
      previewUrl: `https://docs.google.com/spreadsheets/d/${id}/preview`,
      downloadUrl: `https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`,
    };
  }
  return { isFolder: false, id: "", openUrl: href, previewUrl: href, downloadUrl: href };
}

function extractPrefixes(text) {
  const upper = text.toUpperCase();
  const found = new Set();

  if (/\bMCEL\b/.test(upper)) {
    found.add("MC");
    found.add("EL");
  }
  if (/\bUEP\b/.test(upper)) {
    found.add("ES");
    found.add("MN");
  }

  for (const p of PREFIX_LIST) {
    if (p === "MCEL" || p === "UEP") continue;
    const re = new RegExp(`(?:^|[^A-Z])${p}(?:[^A-Z]|$)`);
    if (re.test(upper)) {
      found.add(p);
    }
  }

  // Handle combined dotted tokens like CE.EL.MC.151 or GL.GM.ES
  const combo = upper.match(/\b([A-Z]{2})(?:[._/-]([A-Z]{2}))+/g);
  if (combo) {
    for (const part of combo) {
      for (const tok of part.split(/[._/-]/)) {
        if (PROGRAM_BY_CODE[tok]) found.add(tok);
      }
    }
  }

  return Array.from(found);
}

function extractCourseNumber(title) {
  // Prefer explicit UMaT course numbering [1-4][5-9]\d (e.g. 151..499)
  const umatMatch = title.match(/(?:^|[^0-9])([1-4][5-9]\d)(?:[^0-9]|$)/);
  if (umatMatch) return umatMatch[1];

  // Fallback: prefix immediately followed by 3 digits (e.g. CE 171, ES 277)
  const prefixNum = title.match(
    /\b(?:MN|MR|MC|EL|CE|GL|GM|ES|MA|PE|NG|PG|RP|CH|RN|CY|IS|SD|LT|EC|LA|GN)\s*[-_.]?\s*([1-4]\d{2})\b/i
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
  if (lower.includes("400") || lower.includes("460") || lower.includes("corporate social") || lower.includes("entrepreneurship") || lower.includes("management")) {
    return "Level 400";
  }
  if (lower.includes("300") || lower.includes("prob") || lower.includes("operations research") || lower.includes("separation") || lower.includes("numerical") || lower.includes("research methods")) {
    return "Level 300";
  }
  if (lower.includes("200") || lower.includes("strength of materials") || lower.includes("fluid") || lower.includes("thermo") || lower.includes("soil") || lower.includes("differen")) {
    return "Level 200";
  }
  return "Level 100";
}

function inferCategory(title) {
  const lower = title.toLowerCase();
  if (
    /\bquiz\b|quizzes|mid[- ]?sem|\bca\s*\d|\btest\s*\d/.test(lower)
  ) {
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

function cleanSubjectTitle(rawTitle, courseNum) {
  let s = rawTitle
    .replace(/\.(pdf|docx?|pptx?|xlsx?|heic|png|jpe?g)$/i, "")
    .replace(/\.pdf$/i, "")
    .replace(/[_^]+/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\b(201[5-9]|202[0-6])\b/g, " ")
    .replace(
      /\b(END OF SEM(ESTER)?|FIRST SEM(ESTER)?|SECOND SEM(ESTER)?|1ST SEM|2ND SEM|SEM\s*[12]|EXAMS?|QUIZ\s*\d*|QUIZZES|MID[- ]?SEM|TEST\s*\d*|FINAL DRAFT|FINAL|SRID|ESSIKADO CAMPUS|ESIKADO CAMPUS|TARKWA|MR ELLIS|ACQUAH|Eben\.Ellis|IDP|LAMLA DOCS|LAMLA|ANSWERS?|ANSWERED|REVIEW QUESTIONS|BY|APRIL|AUG|SEP|OCT|NEW|REV|REVISED)\b/gi,
      " "
    )
    .replace(
      /\b(MN|MR|MC|EL|CE|GL|GM|ES|MA|PE|NG|PG|RP|CH|RN|CY|IS|SD|LT|EC|LA|GN|UEP|MCEL)\b/g,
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

  const lower = s.toLowerCase();
  if (lower.includes("french") && (lower.includes("ii") || lower.includes("2"))) return "Basic French II";
  if (lower.includes("french")) return "Basic French I";
  if (lower.includes("strength of material")) return "Strength of Materials";
  if (lower.includes("applied electricity")) return "Applied Electricity";
  if (lower.includes("applied electronics")) return "Applied Electronics";
  if (lower.includes("applied thermo")) return "Applied Thermodynamics";
  if (lower.includes("fluid mechanic")) return "Fluid Mechanics";
  if (lower.includes("probability") || lower.includes("prob and stats")) return "Probability & Statistics";
  if (lower.includes("calculus")) return "Calculus";
  if (lower.includes("data science")) return "Data Science";
  if (lower.includes("entrepreneur")) return "Entrepreneurship & Enterprise Development";
  if (/^additional file/i.test(rawTitle) || !s || s.length < 3) {
    return /^additional file/i.test(rawTitle)
      ? "Supplementary Past Questions"
      : rawTitle.replace(/\.(pdf|docx?|pptx?|xlsx?)$/i, "").replace(/[_-]+/g, " ").trim();
  }

  // Title-case gently if all caps or lowercase
  if (s === s.toUpperCase() || s === s.toLowerCase()) {
    s = s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return s.replace(/\bIi\b/g, "II").replace(/\bIii\b/g, "III");
}

function inferProgramsFromKeywords(title, prefixes) {
  const set = new Set(prefixes);
  const lower = title.toLowerCase();

  if (set.size === 0) {
    if (lower.includes("french") || lower.includes("academic writing") || lower.includes("psychology") || lower.includes("entrepreneur") || lower.includes("management") || lower.includes("public relations") || lower.includes("corporate social") || lower.includes("research methods")) {
      set.add("GEN");
    } else if (lower.includes("strength of materials") || lower.includes("fluid") || lower.includes("thermo") || lower.includes("drawing") || lower.includes("mechanics")) {
      set.add("MC");
      set.add("MN");
      set.add("PE");
    } else if (lower.includes("calculus") || lower.includes("linear algebra") || lower.includes("differential") || lower.includes("vectors") || lower.includes("numerical") || lower.includes("prob") || lower.includes("statistics") || lower.includes("standardnormaltable")) {
      set.add("MA");
      set.add("CE");
      set.add("EL");
      set.add("MC");
      set.add("MN");
      set.add("PE");
    } else if (lower.includes("data science")) {
      set.add("SD");
      set.add("CE");
    } else if (lower.includes("blast") || lower.includes("fragmentation") || lower.includes("mine")) {
      set.add("MN");
    } else if (lower.includes("metallurg") || lower.includes("hydrometallurgy") || lower.includes("separation")) {
      set.add("MR");
      set.add("CH");
    } else if (lower.includes("rock physics") || lower.includes("petroleum")) {
      set.add("PE");
      set.add("PG");
    } else if (lower.includes("instrumentation") || lower.includes("electronics") || lower.includes("optics") || lower.includes("signal")) {
      set.add("EL");
      set.add("CE");
    } else if (lower.includes("economics")) {
      set.add("EC");
      set.add("LT");
    } else {
      set.add("GEN");
    }
  }
  return Array.from(set).filter((code) => Boolean(PROGRAM_BY_CODE[code]));
}

async function crawlDriveTree() {
  const visitedFolders = new Set();
  const seenFiles = new Set();
  const files = [];
  const folders = [];

  async function walk(folderId, trail) {
    if (visitedFolders.has(folderId)) return;
    visitedFolders.add(folderId);
    const entries = await fetchFolderEntries(folderId);
    for (const entry of entries) {
      const parsed = parseDriveLinks(entry.href);
      if (parsed.isFolder && parsed.id) {
        folders.push({ id: parsed.id, title: entry.title, openUrl: parsed.openUrl, trail });
        await walk(parsed.id, [...trail, entry.title]);
      } else if (parsed.id && !seenFiles.has(parsed.id)) {
        seenFiles.add(parsed.id);
        files.push({
          ...parsed,
          rawTitle: entry.title,
          folderId,
          folderTrail: trail,
        });
      }
    }
  }

  await walk(ROOT_FOLDER_ID, ["UMaT Archive"]);
  return { files, folders };
}

function buildCatalog(crawled) {
  const now = new Date().toISOString();
  const coursesMap = new Map();

  // 1. Seed baseline UMaT courses first
  for (const base of UMAT_BASELINE_COURSES) {
    coursesMap.set(base.id, {
      ...base,
      createdAt: "2026-12-01T00:00:00.000Z",
    });
  }

  // Helper to match existing course by code/number or normalized title
  function findOrCreateCourse(file) {
    const prefixes = extractPrefixes(file.rawTitle);
    const courseNum = extractCourseNumber(file.rawTitle);
    const programs = inferProgramsFromKeywords(file.rawTitle, prefixes);
    const level = inferLevel(file.rawTitle, courseNum);
    const semester = inferSemester(file.rawTitle, courseNum, file.folderTrail);
    const subject = cleanSubjectTitle(file.rawTitle, courseNum);
    const subjectSlug = subject.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

    // Match baseline or existing course if courseNum matches
    if (courseNum) {
      for (const existing of coursesMap.values()) {
        if (existing.code.includes(courseNum)) {
          existing.programs = Array.from(
            new Set([...(existing.programs || []), ...programs])
          );
          return existing;
        }
      }
    }

    // Match existing course by clean subject title within same level (or baseline)
    for (const existing of coursesMap.values()) {
      const existingSlug = existing.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      if (existingSlug === subjectSlug && existing.level === level) {
        existing.programs = Array.from(
          new Set([...(existing.programs || []), ...programs])
        );
        return existing;
      }
    }

    const primaryPrefix = programs[0] || "GEN";
    const normKey = courseNum
      ? `umat-${courseNum}-${primaryPrefix.toLowerCase()}`
      : `umat-${level.replace(/\s+/g, "").toLowerCase()}-${subjectSlug.slice(0, 34)}`;

    if (coursesMap.has(normKey)) {
      const existing = coursesMap.get(normKey);
      existing.programs = Array.from(
        new Set([...(existing.programs || []), ...programs])
      );
      return existing;
    }

    const deptInfo = PROGRAM_BY_CODE[primaryPrefix] || PROGRAM_BY_CODE.GEN;
    const folderMeta = crawled.folders.find((f) => f.id === file.folderId);
    const shortCode = courseNum
      ? `${primaryPrefix} ${courseNum}`
      : `${primaryPrefix === "GEN" ? "UMaT" : primaryPrefix} ${level.replace("Level ", "")}`;

    const newCourse = {
      id: normKey,
      code: shortCode,
      title: subject,
      department: deptInfo.name,
      programs,
      level,
      semester,
      description: `UMaT ${deptInfo.name} (${level}, ${semester}) study materials & past questions.`,
      driveFolderUrl: folderMeta?.openUrl || UMAT_ROOT_DRIVE_URL,
      driveFolderId: folderMeta?.id || ROOT_FOLDER_ID,
      createdAt: "2026-12-01T00:00:00.000Z",
    };
    coursesMap.set(normKey, newCourse);
    return newCourse;
  }

  const resources = [];
  for (const file of crawled.files) {
    const course = findOrCreateCourse(file);
    const courseNum = extractCourseNumber(file.rawTitle);
    const year = extractYear(file.rawTitle, file.folderTrail);
    const semester = inferSemester(file.rawTitle, courseNum, file.folderTrail);
    const category = inferCategory(file.rawTitle);

    resources.push({
      id: `drv-${file.id.slice(0, 14)}`,
      courseId: course.id,
      title: file.rawTitle.replace(/\.(pdf|docx?|pptx?|xlsx?)$/i, "").trim(),
      category,
      yearOrTerm: year ? `${year} · ${semester === "First Semester" ? "Sem 1" : "Sem 2"}` : semester,
      year,
      semester,
      level: course.level,
      source: "google_drive",
      driveUrl: file.openUrl,
      driveFileId: file.id,
      previewUrl: file.previewUrl,
      downloadUrl: file.downloadUrl,
      fileName: file.rawTitle,
      createdAt: "2026-12-01T00:00:00.000Z",
    });
  }

  const courses = Array.from(coursesMap.values()).sort((a, b) =>
    a.level.localeCompare(b.level) || a.code.localeCompare(b.code)
  );

  return {
    catalogVersion: 2,
    rootDriveFolderUrl: UMAT_ROOT_DRIVE_URL,
    courses,
    resources,
    updatedAt: now,
  };
}

const crawled = await crawlDriveTree();
console.log(`Crawled ${crawled.files.length} unique files across ${crawled.folders.length + 1} Drive folders.`);

const catalog = buildCatalog(crawled);

const outShared = path.resolve("shared/umatCatalog.json");
const outPublic = path.resolve("public/data/umatCatalog.json");
fs.mkdirSync(path.dirname(outPublic), { recursive: true });
const json = JSON.stringify(catalog);
fs.writeFileSync(outShared, json);
fs.writeFileSync(outPublic, json);

const byLevel = {};
const byCat = {};
for (const r of catalog.resources) {
  byLevel[r.level] = (byLevel[r.level] || 0) + 1;
  byCat[r.category] = (byCat[r.category] || 0) + 1;
}
console.log(`Catalog built: ${catalog.courses.length} courses, ${catalog.resources.length} resources (${Math.round(json.length / 1024)} KB)`);
console.log("By Level:", byLevel);
console.log("By Category:", byCat);
