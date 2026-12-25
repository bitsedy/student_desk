import type { Config } from "@netlify/functions";
import { unauthorizedResponse, verifyAdminPasskey } from "./_lib/storage.ts";

export default async (req: Request) => {
  const auth = verifyAdminPasskey(req);
  if (!auth.authorized) {
    return unauthorizedResponse();
  }

  return Response.json({
    ok: true,
    usingDefaultPasskey: auth.usingDefaultPasskey,
    driveApiConfigured: Boolean(Netlify.env.get("GOOGLE_DRIVE_API_KEY")?.trim()),
    vapidConfigured: Boolean(
      Netlify.env.get("VAPID_PUBLIC_KEY")?.trim() &&
        Netlify.env.get("VAPID_PRIVATE_KEY")?.trim()
    ),
    geminiConfigured: Boolean(
      (Netlify.env.get("GEMINI_API_KEY") || Netlify.env.get("GOOGLE_API_KEY"))?.trim()
    ),
  });
};

export const config: Config = {
  path: "/api/admin/verify",
  method: ["POST"],
};
