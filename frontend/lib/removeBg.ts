/**
 * Free, in-browser AI background removal powered by @imgly/background-removal.
 * Dynamically imported so customer-facing pages stay lightweight.
 */

const resizeTransparentPng = (blob: Blob, maxWidth = 1000): Promise<string> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxWidth / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(url);
          reject(new Error("Canvas context unavailable"));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL("image/png"));
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load processed image"));
    };
    img.src = url;
  });

async function resolveImageSource(source: File | Blob | string): Promise<File | Blob | string> {
  if (typeof source !== "string") return source;
  const trimmed = source.trim();
  if (trimmed.startsWith("data:") || trimmed.startsWith("blob:") || trimmed.startsWith("/")) {
    return trimmed;
  }

  // External URLs (e.g. Pinterest, Google, etc.) often block browser CORS.
  // Route through our same-origin Next.js image proxy so AI Remove BG always works.
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    const proxied = await fetch(`/api/image-proxy?url=${encodeURIComponent(trimmed)}`);
    if (!proxied.ok) {
      throw new Error(`Could not fetch image via proxy (${proxied.status})`);
    }
    return proxied.blob();
  }

  return trimmed;
}

export async function removeImageBackground(
  source: File | Blob | string,
  onProgress?: (percent: number, stage: string) => void
): Promise<string> {
  const { removeBackground } = await import("@imgly/background-removal");
  const resolved = await resolveImageSource(source);

  const resultBlob = await removeBackground(resolved, {
    output: { format: "image/png" },
    progress: (key: string, current: number, total: number) => {
      if (!onProgress || !total) return;
      const pct = Math.max(0, Math.min(100, Math.round((current / total) * 100)));
      const label = key.includes("fetch") ? "Downloading AI model..." : "Removing background...";
      onProgress(pct, label);
    },
  });

  return resizeTransparentPng(resultBlob, 1000);
}

