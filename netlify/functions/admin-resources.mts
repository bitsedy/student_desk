import crypto from "node:crypto";
import type { Config } from "@netlify/functions";
import { parseGoogleDriveUrl } from "../../shared/drive.ts";
import type { ResourceCategory, ResourceItem } from "../../shared/types.ts";
import {
  appendAuditLog,
  getClientIp,
  getFilesStore,
  readCatalog,
  secureAdminJson,
  unauthorizedResponse,
  verifyAdminRequest,
  writeCatalog,
} from "./_lib/storage.ts";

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
  const auth = await verifyAdminRequest(req);
  if (!auth.authorized) {
    return unauthorizedResponse(
      auth.csrfFailed ? "Cross-origin request blocked." : undefined,
      auth.csrfFailed ? 403 : 401
    );
  }

  const catalog = await readCatalog();

  if (req.method === "POST") {
    const body = (await req.json()) as Partial<ResourceItem> & {
      rawUrl?: string;
      answerRawUrl?: string;
    };

    const courseId = (body.courseId || "").trim();
    const title = (body.title || "").trim();
    const category: ResourceCategory = VALID_CATEGORIES.has(
      body.category as ResourceCategory
    )
      ? (body.category as ResourceCategory)
      : "handout";

    if (!courseId || !title) {
      return Response.json(
        { error: "Course and resource title are required." },
        { status: 400 }
      );
    }

    if (!catalog.courses.some((c) => c.id === courseId)) {
      return Response.json(
        { error: "Selected course does not exist." },
        { status: 404 }
      );
    }

    const linkInput = (body.driveUrl || body.rawUrl || body.previewUrl || "").trim();
    const parsedDrive = linkInput
      ? parseGoogleDriveUrl(linkInput, body.fileName || title)
      : null;

    let source = body.source || "external_link";
    let driveUrl = body.driveUrl?.trim() || undefined;
    let driveFileId = body.driveFileId?.trim() || undefined;
    let previewUrl = body.previewUrl?.trim() || undefined;
    let downloadUrl = body.downloadUrl?.trim() || undefined;

    if (body.blobKey) {
      source = "blob_upload";
      previewUrl = `/api/files/${body.blobKey}`;
      downloadUrl = `/api/files/${body.blobKey}?download=1`;
    } else if (parsedDrive && parsedDrive.type === "file") {
      source = "google_drive";
      driveUrl = parsedDrive.openUrl;
      driveFileId = parsedDrive.id;
      previewUrl = parsedDrive.previewUrl;
      downloadUrl = parsedDrive.downloadUrl;
    } else if (parsedDrive && parsedDrive.type === "folder") {
      source = "google_drive";
      driveUrl = parsedDrive.openUrl;
      driveFileId = parsedDrive.id;
      previewUrl = parsedDrive.previewUrl;
      downloadUrl = parsedDrive.openUrl;
    } else if (linkInput) {
      previewUrl = linkInput;
      downloadUrl = body.downloadUrl?.trim() || linkInput;
    }

    const answerBlobKey = body.answerBlobKey?.trim() || undefined;
    const answerFileName = body.answerFileName?.trim() || undefined;
    const answerMimeType = body.answerMimeType?.trim() || undefined;
    const answerText = body.answerText?.trim() || undefined;
    const answerLinkInput = (body.answerRawUrl || "").trim();
    const parsedAnswerDrive = answerLinkInput
      ? parseGoogleDriveUrl(answerLinkInput, answerFileName || `${title} Answers`)
      : null;

    let answerDriveFileId = body.answerDriveFileId?.trim() || undefined;
    let answerPreviewUrl = body.answerPreviewUrl?.trim() || undefined;
    let answerDownloadUrl = body.answerDownloadUrl?.trim() || undefined;

    if (answerBlobKey) {
      answerPreviewUrl = `/api/files/${answerBlobKey}`;
      answerDownloadUrl = `/api/files/${answerBlobKey}?download=1`;
    } else if (parsedAnswerDrive && parsedAnswerDrive.type === "file") {
      answerDriveFileId = parsedAnswerDrive.id;
      answerPreviewUrl = parsedAnswerDrive.previewUrl;
      answerDownloadUrl = parsedAnswerDrive.downloadUrl;
    } else if (parsedAnswerDrive && parsedAnswerDrive.type === "folder") {
      answerDriveFileId = parsedAnswerDrive.id;
      answerPreviewUrl = parsedAnswerDrive.previewUrl || parsedAnswerDrive.openUrl;
      answerDownloadUrl = parsedAnswerDrive.openUrl;
    } else if (answerLinkInput) {
      answerPreviewUrl = answerLinkInput;
      answerDownloadUrl = answerDownloadUrl || answerLinkInput;
    }

    const existingIdx = body.id
      ? catalog.resources.findIndex((r) => r.id === body.id)
      : -1;

    const courseObj = catalog.courses.find((c) => c.id === courseId);
    const yearOrTerm = (body.yearOrTerm || "").trim() || undefined;
    const yearMatch = (yearOrTerm || "").match(/\b(20\d{2})\b/);

    const item: ResourceItem = {
      id:
        existingIdx >= 0
          ? catalog.resources[existingIdx].id
          : `res-${crypto.randomUUID().slice(0, 8)}`,
      courseId,
      title,
      category,
      yearOrTerm,
      year: (body.year || "").trim() || (yearMatch ? yearMatch[1] : undefined),
      semester:
        body.semester ||
        (courseObj?.semester === "Second Semester"
          ? "Second Semester"
          : "First Semester"),
      level: (body.level || "").trim() || courseObj?.level,
      description: (body.description || "").trim() || undefined,
      source,
      driveUrl,
      driveFileId,
      previewUrl,
      downloadUrl,
      blobKey: body.blobKey?.trim() || undefined,
      fileName: body.fileName?.trim() || undefined,
      mimeType: body.mimeType?.trim() || undefined,
      fileSize: typeof body.fileSize === "number" ? body.fileSize : undefined,
      answerPreviewUrl,
      answerDownloadUrl,
      answerFileName,
      answerMimeType,
      answerBlobKey,
      answerDriveFileId,
      answerText,
      createdAt:
        existingIdx >= 0
          ? catalog.resources[existingIdx].createdAt
          : new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      catalog.resources[existingIdx] = item;
    } else {
      catalog.resources.unshift(item);
    }

    const updated = await writeCatalog(catalog);
    await appendAuditLog({
      action: "resource_save",
      status: "ok",
      ip: getClientIp(req),
      detail: `Saved ${category} "${title}" in ${courseId}.`,
    });
    return secureAdminJson({ resource: item, catalog: updated });
  }

  if (req.method === "DELETE") {
    const url = new URL(req.url);
    const id = url.searchParams.get("id")?.trim();
    if (!id) {
      return Response.json({ error: "Resource id is required." }, { status: 400 });
    }

    const target = catalog.resources.find((r) => r.id === id);
    if (target?.blobKey) {
      try {
        await getFilesStore().delete(target.blobKey);
      } catch {
        // Ignore missing blob
      }
    }
    if (target?.answerBlobKey) {
      try {
        await getFilesStore().delete(target.answerBlobKey);
      } catch {
        // Ignore missing blob
      }
    }

    catalog.resources = catalog.resources.filter((r) => r.id !== id);
    const updated = await writeCatalog(catalog);
    await appendAuditLog({
      action: "resource_delete",
      status: "ok",
      ip: getClientIp(req),
      detail: `Deleted resource ${id}${target?.title ? ` ("${target.title}")` : ""}.`,
    });
    return secureAdminJson({ ok: true, catalog: updated });
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config: Config = {
  path: "/api/admin/resources",
  method: ["POST", "DELETE"],
};
