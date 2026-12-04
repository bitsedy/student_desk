import type { Config } from "@netlify/functions";
import type { PushSubscriptionRecord } from "../../shared/types.ts";
import { getPushStore } from "./_lib/storage.ts";

export default async (req: Request) => {
  const store = getPushStore();

  if (req.method === "POST") {
    const body = (await req.json()) as Partial<PushSubscriptionRecord>;
    const deviceId = (body.deviceId || "").trim();
    if (!deviceId || !/^[a-zA-Z0-9_-]{6,80}$/.test(deviceId)) {
      return Response.json(
        { error: "Valid deviceId is required." },
        { status: 400 }
      );
    }

    if (!body.subscription?.endpoint) {
      return Response.json(
        { error: "Push subscription endpoint is required." },
        { status: 400 }
      );
    }

    const record: PushSubscriptionRecord = {
      deviceId,
      subscription: body.subscription,
      timezoneOffsetMinutes:
        typeof body.timezoneOffsetMinutes === "number"
          ? body.timezoneOffsetMinutes
          : 0,
      reminders: Array.isArray(body.reminders) ? body.reminders : [],
      enabled: body.enabled !== false,
      updatedAt: new Date().toISOString(),
    };

    await store.setJSON(deviceId, record);
    return Response.json({ ok: true, count: record.reminders.length });
  }

  if (req.method === "DELETE") {
    const url = new URL(req.url);
    const deviceId = url.searchParams.get("deviceId")?.trim() || "";
    if (!deviceId) {
      return Response.json({ error: "deviceId is required." }, { status: 400 });
    }
    try {
      await store.delete(deviceId);
    } catch {
      // Ignore if absent
    }
    return Response.json({ ok: true });
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config: Config = {
  path: "/api/push/subscribe",
  method: ["POST", "DELETE"],
};
