import type { Config } from "@netlify/functions";
import type { LeaderBranding } from "../../shared/types.ts";
import {
  appendAuditLog,
  getClientIp,
  readBranding,
  secureAdminJson,
  unauthorizedResponse,
  verifyAdminRequest,
  writeBranding,
} from "./_lib/storage.ts";

export default async (req: Request) => {
  const auth = await verifyAdminRequest(req);
  if (!auth.authorized) {
    return unauthorizedResponse(
      auth.csrfFailed ? "Cross-origin request blocked." : undefined,
      auth.csrfFailed ? 403 : 401
    );
  }

  const current = await readBranding();
  const patch = (await req.json()) as Partial<LeaderBranding>;

  const next = await writeBranding({
    ...current,
    enabled:
      typeof patch.enabled === "boolean" ? patch.enabled : current.enabled,
    appName: (patch.appName ?? current.appName).trim() || "AskOliver",
    appSubtitle: (patch.appSubtitle ?? current.appSubtitle).trim(),
    attributionLabel:
      (patch.attributionLabel ?? current.attributionLabel).trim() ||
      "An Initiative of",
    leaderName: (patch.leaderName ?? current.leaderName).trim(),
    leaderRole: (patch.leaderRole ?? current.leaderRole).trim(),
    portraitUrl: (patch.portraitUrl ?? current.portraitUrl).trim(),
    emblemUrl: (patch.emblemUrl ?? current.emblemUrl).trim(),
    accentKey: patch.accentKey ?? current.accentKey,
    showNote:
      typeof patch.showNote === "boolean" ? patch.showNote : current.showNote,
    shortNote: (patch.shortNote ?? current.shortNote).trim(),
    updatedAt: new Date().toISOString(),
  });

  await appendAuditLog({
    action: "branding_update",
    status: "ok",
    ip: getClientIp(req),
    detail: `Updated branding for ${next.appName} (${next.leaderName}).`,
  });
  return secureAdminJson({ branding: next });
};

export const config: Config = {
  path: "/api/admin/branding",
  method: ["POST"],
};
