import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import type {
  CatalogData,
  ContributionSubmission,
  LeaderBranding,
} from "../../../shared/types.ts";
import { DEFAULT_BRANDING, DEFAULT_CATALOG } from "../../../shared/seedData.ts";

const CATALOG_STORE_NAME = "sgd-catalog";
const FILES_STORE_NAME = "sgd-files";
const PUSH_STORE_NAME = "sgd-push";
const CONTRIBUTIONS_STORE_NAME = "sgd-contributions";
const SECURITY_STORE_NAME = "sgd-security";
const ANALYTICS_STORE_NAME = "sgd-analytics";
const AUDIT_STORE_NAME = "sgd-audit";

const CATALOG_KEY = "catalog.json";
const BRANDING_KEY = "branding.json";
const CONTRIBUTIONS_KEY = "submissions.json";
const AUDIT_KEY = "audit-logs.json";
const RATE_LIMIT_KEY = "login-attempts.json";
const REVOKED_KEY = "revoked-jtis.json";

const DEFAULT_DEV_PASSKEY = "student-desk-admin";
export const ADMIN_SESSION_COOKIE = "askoliver_admin_session";
export const SESSION_TTL_SECONDS = 7200; // 2 hours
const MAX_LOGIN_FAILURES = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_AUDIT_LOGS = 200;
const CATALOG_VERSION = 6;
const BRANDING_VERSION = 4;

export interface AuditLogEntry {
  id: string;
  at: string;
  action: string;
  status: "ok" | "denied" | "rate_limited";
  ip: string;
  detail: string;
}

interface SessionPayload {
  sub: "admin";
  iat: number;
  exp: number;
  jti: string;
  uaHash: string;
}

const require = createRequire(import.meta.url);
let cachedSeedCatalog: CatalogData | null = null;

function getSeededUmatCatalog(): CatalogData {
  if (cachedSeedCatalog) return cachedSeedCatalog;
  try {
    cachedSeedCatalog = require("../../../shared/umatCatalog.json") as CatalogData;
    return cachedSeedCatalog;
  } catch {
    try {
      const p = path.resolve(process.cwd(), "shared/umatCatalog.json");
      cachedSeedCatalog = JSON.parse(fs.readFileSync(p, "utf8")) as CatalogData;
      return cachedSeedCatalog;
    } catch {
      return DEFAULT_CATALOG;
    }
  }
}

export function getCatalogStore() {
  return getStore(CATALOG_STORE_NAME);
}

export function getFilesStore() {
  return getStore(FILES_STORE_NAME);
}

export function getPushStore() {
  return getStore(PUSH_STORE_NAME);
}

export function getContributionsStore() {
  return getStore(CONTRIBUTIONS_STORE_NAME);
}

export function getSecurityStore() {
  return getStore(SECURITY_STORE_NAME);
}

export function getAnalyticsStore() {
  return getStore(ANALYTICS_STORE_NAME);
}

export function getAuditStore() {
  return getStore(AUDIT_STORE_NAME);
}

export async function readCatalog(): Promise<CatalogData> {
  const store = getCatalogStore();
  const data = (await store.get(CATALOG_KEY, { type: "json" })) as CatalogData | null;
  if (
    !data ||
    !Array.isArray(data.courses) ||
    !Array.isArray(data.resources) ||
    (data.catalogVersion || 1) < CATALOG_VERSION
  ) {
    return structuredClone(getSeededUmatCatalog());
  }
  return data;
}

export async function writeCatalog(catalog: CatalogData): Promise<CatalogData> {
  const seed = getSeededUmatCatalog();
  const next: CatalogData = {
    ...catalog,
    catalogVersion: CATALOG_VERSION,
    rootDriveFolderUrl: catalog.rootDriveFolderUrl || seed.rootDriveFolderUrl,
    updatedAt: new Date().toISOString(),
  };
  await getCatalogStore().setJSON(CATALOG_KEY, next);
  return next;
}

export async function readBranding(): Promise<LeaderBranding> {
  const store = getCatalogStore();
  const data = (await store.get(BRANDING_KEY, { type: "json" })) as LeaderBranding | null;
  if (!data || typeof data.leaderName !== "string" || (data.brandingVersion || 1) < BRANDING_VERSION) {
    return structuredClone(DEFAULT_BRANDING);
  }
  return { ...DEFAULT_BRANDING, ...data };
}

export async function writeBranding(branding: LeaderBranding): Promise<LeaderBranding> {
  const next: LeaderBranding = {
    ...DEFAULT_BRANDING,
    ...branding,
    brandingVersion: BRANDING_VERSION,
    updatedAt: new Date().toISOString(),
  };
  await getCatalogStore().setJSON(BRANDING_KEY, next);
  return next;
}

export async function readContributions(): Promise<ContributionSubmission[]> {
  const store = getContributionsStore();
  const list = (await store.get(CONTRIBUTIONS_KEY, {
    type: "json",
  })) as ContributionSubmission[] | null;
  return Array.isArray(list) ? list : [];
}

export async function writeContributions(
  items: ContributionSubmission[]
): Promise<ContributionSubmission[]> {
  await getContributionsStore().setJSON(CONTRIBUTIONS_KEY, items);
  return items;
}

// ---------- Titanium Security Helpers ----------

function sha256(input: string): Buffer {
  return crypto.createHash("sha256").update(input, "utf8").digest();
}

function getUaHash(req: Request): string {
  const ua = (req.headers.get("user-agent") || "unknown").slice(0, 256);
  return crypto.createHash("sha256").update(ua).digest("hex").slice(0, 16);
}

export function isProductionEnv(): boolean {
  const context = (Netlify.env.get("CONTEXT") || "").toLowerCase();
  const isNetlify = Netlify.env.get("NETLIFY") === "true";
  const isDev = Netlify.env.get("NETLIFY_DEV") === "true";
  return context === "production" || (isNetlify && !isDev);
}

function getConfiguredPasskey(): { expected: string | null; usingDefaultPasskey: boolean } {
  const configured = Netlify.env.get("ADMIN_PASSKEY")?.trim();
  if (configured) {
    return { expected: configured, usingDefaultPasskey: false };
  }
  if (isProductionEnv()) {
    return { expected: null, usingDefaultPasskey: false };
  }
  return { expected: DEFAULT_DEV_PASSKEY, usingDefaultPasskey: true };
}

function getSessionSecret(): Buffer {
  const explicit = Netlify.env.get("ADMIN_SESSION_SECRET")?.trim();
  const passkey = Netlify.env.get("ADMIN_PASSKEY")?.trim();
  const base = explicit || (passkey ? `askoliver-hmac:${passkey}` : `askoliver-dev:${DEFAULT_DEV_PASSKEY}`);
  return sha256(base);
}

export function getClientIp(req: Request): string {
  const nfIp = req.headers.get("x-nf-client-connection-ip")?.trim();
  const xff = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const raw = nfIp || xff || "unknown";
  return raw.replace(/[^a-zA-Z0-9.:_-]/g, "").slice(0, 64) || "unknown";
}

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.get("cookie") || "";
  const out: Record<string, string> = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  }
  return out;
}

function isHttpsRequest(req: Request): boolean {
  const proto = (req.headers.get("x-forwarded-proto") || "").toLowerCase();
  if (proto === "https") return true;
  try {
    return new URL(req.url).protocol === "https:";
  } catch {
    return false;
  }
}

export function buildSessionCookie(token: string, req: Request): string {
  const secure = isHttpsRequest(req) || isProductionEnv() ? "; Secure" : "";
  return `${ADMIN_SESSION_COOKIE}=${encodeURIComponent(
    token
  )}; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=${SESSION_TTL_SECONDS}${secure}`;
}

export function buildClearSessionCookie(req: Request): string {
  const secure = isHttpsRequest(req) || isProductionEnv() ? "; Secure" : "";
  return `${ADMIN_SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/api/admin; Max-Age=0${secure}`;
}

export function createAdminSessionToken(req: Request): {
  token: string;
  expiresAt: string;
  jti: string;
} {
  const nowSec = Math.floor(Date.now() / 1000);
  const expSec = nowSec + SESSION_TTL_SECONDS;
  const jti = crypto.randomUUID();
  const payload: SessionPayload = {
    sub: "admin",
    iat: nowSec,
    exp: expSec,
    jti,
    uaHash: getUaHash(req),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");
  return {
    token: `${payloadB64}.${sig}`,
    expiresAt: new Date(expSec * 1000).toISOString(),
    jti,
  };
}

async function readRevokedJtis(): Promise<Record<string, number>> {
  try {
    const data = (await getSecurityStore().get(REVOKED_KEY, {
      type: "json",
    })) as Record<string, number> | null;
    if (!data || typeof data !== "object") return {};
    const nowSec = Math.floor(Date.now() / 1000);
    const pruned: Record<string, number> = {};
    for (const [k, exp] of Object.entries(data)) {
      if (typeof exp === "number" && exp > nowSec) pruned[k] = exp;
    }
    return pruned;
  } catch {
    return {};
  }
}

export async function revokeSessionJti(jti: string): Promise<void> {
  if (!jti) return;
  try {
    const current = await readRevokedJtis();
    current[jti] = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS + 60;
    await getSecurityStore().setJSON(REVOKED_KEY, current);
  } catch {
    // Non-fatal
  }
}

export function extractSessionPayload(req: Request): SessionPayload | null {
  const cookies = parseCookies(req);
  const token = cookies[ADMIN_SESSION_COOKIE];
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const payloadB64 = token.slice(0, dot);
  const providedSig = token.slice(dot + 1);
  if (!payloadB64 || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as SessionPayload;
    const nowSec = Math.floor(Date.now() / 1000);
    if (payload.sub !== "admin" || typeof payload.exp !== "number" || payload.exp <= nowSec) {
      return null;
    }
    if (payload.uaHash !== getUaHash(req)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export async function checkLoginRateLimit(ip: string): Promise<{
  allowed: boolean;
  retryAfterSeconds: number;
  failedCount: number;
}> {
  const now = Date.now();
  try {
    const map = ((await getSecurityStore().get(RATE_LIMIT_KEY, {
      type: "json",
    })) as Record<string, number[]> | null) || {};
    const recent = (map[ip] || []).filter((ts) => now - ts < LOCKOUT_WINDOW_MS);
    if (recent.length >= MAX_LOGIN_FAILURES) {
      const oldest = Math.min(...recent);
      const retryAfterSeconds = Math.max(1, Math.ceil((LOCKOUT_WINDOW_MS - (now - oldest)) / 1000));
      return { allowed: false, retryAfterSeconds, failedCount: recent.length };
    }
    return { allowed: true, retryAfterSeconds: 0, failedCount: recent.length };
  } catch {
    return { allowed: true, retryAfterSeconds: 0, failedCount: 0 };
  }
}

export async function recordLoginFailure(ip: string): Promise<void> {
  const now = Date.now();
  try {
    const store = getSecurityStore();
    const map = ((await store.get(RATE_LIMIT_KEY, {
      type: "json",
    })) as Record<string, number[]> | null) || {};
    const cleaned: Record<string, number[]> = {};
    for (const [k, list] of Object.entries(map)) {
      const recent = Array.isArray(list) ? list.filter((ts) => now - ts < LOCKOUT_WINDOW_MS) : [];
      if (recent.length > 0) cleaned[k] = recent;
    }
    cleaned[ip] = [...(cleaned[ip] || []), now].slice(-MAX_LOGIN_FAILURES);
    await store.setJSON(RATE_LIMIT_KEY, cleaned);
  } catch {
    // Non-fatal
  }
}

export async function clearLoginFailures(ip: string): Promise<void> {
  try {
    const store = getSecurityStore();
    const map = ((await store.get(RATE_LIMIT_KEY, {
      type: "json",
    })) as Record<string, number[]> | null) || {};
    if (ip in map) {
      delete map[ip];
      await store.setJSON(RATE_LIMIT_KEY, map);
    }
  } catch {
    // Non-fatal
  }
}

export async function readAuditLogs(): Promise<AuditLogEntry[]> {
  try {
    const data = (await getAuditStore().get(AUDIT_KEY, {
      type: "json",
    })) as AuditLogEntry[] | null;
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export async function appendAuditLog(
  entry: Omit<AuditLogEntry, "id" | "at">
): Promise<void> {
  try {
    const store = getAuditStore();
    const existing = await readAuditLogs();
    const next: AuditLogEntry[] = [
      {
        id: crypto.randomUUID().slice(0, 8),
        at: new Date().toISOString(),
        action: entry.action.slice(0, 64),
        status: entry.status,
        ip: entry.ip.slice(0, 64),
        detail: entry.detail.slice(0, 240),
      },
      ...existing,
    ].slice(0, MAX_AUDIT_LOGS);
    await store.setJSON(AUDIT_KEY, next);
  } catch {
    // Non-fatal
  }
}

export function checkCsrfOrigin(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;
  const origin = req.headers.get("origin");
  if (!origin) return true; // Non-browser / direct client requests
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const reqHost = (req.headers.get("host") || new URL(req.url).host).toLowerCase();
    return originHost === reqHost;
  } catch {
    return false;
  }
}

export interface AdminAuthResult {
  authorized: boolean;
  usingDefaultPasskey: boolean;
  misconfiguredProd?: boolean;
  via?: "cookie" | "passkey";
  jti?: string;
  expiresAt?: string;
  csrfFailed?: boolean;
}

export function verifyAdminPasskey(req: Request): AdminAuthResult {
  const { expected, usingDefaultPasskey } = getConfiguredPasskey();
  if (!expected) {
    return { authorized: false, usingDefaultPasskey: false, misconfiguredProd: true };
  }
  const provided = req.headers.get("x-admin-passkey")?.trim() || "";
  if (!provided) {
    return { authorized: false, usingDefaultPasskey };
  }
  const authorized = crypto.timingSafeEqual(sha256(provided), sha256(expected));
  return { authorized, usingDefaultPasskey, via: authorized ? "passkey" : undefined };
}

export async function verifyAdminRequest(req: Request): Promise<AdminAuthResult> {
  if (!checkCsrfOrigin(req)) {
    return {
      authorized: false,
      usingDefaultPasskey: false,
      csrfFailed: true,
    };
  }

  const { expected, usingDefaultPasskey } = getConfiguredPasskey();
  const session = extractSessionPayload(req);
  if (session) {
    const revoked = await readRevokedJtis();
    if (!(session.jti in revoked)) {
      return {
        authorized: true,
        usingDefaultPasskey,
        via: "cookie",
        jti: session.jti,
        expiresAt: new Date(session.exp * 1000).toISOString(),
      };
    }
  }

  if (!expected) {
    return { authorized: false, usingDefaultPasskey: false, misconfiguredProd: true };
  }

  const provided = req.headers.get("x-admin-passkey")?.trim() || "";
  if (!provided) {
    return { authorized: false, usingDefaultPasskey };
  }
  const authorized = crypto.timingSafeEqual(sha256(provided), sha256(expected));
  return { authorized, usingDefaultPasskey, via: authorized ? "passkey" : undefined };
}

export function secureAdminJson(data: unknown, init?: ResponseInit): Response {
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", "no-store");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "no-referrer");
  return new Response(JSON.stringify(data), {
    ...init,
    headers,
  });
}

export function unauthorizedResponse(
  message = "Invalid or expired admin session.",
  status = 401
): Response {
  return secureAdminJson({ error: message }, { status });
}
