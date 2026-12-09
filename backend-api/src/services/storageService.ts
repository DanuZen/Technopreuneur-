import fs from "fs";
import path from "path";
import { UPLOADS_DIR } from "../store/dataStore";

function getSupabaseStorageConfig() {
  const url = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
  const key =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_KEY ||
    "";
  const bucket = process.env.STORAGE_BUCKET || "careermatch-cv-vault";
  const enabled =
    url.startsWith("https://") &&
    !url.includes("your-") &&
    key.length > 20 &&
    !key.includes("your");
  return { url, key, bucket, enabled };
}

function getStorageAuthHeaders(key: string): Record<string, string> {
  const headers: Record<string, string> = { apikey: key };
  if (!key.startsWith("sb_secret_")) {
    headers.Authorization = `Bearer ${key}`;
  }
  return headers;
}

export interface StoredObjectResult {
  storedPath: string;
  storageType: "supabase" | "local";
}

/**
 * Menyimpan berkas CV/lampiran ke Supabase Storage privat (jika kredensial memiliki izin)
 * dan hanya menyimpan salinan lokal ketika Supabase nonaktif atau gagal dijangkau.
 */
export async function storeCvBuffer(params: {
  objectName: string;
  buffer: Buffer;
  contentType: string;
}): Promise<StoredObjectResult> {
  const cfg = getSupabaseStorageConfig();
  if (cfg.enabled) {
    try {
      const res = await fetch(
        `${cfg.url}/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${params.objectName}`,
        {
          method: "POST",
          headers: {
            ...getStorageAuthHeaders(cfg.key),
            "Content-Type": params.contentType || "application/octet-stream",
            "x-upsert": "true",
          },
          body: new Uint8Array(params.buffer),
        }
      );
      if (res.ok) {
        const localMirror = path.join(UPLOADS_DIR, path.basename(params.objectName));
        if (fs.existsSync(localMirror)) {
          fs.unlinkSync(localMirror);
        }
        return {
          storedPath: `supabase://${cfg.bucket}/${params.objectName}`,
          storageType: "supabase",
        };
      }
    } catch {
      // fallback ke vault lokal
    }
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  const localPath = path.join(UPLOADS_DIR, path.basename(params.objectName));
  fs.writeFileSync(localPath, params.buffer);

  return { storedPath: localPath, storageType: "local" };
}

/**
 * Membuat pre-signed URL berdurasi 15 menit (900 detik) untuk berkas di Supabase Storage.
 */
export async function createSignedCvUrl(
  storedPath?: string,
  expiresInSeconds = 900
): Promise<string | null> {
  if (!storedPath || !storedPath.startsWith("supabase://")) return null;
  const cfg = getSupabaseStorageConfig();
  if (!cfg.enabled) return null;

  const withoutPrefix = storedPath.replace("supabase://", "");
  const slashIdx = withoutPrefix.indexOf("/");
  if (slashIdx < 0) return null;

  const bucket = withoutPrefix.slice(0, slashIdx);
  const objectPath = withoutPrefix.slice(slashIdx + 1);

  try {
    const res = await fetch(
      `${cfg.url}/storage/v1/object/sign/${encodeURIComponent(bucket)}/${objectPath}`,
      {
        method: "POST",
        headers: {
          ...getStorageAuthHeaders(cfg.key),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ expiresIn: expiresInSeconds }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { signedURL?: string };
    if (!data?.signedURL) return null;
    return data.signedURL.startsWith("http")
      ? data.signedURL
      : `${cfg.url}/storage/v1${data.signedURL}`;
  } catch {
    return null;
  }
}

/** Menghapus berkas CV/lampiran dari Supabase Storage maupun vault lokal. */
export async function deleteStoredCvObject(storedPath?: string): Promise<void> {
  if (!storedPath) return;

  if (storedPath.startsWith("supabase://")) {
    const withoutPrefix = storedPath.replace("supabase://", "");
    const slashIdx = withoutPrefix.indexOf("/");
    if (slashIdx >= 0) {
      const bucket = withoutPrefix.slice(0, slashIdx);
      const objectPath = withoutPrefix.slice(slashIdx + 1);
      const localMirror = path.join(UPLOADS_DIR, path.basename(objectPath));
      if (fs.existsSync(localMirror)) {
        fs.unlinkSync(localMirror);
      }

      const cfg = getSupabaseStorageConfig();
      if (cfg.enabled) {
        try {
          await fetch(
            `${cfg.url}/storage/v1/object/${encodeURIComponent(bucket)}/${objectPath}`,
            {
              method: "DELETE",
              headers: getStorageAuthHeaders(cfg.key),
            }
          );
        } catch {
          // ignore remote storage errors during cleanup
        }
      }
    }
    return;
  }

  if (fs.existsSync(storedPath)) {
    fs.unlinkSync(storedPath);
  }
}

export function sanitizeStorageFileName(rawName: string): string {
  const cleaned = path
    .basename(rawName || "file")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_");
  return cleaned.slice(-120) || "document";
}

export function resolveLocalObjectPath(storedPath?: string): string | null {
  if (!storedPath) return null;
  if (storedPath.startsWith("supabase://")) {
    const withoutPrefix = storedPath.replace("supabase://", "");
    const slashIdx = withoutPrefix.indexOf("/");
    if (slashIdx < 0) return null;
    const objectPath = withoutPrefix.slice(slashIdx + 1);
    const localMirror = path.join(UPLOADS_DIR, path.basename(objectPath));
    return fs.existsSync(localMirror) ? localMirror : null;
  }
  return fs.existsSync(storedPath) ? storedPath : null;
}

/** Menghapus berkas yatim di data/uploads yang sudah tidak dirujuk oleh CV atau lamaran mana pun. */
export function pruneOrphanLocalUploads(referencedPaths: Set<string>): number {
  if (!fs.existsSync(UPLOADS_DIR)) return 0;
  const referencedNames = new Set<string>();
  for (const p of referencedPaths) {
    if (!p) continue;
    referencedNames.add(path.basename(p));
  }

  let removed = 0;
  for (const fileName of fs.readdirSync(UPLOADS_DIR)) {
    if (!referencedNames.has(fileName)) {
      const fullPath = path.join(UPLOADS_DIR, fileName);
      try {
        if (fs.statSync(fullPath).isFile()) {
          fs.unlinkSync(fullPath);
          removed += 1;
        }
      } catch {
        // ignore single-file unlink failures
      }
    }
  }
  return removed;
}
