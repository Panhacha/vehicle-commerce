const normalizeBaseUrl = (value?: string): string => {
  const cleaned = value?.trim().replace(/\/+$/, "") || "";
  if (!cleaned) return "";
  return cleaned.endsWith("/api/v1") ? cleaned : `${cleaned}/api/v1`;
};

export const API_BASE =
  normalizeBaseUrl(process.env.NEXT_PUBLIC_BACKEND_URL) ||
  normalizeBaseUrl(process.env.NEXT_PUBLIC_API_URL) ||
  "http://localhost:8080/api/v1";

