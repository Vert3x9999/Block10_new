// Safe client-side avatar processing: validates MIME/size, center-crops to a crisp 96x96 square,
// strips EXIF/metadata via canvas re-encoding, and enforces strict compact base64 data URL limits.

export const MAX_AVATAR_RAW_BYTES = 5 * 1024 * 1024; // 5 MB raw upload limit
export const MAX_AVATAR_DATA_URL_LENGTH = 24000; // Matches firestore.rules hard cap
const AVATAR_OUTPUT_SIZE = 96;
const ALLOWED_INPUT_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const SAFE_DATA_URL_REGEX = /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/;

export function isValidAvatarDataUrl(url: string | null | undefined): url is string {
  return (
    typeof url === 'string' &&
    url.length >= 30 &&
    url.length <= MAX_AVATAR_DATA_URL_LENGTH &&
    SAFE_DATA_URL_REGEX.test(url)
  );
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('INVALID_IMAGE'));
    };
    img.src = objectUrl;
  });
}

export async function processAvatarUpload(file: File): Promise<string> {
  if (!ALLOWED_INPUT_TYPES.has(file.type)) {
    throw new Error('UNSUPPORTED_TYPE');
  }
  if (file.size <= 0 || file.size > MAX_AVATAR_RAW_BYTES) {
    throw new Error('FILE_TOO_LARGE');
  }

  const img = await loadImageFromFile(file);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (srcW < 8 || srcH < 8) {
    throw new Error('INVALID_IMAGE');
  }

  // Center-crop square source rectangle
  const side = Math.min(srcW, srcH);
  const sx = Math.floor((srcW - side) / 2);
  const sy = Math.floor((srcH - side) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = AVATAR_OUTPUT_SIZE;
  canvas.height = AVATAR_OUTPUT_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('CANVAS_UNAVAILABLE');
  }

  // Fill clean neutral backdrop for transparent PNGs
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, AVATAR_OUTPUT_SIZE, AVATAR_OUTPUT_SIZE);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_OUTPUT_SIZE, AVATAR_OUTPUT_SIZE);

  // Try WebP first, then JPEG, progressively stepping quality if needed to stay safely under 24 KB
  const attempts: Array<{ mime: 'image/webp' | 'image/jpeg'; quality: number }> = [
    { mime: 'image/webp', quality: 0.78 },
    { mime: 'image/webp', quality: 0.62 },
    { mime: 'image/jpeg', quality: 0.78 },
    { mime: 'image/jpeg', quality: 0.6 },
    { mime: 'image/jpeg', quality: 0.45 },
  ];

  for (const attempt of attempts) {
    const dataUrl = canvas.toDataURL(attempt.mime, attempt.quality);
    if (isValidAvatarDataUrl(dataUrl)) {
      return dataUrl;
    }
  }

  throw new Error('COMPRESSION_FAILED');
}
