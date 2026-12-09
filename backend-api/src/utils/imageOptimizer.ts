import path from "path";
import Jimp from "jimp";

const MAX_IMAGE_DIMENSION = 1600;
const JPEG_QUALITY = 80;
const PHOTO_CONVERT_THRESHOLD_BYTES = 150 * 1024;

export interface OptimizedImageResult {
  buffer: Buffer;
  fileName: string;
  contentType: string;
  compressed: boolean;
}

function replaceFileExt(fileName: string, newExt: string): string {
  const parsed = path.parse(fileName || "image");
  return `${parsed.name}${newExt}`;
}

function hasVisibleTransparency(image: Jimp): boolean {
  let transparent = false;
  image.scan(0, 0, image.bitmap.width, image.bitmap.height, function (_x, _y, idx) {
    if (this.bitmap.data[idx + 3] < 250) {
      transparent = true;
    }
  });
  return transparent;
}

/**
 * Memperkecil dimensi & mengompres ukuran berkas gambar (JPG/PNG) sebelum disimpan
 * ke Supabase Storage / disk lokal tanpa mengurangi keterbacaan dokumen.
 */
export async function optimizeUploadedImageBuffer(params: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
}): Promise<OptimizedImageResult> {
  const ext = path.extname(params.originalName || "").toLowerCase();
  const isPhoto =
    ext === ".jpg" ||
    ext === ".jpeg" ||
    ext === ".png" ||
    params.mimeType === "image/jpeg" ||
    params.mimeType === "image/png";

  if (!isPhoto || params.buffer.length === 0) {
    return {
      buffer: params.buffer,
      fileName: params.originalName,
      contentType: params.mimeType || "application/octet-stream",
      compressed: false,
    };
  }

  try {
    const image = await Jimp.read(params.buffer);
    const { width, height } = image.bitmap;

    if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
      image.scaleToFit(MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION);
    }

    const canConvertPngToJpeg =
      ext === ".png" &&
      params.buffer.length > PHOTO_CONVERT_THRESHOLD_BYTES &&
      !hasVisibleTransparency(image);

    const useJpeg = ext === ".jpg" || ext === ".jpeg" || canConvertPngToJpeg;

    if (useJpeg) {
      image.quality(JPEG_QUALITY);
      const outBuf = await image.getBufferAsync(Jimp.MIME_JPEG);
      if (outBuf.length < params.buffer.length) {
        return {
          buffer: outBuf,
          fileName: replaceFileExt(params.originalName, ".jpg"),
          contentType: "image/jpeg",
          compressed: true,
        };
      }
    } else {
      const outBuf = await image.getBufferAsync(Jimp.MIME_PNG);
      if (outBuf.length < params.buffer.length) {
        return {
          buffer: outBuf,
          fileName: params.originalName,
          contentType: "image/png",
          compressed: true,
        };
      }
    }
  } catch {
    // Kembalikan file asli jika buffer gambar tidak dapat diproses
  }

  return {
    buffer: params.buffer,
    fileName: params.originalName,
    contentType: params.mimeType || "application/octet-stream",
    compressed: false,
  };
}
