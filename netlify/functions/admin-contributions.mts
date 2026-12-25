import crypto from "node:crypto";
import type { Config } from "@netlify/functions";
import type {
  Course,
  ResourceCategory,
  ResourceItem,
} from "../../shared/types.ts";
import { PROGRAM_BY_CODE } from "../../shared/umatPrograms.ts";
import {
  appendAuditLog,
  getClientIp,
  getFilesStore,
  readCatalog,
  readContributions,
  secureAdminJson,
  unauthorizedResponse,
  verifyAdminRequest,
  writeCatalog,
  writeContributions,
} from "./_lib/storage.ts";

export default async (req: Request) => {
  const auth = await verifyAdminRequest(req);
  if (!auth.authorized) {
    return unauthorizedResponse(
      auth.csrfFailed ? "Cross-origin request blocked." : undefined,
      auth.csrfFailed ? 403 : 401
    );
  }

  if (req.method === "GET") {
    const contributions = await readContributions();
    return secureAdminJson({ contributions });
  }

  if (req.method === "POST") {
    const body = (await req.json()) as {
      id?: string;
      action?: "approve" | "reject";
      overrides?: {
        courseId?: string;
        courseCode?: string;
        courseTitle?: string;
        program?: string;
        level?: string;
        semester?: string;
        title?: string;
        category?: ResourceCategory;
        yearOrTerm?: string;
      };
    };

    const id = (body.id || "").trim();
    const action = body.action;
    if (!id || (action !== "approve" && action !== "reject")) {
      return Response.json(
        { error: "Submission id and valid action ('approve' | 'reject') required." },
        { status: 400 }
      );
    }

    const contributions = await readContributions();
    const idx = contributions.findIndex((c) => c.id === id);
    if (idx < 0) {
      return Response.json({ error: "Submission not found." }, { status: 404 });
    }

    const sub = contributions[idx];

    if (action === "reject") {
      if (sub.blobKey) {
        try {
          await getFilesStore().delete(sub.blobKey);
        } catch {
          // Ignore missing blob
        }
      }
      const remaining = contributions.filter((c) => c.id !== id);
      await writeContributions(remaining);
      await appendAuditLog({
        action: "contribution_reject",
        status: "ok",
        ip: getClientIp(req),
        detail: `Rejected submission ${id} (${sub.title}).`,
      });
      return secureAdminJson({ ok: true, contributions: remaining });
    }

    // Approve & publish into catalog
    const catalog = await readCatalog();
    const ov = body.overrides || {};
    const finalCourseCode = (ov.courseCode ?? sub.courseCode).trim().toUpperCase();
    const finalCourseTitle = (ov.courseTitle ?? sub.courseTitle).trim();
    const finalProgram = (ov.program ?? sub.program).trim() || "GEN";
    const finalLevel = (ov.level ?? sub.level).trim() || "Level 100";
    const finalSemester =
      (ov.semester ?? sub.semester).trim() || "First Semester";
    const finalTitle = (ov.title ?? sub.title).trim();
    const finalCategory = ov.category ?? sub.category;
    const finalYearOrTerm = (ov.yearOrTerm ?? sub.yearOrTerm ?? "").trim();

    let targetCourse: Course | undefined;
    const desiredCourseId = ov.courseId ?? sub.courseId;
    if (desiredCourseId) {
      targetCourse = catalog.courses.find((c) => c.id === desiredCourseId);
    }
    if (!targetCourse && finalCourseCode) {
      targetCourse = catalog.courses.find(
        (c) =>
          c.code.toUpperCase() === finalCourseCode && c.level === finalLevel
      );
    }

    if (!targetCourse) {
      const deptInfo = PROGRAM_BY_CODE[finalProgram] || PROGRAM_BY_CODE.GEN;
      targetCourse = {
        id: `course-${finalCourseCode
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")}-${crypto.randomBytes(2).toString("hex")}`,
        code: finalCourseCode || "UMaT",
        title: finalCourseTitle || finalTitle,
        department: deptInfo?.name || "General & University Core",
        campus: "essikado",
        programs: [finalProgram],
        level: finalLevel,
        semester: finalSemester,
        description: `UMaT ${finalLevel} (${finalSemester}) course materials & past questions.`,
        createdAt: new Date().toISOString(),
      };
      catalog.courses.unshift(targetCourse);
    } else if (finalProgram && !targetCourse.programs?.includes(finalProgram)) {
      targetCourse.programs = [...(targetCourse.programs || []), finalProgram];
    }

    const yearMatch = finalYearOrTerm.match(/\b(20\d{2})\b/);
    const resource: ResourceItem = {
      id: `res-${crypto.randomUUID().slice(0, 8)}`,
      courseId: targetCourse.id,
      title: finalTitle,
      category: finalCategory,
      yearOrTerm: finalYearOrTerm || finalSemester,
      year: yearMatch ? yearMatch[1] : undefined,
      semester:
        finalSemester === "Second Semester"
          ? "Second Semester"
          : "First Semester",
      level: finalLevel,
      description: sub.description || sub.contributorNote,
      source: sub.source,
      driveUrl: sub.driveUrl,
      driveFileId: sub.driveFileId,
      previewUrl: sub.previewUrl,
      downloadUrl: sub.downloadUrl,
      blobKey: sub.blobKey,
      fileName: sub.fileName,
      mimeType: sub.mimeType,
      fileSize: sub.fileSize,
      contributedBy: sub.contributorName,
      createdAt: new Date().toISOString(),
    };

    catalog.resources.unshift(resource);
    const updatedCatalog = await writeCatalog(catalog);

    contributions[idx] = {
      ...sub,
      status: "approved",
      reviewedAt: new Date().toISOString(),
    };
    await writeContributions(contributions);
    await appendAuditLog({
      action: "contribution_approve",
      status: "ok",
      ip: getClientIp(req),
      detail: `Approved submission ${id} ("${finalTitle}") into ${targetCourse.code}.`,
    });

    return secureAdminJson({
      ok: true,
      catalog: updatedCatalog,
      contributions,
    });
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config: Config = {
  path: "/api/admin/contributions",
  method: ["GET", "POST"],
};
