import { createHash } from "node:crypto";
import { ApiError } from "./errors";
import { COVER_MAX_BYTES } from "./schema";

export const COVER_WIDTH = 720;
export const COVER_MAX_OUTPUT = 300 * 1024;

const FORMATS: Record<string, string> = { "image/png": "png", "image/jpeg": "jpeg", "image/webp": "webp" };

const bad = (message: string) => new ApiError(400, "validation", "Invalid cover", { cover: [message] });

// Decodes, checks and resizes an uploaded cover to a 720 px wide JPEG of at most 300 KB.
export async function processCover(input: { base64: string; type: string }): Promise<{ image: Buffer; etag: string }> {
  const b64 = input.base64.replace(/^data:[^,]*,/, "").replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(b64)) throw bad("base64 is not valid base64");
  const raw = Buffer.from(b64, "base64");
  if (raw.length === 0) throw bad("The image is empty");
  if (raw.length > COVER_MAX_BYTES) throw bad("The image is larger than 2 MB");

  const { default: sharp } = await import("sharp");
  let format: string | undefined;
  try {
    format = (await sharp(raw).metadata()).format;
  } catch {
    throw bad("The image could not be read");
  }
  if (format !== FORMATS[input.type]) throw bad(`The image data is not ${input.type}`);
  return encodeCover(raw);
}

// Resizes any image sharp can read to a 720 px wide JPEG of at most 300 KB.
export async function encodeCover(raw: Buffer): Promise<{ image: Buffer; etag: string }> {
  const { default: sharp } = await import("sharp");
  try {
    for (const quality of [82, 74, 66, 58, 50, 40, 30]) {
      const image = await sharp(raw)
        .rotate()
        .resize({ width: COVER_WIDTH })
        .flatten({ background: "#ffffff" })
        .jpeg({ quality, mozjpeg: true })
        .toBuffer();
      if (image.length <= COVER_MAX_OUTPUT) {
        return { image, etag: createHash("sha256").update(image).digest("hex").slice(0, 32) };
      }
    }
  } catch {
    throw bad("The image could not be resized");
  }
  throw bad("The image is still over 300 KB after resizing; use a simpler or shorter image");
}
