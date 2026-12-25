import type { Config } from "@netlify/functions";
import {
  appendAuditLog,
  buildClearSessionCookie,
  extractSessionPayload,
  getClientIp,
  revokeSessionJti,
  secureAdminJson,
} from "./_lib/storage.ts";

export default async (req: Request) => {
  const ip = getClientIp(req);
  const session = extractSessionPayload(req);
  if (session?.jti) {
    await revokeSessionJti(session.jti);
  }
  await appendAuditLog({
    action: "admin_logout",
    status: "ok",
    ip,
    detail: session?.jti ? "Signed session revoked and cookie cleared." : "Cookie cleared.",
  });
  return secureAdminJson(
    { ok: true },
    {
      headers: {
        "Set-Cookie": buildClearSessionCookie(req),
      },
    }
  );
};

export const config: Config = {
  path: "/api/admin/logout",
  method: ["POST"],
};
