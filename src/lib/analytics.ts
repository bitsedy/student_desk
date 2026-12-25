const SESSION_KEY = "askoliver_anon_sid_v1";

export type AnalyticsEventType =
  | "page_view"
  | "course_open"
  | "doc_view"
  | "doc_download"
  | "answers_view"
  | "watch_out_open"
  | "search";

export interface AnalyticsEventPayload {
  type: AnalyticsEventType;
  path?: string;
  courseId?: string;
  courseCode?: string;
  resourceId?: string;
  resourceTitle?: string;
  campus?: string;
}

function getAnonSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const created =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID().slice(0, 16)
        : `s_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(SESSION_KEY, created);
    return created;
  } catch {
    return "anon";
  }
}

export function trackEvent(payload: AnalyticsEventPayload): void {
  if (typeof window === "undefined" || !navigator.onLine) return;
  try {
    const body = JSON.stringify({
      ...payload,
      sessionId: getAnonSessionId(),
    });
    void fetch("/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {
      // Analytics is strictly non-blocking and silent on errors
    });
  } catch {
    // Ignore errors
  }
}
