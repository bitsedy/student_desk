import type { Config } from "@netlify/functions";
import { readCatalog } from "./_lib/storage.ts";

export default async () => {
  const catalog = await readCatalog();
  return Response.json(catalog, {
    headers: { "Cache-Control": "no-store" },
  });
};

export const config: Config = {
  path: "/api/catalog",
  method: ["GET"],
};
