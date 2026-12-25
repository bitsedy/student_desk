import crypto from "node:crypto";
import path from "node:path";
import type { Config } from "@netlify/functions";
import {
  appendAuditLog,
  getClientIp,
  getFilesStore,
  secureAdminJson,
  unauthorizedResponse,
  verifyAdminRequest,
} from "./_lib/storage.ts";

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB raw file (~5.3 MB base64 JSON, under 6 MB limit)

const RESOURCE_EXTENSIONS = new Set([
  ".pdf",
  ".ppt",
  ".pptx",
  ".doc",
  ".docx",
  ".txt",
  ".md",
  ".csv",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
]);

const BRANDING_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".svg"]);

const EXT_TO_MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx":
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".doc": "application/msword",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".csv": "text/csv; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

interface ExtractedUpload {
  fileName: string;
  mimeType: string;
  purpose: string;
  buffer: ArrayBuffer;
}

async function extractUpload(req: Request): Promise<ExtractedUpload | Response> {
  const contentType = (req.headers.get("content-type") || "").toLowerCase();

  if (contentType.includes("application/json")) {
    let body: {
      fileName?: string;
      mimeType?: string;
      purpose?: string;
      dataBase64?: string;
    };
    try {
      body = (await req.json()) as typeof body;
    } catch {
      return secureAdminJson({ error: "Invalid JSON upload payload." }, { status: 400 });
    }

    if (!body.fileName || !body.dataBase64) {
      return Response.json(
        { error: "fileName and dataBase64 are required." },
        { status: 400 }
      );
    }

    const rawBytes = Buffer.from(body.dataBase64, "base64");
    const arrayBuffer = rawBytes.buffer.slice(
      rawBytes.byteOffset,
      rawBytes.byteOffset + rawBytes.byteLength
    );

    return {
      fileName: body.fileName,
      mimeType: body.mimeType || "",
      purpose: String(body.purpose || "resource"),
      buffer: arrayBuffer,
    };
  }

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json(
      { error: "Expected JSON base64 or multipart form-data with a file field." },
      { status: 400 }
    );
  }

  const file = form.get("file");
  const purpose = String(form.get("purpose") || "resource");

  if (!file || typeof file !== "object" || !("arrayBuffer" in file)) {
    return secureAdminJson({ error: "No file uploaded." }, { status: 400 });
  }

  const uploaded = file as File;
  return {
    fileName: uploaded.name || "upload.bin",
    mimeType: uploaded.type || "",
    purpose,
    buffer: await uploaded.arrayBuffer(),
  };
}

export default async (req: Request) => {
  const auth = await verifyAdminRequest(req);
  if (!auth.authorized) {
    return unauthorizedResponse(
      auth.csrfFailed ? "Cross-origin request blocked." : undefined,
      auth.csrfFailed ? 403 : 401
    );
  }

  const extracted = await extractUpload(req);
  if (extracted instanceof Response) {
    return extracted;
  }

  const byteLength = extracted.buffer.byteLength;
  if (byteLength <= 0) {
    return secureAdminJson({ error: "Uploaded file is empty." }, { status: 400 });
  }

  if (byteLength > MAX_BYTES) {
    return Response.json(
      {
        error:
          "File exceeds the 4 MB direct upload limit. Upload larger slide decks or archives to Google Drive and paste the link instead.",
      },
      { status: 413 }
    );
  }

  const ext = path.extname(extracted.fileName).toLowerCase();
  const isBranding =
    extracted.purpose === "branding_portrait" ||
    extracted.purpose === "branding_emblem";
  const allowedExts = isBranding ? BRANDING_EXTENSIONS : RESOURCE_EXTENSIONS;

  if (!allowedExts.has(ext)) {
    return Response.json(
      {
        error: isBranding
          ? "Allowed branding image formats: PNG, JPG, WEBP, SVG."
          : "Allowed study document formats: PDF, PPT, PPTX, DOC, DOCX, TXT, MD, CSV, PNG, JPG, WEBP.",
      },
      { status: 415 }
    );
  }

  const mimeType =
    extracted.mimeType || EXT_TO_MIME[ext] || "application/octet-stream";
  const blobKey = `${extracted.purpose}-${crypto.randomUUID()}${ext}`;

  await getFilesStore().set(blobKey, extracted.buffer, {
    metadata: {
      fileName: extracted.fileName || blobKey,
      mimeType,
      fileSize: byteLength,
      purpose: extracted.purpose,
    },
  });

  await appendAuditLog({
    action: "file_upload",
    status: "ok",
    ip: getClientIp(req),
    detail: `Uploaded ${extracted.fileName} (${Math.round(byteLength / 1024)} KB, ${extracted.purpose}).`,
  });

  return secureAdminJson({
    ok: true,
    blobKey,
    url: `/api/files/${blobKey}`,
    downloadUrl: `/api/files/${blobKey}?download=1`,
    fileName: extracted.fileName,
    mimeType,
    fileSize: byteLength,
  });
};

export const config: Config = {
  path: "/api/admin/upload",
  method: ["POST"],
};
