/**
 * Client-Side Image Compression & Processing Utility for JARVIS Multimodal Vision
 *
 * Pre-processes clipboard pastes and uploaded files using HTML5 Canvas to:
 * 1. Constrain max dimensions (default 1920px) to prevent payload bloat.
 * 2. Compress to optimized JPEG / PNG data URL (< 500KB).
 * 3. Format into a Base64 data URL ready for LLM Vision APIs.
 */

export interface CompressedImageResult {
  dataUrl: string;
  fileName: string;
  originalSize: number;
  compressedSize: number;
  width: number;
  height: number;
}

/**
 * Formats a byte number into a clean human-readable string (e.g. "340 KB").
 */
export function formatBytes(bytes: number, decimals: number = 1): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

/**
 * Compresses an image file client-side using off-screen HTML5 Canvas.
 */
export async function compressImage(
  file: File,
  maxDimension: number = 1920,
  quality: number = 0.85
): Promise<CompressedImageResult> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      return reject(new Error(`File "${file.name}" is not a supported image format.`));
    }

    const reader = new FileReader();

    reader.onload = (readerEvent) => {
      const img = new Image();

      img.onload = () => {
        let { width, height } = img;

        // Calculate aspect-ratio constrained dimensions
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            maxDimension;
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error('Canvas 2D context is not available.'));
        }

        // Draw and scale image
        ctx.drawImage(img, 0, 0, width, height);

        // Keep PNG if original is PNG with potential transparency, otherwise JPEG
        const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(outputMime, quality);

        // Calculate approx size from Base64 string
        const base64Length = dataUrl.length - (dataUrl.indexOf(',') + 1);
        const compressedSize = Math.round((base64Length * 3) / 4);

        resolve({
          dataUrl,
          fileName: file.name || `image_${Date.now()}.${outputMime === 'image/png' ? 'png' : 'jpg'}`,
          originalSize: file.size,
          compressedSize,
          width,
          height,
        });
      };

      img.onerror = () => reject(new Error('Failed to load image for compression.'));
      img.src = readerEvent.target?.result as string;
    };

    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Extracts any image files from a React or native ClipboardEvent.
 */
export function extractImagesFromClipboard(e: React.ClipboardEvent | ClipboardEvent): File[] {
  const items = e.clipboardData?.items;
  if (!items) return [];

  const imageFiles: File[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.type.indexOf('image') !== -1) {
      const file = item.getAsFile();
      if (file) {
        // Give pasted images a descriptive timestamped name
        const ext = file.type.split('/')[1] || 'png';
        const namedFile = new File([file], `screenshot_${Date.now()}.${ext}`, { type: file.type });
        imageFiles.push(namedFile);
      }
    }
  }

  return imageFiles;
}

