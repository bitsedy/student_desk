export interface ParsedDriveLink {
  type: "file" | "folder" | "unknown";
  id?: string;
  kind?: "drive_file" | "google_slides" | "google_doc" | "google_sheet" | "drive_folder";
  previewUrl?: string;
  downloadUrl?: string;
  openUrl: string;
}

export function parseGoogleDriveUrl(rawUrl: string): ParsedDriveLink {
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
          previewUrl: `https://drive.google.com/embeddedfolderview?id=${id}#list`,
          openUrl: `https://drive.google.com/drive/folders/${id}`,
        };
      }

      const fileMatch = path.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      if (fileMatch) {
        const id = fileMatch[1];
        return {
          type: "file",
          kind: "drive_file",
          id,
          previewUrl: `https://drive.google.com/file/d/${id}/preview`,
          downloadUrl: `https://drive.google.com/uc?export=download&id=${id}`,
          openUrl: `https://drive.google.com/file/d/${id}/view`,
        };
      }

      const idParam = parsed.searchParams.get("id");
      if (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam)) {
        return {
          type: "file",
          kind: "drive_file",
          id: idParam,
          previewUrl: `https://drive.google.com/file/d/${idParam}/preview`,
          downloadUrl: `https://drive.google.com/uc?export=download&id=${idParam}`,
          openUrl: `https://drive.google.com/file/d/${idParam}/view`,
        };
      }
    }

    if (host.includes("docs.google.com")) {
      const presMatch = path.match(/\/presentation\/d\/([a-zA-Z0-9_-]+)/);
      if (presMatch) {
        const id = presMatch[1];
        return {
          type: "file",
          kind: "google_slides",
          id,
          previewUrl: `https://docs.google.com/presentation/d/${id}/preview`,
          downloadUrl: `https://docs.google.com/presentation/d/${id}/export/pptx`,
          openUrl: `https://docs.google.com/presentation/d/${id}/edit`,
        };
      }

      const docMatch = path.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
      if (docMatch) {
        const id = docMatch[1];
        return {
          type: "file",
          kind: "google_doc",
          id,
          previewUrl: `https://docs.google.com/document/d/${id}/preview`,
          downloadUrl: `https://docs.google.com/document/d/${id}/export?format=pdf`,
          openUrl: `https://docs.google.com/document/d/${id}/edit`,
        };
      }

      const sheetMatch = path.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
      if (sheetMatch) {
        const id = sheetMatch[1];
        return {
          type: "file",
          kind: "google_sheet",
          id,
          previewUrl: `https://docs.google.com/spreadsheets/d/${id}/preview`,
          downloadUrl: `https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`,
          openUrl: `https://docs.google.com/spreadsheets/d/${id}/edit`,
        };
      }
    }
  } catch {
    return { type: "unknown", openUrl: trimmed };
  }

  return { type: "unknown", openUrl: trimmed };
}
