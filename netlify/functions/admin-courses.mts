import crypto from "node:crypto";
import type { Config } from "@netlify/functions";
import { parseGoogleDriveUrl } from "../../shared/drive.ts";
import type { Course } from "../../shared/types.ts";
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
    const body = (await req.json()) as Partial<Course>;
    const code = (body.code || "").trim().toUpperCase();
    const title = (body.title || "").trim();

    if (!code || !title) {
      return Response.json(
        { error: "Course code and title are required." },
        { status: 400 }
      );
    }

    const rawFolder = (body.driveFolderUrl || "").trim();
    const parsedFolder = rawFolder ? parseGoogleDriveUrl(rawFolder) : null;
    const driveFolderUrl = parsedFolder?.openUrl || "";
    const driveFolderId =
      parsedFolder?.type === "folder" ? parsedFolder.id : undefined;

    const existingIdx = body.id
      ? catalog.courses.findIndex((c) => c.id === body.id)
      : -1;

    const course: Course = {
      id:
        existingIdx >= 0
          ? catalog.courses[existingIdx].id
          : `course-${code.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${crypto
              .randomBytes(2)
              .toString("hex")}`,
      code,
      title,
      department: (body.department || "General").trim(),
      campus: body.campus || "essikado",
      programs: Array.isArray(body.programs) && body.programs.length > 0 ? body.programs : undefined,
      level: (body.level || "Level 100").trim(),
      semester: (body.semester || "First Semester").trim() || undefined,
      description: (body.description || "").trim() || undefined,
      driveFolderUrl: driveFolderUrl || undefined,
      driveFolderId,
      createdAt:
        existingIdx >= 0
          ? catalog.courses[existingIdx].createdAt
          : new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      catalog.courses[existingIdx] = course;
    } else {
      catalog.courses.unshift(course);
    }

    const updated = await writeCatalog(catalog);
    await appendAuditLog({
      action: "course_save",
      status: "ok",
      ip: getClientIp(req),
      detail: `Saved course ${course.code} — ${course.title}.`,
    });
    return secureAdminJson({ course, catalog: updated }, { status: 200 });
  }

  if (req.method === "DELETE") {
    const url = new URL(req.url);
    const id = url.searchParams.get("id")?.trim();
    if (!id) {
      return Response.json({ error: "Course id is required." }, { status: 400 });
    }

    const removedResources = catalog.resources.filter((r) => r.courseId === id);
    const filesStore = getFilesStore();
    for (const res of removedResources) {
      if (res.blobKey) {
        try {
          await filesStore.delete(res.blobKey);
        } catch {
          // Ignore missing blobs
        }
      }
    }

    catalog.courses = catalog.courses.filter((c) => c.id !== id);
    catalog.resources = catalog.resources.filter((r) => r.courseId !== id);
    const updated = await writeCatalog(catalog);
    await appendAuditLog({
      action: "course_delete",
      status: "ok",
      ip: getClientIp(req),
      detail: `Deleted course ${id} and ${removedResources.length} resource(s).`,
    });
    return secureAdminJson({ ok: true, catalog: updated });
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config: Config = {
  path: "/api/admin/courses",
  method: ["POST", "DELETE"],
};
