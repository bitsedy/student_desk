import type { Config } from "@netlify/functions";

export default async () => {
  const publicKey = Netlify.env.get("VAPID_PUBLIC_KEY")?.trim() || null;
  const privateKey = Netlify.env.get("VAPID_PRIVATE_KEY")?.trim() || null;

  return Response.json(
    {
      publicKey,
      configured: Boolean(publicKey && privateKey),
    },
    {
      headers: { "Cache-Control": "no-store" },
    }
  );
};

export const config: Config = {
  path: "/api/push/config",
  method: ["GET"],
};
