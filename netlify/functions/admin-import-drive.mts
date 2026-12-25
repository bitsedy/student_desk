import crypto from "node:crypto";
import type { Config } from "@netlify/functions";
import {
  buildInternalDocUrls,
  detectProxyDocKind,
  parseGoogleDriveUrl,
} from "../../shared/drive.ts";
import type { ResourceCategory, ResourceItem } from "../../shared/types.ts";
import {
  appendAuditLog,
  getClientIp,
  readCatalog,
  secureAdminJson,
  unauthorizedResponse,
  verifyAdminRequest,
  writeCatalog,
} from "./_lib/storage.ts";

interface DriveFileEntry {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
}

function inferCategory(name: string, mimeType: string, fallback: ResourceCategory): ResourceCategory {
  const lower = name.toLowerCase();
  if (lower.includes("quiz")) return "past_quiz";
  if (lower.includes("test") || lower.includes("ca ") || lower.includes("midterm")) return "past_test";
  if (lower.includes("exam") || lower.includes("past question") || lower.includes("pq")) return "past_exam";
  if (lower.includes("project") || lower.includes("capstone") || lower.includes("seminar")) return "project";
  if (
    mimeType.includes("presentation") ||
    lower.endsWith(".ppt") ||
    lower.endsWith(".pptx") ||
    lower.includes("slide")
  ) {
    return "ppt";
  }
  if (lower.includes("handout") || lower.includes("note") || lower.includes("syllabus")) return "handout";
  return fallback;
}

export default async (req: Request) => {
  const auth = await verifyAdminRequest(req);
  if (!auth.authorized) {
    return unauthorizedResponse(
      auth.csrfFailed ? "Cross-origin request blocked." : undefined,
      auth.csrfFailed ? 403 : 401
    );
  }

  const body = (await req.json()) as {
    folderUrl?: string;
    courseId?: string;
    defaultCategory?: ResourceCategory;
  };

  const folderUrl = (body.folderUrl || "").trim();
  const courseId = (body.courseId || "").trim();
  const fallbackCategory: ResourceCategory = body.defaultCategory || "handout";

  if (!folderUrl || !courseId) {
    return Response.json(
      { error: "Course and Google Drive folder link are required." },
      { status: 400 }
    );
  }

  const parsed = parseGoogleDriveUrl(folderUrl);
  if (parsed.type !== "folder" || !parsed.id) {
    return Response.json(
      {
        error:
          "Please paste a valid Google Drive folder URL (for example: https://drive.google.com/drive/folders/...).",
      },
      { status: 400 }
    );
  }

  const catalog = await readCatalog();
  const courseIdx = catalog.courses.findIndex((c) => c.id === courseId);
  if (courseIdx < 0) {
    return Response.json({ error: "Course not found." }, { status: 404 });
  }

  catalog.courses[courseIdx] = {
    ...catalog.courses[courseIdx],
    driveFolderUrl: parsed.openUrl,
    driveFolderId: parsed.id,
  };

  const apiKey = Netlify.env.get("GOOGLE_DRIVE_API_KEY")?.trim();
  if (!apiKey) {
    const updated = await writeCatalog(catalog);
    return Response.json({
      ok: true,
      mode: "folder_attached",
      importedCount: 0,
      catalog: updated,
      message:
        "Google Drive folder attached to this course. Students can browse it inside the app immediately. Add GOOGLE_DRIVE_API_KEY in Netlify env vars to also auto-index individual files.",
    });
  }

  const query = `'${parsed.id}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`;
  const endpoint = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
    query
  )}&fields=files(id,name,mimeType,size)&pageSize=100&key=${encodeURIComponent(
    apiKey
  )}`;

  const driveRes = await fetch(endpoint);
  if (!driveRes.ok) {
    const updated = await writeCatalog(catalog);
    return Response.json({
      ok: true,
      mode: "folder_attached",
      importedCount: 0,
      catalog: updated,
      message:
        "Attached the public Drive folder to the course, but the Google Drive API request failed. Verify the folder is shared with 'Anyone with the link' and GOOGLE_DRIVE_API_KEY is valid.",
    });
  }

  const payload = (await driveRes.json()) as { files?: DriveFileEntry[] };
  const files = payload.files || [];
  const existingIds = new Set(
    catalog.resources
      .filter((r) => r.courseId === courseId && r.driveFileId)
      .map((r) => r.driveFileId as string)
  );

  let importedCount = 0;
  for (const file of files) {
    if (existingIds.has(file.id)) continue;

    let openUrl = `https://drive.google.com/file/d/${file.id}/view`;
    if (file.mimeType === "application/vnd.google-apps.presentation") {
      openUrl = `https://docs.google.com/presentation/d/${file.id}/edit`;
    } else if (file.mimeType === "application/vnd.google-apps.document") {
      openUrl = `https://docs.google.com/document/d/${file.id}/edit`;
    }

    const docKind = detectProxyDocKind(file.name, file.mimeType);
    const { previewUrl, downloadUrl } = buildInternalDocUrls(
      file.id,
      docKind,
      file.name
    );

    const resource: ResourceItem = {
      id: `res-${crypto.randomUUID().slice(0, 8)}`,
      courseId,
      title: file.name.replace(/\.[^.]+$/, ""),
      category: inferCategory(file.name, file.mimeType, fallbackCategory),
      source: "google_drive",
      driveUrl: openUrl,
      driveFileId: file.id,
      previewUrl,
      downloadUrl,
      fileName: file.name,
      mimeType: file.mimeType,
      fileSize: file.size ? Number(file.size) : undefined,
      createdAt: new Date().toISOString(),
    };

    catalog.resources.unshift(resource);
    importedCount += 1;
  }

  const updated = await writeCatalog(catalog);
  await appendAuditLog({
    action: "drive_import",
    status: "ok",
    ip: getClientIp(req),
    detail: `Imported ${importedCount} file(s) from Drive folder ${parsed.id} into ${courseId}.`,
  });

  return secureAdminJson({
    ok: true,
    mode: "api_imported",
    importedCount,
    totalFolderFiles: files.length,
    catalog: updated,
    message: `Attached folder and indexed ${importedCount} new resource(s) from Google Drive.`,
  });
};

export const config: Config = {
  path: "/api/admin/import-drive",
  method: ["POST"],
};
