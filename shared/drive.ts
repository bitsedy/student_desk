export type ProxyDocKind = "pdf" | "doc" | "slides" | "sheet" | "text" | "image";

export interface ParsedDriveLink {
  type: "file" | "folder" | "unknown";
  id?: string;
  kind?: "drive_file" | "google_slides" | "google_doc" | "google_sheet" | "drive_folder";
  docKind?: ProxyDocKind;
  previewUrl?: string;
  downloadUrl?: string;
  openUrl: string;
}

export function detectProxyDocKind(
  fileName?: string,
  mimeType?: string,
  driveKind?: ParsedDriveLink["kind"]
): ProxyDocKind {
  if (driveKind === "google_doc") return "doc";
  if (driveKind === "google_slides") return "slides";
  if (driveKind === "google_sheet") return "sheet";

  const fn = (fileName || "").toLowerCase();
  const mt = (mimeType || "").toLowerCase();

  if (mt.includes("presentation") || /\.(pptx?|odp)$/.test(fn)) return "slides";
  if (mt.includes("spreadsheet") || /\.(xlsx?|csv)$/.test(fn)) return "sheet";
  if (
    mt.includes("wordprocessing") ||
    mt.includes("msword") ||
    mt.includes("google-apps.document") ||
    /\.(docx?|rtf)$/.test(fn)
  ) {
    return "doc";
  }
  if (mt.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/.test(fn)) return "image";
  if (mt.startsWith("text/") || /\.(txt|md)$/.test(fn)) return "text";
  return "pdf";
}

export function buildInternalDocUrls(
  driveFileId: string,
  kind: ProxyDocKind = "pdf",
  fileName?: string
): { previewUrl: string; downloadUrl: string } {
  const nameParam = fileName ? `&name=${encodeURIComponent(fileName)}` : "";
  const previewUrl = `/api/doc/${driveFileId}?kind=${kind}${nameParam}`;
  const downloadUrl = `/api/doc/${driveFileId}?kind=${kind}${nameParam}&download=1`;
  return { previewUrl, downloadUrl };
}

export function parseGoogleDriveUrl(
  rawUrl: string,
  fileNameHint?: string
): ParsedDriveLink {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { type: "unknown", openUrl: "" };
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname;

    if (host.includes("drive.google.com")) {
      const folderMatch = path.match(/\/folders\/([a-zA-Z0-9_-]+)/);
      if (folderMatch) {
        const id = folderMatch[1];
        return {
          type: "folder",
          kind: "drive_folder",
          id,
          openUrl: `https://drive.google.com/drive/folders/${id}`,
        };
      }

      const fileMatch = path.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      if (fileMatch) {
        const id = fileMatch[1];
        const docKind = detectProxyDocKind(fileNameHint, undefined, "drive_file");
        const urls = buildInternalDocUrls(id, docKind, fileNameHint);
        return {
          type: "file",
          kind: "drive_file",
          docKind,
          id,
          previewUrl: urls.previewUrl,
          downloadUrl: urls.downloadUrl,
          openUrl: `https://drive.google.com/file/d/${id}/view`,
        };
      }

      const idParam = parsed.searchParams.get("id");
      if (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam)) {
        const docKind = detectProxyDocKind(fileNameHint, undefined, "drive_file");
        const urls = buildInternalDocUrls(idParam, docKind, fileNameHint);
        return {
          type: "file",
          kind: "drive_file",
          docKind,
          id: idParam,
          previewUrl: urls.previewUrl,
          downloadUrl: urls.downloadUrl,
          openUrl: `https://drive.google.com/file/d/${idParam}/view`,
        };
      }
    }

    if (host.includes("docs.google.com")) {
      const presMatch = path.match(/\/presentation\/d\/([a-zA-Z0-9_-]+)/);
      if (presMatch) {
        const id = presMatch[1];
        const urls = buildInternalDocUrls(id, "slides", fileNameHint);
        return {
          type: "file",
          kind: "google_slides",
          docKind: "slides",
          id,
          previewUrl: urls.previewUrl,
          downloadUrl: urls.downloadUrl,
          openUrl: `https://docs.google.com/presentation/d/${id}/edit`,
        };
      }

      const docMatch = path.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
      if (docMatch) {
        const id = docMatch[1];
        const urls = buildInternalDocUrls(id, "doc", fileNameHint);
        return {
          type: "file",
          kind: "google_doc",
          docKind: "doc",
          id,
          previewUrl: urls.previewUrl,
          downloadUrl: urls.downloadUrl,
          openUrl: `https://docs.google.com/document/d/${id}/edit`,
        };
      }

      const sheetMatch = path.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
      if (sheetMatch) {
        const id = sheetMatch[1];
        const urls = buildInternalDocUrls(id, "sheet", fileNameHint);
        return {
          type: "file",
          kind: "google_sheet",
          docKind: "sheet",
          id,
          previewUrl: urls.previewUrl,
          downloadUrl: urls.downloadUrl,
          openUrl: `https://docs.google.com/spreadsheets/d/${id}/edit`,
        };
      }
    }
  } catch {
    return { type: "unknown", openUrl: trimmed };
  }

  return { type: "unknown", openUrl: trimmed };
}
