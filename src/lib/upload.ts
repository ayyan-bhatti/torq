import "server-only";
import sharp from "sharp";
import { randomUUID } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8MB
const MAX_DIMENSION = 2400;

export const MEDIA_BUCKET = "media";

export class UploadValidationError extends Error {}

/**
 * Validates an uploaded image server-side (never trust the client's
 * declared MIME type/extension) and re-encodes it, which strips EXIF/GPS
 * metadata and neutralizes anything hiding in the original file bytes.
 */
async function processImage(file: File): Promise<{ buffer: Buffer; contentType: string; ext: string }> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new UploadValidationError("Unsupported file type. Use JPEG, PNG, WEBP, or GIF.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new UploadValidationError("File is too large (max 8MB).");
  }
  if (file.size === 0) {
    throw new UploadValidationError("Empty file.");
  }

  const inputBuffer = Buffer.from(await file.arrayBuffer());

  let image = sharp(inputBuffer, { failOn: "error" });
  const metadata = await image.metadata().catch(() => {
    throw new UploadValidationError("File is not a valid image.");
  });
  if (!metadata.width || !metadata.height) {
    throw new UploadValidationError("File is not a valid image.");
  }

  if (metadata.width > MAX_DIMENSION || metadata.height > MAX_DIMENSION) {
    image = image.resize(MAX_DIMENSION, MAX_DIMENSION, { fit: "inside", withoutEnlargement: true });
  }

  // Re-encoding to webp (without .withMetadata()) drops EXIF/ICC/GPS data
  // and normalizes the file to a known-safe format regardless of input.
  //
  // metadata() only parses the header, so a file with a valid header but
  // corrupt pixel data gets this far and fails here instead. Treat that as
  // the user-facing validation error it is, rather than letting a decoder
  // message escape as an unhandled fault.
  let buffer: Buffer;
  try {
    buffer = await image.webp({ quality: 82 }).toBuffer();
  } catch {
    throw new UploadValidationError("That image is corrupt or unreadable.");
  }

  return { buffer, contentType: "image/webp", ext: "webp" };
}

interface UploadOptions {
  supabase: SupabaseClient;
  file: File;
  /** Storage path prefix, e.g. `posts/<userId>` */
  prefix: string;
}

export async function uploadImage({ supabase, file, prefix }: UploadOptions): Promise<string> {
  const { buffer, contentType, ext } = await processImage(file);
  const path = `${prefix}/${randomUUID()}.${ext}`;

  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, buffer, {
    contentType,
    upsert: false,
    cacheControl: "31536000",
  });

  if (error) throw new UploadValidationError(`Upload failed: ${error.message}`);

  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

export async function uploadImages(options: Omit<UploadOptions, "file"> & { files: File[] }): Promise<string[]> {
  const { files, ...rest } = options;
  const nonEmpty = files.filter((f) => f.size > 0);
  return Promise.all(nonEmpty.map((file) => uploadImage({ ...rest, file })));
}
