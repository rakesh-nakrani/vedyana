import "server-only";
import path from "node:path";
import fs from "node:fs/promises";
import crypto from "node:crypto";
import sharp from "sharp";

/** Root folder for uploads (outside the app folder on the server — see .env.example). */
export const uploadRoot = () => path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR || "./uploads");

export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB before compression
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};
const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "image/avif"]);

export const isImage = (f: File) => IMAGE_TYPES.has(f.type);
export const isVideo = (f: File) => f.type in VIDEO_TYPES;

function relPath(folder: string, ext: string) {
  const d = new Date();
  const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  return path.posix.join(folder, month, `${crypto.randomBytes(10).toString("hex")}.${ext}`);
}

async function write(rel: string, data: Buffer) {
  const abs = path.join(/*turbopackIgnore: true*/ uploadRoot(), rel);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, data);
  return `/media/${rel}`;
}

/** Saves an image as optimised WebP (max 1600px). Returns its public URL. */
export async function saveImage(file: File, folder: string, maxSize = 1600) {
  if (!isImage(file)) throw new Error("Please upload a JPG, PNG, WebP or HEIC image");
  if (file.size > MAX_IMAGE_BYTES) throw new Error("Image is too large (max 10 MB)");
  const input = Buffer.from(await file.arrayBuffer());
  const out = await sharp(input, { failOn: "error" })
    .rotate()
    .resize({ width: maxSize, height: maxSize, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();
  return write(relPath(folder, "webp"), out);
}

export async function saveVideo(file: File, folder: string) {
  const ext = VIDEO_TYPES[file.type];
  if (!ext) throw new Error("Please upload an MP4, WebM or MOV video");
  if (file.size > MAX_VIDEO_BYTES) throw new Error("Video is too large (max 50 MB)");
  return write(relPath(folder, ext), Buffer.from(await file.arrayBuffer()));
}

/** Saves a document (certificate PDF or image). */
export async function saveDocument(file: File, folder: string) {
  if (file.type === "application/pdf") {
    if (file.size > MAX_IMAGE_BYTES) throw new Error("PDF is too large (max 10 MB)");
    return write(relPath(folder, "pdf"), Buffer.from(await file.arrayBuffer()));
  }
  return saveImage(file, folder, 2000);
}

export async function deleteUpload(url: string) {
  if (!url.startsWith("/media/")) return;
  const abs = path.join(/*turbopackIgnore: true*/ uploadRoot(), url.slice("/media/".length));
  if (!abs.startsWith(uploadRoot())) return;
  await fs.rm(abs, { force: true });
}

export const MIME_BY_EXT: Record<string, string> = {
  webp: "image/webp",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  pdf: "application/pdf",
};
