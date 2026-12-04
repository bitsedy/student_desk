import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";
import type { CatalogData, LeaderBranding } from "../../../shared/types.ts";
import { DEFAULT_BRANDING, DEFAULT_CATALOG } from "../../../shared/seedData.ts";

const CATALOG_STORE_NAME = "sgd-catalog";
const FILES_STORE_NAME = "sgd-files";
const PUSH_STORE_NAME = "sgd-push";

const CATALOG_KEY = "catalog.json";
const BRANDING_KEY = "branding.json";
const DEFAULT_DEV_PASSKEY = "student-desk-admin";

export function getCatalogStore() {
  return getStore(CATALOG_STORE_NAME);
}

export function getFilesStore() {
  return getStore(FILES_STORE_NAME);
}

export function getPushStore() {
  return getStore(PUSH_STORE_NAME);
}

export async function readCatalog(): Promise<CatalogData> {
  const store = getCatalogStore();
  const data = (await store.get(CATALOG_KEY, { type: "json" })) as CatalogData | null;
  if (!data || !Array.isArray(data.courses) || !Array.isArray(data.resources)) {
    return structuredClone(DEFAULT_CATALOG);
  }
  return data;
}

export async function writeCatalog(catalog: CatalogData): Promise<CatalogData> {
  const next: CatalogData = {
    ...catalog,
    updatedAt: new Date().toISOString(),
  };
  await getCatalogStore().setJSON(CATALOG_KEY, next);
  return next;
}

export async function readBranding(): Promise<LeaderBranding> {
  const store = getCatalogStore();
  const data = (await store.get(BRANDING_KEY, { type: "json" })) as LeaderBranding | null;
  if (!data || typeof data.leaderName !== "string") {
    return structuredClone(DEFAULT_BRANDING);
  }
  return { ...DEFAULT_BRANDING, ...data };
}

export async function writeBranding(branding: LeaderBranding): Promise<LeaderBranding> {
  const next: LeaderBranding = {
    ...DEFAULT_BRANDING,
    ...branding,
    updatedAt: new Date().toISOString(),
  };
  await getCatalogStore().setJSON(BRANDING_KEY, next);
  return next;
}

function sha256(input: string): Buffer {
  return crypto.createHash("sha256").update(input, "utf8").digest();
}

export interface AdminAuthResult {
  authorized: boolean;
  usingDefaultPasskey: boolean;
}

export function verifyAdminPasskey(req: Request): AdminAuthResult {
  const configured = Netlify.env.get("ADMIN_PASSKEY")?.trim();
  const usingDefaultPasskey = !configured;
  const expected = configured || DEFAULT_DEV_PASSKEY;
  const provided = req.headers.get("x-admin-passkey")?.trim() || "";

  if (!provided) {
    return { authorized: false, usingDefaultPasskey };
  }

  const authorized = crypto.timingSafeEqual(sha256(provided), sha256(expected));
  return { authorized, usingDefaultPasskey };
}

export function unauthorizedResponse() {
  return Response.json(
    { error: "Invalid or missing admin passkey." },
    { status: 401 }
  );
}
