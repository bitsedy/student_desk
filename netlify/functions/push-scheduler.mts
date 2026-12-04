import type { Config } from "@netlify/functions";
import webpush from "web-push";
import type { PushSubscriptionRecord } from "../../shared/types.ts";
import { getPushStore } from "./_lib/storage.ts";

function getLocalSlot(nowMs: number, timezoneOffsetMinutes: number) {
  const localDate = new Date(nowMs - timezoneOffsetMinutes * 60_000);
  const dayOfWeek = localDate.getUTCDay();
  const hh = String(localDate.getUTCHours()).padStart(2, "0");
  const mmSlot = String(Math.floor(localDate.getUTCMinutes() / 15) * 15).padStart(
    2,
    "0"
  );
  return { dayOfWeek, startTime: `${hh}:${mmSlot}` };
}

export default async () => {
  const publicKey = Netlify.env.get("VAPID_PUBLIC_KEY")?.trim();
  const privateKey = Netlify.env.get("VAPID_PRIVATE_KEY")?.trim();
  const subject =
    Netlify.env.get("VAPID_SUBJECT")?.trim() ||
    "mailto:admin@studentguidedesk.local";

  if (!publicKey || !privateKey) {
    console.log("Skipping push-scheduler: VAPID keys not configured.");
    return;
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
  const store = getPushStore();
  const { blobs } = await store.list();
  const nowMs = Date.now();

  for (const item of blobs) {
    const record = (await store.get(item.key, {
      type: "json",
    })) as PushSubscriptionRecord | null;

    if (!record || !record.enabled || !record.subscription?.endpoint) {
      continue;
    }

    const { dayOfWeek, startTime } = getLocalSlot(
      nowMs,
      record.timezoneOffsetMinutes || 0
    );

    const matching = (record.reminders || []).filter(
      (slot) => slot.dayOfWeek === dayOfWeek && slot.startTime === startTime
    );

    for (const slot of matching) {
      const payload = JSON.stringify({
        title: `Study time: ${slot.courseCode}`,
        body: `${slot.courseTitle} — start with a quick 5-min warmup to stay on track.`,
        url: "/timetable",
        courseId: slot.courseCode,
        tag: `sgd-${slot.id}`,
      });

      try {
        await webpush.sendNotification(
          record.subscription as webpush.PushSubscription,
          payload
        );
      } catch (err) {
        const statusCode = (err as { statusCode?: number })?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await store.delete(item.key);
          break;
        }
      }
    }
  }
};

export const config: Config = {
  schedule: "*/15 * * * *",
};
