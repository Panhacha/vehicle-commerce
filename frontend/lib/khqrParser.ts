/**
 * Client-side KHQR (EMVCo) image decoder and TLV parser.
 * Decodes any ABA / ACLEDA / Canadia / Wing / Bakong QR screenshot
 * using jsQR and extracts account_id, merchant_name, merchant_city, currency, etc.
 */

export interface ParsedKHQR {
  raw: string;
  accountId: string;
  accountInfo: string;
  merchantName: string;
  merchantCity: string;
  acquiringBank: string;
  currency: "USD" | "KHR" | "";
  mobileNumber: string;
}

function parseTLV(data: string): Record<string, string> {
  const result: Record<string, string> = {};
  let i = 0;
  while (i + 4 <= data.length) {
    const tag = data.slice(i, i + 2);
    const len = parseInt(data.slice(i + 2, i + 4), 10);
    if (Number.isNaN(len) || len < 0 || i + 4 + len > data.length) break;
    result[tag] = data.slice(i + 4, i + 4 + len);
    i += 4 + len;
  }
  return result;
}

export function parseKHQRString(raw: string): ParsedKHQR {
  const tags = parseTLV(raw.trim());

  // Bakong uses Tag 29 (individual) or Tag 30 (merchant)
  const merchantTag = tags["29"] || tags["30"] || "";
  const sub = merchantTag ? parseTLV(merchantTag) : {};

  // Additional Data Field (Tag 62) may contain phone number (subtag 02)
  const additional = tags["62"] ? parseTLV(tags["62"]) : {};

  const currencyCode = tags["53"];
  const currency: "USD" | "KHR" | "" =
    currencyCode === "840" ? "USD" : currencyCode === "116" ? "KHR" : "";

  // Extract account ID (subtag 00), falling back to regex for safety
  let accountId = (sub["00"] || "").trim();
  if (!accountId || !accountId.includes("@")) {
    const match = raw.match(/[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+/);
    if (match) accountId = match[0];
  }

  return {
    raw,
    accountId,
    accountInfo: (sub["01"] || "").trim(),
    acquiringBank: (sub["02"] || "").trim(),
    merchantName: (tags["59"] || "").trim(),
    merchantCity: (tags["60"] || "").trim(),
    currency,
    mobileNumber: (additional["02"] || "").trim(),
  };
}

export async function decodeKHQRImage(file: File): Promise<ParsedKHQR> {
  const jsQR = (await import("jsqr")).default;

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Could not read image file"));
    reader.onerror = () => reject(new Error("Failed to open image file"));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Invalid image file"));
    el.src = dataUrl;
  });

  // Try original size (capped at 1200px) and slightly scaled down for reliable QR detection
  const tryDecode = (maxDim: number): string | null => {
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, width, height);
    const imageData = ctx.getImageData(0, 0, width, height);
    const code = jsQR(imageData.data, width, height, {
      inversionAttempts: "attemptBoth",
    });
    return code?.data || null;
  };

  const decoded = tryDecode(1200) || tryDecode(720) || tryDecode(480);
  if (!decoded) {
    throw new Error(
      "No QR code found in this image. Please upload a clearer KHQR screenshot."
    );
  }

  return parseKHQRString(decoded);
}

