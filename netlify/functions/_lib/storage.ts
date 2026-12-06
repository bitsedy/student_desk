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

const CATALOG_KEY = "catalog.json";
const BRANDING_KEY = "branding.json";
const CONTRIBUTIONS_KEY = "submissions.json";
const DEFAULT_DEV_PASSKEY = "student-desk-admin";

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

export async function readCatalog(): Promise<CatalogData> {
  const store = getCatalogStore();
  const data = (await store.get(CATALOG_KEY, { type: "json" })) as CatalogData | null;
  if (
    !data ||
    !Array.isArray(data.courses) ||
    !Array.isArray(data.resources) ||
    (data.catalogVersion || 1) < 3
  ) {
    return structuredClone(getSeededUmatCatalog());
  }
  return data;
}

export async function writeCatalog(catalog: CatalogData): Promise<CatalogData> {
  const seed = getSeededUmatCatalog();
  const next: CatalogData = {
    ...catalog,
    catalogVersion: 3,
    rootDriveFolderUrl: catalog.rootDriveFolderUrl || seed.rootDriveFolderUrl,
    updatedAt: new Date().toISOString(),
  };
  await getCatalogStore().setJSON(CATALOG_KEY, next);
  return next;
}

export async function readBranding(): Promise<LeaderBranding> {
  const store = getCatalogStore();
  const data = (await store.get(BRANDING_KEY, { type: "json" })) as LeaderBranding | null;
  if (!data || typeof data.leaderName !== "string" || (data.brandingVersion || 1) < 2) {
    return structuredClone(DEFAULT_BRANDING);
  }
  return { ...DEFAULT_BRANDING, ...data };
}

export async function writeBranding(branding: LeaderBranding): Promise<LeaderBranding> {
  const next: LeaderBranding = {
    ...DEFAULT_BRANDING,
    ...branding,
    brandingVersion: 2,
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
