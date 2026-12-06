/// <reference lib="webworker" />
import { cleanupOutdatedCaches, precacheAndRoute } from "workbox-precaching";
import { registerRoute } from "workbox-routing";
import { CacheFirst, NetworkFirst } from "workbox-strategies";
import { ExpirationPlugin } from "workbox-expiration";

declare let self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
};

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

// Cache catalog and leader branding with fast network fallback for offline study
registerRoute(
  ({ url }) =>
    url.pathname === "/api/catalog" || url.pathname === "/api/branding",
  new NetworkFirst({
    cacheName: "sgd-api-cache",
    networkTimeoutSeconds: 4,
  })
);

// Cache uploaded PDFs/handouts and proxied Drive study files offline
registerRoute(
  ({ url }) =>
    url.pathname.startsWith("/api/files/") ||
    url.pathname.startsWith("/api/doc/"),
  new CacheFirst({
    cacheName: "sgd-offline-pins",
    plugins: [
      new ExpirationPlugin({
        maxEntries: 80,
        maxAgeSeconds: 60 * 60 * 24 * 45,
      }),
    ],
  })
);

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    void self.skipWaiting();
  }
});

interface PushPayload {
  title?: string;
  body?: string;
  url?: string;
  courseId?: string;
  tag?: string;
}

self.addEventListener("push", (event) => {
  let payload: PushPayload = {
    title: "Study Desk Reminder",
    body: "Time for a quick study session.",
    url: "/timetable",
    tag: "study-reminder",
  };

  if (event.data) {
    try {
      const parsed = event.data.json() as PushPayload;
      payload = { ...payload, ...parsed };
    } catch {
      payload.body = event.data.text();
    }
  }

  const options: NotificationOptions & {
    actions?: Array<{ action: string; title: string }>;
  } = {
    body: payload.body,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    tag: payload.tag || "study-reminder",
    data: {
      url: payload.url || "/timetable",
      courseId: payload.courseId,
    },
    actions: [
      { action: "warmup", title: "5-Min Warmup" },
      { action: "open", title: "Open Timetable" },
    ],
  };

  event.waitUntil(
    self.registration.showNotification(
      payload.title || "Student Guide Desk",
      options
    )
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = (event.notification.data || {}) as {
    url?: string;
    courseId?: string;
  };

  let targetPath = data.url || "/timetable";
  if (event.action === "warmup") {
    const courseQuery = data.courseId
      ? `&course=${encodeURIComponent(data.courseId)}`
      : "";
    targetPath = `/learn?warmup=1${courseQuery}`;
  }

  const targetUrl = new URL(targetPath, self.location.origin).href;

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          if ("focus" in client && client.url.startsWith(self.location.origin)) {
            void client.focus();
            if ("navigate" in client) {
              return (client as WindowClient).navigate(targetUrl);
            }
            return client;
          }
        }
        return self.clients.openWindow(targetUrl);
      })
  );
});
