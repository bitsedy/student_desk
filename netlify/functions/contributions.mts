import crypto from "node:crypto";
import path from "node:path";
import type { Config } from "@netlify/functions";
import { parseGoogleDriveUrl } from "../../shared/drive.ts";
import type {
  ContributionSubmission,
  ResourceCategory,
  ResourceSource,
} from "../../shared/types.ts";
import {
  getFilesStore,
  readContributions,
  writeContributions,
} from "./_lib/storage.ts";

const MAX_BYTES = 4 * 1024 * 1024; // 4 MB limit

const ALLOWED_EXTENSIONS = new Set([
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
};

const VALID_CATEGORIES = new Set<ResourceCategory>([
  "past_quiz",
  "past_test",
  "past_exam",
  "handout",
  "ppt",
  "project",
  "watch_out",
  "other",
]);

export default async (req: Request) => {
  let body: {
    program?: string;
    level?: string;
    semester?: string;
    courseId?: string;
    courseCode?: string;
    courseTitle?: string;
    title?: string;
    category?: ResourceCategory;
    yearOrTerm?: string;
    description?: string;
    rawUrl?: string;
    contributorName?: string;
    contributorNote?: string;
    file?: {
      fileName?: string;
      mimeType?: string;
      dataBase64?: string;
    };
  };

  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const courseCode = (body.courseCode || "").trim().toUpperCase();
  const courseTitle = (body.courseTitle || "").trim();
  const title = (body.title || "").trim();
  const program = (body.program || "GEN").trim();
  const level = (body.level || "Level 100").trim();
  const semester = (body.semester || "First Semester").trim();
  const category: ResourceCategory = VALID_CATEGORIES.has(
    body.category as ResourceCategory
  )
    ? (body.category as ResourceCategory)
    : "past_quiz";

  if (!title || (!courseCode && !courseTitle && !body.courseId)) {
    return Response.json(
      { error: "Course details and material title are required." },
      { status: 400 }
    );
  }

  let source: ResourceSource = "external_link";
  let driveUrl: string | undefined;
  let driveFileId: string | undefined;
  let previewUrl: string | undefined;
  let downloadUrl: string | undefined;
  let blobKey: string | undefined;
  let fileName: string | undefined;
  let mimeType: string | undefined;
  let fileSize: number | undefined;

  if (body.file?.dataBase64 && body.file?.fileName) {
    const rawBytes = Buffer.from(body.file.dataBase64, "base64");
    if (rawBytes.byteLength <= 0) {
      return Response.json({ error: "Uploaded file is empty." }, { status: 400 });
    }
    if (rawBytes.byteLength > MAX_BYTES) {
      return Response.json(
        {
          error:
            "File exceeds 4 MB limit. Upload large files to Google Drive and submit the share link instead.",
        },
        { status: 413 }
      );
    }

    const ext = path.extname(body.file.fileName).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      return Response.json(
        {
          error:
            "Allowed formats: PDF, PPT, PPTX, DOC, DOCX, TXT, MD, CSV, PNG, JPG, WEBP.",
        },
        { status: 415 }
      );
    }

    mimeType =
      body.file.mimeType || EXT_TO_MIME[ext] || "application/octet-stream";
    blobKey = `contrib-${crypto.randomUUID()}${ext}`;
    fileName = body.file.fileName;
    fileSize = rawBytes.byteLength;
    source = "blob_upload";
    previewUrl = `/api/files/${blobKey}`;
    downloadUrl = `/api/files/${blobKey}?download=1`;

    const arrayBuffer = rawBytes.buffer.slice(
      rawBytes.byteOffset,
      rawBytes.byteOffset + rawBytes.byteLength
    );

    await getFilesStore().set(blobKey, arrayBuffer, {
      metadata: {
        fileName,
        mimeType,
        fileSize,
        purpose: "contribution_pending",
      },
    });
  } else {
    const rawUrl = (body.rawUrl || "").trim();
    if (!rawUrl) {
      return Response.json(
        { error: "Please attach a file or paste a Google Drive / document link." },
        { status: 400 }
      );
    }
    const parsed = parseGoogleDriveUrl(rawUrl, title);
    if (parsed.type === "file" || parsed.type === "folder") {
      source = "google_drive";
      driveUrl = parsed.openUrl;
      driveFileId = parsed.id;
      previewUrl = parsed.previewUrl;
      downloadUrl = parsed.downloadUrl || parsed.openUrl;
    } else {
      source = "external_link";
      previewUrl = rawUrl;
      downloadUrl = rawUrl;
    }
  }

  const submission: ContributionSubmission = {
    id: `sub-${crypto.randomUUID().slice(0, 10)}`,
    status: "pending",
    program,
    level,
    semester,
    courseId: body.courseId?.trim() || undefined,
    courseCode: courseCode || "UMaT",
    courseTitle: courseTitle || title,
    title,
    category,
    yearOrTerm: (body.yearOrTerm || "").trim() || undefined,
    description: (body.description || "").trim() || undefined,
    source,
    rawUrl: body.rawUrl?.trim() || undefined,
    driveUrl,
    driveFileId,
    previewUrl,
    downloadUrl,
    blobKey,
    fileName,
    mimeType,
    fileSize,
    contributorName: (body.contributorName || "").trim() || undefined,
    contributorNote: (body.contributorNote || "").trim() || undefined,
    createdAt: new Date().toISOString(),
  };

  const existing = await readContributions();
  await writeContributions([submission, ...existing]);

  return Response.json(
    {
      ok: true,
      id: submission.id,
      message:
        "Submitted for admin review. It will appear on the site once approved by an admin.",
    },
    { status: 201 }
  );
};

export const config: Config = {
  path: "/api/contributions",
  method: ["POST"],
};
