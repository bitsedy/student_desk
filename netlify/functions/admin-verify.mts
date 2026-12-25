import type { Config } from "@netlify/functions";
import {
  appendAuditLog,
  buildSessionCookie,
  checkLoginRateLimit,
  clearLoginFailures,
  createAdminSessionToken,
  getClientIp,
  isProductionEnv,
  recordLoginFailure,
  secureAdminJson,
  unauthorizedResponse,
  verifyAdminPasskey,
  verifyAdminRequest,
} from "./_lib/storage.ts";

function getCapabilities(usingDefaultPasskey: boolean) {
  return {
    usingDefaultPasskey,
    prodFailClosed: isProductionEnv(),
    driveApiConfigured: Boolean(Netlify.env.get("GOOGLE_DRIVE_API_KEY")?.trim()),
    vapidConfigured: Boolean(
      Netlify.env.get("VAPID_PUBLIC_KEY")?.trim() &&
        Netlify.env.get("VAPID_PRIVATE_KEY")?.trim()
    ),
    geminiConfigured: Boolean(
      (Netlify.env.get("GEMINI_API_KEY") || Netlify.env.get("GOOGLE_API_KEY"))?.trim()
    ),
  };
}

export default async (req: Request) => {
  const ip = getClientIp(req);

  // GET: resume an existing HttpOnly signed session cookie without storing passkey in browser
  if (req.method === "GET") {
    const auth = await verifyAdminRequest(req);
    if (!auth.authorized) {
      return unauthorizedResponse("No active admin session.", 401);
    }
    return secureAdminJson({
      ok: true,
      expiresAt: auth.expiresAt,
      ...getCapabilities(auth.usingDefaultPasskey),
    });
  }

  // POST: verify passkey with brute-force lockout & issue HttpOnly HMAC session cookie
  const limit = await checkLoginRateLimit(ip);
  if (!limit.allowed) {
    await appendAuditLog({
      action: "admin_login",
      status: "rate_limited",
      ip,
      detail: `Blocked login attempt (${limit.failedCount} failures). Retry in ${limit.retryAfterSeconds}s.`,
    });
    return secureAdminJson(
      {
        error: `Too many failed attempts. Try again in ${Math.ceil(
          limit.retryAfterSeconds / 60
        )} minute(s).`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      }
    );
  }

  const auth = verifyAdminPasskey(req);
  if (auth.misconfiguredProd) {
    await appendAuditLog({
      action: "admin_login",
      status: "denied",
      ip,
      detail: "Fail-closed: ADMIN_PASSKEY is not configured in production.",
    });
    return unauthorizedResponse(
      "ADMIN_PASSKEY must be configured in Netlify Environment Variables.",
      503
    );
  }

  if (!auth.authorized) {
    await recordLoginFailure(ip);
    await appendAuditLog({
      action: "admin_login",
      status: "denied",
      ip,
      detail: "Invalid admin passkey submitted.",
    });
    return unauthorizedResponse("Invalid admin passkey.", 401);
  }

  await clearLoginFailures(ip);
  const { token, expiresAt } = createAdminSessionToken(req);

  await appendAuditLog({
    action: "admin_login",
    status: "ok",
    ip,
    detail: "Admin session issued via HMAC HttpOnly cookie.",
  });

  return secureAdminJson(
    {
      ok: true,
      expiresAt,
      ...getCapabilities(auth.usingDefaultPasskey),
    },
    {
      headers: {
        "Set-Cookie": buildSessionCookie(token, req),
      },
    }
  );
};

export const config: Config = {
  path: "/api/admin/verify",
  method: ["GET", "POST"],
};
