"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Plus,
  Trash2,
  Save,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Upload,
  RefreshCw,
  Image as ImageIcon,
} from "lucide-react";
import { adminApi } from "./adminApi";
import { useLanguage } from "./LanguageContext";

export interface HeroBannerItem {
  id: string;
  title_km: string;
  title_en: string;
  highlight_km: string;
  highlight_en: string;
  desc_km: string;
  desc_en: string;
  cta_km: string;
  cta_en: string;
  image: string;
  filter_target: string;
  active: boolean;
}

interface AdminBannersManagerProps {
  token: string;
  onSuccess?: (msg: string) => void;
  onError?: (msg: string) => void;
}

export const AdminBannersManager: React.FC<AdminBannersManagerProps> = ({
  token,
  onSuccess,
  onError,
}) => {
  const { t } = useLanguage();
  const [items, setItems] = useState<HeroBannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadBanners = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi<{ items: HeroBannerItem[] }>("/admin/banners", token);
      if (Array.isArray(res?.items)) {
        setItems(res.items);
      }
    } catch (e: any) {
      onError?.(e?.message || "Failed to load banners");
    } finally {
      setLoading(false);
    }
  }, [token, onError]);

  useEffect(() => {
    loadBanners();
  }, [loadBanners]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await adminApi<{ items: HeroBannerItem[]; message: string }>(
        "/admin/banners",
        token,
        {
          method: "PUT",
          body: JSON.stringify({ items }),
        }
      );
      if (Array.isArray(res?.items)) setItems(res.items);
      onSuccess?.(
        t(
          "បានរក្សាទុក Banner Slide រួចរាល់! ទំព័រដើមនឹងអាប់ដេតភ្លាមៗ។",
          "Hero banners saved! Home page updated in real time."
        )
      );
    } catch (e: any) {
      onError?.(e?.message || "Failed to save banners");
    } finally {
      setSaving(false);
    }
  };

  const addSlide = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `banner-${Date.now()}`,
        title_km: "រថយន្តស៊េរីថ្មី",
        title_en: "New Arrival Vehicles",
        highlight_km: "គុណភាពខ្ពស់ & តម្លៃពិសេស",
        highlight_en: "Premium Quality & Great Value",
        desc_km: "អញ្ជើញមកមើល និងសាកល្បងបើកបរនៅសាខារបស់យើងថ្ងៃនេះ។",
        desc_en: "Visit any official showroom today to explore and test drive.",
        cta_km: "មើលរថយន្តទាំងអស់",
        cta_en: "Explore Vehicles",
        image: "/hero-lineup-banner.jpg",
        filter_target: "all",
        active: true,
      },
    ]);
  };

  const updateSlide = (idx: number, patch: Partial<HeroBannerItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const removeSlide = (idx: number) => {
    if (items.length <= 1) {
      onError?.(t("ត្រូវមាន Banner យ៉ាងតិច ១ ស្លាយ។", "At least 1 banner slide is required."));
      return;
    }
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const moveSlide = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleUploadImage = (idx: number, file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onError?.(t("សូមជ្រើសរើសឯកសាររូបភាព!", "Please select an image file."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1400;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        updateSlide(idx, { image: dataUrl });
        onSuccess?.(t("បានផ្ទុករូបភាព Banner! ចុច Save ដើម្បីរក្សាទុក។", "Banner image loaded! Click Save to publish."));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#7C3AED]" />
            <span>{t("គ្រប់គ្រង Banner Slide លើទំព័រដើម", "Home Hero Banner Slides")}</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {t(
              "បន្ថែម កែ លុប លាក់/បង្ហាញ ឬប្តូររូបភាព — ទំព័រដើមអាប់ដេតភ្លាមៗបែប Real-Time។",
              "Add, edit, hide, reorder, or upload images — updates live on the Home page."
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={loadBanners}
            disabled={loading}
            className="px-3 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{t("ផ្ទុកឡើងវិញ", "Refresh")}</span>
          </button>

          <button
            type="button"
            onClick={addSlide}
            className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t("បន្ថែម Slide ថ្មី", "Add Slide")}</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? t("កំពុងរក្សាទុក...", "Saving...") : t("រក្សាទុក Banners", "Save Banners")}</span>
          </button>
        </div>
      </div>

      {/* Slides List */}
      <div className="space-y-4">
        {items.map((slide, idx) => (
          <div
            key={slide.id}
            className={`bg-white rounded-2xl border p-5 space-y-4 ${
              slide.active ? "border-slate-200" : "border-slate-200/60 opacity-70"
            }`}
          >
            {/* Card Top Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-[#7C3AED]/15 text-[#7C3AED] text-xs font-bold">
                  Slide #{idx + 1}
                </span>
                <span className="text-xs font-semibold text-slate-700 truncate max-w-[260px]">
                  {slide.title_km || slide.title_en}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => moveSlide(idx, -1)}
                  disabled={idx === 0}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                  title="Move Up"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveSlide(idx, 1)}
                  disabled={idx === items.length - 1}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-35 cursor-pointer"
                  title="Move Down"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => updateSlide(idx, { active: !slide.active })}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                    slide.active
                      ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                      : "bg-slate-100 border-slate-200 text-slate-600"
                  }`}
                >
                  {slide.active ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{slide.active ? t("បង្ហាញ", "Visible") : t("លាក់", "Hidden")}</span>
                </button>
                <button
                  type="button"
                  onClick={() => removeSlide(idx)}
                  className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 cursor-pointer"
                  title="Delete Slide"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Body Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Image Preview & Upload */}
              <div className="lg:col-span-4 space-y-2.5">
                <div className="h-44 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden">
                  <img
                    src={slide.image || "/hero-lineup-banner.jpg"}
                    alt={slide.title_en}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex gap-2">
                  <label className="shrink-0 px-3 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t("Upload រូប", "Upload")}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        handleUploadImage(idx, e.target.files?.[0]);
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={slide.image}
                    onChange={(e) => updateSlide(idx, { image: e.target.value })}
                    placeholder="Image URL (/angles/... or https://...)"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                </div>
              </div>

              {/* Text Fields */}
              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 block">
                  <span className="text-[11px] font-semibold text-slate-600">Title (KM)</span>
                  <input
                    type="text"
                    value={slide.title_km}
                    onChange={(e) => updateSlide(idx, { title_km: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-[11px] font-semibold text-slate-600">Title (EN)</span>
                  <input
                    type="text"
                    value={slide.title_en}
                    onChange={(e) => updateSlide(idx, { title_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-[11px] font-semibold text-slate-600">Highlight Blue Line (KM)</span>
                  <input
                    type="text"
                    value={slide.highlight_km}
                    onChange={(e) => updateSlide(idx, { highlight_km: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-[11px] font-semibold text-slate-600">Highlight Blue Line (EN)</span>
                  <input
                    type="text"
                    value={slide.highlight_en}
                    onChange={(e) => updateSlide(idx, { highlight_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-[11px] font-semibold text-slate-600">Description (KM)</span>
                  <textarea
                    rows={2}
                    value={slide.desc_km}
                    onChange={(e) => updateSlide(idx, { desc_km: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="text-[11px] font-semibold text-slate-600">Description (EN)</span>
                  <textarea
                    rows={2}
                    value={slide.desc_en}
                    onChange={(e) => updateSlide(idx, { desc_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                </label>

                <label className="space-y-1 block">
                  <span className="text-[11px] font-semibold text-slate-600">Button Text (KM)</span>
                  <input
                    type="text"
                    value={slide.cta_km}
                    onChange={(e) => updateSlide(idx, { cta_km: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1 block">
                    <span className="text-[11px] font-semibold text-slate-600">Button Text (EN)</span>
                    <input
                      type="text"
                      value={slide.cta_en}
                      onChange={(e) => updateSlide(idx, { cta_en: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[11px] font-semibold text-slate-600">Filter Target</span>
                    <select
                      value={slide.filter_target || "all"}
                      onChange={(e) => updateSlide(idx, { filter_target: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none cursor-pointer"
                    >
                      <option value="all">All Vehicles</option>
                      <option value="suv">SUV</option>
                      <option value="sedan">Sedan</option>
                      <option value="truck">Truck / Pickup</option>
                      <option value="ev">EV & Hybrid</option>
                      <option value="new">New Condition</option>
                    </select>
                  </label>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

