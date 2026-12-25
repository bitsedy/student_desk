import type { Config } from "@netlify/functions";
import {
  getAnalyticsStore,
  isProductionEnv,
  readAuditLogs,
  secureAdminJson,
  unauthorizedResponse,
  verifyAdminRequest,
} from "./_lib/storage.ts";
import type { AnalyticsSummary } from "./analytics-event.mts";

export default async (req: Request) => {
  const auth = await verifyAdminRequest(req);
  if (!auth.authorized) {
    return unauthorizedResponse(
      auth.csrfFailed
        ? "Cross-origin request blocked."
        : "Invalid or expired admin session.",
      auth.csrfFailed ? 403 : 401
    );
  }

  let raw: AnalyticsSummary | null = null;
  try {
    raw = (await getAnalyticsStore().get("summary.json", {
      type: "json",
    })) as AnalyticsSummary | null;
  } catch {
    raw = null;
  }

  const daily = Object.entries(raw?.daily || {})
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-7)
    .map(([date, b]) => ({
      date,
      views: b.views || 0,
      docs: b.docs || 0,
      downloads: b.downloads || 0,
      answers: b.answers || 0,
      watchOut: b.watchOut || 0,
      uniqueSessions: Array.isArray(b.sessions) ? b.sessions.length : 0,
    }));

  const uniqueSessionsSet = new Set<string>();
  for (const b of Object.values(raw?.daily || {})) {
    if (Array.isArray(b.sessions)) {
      for (const s of b.sessions) uniqueSessionsSet.add(s);
    }
  }

  const topCourses = Object.entries(raw?.topCourses || {})
    .map(([id, v]) => ({ id, code: v.code, count: v.count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const topResources = Object.entries(raw?.topResources || {})
    .map(([id, v]) => ({
      id,
      title: v.title,
      courseCode: v.courseCode,
      count: v.count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const auditLogs = await readAuditLogs();

  return secureAdminJson({
    analytics: {
      updatedAt: raw?.updatedAt || null,
      totals: raw?.totals || {},
      uniqueVisitors14d: uniqueSessionsSet.size,
      daily,
      topCourses,
      topResources,
      recent: (raw?.recent || []).slice(0, 25),
    },
    auditLogs: auditLogs.slice(0, 100),
    security: {
      httpOnlyCookieSession: true,
      bruteForceLockout: true,
      csrfOriginCheck: true,
      prodFailClosed: isProductionEnv(),
      usingDefaultPasskey: auth.usingDefaultPasskey,
      sessionExpiresAt: auth.expiresAt || null,
    },
  });
};

export const config: Config = {
  path: "/api/admin/analytics",
  method: ["GET"],
};
