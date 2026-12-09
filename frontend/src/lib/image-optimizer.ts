const MAX_IMAGE_DIMENSION = 1600;
const JPEG_QUALITY = 0.82;
const CONVERT_PNG_THRESHOLD_BYTES = 180 * 1024;

function replaceExt(name: string, ext: string): string {
  const dotIdx = name.lastIndexOf(".");
  if (dotIdx <= 0) return `${name}${ext}`;
  return `${name.slice(0, dotIdx)}${ext}`;
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/**
 * Mengompres & mengecilkan dimensi file foto (JPG/PNG/WebP) di browser sebelum dikirim
 * ke server agar hemat kuota storage dan lebih cepat diunggah.
 */
export async function optimizeImageFile(file: File): Promise<File> {
  if (typeof window === "undefined") return file;
  const lower = file.name.toLowerCase();
  const isImage =
    file.type.startsWith("image/") ||
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".png") ||
    lower.endsWith(".webp");

  if (!isImage || file.size === 0) return file;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadHtmlImage(objectUrl);
    const { naturalWidth, naturalHeight } = img;
    if (!naturalWidth || !naturalHeight) return file;

    const scale = Math.min(
      1,
      MAX_IMAGE_DIMENSION / Math.max(naturalWidth, naturalHeight)
    );
    const targetW = Math.max(1, Math.round(naturalWidth * scale));
    const targetH = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, targetW, targetH);

    // Periksa apakah PNG memiliki transparansi sebelum dikonversi menjadi JPEG
    let hasTransparency = false;
    if (file.type === "image/png" || lower.endsWith(".png")) {
      const sample = ctx.getImageData(0, 0, targetW, targetH).data;
      for (let i = 3; i < sample.length; i += 16) {
        if (sample[i] < 250) {
          hasTransparency = true;
          break;
        }
      }
    }

    const useJpeg =
      file.type === "image/jpeg" ||
      lower.endsWith(".jpg") ||
      lower.endsWith(".jpeg") ||
      ((file.type === "image/png" || lower.endsWith(".png")) &&
        !hasTransparency &&
        file.size > CONVERT_PNG_THRESHOLD_BYTES);

    const outMime = useJpeg
      ? "image/jpeg"
      : file.type === "image/webp"
      ? "image/webp"
      : "image/png";

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outMime, JPEG_QUALITY)
    );
    if (!blob || blob.size >= file.size) {
      return file;
    }

    const nextName =
      useJpeg && !lower.endsWith(".jpg") && !lower.endsWith(".jpeg")
        ? replaceExt(file.name, ".jpg")
        : file.name;

    return new File([blob], nextName, {
      type: outMime,
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
