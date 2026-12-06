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

  let upstreamRes: Response;
  try {
    upstreamRes = await fetch(upstreamUrl, {
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; StudentGuideDesk/3.0)",
      },
    });
  } catch {
    return Response.json(
      { error: "Unable to reach document store right now." },
      { status: 502 }
    );
  }

  const upstreamCt = (upstreamRes.headers.get("content-type") || "").toLowerCase();

  if (!upstreamRes.ok || upstreamCt.includes("text/html")) {
    return Response.json(
      {
        error:
          "This document is protected or unavailable. Contribute a clean unlocked copy via the Contribute button.",
      },
      { status: upstreamRes.status === 403 ? 403 : 422 }
    );
  }

  const data = await upstreamRes.arrayBuffer();
  if (data.byteLength === 0) {
    return Response.json({ error: "Document returned empty bytes." }, { status: 422 });
  }

  // Guard against Google Sign-In / access HTML slips even without text/html header
  const headSlice = new TextDecoder("latin1").decode(data.slice(0, 256));
  if (/^\s*<!doctype\s+html/i.test(headSlice) || headSlice.includes("<html")) {
    return Response.json(
      {
        error:
          "This file requires access permissions and cannot be displayed cleanly.",
      },
      { status: 403 }
    );
  }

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
