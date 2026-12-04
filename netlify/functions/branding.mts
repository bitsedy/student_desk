import type { Config } from "@netlify/functions";
import { readBranding } from "./_lib/storage.ts";

export default async () => {
  const branding = await readBranding();
  return Response.json(branding, {
    headers: { "Cache-Control": "no-store" },
  });
};

export const config: Config = {
  path: "/api/branding",
  method: ["GET"],
};
