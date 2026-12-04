import type { Config } from "@netlify/functions";
import webpush from "web-push";
import type { PushSubscriptionRecord } from "../../shared/types.ts";
import { getPushStore } from "./_lib/storage.ts";

export default async (req: Request) => {
  const publicKey = Netlify.env.get("VAPID_PUBLIC_KEY")?.trim();
  const privateKey = Netlify.env.get("VAPID_PRIVATE_KEY")?.trim();
  const subject =
    Netlify.env.get("VAPID_SUBJECT")?.trim() ||
    "mailto:admin@studentguidedesk.local";

  if (!publicKey || !privateKey) {
    return Response.json(
      {
        error:
          "VAPID keys are not configured on Netlify yet. Add VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY to enable background phone push notifications.",
      },
      { status: 503 }
    );
  }

  const body = (await req.json()) as {
    deviceId?: string;
    subscription?: PushSubscriptionRecord["subscription"];
    title?: string;
    message?: string;
  };

  let subscription = body.subscription;
  if (!subscription && body.deviceId) {
    const stored = (await getPushStore().get(body.deviceId, {
      type: "json",
    })) as PushSubscriptionRecord | null;
    subscription = stored?.subscription;
  }

  if (!subscription?.endpoint) {
    return Response.json(
      { error: "No push subscription found for this device." },
      { status: 400 }
    );
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);

  try {
    await webpush.sendNotification(
      subscription as webpush.PushSubscription,
      JSON.stringify({
        title: body.title || "Student Guide Desk",
        body:
          body.message ||
          "Push reminders are live. Stay consistent with your next study block!",
        url: "/timetable",
        tag: "sgd-test-push",
      })
    );
    return Response.json({ ok: true });
  } catch (err) {
    const statusCode = (err as { statusCode?: number })?.statusCode;
    if ((statusCode === 404 || statusCode === 410) && body.deviceId) {
      await getPushStore().delete(body.deviceId);
    }
    return Response.json(
      { error: "Failed to deliver push notification to this subscription." },
      { status: 502 }
    );
  }
};

export const config: Config = {
  path: "/api/push/test",
  method: ["POST"],
};
