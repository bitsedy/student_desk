import type { Config, Context } from "@netlify/functions";
import { getFilesStore } from "./_lib/storage.ts";

export default async (req: Request, context: Context) => {
  const key = context.params.key;
  if (!key || !/^[a-zA-Z0-9._-]+$/.test(key)) {
    return new Response("Invalid file key", { status: 400 });
  }

  const store = getFilesStore();
  const entry = await store.getWithMetadata(key, { type: "arrayBuffer" });
  if (entry === null) {
    return new Response("File not found", { status: 404 });
  }

  const meta = (entry.metadata || {}) as {
    fileName?: string;
    mimeType?: string;
  };

  const url = new URL(req.url);
  const forceDownload = url.searchParams.get("download") === "1";
  const mimeType = meta.mimeType || "application/octet-stream";
  const safeName = (meta.fileName || key).replace(/["\r\n]/g, "_");
  const disposition = forceDownload
    ? `attachment; filename="${safeName}"`
    : `inline; filename="${safeName}"`;

  const headers = new Headers({
    "Content-Type": mimeType,
    "Content-Disposition": disposition,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=31536000, immutable",
  });

  if (mimeType === "image/svg+xml") {
    headers.set("Content-Security-Policy", "sandbox");
  }

  return new Response(entry.data as ArrayBuffer, { headers });
};

export const config: Config = {
  path: "/api/files/:key",
  method: ["GET"],
};
