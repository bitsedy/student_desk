import { useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import pdfWorkerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import {
  AlertCircle,
  Download,
  Monitor,
  UploadCloud,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { Course, ResourceItem } from "../../../shared/types";
import { useApp } from "../../context/AppContext";
import { pluralize } from "../../lib/format";
import { LogoLoader } from "../common/BrandMark";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const PAGE_BATCH = 10;

interface PdfPageCanvasProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  containerWidth: number;
  zoom: number;
}

function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  containerWidth,
  zoom,
}: PdfPageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    async function render() {
      const page = await pdfDoc.getPage(pageNumber);
      if (cancelled || !canvasRef.current) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const baseViewport = page.getViewport({ scale: 1 });
      const horizontalChrome = containerWidth < 640 ? 20 : 40;
      const availableWidth = Math.max(240, containerWidth - horizontalChrome);
      const fitScale = Math.max(0.35, availableWidth / baseViewport.width);
      const effectiveScale = fitScale * zoom;
      const viewport = page.getViewport({ scale: effectiveScale });

      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      canvas.style.width = `${Math.floor(viewport.width)}px`;
      canvas.style.height = `${Math.floor(viewport.height)}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      renderTask = page.render({
        canvasContext: ctx,
        viewport,
        canvas,
      });
      await renderTask.promise;
    }

    render().catch(() => {
      // Ignore canceled render tasks on zoom/unmount
    });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pdfDoc, pageNumber, containerWidth, zoom]);

  return (
    <div className="shrink-0 overflow-hidden rounded-xl border border-[var(--border)] bg-white shadow-xs">
      <canvas ref={canvasRef} className="block" />
    </div>
  );
}

export function InAppDocumentViewer({
  resource,
  course,
}: {
  resource: ResourceItem;
  course?: Course;
}) {
  const { openContributeModal } = useApp();
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const previewUrl = resource.previewUrl || "";
  const driveEmbedUrl = resource.driveFileId
    ? `https://drive.google.com/file/d/${resource.driveFileId}/preview`
    : "";
  const fallbackEmbedUrl = driveEmbedUrl || previewUrl;
  const canToggleEmbed = Boolean(driveEmbedUrl);

  const isImage =
    resource.mimeType?.startsWith("image/") ||
    /\.(png|jpe?g|webp)$/i.test(resource.fileName || previewUrl);
  const isText =
    resource.mimeType?.startsWith("text/") ||
    /\.(txt|md|csv)$/i.test(resource.fileName || previewUrl) ||
    previewUrl.includes("kind=text");

  const [renderMode, setRenderMode] = useState<"canvas" | "embed">("canvas");
  const [embedLoading, setEmbedLoading] = useState(true);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [textBody, setTextBody] = useState<string | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [renderedPages, setRenderedPages] = useState(PAGE_BATCH);
  const [zoom, setZoom] = useState(1);
  const [containerWidth, setContainerWidth] = useState(() =>
    typeof window !== "undefined" ? Math.min(window.innerWidth, 860) : 360
  );

  useEffect(() => {
    setRenderMode(previewUrl ? "canvas" : driveEmbedUrl ? "embed" : "canvas");
    setEmbedLoading(true);
  }, [resource.id, previewUrl, driveEmbedUrl]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const nextWidth = Math.round(el.clientWidth);
      if (nextWidth > 0) setContainerWidth(nextWidth);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pdfDoc]);

  useEffect(() => {
    setPdfDoc(null);
    setTextBody(null);
    setErrorMsg(null);
    setRenderedPages(PAGE_BATCH);
    setZoom(1);

    if (renderMode === "embed") {
      setLoading(false);
      setEmbedLoading(true);
      return;
    }

    if (!previewUrl) {
      if (driveEmbedUrl) {
        setRenderMode("embed");
        setLoading(false);
        return;
      }
      setLoading(false);
      setErrorMsg("No file is attached to this entry yet.");
      return;
    }

    if (isImage) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    const switchToEmbedOrError = (msg: string) => {
      if (controller.signal.aborted) return;
      if (fallbackEmbedUrl) {
        setRenderMode("embed");
        setEmbedLoading(true);
        setLoading(false);
        return;
      }
      setErrorMsg(msg);
      setLoading(false);
    };

    async function load() {
      try {
        const res = await fetch(previewUrl, { signal: controller.signal });
        if (!res.ok) {
          let detail = "This material could not be opened cleanly.";
          try {
            const j = (await res.json()) as { error?: string };
            if (j.error) detail = j.error;
          } catch {
            // Keep generic error
          }
          switchToEmbedOrError(detail);
          return;
        }

        if (isText) {
          const text = await res.text();
          if (!controller.signal.aborted) {
            setTextBody(text);
            setLoading(false);
          }
          return;
        }

        const buf = await res.arrayBuffer();
        const bytes = new Uint8Array(buf);
        const head = new TextDecoder("latin1").decode(bytes.slice(0, 8));
        if (!head.startsWith("%PDF-")) {
          switchToEmbedOrError(
            "This file format will open in compatibility view."
          );
          return;
        }

        const task = pdfjsLib.getDocument({ data: bytes });
        const doc = await task.promise;
        if (!controller.signal.aborted) {
          setPdfDoc(doc);
          setLoading(false);
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        const msg =
          err instanceof Error && /password/i.test(err.message)
            ? "This document is password-protected."
            : "Could not render this document inside the viewer.";
        switchToEmbedOrError(msg);
      }
    }

    void load();

    return () => {
      controller.abort();
    };
  }, [previewUrl, driveEmbedUrl, fallbackEmbedUrl, isImage, isText, renderMode]);

  if (renderMode === "embed" && fallbackEmbedUrl) {
    return (
      <div className="flex h-full min-h-[320px] min-w-0 flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs sm:px-4">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--muted)]">
            <Monitor className="h-3.5 w-3.5 text-[var(--accent)]" />
            Compat View (In-App)
          </span>
          {previewUrl && (
            <button
              type="button"
              onClick={() => setRenderMode("canvas")}
              className="pressable inline-flex min-h-[36px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)]"
            >
              Standard View
            </button>
          )}
        </div>

        <div className="relative min-h-0 flex-1 bg-white">
          {embedLoading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center bg-[var(--surface-2)]/95 p-6">
              <LogoLoader size="lg" label="Opening document inside AskOliver" />
            </div>
          )}
          <iframe
            src={fallbackEmbedUrl}
            title={resource.title}
            allow="autoplay"
            onLoad={() => setEmbedLoading(false)}
            className="h-full w-full border-0 bg-white"
          />
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex h-full min-h-[320px] items-center justify-center p-8">
        <LogoLoader size="lg" label="Loading study document" />
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="flex h-full min-h-[320px] flex-col items-center justify-center p-6 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--highlight-soft)] text-[var(--highlight)]">
          <AlertCircle className="h-6 w-6" />
        </span>
        <p className="mt-3 max-w-md text-sm font-bold text-[var(--text)]">
          {errorMsg}
        </p>
        <p className="mt-1 max-w-md text-xs text-[var(--muted)]">
          Everything stays inside AskOliver—never redirected out. If you have an
          unlocked copy, submit it below for admin review.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              openContributeModal({
                program: course?.programs?.[0] || "GEN",
                level: course?.level || "Level 100",
                semester: course?.semester || "First Semester",
                courseId: course?.id,
                courseCode: course?.code,
                courseTitle: course?.title,
                category: resource.category,
              })
            }
            className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
          >
            <UploadCloud className="h-4 w-4" />
            Contribute Unlocked Copy
          </button>

          {resource.downloadUrl && (
            <a
              href={resource.downloadUrl}
              download={resource.fileName || `${resource.title}.pdf`}
              className="pressable inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
            >
              <Download className="h-4 w-4" />
              Download File
            </a>
          )}
        </div>
      </div>
    );
  }

  if (isImage) {
    return (
      <div className="flex h-full items-center justify-center overflow-auto p-4">
        <img
          src={previewUrl}
          alt={resource.title}
          className="max-h-full max-w-full rounded-xl border border-[var(--border)] object-contain"
        />
      </div>
    );
  }

  if (isText && textBody !== null) {
    return (
      <div className="h-full overflow-y-auto p-4 sm:p-6">
        <pre className="mx-auto max-w-3xl whitespace-pre-wrap rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 font-sans text-sm leading-relaxed text-[var(--text)] [overflow-wrap:anywhere]">
          {textBody}
        </pre>
      </div>
    );
  }

  if (!pdfDoc) return null;

  const pageCount = pdfDoc.numPages;
  const shownCount = Math.min(pageCount, renderedPages);

  return (
    <div className="flex h-full min-w-0 flex-col">
      {/* Fit-Width, Zoom & Compat View Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs sm:px-4">
        <span className="tabular-nums font-semibold text-[var(--muted)]">
          {pluralize(pageCount, "page")}
        </span>
        <div className="flex items-center gap-1.5">
          {canToggleEmbed && (
            <button
              type="button"
              onClick={() => setRenderMode("embed")}
              className="pressable inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2.5 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)]"
              title="Switch to in-app compatibility viewer"
            >
              Compat View
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(2)))
            }
            className="pressable inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent)]"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="pressable tabular-nums inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)]"
            title="Reset to fit screen width"
          >
            {zoom === 1 ? "Fit" : `${Math.round(zoom * 100)}%`}
          </button>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.min(2.2, +(z + 0.2).toFixed(2)))
            }
            className="pressable inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent)]"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable In-App Canvas Pages */}
      <div ref={viewportRef} className="min-w-0 flex-1 overflow-auto p-2.5 sm:p-5">
        <div
          className={
            zoom > 1
              ? "inline-flex min-w-full flex-col items-center gap-4"
              : "mx-auto flex w-full flex-col items-center gap-4"
          }
        >
          {Array.from({ length: shownCount }, (_, i) => i + 1).map((num) => (
            <PdfPageCanvas
              key={`${resource.id}-${num}`}
              pdfDoc={pdfDoc}
              pageNumber={num}
              containerWidth={Math.min(containerWidth, 860)}
              zoom={zoom}
            />
          ))}

          {shownCount < pageCount && (
            <button
              type="button"
              onClick={() => setRenderedPages((n) => n + PAGE_BATCH)}
              className="pressable min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
            >
              Load More Pages ({pageCount - shownCount} remaining)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
