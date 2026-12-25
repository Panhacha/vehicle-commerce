"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Image as ImageIcon, Video, Upload, Save, RefreshCw, Loader2, RotateCcw, Plus, Trash2 } from "lucide-react";
import { adminApi } from "./adminApi";
import { useLanguage } from "./LanguageContext";

export interface AboutStatItem {
  value: string;
  label_km: string;
  label_en: string;
}

export interface AboutBannerMedia {
  type: "image" | "video";
  url: string;
  poster: string;
  alt: string;
  autoplay: boolean;
  muted: boolean;
  loop: boolean;
  controls: boolean;
  stats: AboutStatItem[];
}

export const DEFAULT_ABOUT_STATS: AboutStatItem[] = [
  { value: "50+", label_km: "ម៉ូដែលរថយន្តក្នុងស្តុក", label_en: "Certified Vehicles" },
  { value: "3", label_km: "សាខាផ្លូវការនៅកម្ពុជា", label_en: "Official Showrooms" },
  { value: "3 yrs", label_km: "ការធានាបច្ចេកទេស", label_en: "Official Warranty" },
  { value: "24/7", label_km: "ការតាមដាន & គាំទ្រ", label_en: "Tracking & Support" },
];

const DEFAULT_MEDIA: AboutBannerMedia = {
  type: "image",
  url: "/hero-lineup-banner.jpg",
  poster: "",
  alt: "AutoCar DriveX Showroom Lineup",
  autoplay: true,
  muted: true,
  loop: true,
  controls: false,
  stats: DEFAULT_ABOUT_STATS,
};

export function toVideoEmbedUrl(url: string, autoplay: boolean, muted: boolean, loop: boolean): string | null {
  const trimmed = (url || "").trim();
  if (!trimmed) return null;

  // YouTube
  const ytMatch = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
  );
  if (ytMatch && ytMatch[1]) {
    const id = ytMatch[1];
    const params = new URLSearchParams({
      rel: "0",
      modestbranding: "1",
      autoplay: autoplay ? "1" : "0",
      mute: muted ? "1" : "0",
      loop: loop ? "1" : "0",
      playlist: id,
    });
    return `https://www.youtube.com/embed/${id}?${params.toString()}`;
  }

  // Vimeo
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeoMatch && vimeoMatch[1]) {
    const params = new URLSearchParams({
      autoplay: autoplay ? "1" : "0",
      muted: muted ? "1" : "0",
      loop: loop ? "1" : "0",
    });
    return `https://player.vimeo.com/video/${vimeoMatch[1]}?${params.toString()}`;
  }

  return null;
}

interface AdminAboutMediaManagerProps {
  token: string;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export const AdminAboutMediaManager: React.FC<AdminAboutMediaManagerProps> = ({
  token,
  onSuccess,
  onError,
}) => {
  const { t } = useLanguage();
  const [media, setMedia] = useState<AboutBannerMedia>(DEFAULT_MEDIA);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi<{ data?: AboutBannerMedia }>("/admin/about-media", token);
      if (res?.data) {
        setMedia({
          ...DEFAULT_MEDIA,
          ...res.data,
          type: res.data.type === "video" ? "video" : "image",
          stats: Array.isArray(res.data.stats) && res.data.stats.length > 0 ? res.data.stats : DEFAULT_ABOUT_STATS,
        });
      }
    } catch (err: any) {
      onError(err?.message || "Failed to load About Banner settings.");
    } finally {
      setLoading(false);
    }
  }, [token, onError]);

  useEffect(() => {
    loadMedia();
  }, [loadMedia]);

  const handleFileUpload = (file: File | undefined) => {
    if (!file) return;
    const isVideo = file.type.startsWith("video/");
    const maxBytes = isVideo ? 12 * 1024 * 1024 : 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      onError(
        isVideo
          ? t(
              "ឯកសារវីដេអូធំពេក (អតិបរមា 12MB) — សូមប្រើ Link YouTube ឬ URL វីដេអូជំនួសវិញ",
              "Video file is too large (max 12MB). Please paste a YouTube or direct video URL instead."
            )
          : t("រូបភាពធំពេក (អតិបរមា 5MB)", "Image file is too large (max 5MB).")
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      if (!result) return;
      setMedia((prev) => ({
        ...prev,
        type: isVideo ? "video" : "image",
        url: result,
      }));
    };
    reader.onerror = () => onError(t("មិនអាចអានឯកសារនេះបានទេ", "Failed to read file."));
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!media.url.trim()) {
      onError(t("សូមបញ្ចូល URL ឬ Upload រូបភាព/វីដេអូ", "Please enter a URL or upload media."));
      return;
    }
    setSaving(true);
    try {
      const res = await adminApi<{ data?: AboutBannerMedia }>("/admin/about-media", token, {
        method: "PUT",
        body: JSON.stringify(media),
      });
      if (res?.data) {
        setMedia({ ...DEFAULT_MEDIA, ...res.data });
      }
      onSuccess(
        t(
          "បានរក្សាទុក Banner ទំព័រអំពីយើង! ទំព័រ /about នឹងផ្លាស់ប្តូរភ្លាមៗ",
          "Saved About Banner! The /about page updates live."
        )
      );
    } catch (err: any) {
      onError(err?.message || "Failed to save About Banner.");
    } finally {
      setSaving(false);
    }
  };

  const embedUrl =
    media.type === "video"
      ? toVideoEmbedUrl(media.url, false, media.muted, media.loop)
      : null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base sm:text-lg font-black text-slate-900">
            {t("Banner ទំព័រអំពីយើង (About Page)", "About Page Banner")}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {t(
              "អាចដាក់ជារូបភាព ឬវីដេអូ (Upload, URL ផ្ទាល់ .mp4/.webm, ឬ Link YouTube/Vimeo)",
              "Display either an image or a video (upload, direct .mp4/.webm URL, or YouTube/Vimeo link)."
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadMedia}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{t("ផ្ទុកឡើងវិញ", "Refresh")}</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || loading}
            className="px-5 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-sm"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            <span>{t("រក្សាទុក Banner", "Save Banner")}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-12 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#7C3AED]" />
        </div>
      ) : (
        <div className="space-y-5">
          {/* Media Type Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMedia((p) => ({ ...p, type: "image" }))}
              className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 border cursor-pointer transition-all ${
                media.type === "image"
                  ? "bg-slate-900 border-slate-900 text-white"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              <span>{t("រូបភាព (Image)", "Image")}</span>
            </button>

            <button
              type="button"
              onClick={() => setMedia((p) => ({ ...p, type: "video" }))}
              className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 border cursor-pointer transition-all ${
                media.type === "video"
                  ? "bg-slate-900 border-slate-900 text-white"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <Video className="w-4 h-4" />
              <span>{t("វីដេអូ (Video)", "Video")}</span>
            </button>

            <button
              type="button"
              onClick={() => setMedia(DEFAULT_MEDIA)}
              className="ml-auto px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t("ត្រឡប់រូបដើម", "Reset Default")}</span>
            </button>
          </div>

          {/* Live Preview */}
          <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
            {media.type === "video" ? (
              embedUrl ? (
                <div className="relative w-full h-[240px] sm:h-[340px]">
                  <iframe
                    src={embedUrl}
                    title={media.alt}
                    className="w-full h-full"
                    allow="autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : (
                <video
                  src={media.url}
                  poster={media.poster || undefined}
                  autoPlay={media.autoplay}
                  muted={media.muted}
                  loop={media.loop}
                  controls
                  playsInline
                  className="w-full h-[240px] sm:h-[340px] object-cover bg-black"
                />
              )
            ) : (
              <img
                src={media.url || "/hero-lineup-banner.jpg"}
                alt={media.alt}
                className="w-full h-[240px] sm:h-[340px] object-cover object-center"
              />
            )}
          </div>

          {/* URL + Upload */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="md:col-span-2 space-y-1.5">
              <label className="block font-bold text-slate-700">
                {media.type === "video"
                  ? t("Video URL (MP4 / WebM / YouTube / Vimeo) ឬ Upload", "Video URL (MP4 / WebM / YouTube / Vimeo) or Upload")
                  : t("Image URL ឬ Upload", "Image URL or Upload")}
              </label>
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <input
                  type="text"
                  value={media.url}
                  onChange={(e) => setMedia((p) => ({ ...p, url: e.target.value }))}
                  placeholder={
                    media.type === "video"
                      ? "https://youtube.com/watch?v=... or https://.../video.mp4"
                      : "/hero-lineup-banner.jpg or https://..."
                  }
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-slate-900"
                />
                <label className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-bold cursor-pointer whitespace-nowrap">
                  <input
                    type="file"
                    accept={media.type === "video" ? "video/*" : "image/*"}
                    className="hidden"
                    onChange={(e) => {
                      handleFileUpload(e.target.files?.[0]);
                      e.currentTarget.value = "";
                    }}
                  />
                  <Upload className="w-3.5 h-3.5" />
                  <span>{media.type === "video" ? t("Upload វីដេអូ", "Upload Video") : t("Upload រូប", "Upload Image")}</span>
                </label>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-slate-700">
                {t("ចំណងជើង/Alt Text", "Alt Text / Title")}
              </label>
              <input
                type="text"
                value={media.alt}
                onChange={(e) => setMedia((p) => ({ ...p, alt: e.target.value }))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
              />
            </div>

            {media.type === "video" && (
              <div className="space-y-1.5">
                <label className="block font-bold text-slate-700">
                  {t("រូប Poster មុនចាក់វីដេអូ (មិនបង្ខំ)", "Poster Thumbnail URL (Optional)")}
                </label>
                <input
                  type="text"
                  value={media.poster}
                  onChange={(e) => setMedia((p) => ({ ...p, poster: e.target.value }))}
                  placeholder="/hero-lineup-banner.jpg"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-slate-900"
                />
              </div>
            )}
          </div>

          {/* Video playback options */}
          {media.type === "video" && (
            <div className="flex flex-wrap items-center gap-5 pt-2 border-t border-slate-100 text-xs font-semibold text-slate-700">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={media.autoplay}
                  onChange={(e) => setMedia((p) => ({ ...p, autoplay: e.target.checked }))}
                  className="rounded text-[#7C3AED]"
                />
                <span>{t("ចាក់ដោយស្វ័យប្រវត្តិ (Autoplay)", "Autoplay")}</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={media.muted}
                  onChange={(e) => setMedia((p) => ({ ...p, muted: e.target.checked }))}
                  className="rounded text-[#7C3AED]"
                />
                <span>{t("បិទសំឡេង (Muted)", "Muted")}</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={media.loop}
                  onChange={(e) => setMedia((p) => ({ ...p, loop: e.target.checked }))}
                  className="rounded text-[#7C3AED]"
                />
                <span>{t("ចាក់ឡើងវិញរហូត (Loop)", "Loop")}</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={media.controls}
                  onChange={(e) => setMedia((p) => ({ ...p, controls: e.target.checked }))}
                  className="rounded text-[#7C3AED]"
                />
                <span>{t("បង្ហាញប៊ូតុង Play/Pause (Controls)", "Show Controls")}</span>
              </label>
            </div>
          )}
          {/* About Page Stats Strip Editor */}
          <div className="pt-5 border-t border-slate-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-black text-slate-900">
                  {t("តួលេខសំខាន់ៗ (Stats Strip)", "Key Statistics Strip")}
                </h4>
                <p className="text-[11px] text-slate-500">
                  {t(
                    "កែប្រែតួលេខ និងអត្ថបទខ្មែរ/អង់គ្លេសដែលបង្ហាញនៅខាងក្រោម Banner លើទំព័រ /about",
                    "Edit the numbers and Khmer/English labels shown under the banner on /about."
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setMedia((prev) => ({
                    ...prev,
                    stats: [...(prev.stats || []), { value: "", label_km: "", label_en: "" }],
                  }))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-black text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t("បន្ថែមតួលេខ", "Add Stat")}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(media.stats || []).map((stat, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2 relative"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-500">
                      Stat #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setMedia((prev) => ({
                          ...prev,
                          stats: (prev.stats || []).filter((_, i) => i !== idx),
                        }))
                      }
                      title={t("លុប", "Remove")}
                      className="p-1 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={stat.value}
                    onChange={(e) =>
                      setMedia((prev) => ({
                        ...prev,
                        stats: (prev.stats || []).map((s, i) =>
                          i === idx ? { ...s, value: e.target.value } : s
                        ),
                      }))
                    }
                    placeholder={t("តួលេខ (ឧ. 50+, 3 yrs, 24/7)", "Value (e.g. 50+, 3 yrs, 24/7)")}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-black text-slate-900"
                  />
                  <input
                    type="text"
                    value={stat.label_km}
                    onChange={(e) =>
                      setMedia((prev) => ({
                        ...prev,
                        stats: (prev.stats || []).map((s, i) =>
                          i === idx ? { ...s, label_km: e.target.value } : s
                        ),
                      }))
                    }
                    placeholder={t("ចំណងជើងខ្មែរ", "Khmer label")}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                  />
                  <input
                    type="text"
                    value={stat.label_en}
                    onChange={(e) =>
                      setMedia((prev) => ({
                        ...prev,
                        stats: (prev.stats || []).map((s, i) =>
                          i === idx ? { ...s, label_en: e.target.value } : s
                        ),
                      }))
                    }
                    placeholder="English label"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

