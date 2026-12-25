import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { getFilesStore } from "./_lib/storage.ts";

const ANSWERS_STORE_NAME = "sgd-answers";
const MAX_DOC_BYTES = 12 * 1024 * 1024;
const GEMINI_MODEL = "gemini-2.5-flash";

interface StoredAnswerRecord {
  resourceId: string;
  answers: string;
  generatedAt: string;
  model: string;
}

function getApiKey(): string {
  return (
    Netlify.env.get("GEMINI_API_KEY") ||
    Netlify.env.get("GOOGLE_API_KEY") ||
    ""
  ).trim();
}

function safeKey(resourceId: string): string {
  const cleaned = resourceId.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 96);
  return `ans-${cleaned}.json`;
}

function getAnswersStore() {
  return getStore(ANSWERS_STORE_NAME);
}

function resolveUpstreamUrl(driveId: string, kind: string): string {
  switch (kind) {
    case "doc":
      return `https://docs.google.com/document/d/${driveId}/export?format=pdf`;
    case "slides":
      return `https://docs.google.com/presentation/d/${driveId}/export/pdf`;
    case "sheet":
      return `https://docs.google.com/spreadsheets/d/${driveId}/export?format=pdf`;
    default:
      return `https://drive.usercontent.google.com/download?id=${driveId}&export=download&confirm=t`;
  }
}

async function fetchDriveBytes(
  driveId: string,
  kind: string
): Promise<{ data: ArrayBuffer; mimeType: string } | null> {
  const urls = [resolveUpstreamUrl(driveId, kind)];
  if (kind === "doc") {
    urls.push(
      `https://drive.usercontent.google.com/download?id=${driveId}&export=download&confirm=t`
    );
  }

  for (const url of urls) {
    try {
      const res = await fetch(url, {
        redirect: "follow",
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; AskOliver/5.0)",
        },
      });
      if (!res.ok) continue;
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      if (ct.includes("text/html")) continue;

      const buf = await res.arrayBuffer();
      if (buf.byteLength === 0 || buf.byteLength > MAX_DOC_BYTES) continue;

      const head = new TextDecoder("latin1").decode(buf.slice(0, 256));
      if (/^\s*<!doctype\s+html/i.test(head) || head.includes("<html")) {
        continue;
      }

      if (kind === "text") {
        return { data: buf, mimeType: "text/plain" };
      }
      if (head.startsWith("%PDF-")) {
        return { data: buf, mimeType: "application/pdf" };
      }
      if (kind === "image" && ct.startsWith("image/")) {
        return { data: buf, mimeType: ct.split(";")[0] };
      }
    } catch {
      // Try next URL
    }
  }
  return null;
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  return Buffer.from(buf).toString("base64");
}

export default async (req: Request) => {
  const apiKey = getApiKey();
  const configured = Boolean(apiKey);

  if (req.method === "GET") {
    const url = new URL(req.url);
    const resourceId = (url.searchParams.get("resourceId") || "").trim();
    if (!resourceId) {
      return Response.json(
        { error: "resourceId is required.", configured },
        { status: 400 }
      );
    }

    try {
      const cached = (await getAnswersStore().get(safeKey(resourceId), {
        type: "json",
      })) as StoredAnswerRecord | null;
      if (cached && cached.answers) {
        return Response.json(
          {
            found: true,
            configured,
            cached: true,
            answers: cached.answers,
            generatedAt: cached.generatedAt,
            model: cached.model,
          },
          { headers: { "Cache-Control": "no-store" } }
        );
      }
    } catch {
      // Fall through to not found
    }

    return Response.json(
      { found: false, configured },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  if (req.method === "POST") {
    let body: {
      resourceId?: string;
      courseCode?: string;
      courseTitle?: string;
      title?: string;
      driveFileId?: string;
      kind?: string;
      blobKey?: string;
      forceRegenerate?: boolean;
    };

    try {
      body = (await req.json()) as typeof body;
    } catch {
      return Response.json({ error: "Invalid JSON body." }, { status: 400 });
    }

    const resourceId = (body.resourceId || "").trim();
    if (!resourceId) {
      return Response.json(
        { error: "resourceId is required." },
        { status: 400 }
      );
    }

    const store = getAnswersStore();
    const key = safeKey(resourceId);

    if (!body.forceRegenerate) {
      try {
        const cached = (await store.get(key, {
          type: "json",
        })) as StoredAnswerRecord | null;
        if (cached && cached.answers) {
          return Response.json({
            found: true,
            configured,
            cached: true,
            answers: cached.answers,
            generatedAt: cached.generatedAt,
            model: cached.model,
          });
        }
      } catch {
        // Proceed to generate
      }
    }

    if (!configured) {
      return Response.json(
        {
          found: false,
          configured: false,
          error:
            "AI Worked Solutions requires GEMINI_API_KEY in Netlify Environment Variables.",
        },
        { status: 503 }
      );
    }

    let docBytes: ArrayBuffer | null = null;
    let docMimeType = "application/pdf";

    if (body.blobKey) {
      try {
        const raw = await getFilesStore().get(body.blobKey, {
          type: "arrayBuffer",
        });
        if (raw && raw.byteLength > 0 && raw.byteLength <= MAX_DOC_BYTES) {
          docBytes = raw;
          const head = new TextDecoder("latin1").decode(raw.slice(0, 8));
          docMimeType = head.startsWith("%PDF-")
            ? "application/pdf"
            : body.kind === "text"
            ? "text/plain"
            : "application/pdf";
        }
      } catch {
        docBytes = null;
      }
    }

    if (!docBytes && body.driveFileId && /^[a-zA-Z0-9_-]{10,80}$/.test(body.driveFileId)) {
      const fetched = await fetchDriveBytes(
        body.driveFileId,
        (body.kind || "pdf").toLowerCase()
      );
      if (fetched) {
        docBytes = fetched.data;
        docMimeType = fetched.mimeType;
      }
    }

    if (!docBytes) {
      return Response.json(
        {
          found: false,
          configured: true,
          error:
            "Could not load the document bytes needed to generate worked solutions. Try again later or upload an answer sheet.",
        },
        { status: 422 }
      );
    }

    const courseContext = [body.courseCode, body.courseTitle]
      .filter(Boolean)
      .join(" — ");

    const prompt = [
      `You are an experienced University of Mines and Technology (UMaT, Essikado Campus) lecturer and examiner.`,
      courseContext ? `Course: ${courseContext}` : "",
      body.title ? `Paper: ${body.title}` : "",
      `Provide complete, accurate, well-structured, numbered, step-by-step worked solutions for EVERY question in this attached exam/quiz paper.`,
      `Rules:`,
      `- Match the exact question numbering from the paper (e.g. Question 1(a), 1(b), 2(a)...).`,
      `- Show all formulas, substitutions, calculations, code, or derivations clearly.`,
      `- Clearly mark each final result as **Final Answer:** ...`,
      `- If any diagram or unreadable portion cannot be seen clearly, note it briefly and provide the standard expected answer method.`,
      `- Do NOT reference unrelated course codes or external links.`,
    ]
      .filter(Boolean)
      .join("\n");

    const parts: Array<Record<string, unknown>> = [{ text: prompt }];
    if (docMimeType === "text/plain") {
      const textContent = new TextDecoder("utf-8").decode(docBytes).slice(0, 60000);
      parts.push({ text: `--- PAPER CONTENT ---\n${textContent}` });
    } else {
      parts.push({
        inline_data: {
          mime_type: docMimeType,
          data: arrayBufferToBase64(docBytes),
        },
      });
    }

    let geminiRes: Response;
    try {
      geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts }],
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 8192,
            },
          }),
        }
      );
    } catch {
      return Response.json(
        { error: "Unable to reach the worked-solutions service right now." },
        { status: 502 }
      );
    }

    if (!geminiRes.ok) {
      let errDetail = "Could not generate worked solutions right now.";
      try {
        const j = (await geminiRes.json()) as { error?: { message?: string } };
        if (j.error?.message) errDetail = j.error.message;
      } catch {
        // Keep generic error
      }
      return Response.json({ error: errDetail, configured: true }, { status: 502 });
    }

    const payload = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const answersText =
      payload.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("\n")
        .trim() || "";

    if (!answersText) {
      return Response.json(
        { error: "No solution text was returned for this paper.", configured: true },
        { status: 502 }
      );
    }

    const record: StoredAnswerRecord = {
      resourceId,
      answers: answersText,
      generatedAt: new Date().toISOString(),
      model: GEMINI_MODEL,
    };

    try {
      await store.setJSON(key, record);
    } catch {
      // Non-fatal: still return generated answers to the user
    }

    return Response.json({
      found: true,
      configured: true,
      cached: false,
      answers: record.answers,
      generatedAt: record.generatedAt,
      model: record.model,
    });
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config: Config = {
  path: "/api/answers",
  method: ["GET", "POST"],
};
