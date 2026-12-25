import type { Config, Context } from "@netlify/functions";

type DocKind = "pdf" | "doc" | "slides" | "sheet" | "text" | "image";

const KIND_SET = new Set<DocKind>([
  "pdf",
  "doc",
  "slides",
  "sheet",
  "text",
  "image",
]);

function resolveUpstreamUrl(driveId: string, kind: DocKind): string {
  switch (kind) {
    case "doc":
      return `https://docs.google.com/document/d/${driveId}/export?format=pdf`;
    case "slides":
      return `https://docs.google.com/presentation/d/${driveId}/export/pdf`;
    case "sheet":
      return `https://docs.google.com/spreadsheets/d/${driveId}/export?format=pdf`;
    case "pdf":
    case "text":
    case "image":
    default:
      return `https://drive.usercontent.google.com/download?id=${driveId}&export=download&confirm=t`;
  }
}

function sanitizeFileName(raw: string, ext: string): string {
  const base = (raw || "document")
    .replace(/\.(pdf|docx?|pptx?|xlsx?|txt|md|png|jpe?g|webp)$/i, "")
    .replace(/["\r\n/\\<>:|?*]+/g, "_")
    .trim();
  const clean = base || "document";
  return clean.endsWith(ext) ? clean : `${clean}${ext}`;
}

export default async (req: Request, context: Context) => {
  const driveId = context.params.driveId;
  if (!driveId || !/^[a-zA-Z0-9_-]{10,80}$/.test(driveId)) {
    return Response.json({ error: "Invalid document ID." }, { status: 400 });
  }

  const url = new URL(req.url);
  const rawKind = (url.searchParams.get("kind") || "pdf").toLowerCase() as DocKind;
  const kind: DocKind = KIND_SET.has(rawKind) ? rawKind : "pdf";
  const rawName = url.searchParams.get("name") || "study-material";
  const forceDownload = url.searchParams.get("download") === "1";

  const upstreamUrl = resolveUpstreamUrl(driveId, kind);

  async function tryFetchPdfBytes(urlToFetch: string): Promise<{
    ok: boolean;
    status: number;
    ct: string;
    data?: ArrayBuffer;
  }> {
    const r = await fetch(urlToFetch, {
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; StudentGuideDesk/5.0)",
      },
    });
    const ct = (r.headers.get("content-type") || "").toLowerCase();
    if (!r.ok || ct.includes("text/html")) {
      return { ok: false, status: r.status, ct };
    }
    const buf = await r.arrayBuffer();
    if (buf.byteLength === 0) {
      return { ok: false, status: 422, ct };
    }
    const head = new TextDecoder("latin1").decode(buf.slice(0, 256));
    if (/^\s*<!doctype\s+html/i.test(head) || head.includes("<html")) {
      return { ok: false, status: 403, ct };
    }
    return { ok: true, status: 200, ct, data: buf };
  }

  let fetched: { ok: boolean; status: number; ct: string; data?: ArrayBuffer };
  try {
    fetched = await tryFetchPdfBytes(upstreamUrl);
    if (!fetched.ok && kind === "doc") {
      const fallbackUrl = `https://drive.usercontent.google.com/download?id=${driveId}&export=download&confirm=t`;
      const fb = await tryFetchPdfBytes(fallbackUrl);
      if (fb.ok && fb.data) {
        const fbHead = new TextDecoder("latin1").decode(fb.data.slice(0, 8));
        if (fbHead.startsWith("%PDF-")) {
          fetched = fb;
        }
      }
    }
  } catch {
    return Response.json(
      { error: "Unable to reach document store right now." },
      { status: 502 }
    );
  }

  if (!fetched.ok || !fetched.data) {
    return Response.json(
      {
        error:
          "This document is protected or unavailable. Contribute a clean unlocked copy via the Contribute button.",
      },
      { status: fetched.status === 403 ? 403 : 422 }
    );
  }

  const upstreamCt = fetched.ct;
  const data = fetched.data;

  let outCt = "application/pdf";
  let ext = ".pdf";
  if (kind === "text") {
    outCt = "text/plain; charset=utf-8";
    ext = ".txt";
  } else if (kind === "image") {
    outCt = upstreamCt.startsWith("image/") ? upstreamCt : "image/jpeg";
    ext = outCt.includes("png") ? ".png" : outCt.includes("webp") ? ".webp" : ".jpg";
  }

  const fileName = sanitizeFileName(rawName, ext);
  const disposition = forceDownload
    ? `attachment; filename="${fileName}"`
    : `inline; filename="${fileName}"`;

  return new Response(data, {
    status: 200,
    headers: {
      "Content-Type": outCt,
      "Content-Disposition": disposition,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=86400, s-maxage=86400",
    },
  });
};

export const config: Config = {
  path: "/api/doc/:driveId",
  method: ["GET"],
};
