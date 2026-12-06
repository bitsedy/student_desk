import { useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { AlertCircle, UploadCloud, ZoomIn, ZoomOut } from "lucide-react";
import type { Course, ResourceItem } from "../../../shared/types";
import { useApp } from "../../context/AppContext";
import { LogoLoader } from "../common/BrandMark";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const PAGE_BATCH = 10;

interface PdfPageCanvasProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  scale: number;
}

function PdfPageCanvas({ pdfDoc, pageNumber, scale }: PdfPageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    async function render() {
      const page = await pdfDoc.getPage(pageNumber);
      if (cancelled || !canvasRef.current) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale });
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
  }, [pdfDoc, pageNumber, scale]);

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-white shadow-xs">
      <canvas ref={canvasRef} className="block max-w-full" />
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
  const previewUrl = resource.previewUrl || "";
  const isImage =
    resource.mimeType?.startsWith("image/") ||
    /\.(png|jpe?g|webp)$/i.test(resource.fileName || previewUrl);
  const isText =
    resource.mimeType?.startsWith("text/") ||
    /\.(txt|md|csv)$/i.test(resource.fileName || previewUrl) ||
    previewUrl.includes("kind=text");

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [textBody, setTextBody] = useState<string | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [renderedPages, setRenderedPages] = useState(PAGE_BATCH);
  const [scale, setScale] = useState(() =>
    window.innerWidth < 640 ? 0.95 : 1.2
  );

  useEffect(() => {
    setPdfDoc(null);
    setTextBody(null);
    setErrorMsg(null);
    setRenderedPages(PAGE_BATCH);

    if (!previewUrl) {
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
          if (!controller.signal.aborted) {
            setErrorMsg(detail);
            setLoading(false);
          }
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
        const task = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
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
        setErrorMsg(msg);
        setLoading(false);
      }
    }

    void load();

    return () => {
      controller.abort();
    };
  }, [previewUrl, isImage, isText]);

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
          Everything stays inside Student Guide Desk—never redirected out. If you have an unlocked copy, submit it below for admin review.
        </p>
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
          className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-semibold text-[var(--accent-fg)]"
        >
          <UploadCloud className="h-4 w-4" />
          Contribute Unlocked Copy
        </button>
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
        <pre className="mx-auto max-w-3xl whitespace-pre-wrap rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 font-sans text-sm leading-relaxed text-[var(--text)]">
          {textBody}
        </pre>
      </div>
    );
  }

  if (!pdfDoc) return null;

  const pageCount = pdfDoc.numPages;
  const shownCount = Math.min(pageCount, renderedPages);

  return (
    <div className="flex h-full flex-col">
      {/* Clean Zoom & Page Toolbar */}
      <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs">
        <span className="font-semibold text-[var(--muted)]">
          {pageCount} page{pageCount === 1 ? "" : "s"}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.6, +(s - 0.15).toFixed(2)))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setScale(1.1)}
            className="min-h-[32px] rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 text-[11px] font-semibold text-[var(--text)]"
          >
            {Math.round(scale * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.4, +(s + 0.15).toFixed(2)))}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable In-App Canvas Pages */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-5">
        <div className="mx-auto flex max-w-full flex-col items-center gap-4">
          {Array.from({ length: shownCount }, (_, i) => i + 1).map((num) => (
            <PdfPageCanvas
              key={`${resource.id}-${num}`}
              pdfDoc={pdfDoc}
              pageNumber={num}
              scale={scale}
            />
          ))}

          {shownCount < pageCount && (
            <button
              type="button"
              onClick={() => setRenderedPages((n) => n + PAGE_BATCH)}
              className="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
            >
              Load More Pages ({pageCount - shownCount} remaining)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
