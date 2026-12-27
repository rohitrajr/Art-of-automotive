export const MAX_IMAGE_BYTES = 500 * 1024; // 500 KB strict cap

export interface CompressedImageResult {
  dataUrl: string;
  byteSize: number;
  width: number;
  height: number;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

/**
 * Loads an image File/data URL, rotates it by `rotationDeg` (multiple of 90),
 * and iteratively compresses it as JPEG until its binary size is strictly under 500 KB.
 */
export async function rotateAndCompressImage(
  sourceDataUrl: string,
  rotationDeg = 0
): Promise<CompressedImageResult> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode the selected image file.'));
    el.src = sourceDataUrl;
  });

  const normalizedRot = ((rotationDeg % 360) + 360) % 360;
  const swapAxes = normalizedRot === 90 || normalizedRot === 270;

  let maxDim = 1400;
  let quality = 0.86;
  let lastResult: CompressedImageResult | null = null;

  for (let attempt = 0; attempt < 12; attempt++) {
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
    const drawW = Math.max(1, Math.round(srcW * scale));
    const drawH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = swapAxes ? drawH : drawW;
    canvas.height = swapAxes ? drawW : drawH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas compression is unavailable in this browser.');
    }

    ctx.fillStyle = '#0d0d0d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((normalizedRot * Math.PI) / 180);
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);

    const dataUrl = canvas.toDataURL('image/jpeg', quality);
    const byteSize = estimateDataUrlBytes(dataUrl);

    lastResult = {
      dataUrl,
      byteSize,
      width: canvas.width,
      height: canvas.height,
    };

    if (byteSize < MAX_IMAGE_BYTES) {
      return lastResult;
    }

    if (quality > 0.42) {
      quality = Math.max(0.38, quality - 0.12);
    } else {
      maxDim = Math.max(480, Math.round(maxDim * 0.78));
      quality = 0.72;
    }
  }

  if (lastResult && lastResult.byteSize < MAX_IMAGE_BYTES) {
    return lastResult;
  }

  throw new Error(
    'Photo could not be compressed under 500 KB. Please choose a smaller image file.'
  );
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}
