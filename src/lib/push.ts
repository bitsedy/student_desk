import type { PushReminderSlot, StudyBlock } from "../../shared/types";

export function isIOSDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function isStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  );
}

export function supportsPushNotifications(): boolean {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function blocksToReminders(blocks: StudyBlock[]): PushReminderSlot[] {
  return blocks
    .filter((b) => b.notify)
    .map((b) => ({
      id: b.id,
      courseCode: b.courseCode,
      courseTitle: b.courseTitle,
      dayOfWeek: b.dayOfWeek,
      startTime: b.startTime,
      technique: b.technique,
    }));
}

export async function getPushConfig(): Promise<{
  publicKey: string | null;
  configured: boolean;
}> {
  const res = await fetch("/api/push/config");
  if (!res.ok) return { publicKey: null, configured: false };
  return (await res.json()) as { publicKey: string | null; configured: boolean };
}

export async function subscribeDeviceToPush(opts: {
  deviceId: string;
  blocks: StudyBlock[];
}): Promise<{ ok: boolean; mode: "web_push" | "local_only"; message: string }> {
  if (!("Notification" in window)) {
    return {
      ok: false,
      mode: "local_only",
      message: "Notifications are not supported in this browser.",
    };
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return {
      ok: false,
      mode: "local_only",
      message:
        "Notification permission was blocked. Enable notifications in your browser/phone settings.",
    };
  }

  const cfg = await getPushConfig();
  if (!cfg.configured || !cfg.publicKey || !supportsPushNotifications()) {
    return {
      ok: true,
      mode: "local_only",
      message:
        "In-app study reminders enabled. Add VAPID keys on Netlify to deliver background phone push reminders when the app is closed.",
    };
  }

  const reg = await navigator.serviceWorker.ready;
  let subscription = await reg.pushManager.getSubscription();
  if (!subscription) {
    const keyBytes = urlBase64ToUint8Array(cfg.publicKey);
    subscription = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes.buffer as ArrayBuffer,
    });
  }

  const res = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      deviceId: opts.deviceId,
      subscription: subscription.toJSON(),
      timezoneOffsetMinutes: new Date().getTimezoneOffset(),
      reminders: blocksToReminders(opts.blocks),
      enabled: true,
    }),
  });

  if (!res.ok) {
    return {
      ok: false,
      mode: "local_only",
      message: "Could not register push schedule with server.",
    };
  }

  return {
    ok: true,
    mode: "web_push",
    message: "Phone push reminders are active and synced to your timetable.",
  };
}

export async function syncPushRemindersIfSubscribed(
  deviceId: string,
  blocks: StudyBlock[]
): Promise<void> {
  if (!supportsPushNotifications() || Notification.permission !== "granted") {
    return;
  }
  try {
    const reg = await navigator.serviceWorker.ready;
    const subscription = await reg.pushManager.getSubscription();
    if (!subscription) return;
    await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deviceId,
        subscription: subscription.toJSON(),
        timezoneOffsetMinutes: new Date().getTimezoneOffset(),
        reminders: blocksToReminders(blocks),
        enabled: true,
      }),
    });
  } catch {
    // Fail silently during offline edits
  }
}

export async function sendTestReminderNotification(
  deviceId: string
): Promise<{ ok: boolean; via: "server" | "local"; message: string }> {
  if ("Notification" in window && Notification.permission !== "granted") {
    const perm = await Notification.requestPermission();
    if (perm !== "granted") {
      return {
        ok: false,
        via: "local",
        message: "Allow notification permission to test reminders.",
      };
    }
  }

  try {
    const res = await fetch("/api/push/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId }),
    });
    if (res.ok) {
      return {
        ok: true,
        via: "server",
        message: "Server Web Push test sent to your device.",
      };
    }
  } catch {
    // Fall through to local notification
  }

  if ("serviceWorker" in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification("Student Guide Desk", {
        body: "Local reminder preview works! Add VAPID keys on Netlify for background push when the app is closed.",
        icon: "/icons/icon-192.png",
        tag: "sgd-local-test",
      });
      return {
        ok: true,
        via: "local",
        message:
          "Local notification preview shown (server VAPID keys not set yet).",
      };
    } catch {
      // Fallback to Notification constructor
    }
  }

  if ("Notification" in window && Notification.permission === "granted") {
    new Notification("Student Guide Desk", {
      body: "Local study reminder is ready!",
    });
    return {
      ok: true,
      via: "local",
      message: "Local notification shown.",
    };
  }

  return {
    ok: false,
    via: "local",
    message: "Notifications could not be triggered on this device.",
  };
}
