import type { Config } from "@netlify/functions";
import { getAnalyticsStore } from "./_lib/storage.ts";

const ANALYTICS_KEY = "summary.json";

const ALLOWED_TYPES = new Set([
  "page_view",
  "course_open",
  "doc_view",
  "doc_download",
  "answers_view",
  "watch_out_open",
  "search",
]);

export interface AnalyticsSummary {
  updatedAt: string;
  totals: Record<string, number>;
  daily: Record<
    string,
    {
      views: number;
      docs: number;
      downloads: number;
      answers: number;
      watchOut: number;
      sessions: string[];
    }
  >;
  topCourses: Record<string, { code: string; count: number }>;
  topResources: Record<string, { title: string; courseCode?: string; count: number }>;
  recent: Array<{
    at: string;
    type: string;
    label: string;
    campus?: string;
  }>;
}

function emptySummary(): AnalyticsSummary {
  return {
    updatedAt: new Date().toISOString(),
    totals: {},
    daily: {},
    topCourses: {},
    topResources: {},
    recent: [],
  };
}

function cleanStr(v: unknown, max = 120): string {
  return typeof v === "string" ? v.replace(/[\r\n\t]+/g, " ").trim().slice(0, max) : "";
}

function pruneDaily(daily: AnalyticsSummary["daily"]) {
  const keys = Object.keys(daily).sort();
  while (keys.length > 14) {
    const oldest = keys.shift();
    if (oldest) delete daily[oldest];
  }
}

function capMap<T extends { count: number }>(map: Record<string, T>, max = 40) {
  const entries = Object.entries(map);
  if (entries.length <= max) return map;
  entries.sort((a, b) => b[1].count - a[1].count);
  return Object.fromEntries(entries.slice(0, max));
}

export default async (req: Request) => {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return new Response(null, { status: 400 });
  }

  const type = cleanStr(body.type, 32);
  if (!ALLOWED_TYPES.has(type)) {
    return new Response(null, { status: 400 });
  }

  const path = cleanStr(body.path, 120);
  const courseId = cleanStr(body.courseId, 80);
  const courseCode = cleanStr(body.courseCode, 24);
  const resourceId = cleanStr(body.resourceId, 80);
  const resourceTitle = cleanStr(body.resourceTitle, 120);
  const campus = cleanStr(body.campus, 24);
  const sessionId = cleanStr(body.sessionId, 48).replace(/[^a-zA-Z0-9_-]/g, "");

  const store = getAnalyticsStore();
  let summary: AnalyticsSummary;
  try {
    const existing = (await store.get(ANALYTICS_KEY, {
      type: "json",
    })) as AnalyticsSummary | null;
    summary = existing && existing.totals ? existing : emptySummary();
  } catch {
    summary = emptySummary();
  }

  const now = new Date();
  const dayKey = now.toISOString().slice(0, 10);

  summary.updatedAt = now.toISOString();
  summary.totals[type] = (summary.totals[type] || 0) + 1;

  if (!summary.daily[dayKey]) {
    summary.daily[dayKey] = {
      views: 0,
      docs: 0,
      downloads: 0,
      answers: 0,
      watchOut: 0,
      sessions: [],
    };
  }
  const bucket = summary.daily[dayKey];
  if (type === "page_view") bucket.views += 1;
  if (type === "doc_view") bucket.docs += 1;
  if (type === "doc_download") bucket.downloads += 1;
  if (type === "answers_view") bucket.answers += 1;
  if (type === "watch_out_open") bucket.watchOut += 1;
  if (sessionId && bucket.sessions.length < 500 && !bucket.sessions.includes(sessionId)) {
    bucket.sessions.push(sessionId);
  }
  pruneDaily(summary.daily);

  if (courseId && (type === "course_open" || type === "doc_view" || type === "watch_out_open")) {
    const prev = summary.topCourses[courseId] || { code: courseCode || courseId, count: 0 };
    summary.topCourses[courseId] = {
      code: courseCode || prev.code,
      count: prev.count + 1,
    };
    summary.topCourses = capMap(summary.topCourses, 40);
  }

  if (
    resourceId &&
    (type === "doc_view" || type === "doc_download" || type === "answers_view" || type === "watch_out_open")
  ) {
    const prev = summary.topResources[resourceId] || {
      title: resourceTitle || resourceId,
      courseCode: courseCode || undefined,
      count: 0,
    };
    summary.topResources[resourceId] = {
      title: resourceTitle || prev.title,
      courseCode: courseCode || prev.courseCode,
      count: prev.count + 1,
    };
    summary.topResources = capMap(summary.topResources, 40);
  }

  const label =
    type === "page_view"
      ? path || "/"
      : type === "course_open"
      ? courseCode || courseId || "Course"
      : resourceTitle || courseCode || type;

  summary.recent = [
    { at: now.toISOString(), type, label, ...(campus ? { campus } : {}) },
    ...(summary.recent || []),
  ].slice(0, 80);

  try {
    await store.setJSON(ANALYTICS_KEY, summary);
  } catch {
    // Non-fatal
  }

  return new Response(null, { status: 204 });
};

export const config: Config = {
  path: "/api/analytics/event",
  method: ["POST"],
};
