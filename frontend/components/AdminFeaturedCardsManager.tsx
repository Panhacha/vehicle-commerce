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
  LayoutGrid,
} from "lucide-react";
import { adminApi } from "./adminApi";
import { useLanguage } from "./LanguageContext";
import { API_BASE } from "@/lib/api";

export interface HomeFeaturedCardItem {
  id: string;
  brand: string;
  title: string;
  subtitle: string;
  image: string;
  link_url: string;
  active: boolean;
}

interface AdminFeaturedCardsManagerProps {
  token: string;
  onSuccess?: (msg: string) => void;
  onError?: (msg: string) => void;
}

export const AdminFeaturedCardsManager: React.FC<AdminFeaturedCardsManagerProps> = ({
  token,
  onSuccess,
  onError,
}) => {
  const { t } = useLanguage();
  const [items, setItems] = useState<HomeFeaturedCardItem[]>([]);
  const [catalog, setCatalog] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadCatalog = useCallback(async () => {
    try {
      const prodRes = await fetch(`${API_BASE}/products`, { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);
      const list = Array.isArray(prodRes?.data)
        ? prodRes.data
        : Array.isArray(prodRes)
        ? prodRes
        : [];
      setCatalog(list);
      return list;
    } catch {
      return [];
    }
  }, []);

  const syncFromStore = async () => {
    const list = catalog.length > 0 ? catalog : await loadCatalog();
    if (!list.length) {
      onError?.(t("រកមិនឃើញរថយន្តក្នុងស្តុកទេ", "No vehicles found in store."));
      return;
    }
    const top4: HomeFeaturedCardItem[] = list.slice(0, 4).map((p: any, i: number) => ({
      id: p.id || `fc-${i + 1}`,
      brand: (p.brand || "TOYOTA").toUpperCase(),
      title: p.name || `Vehicle ${i + 1}`,
      subtitle: `From $${Number(p.base_price || 0).toLocaleString()} · ${p.body_type || "SUV"} · ${p.year || 2026}`,
      image: (Array.isArray(p.images) && p.images[0]) || "/angles/suv_34.jpg",
      link_url: p.id ? `/product/${p.id}` : "/shop",
      active: true,
    }));
    setItems(top4);
    onSuccess?.(
      t(
        "បានទាញរថយន្ត ៤ គ្រឿងពីស្តុកមកដាក់ស្រាប់! សូមកែរូប/អត្ថបទ ហើយចុច Save Cards។",
        "Synced top 4 vehicles from store! Edit photo/text and click Save Cards."
      )
    );
  };

  const loadCards = useCallback(async () => {
    setLoading(true);
    try {
      const [res, list] = await Promise.all([
        adminApi<{ items: HomeFeaturedCardItem[] }>("/admin/featured-cards", token),
        loadCatalog(),
      ]);
      if (Array.isArray(res?.items) && res.items.length > 0) {
        setItems(res.items);
      } else {
        const top4: HomeFeaturedCardItem[] = list.slice(0, 4).map((p: any, i: number) => ({
          id: p.id || `fc-${i + 1}`,
          brand: (p.brand || "TOYOTA").toUpperCase(),
          title: p.name || `Vehicle ${i + 1}`,
          subtitle: `From $${Number(p.base_price || 0).toLocaleString()} · ${p.body_type || "SUV"} · ${p.year || 2026}`,
          image: (Array.isArray(p.images) && p.images[0]) || "/angles/suv_34.jpg",
          link_url: p.id ? `/product/${p.id}` : "/shop",
          active: true,
        }));
        setItems(top4);
      }
    } catch (e: any) {
      onError?.(e?.message || "Failed to load popular vehicles");
    } finally {
      setLoading(false);
    }
  }, [token, onError, loadCatalog]);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await adminApi<{ items: HomeFeaturedCardItem[]; message: string }>(
        "/admin/featured-cards",
        token,
        {
          method: "PUT",
          body: JSON.stringify({ items }),
        }
      );
      if (Array.isArray(res?.items)) setItems(res.items);
      onSuccess?.(
        t(
          "បានរក្សាទុកកាតទំព័រដើមរួចរាល់! ទំព័រដើមអាប់ដេតភ្លាមៗ។",
          "Home cards saved! Storefront updated in real time."
        )
      );
    } catch (e: any) {
      onError?.(e?.message || "Failed to save home cards");
    } finally {
      setSaving(false);
    }
  };

  const addCard = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `fc-${Date.now()}`,
        brand: "TOYOTA",
        title: "New Featured Car",
        subtitle: "From $35,000 · SUV · 2026",
        image: "/angles/suv_34.jpg",
        link_url: "/shop",
        active: true,
      },
    ]);
  };

  const updateCard = (idx: number, patch: Partial<HomeFeaturedCardItem>) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  };

  const removeCard = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const moveCard = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    setItems((prev) => {
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleUploadImage = (idx: number, file?: File) => {
    if (!file || !file.type.startsWith("image/")) {
      onError?.(t("សូមជ្រើសរើសឯកសាររូបភាព!", "Please select an image file."));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1000;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.84);
        updateCard(idx, { image: dataUrl });
        onSuccess?.(t("បានផ្ទុករូបភាព! ចុច Save ដើម្បីរក្សាទុក។", "Image loaded! Click Save to publish."));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-[#7C3AED]" />
            <span>{t("គ្រប់គ្រងកាតរថយន្តទំព័រដើម (Popular Vehicles)", "Home Featured Vehicle Cards")}</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {t(
              "បើទទេ ប្រព័ន្ធនឹងបង្ហាញរថយន្ត ៤ គ្រឿងដំបូងពីស្តុកដោយស្វ័យប្រវត្តិ។",
              "When empty, the Home page automatically shows the top 4 vehicles from inventory."
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={loadCards}
            disabled={loading}
            className="px-3 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>{t("ផ្ទុកឡើងវិញ", "Refresh")}</span>
          </button>

          <button
            type="button"
            onClick={syncFromStore}
            disabled={loading}
            className="px-3.5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t("ទាញពីស្តុក (4 ឡាន)", "Sync from Store")}</span>
          </button>

          <button
            type="button"
            onClick={addCard}
            className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t("បន្ថែមកាតថ្មី", "Add Card")}</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? t("កំពុងរក្សាទុក...", "Saving...") : t("រក្សាទុកកាត", "Save Cards")}</span>
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">
            {t(
              "មិនទាន់មានកាតកំណត់ផ្ទាល់ខ្លួនទេ — ទំព័រដើមកំពុងបង្ហាញរថយន្ត ៤ គ្រឿងដំបូងពីស្តុកដោយស្វ័យប្រវត្តិ។",
              "No custom cards yet — Home page is automatically showing the top 4 vehicles from stock."
            )}
          </p>
          <button
            type="button"
            onClick={addCard}
            className="px-5 py-2.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t("បង្កើតកាតដំបូង", "Create First Card")}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {items.map((card, idx) => (
            <div
              key={card.id}
              className={`bg-white rounded-2xl border p-4 space-y-3 ${
                card.active ? "border-slate-200" : "border-slate-200/60 opacity-70"
              }`}
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                <span className="px-2.5 py-1 rounded-full bg-[#7C3AED]/15 text-[#7C3AED] text-[11px] font-bold">
                  {String(idx + 1).padStart(2, "0")} / {card.brand || "BRAND"}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveCard(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveCard(idx, 1)}
                    disabled={idx === items.length - 1}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateCard(idx, { active: !card.active })}
                    className={`px-2 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                      card.active
                        ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                        : "bg-slate-100 border-slate-200 text-slate-600"
                    }`}
                  >
                    {card.active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                    <span>{card.active ? t("បង្ហាញ", "On") : t("លាក់", "Off")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeCard(idx)}
                    className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                {/* Live portrait preview */}
                <div className="sm:col-span-4 space-y-2">
                  <div className="relative h-44 rounded-2xl overflow-hidden bg-slate-900">
                    <img
                      src={card.image || "/angles/suv_34.jpg"}
                      alt={card.title}
                      className="w-full h-full object-cover object-center"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/10" />
                    <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/55 text-white text-[9px] font-semibold uppercase">
                      {String(idx + 1).padStart(2, "0")} / {card.brand || "BRAND"}
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-3 text-left">
                      <div className="text-xs font-bold text-white truncate">{card.title}</div>
                      <div className="text-[10px] text-white/80 truncate">{card.subtitle}</div>
                    </div>
                  </div>
                  <label className="w-full px-3 py-1.5 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t("Upload រូប", "Upload Photo")}</span>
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
                </div>

                {/* Fields */}
                <div className="sm:col-span-8 space-y-2.5">
                  {catalog.length > 0 && (
                    <label className="space-y-1 block">
                      <span className="text-[11px] font-semibold text-slate-600">
                        {t("ជ្រើសរថយន្តពីស្តុក (Auto-fill)", "Pick Vehicle from Store (Auto-fill)")}
                      </span>
                      <select
                        value=""
                        onChange={(e) => {
                          const p = catalog.find((x: any) => String(x.id) === e.target.value);
                          if (!p) return;
                          updateCard(idx, {
                            brand: (p.brand || "TOYOTA").toUpperCase(),
                            title: p.name || card.title,
                            subtitle: `From $${Number(p.base_price || 0).toLocaleString()} · ${p.body_type || "SUV"} · ${p.year || 2026}`,
                            image: (Array.isArray(p.images) && p.images[0]) || card.image,
                            link_url: p.id ? `/product/${p.id}` : card.link_url,
                          });
                        }}
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs outline-none cursor-pointer"
                      >
                        <option value="">
                          {t("— ជ្រើសរថយន្តដើម្បីបំពេញស្វ័យប្រវត្តិ —", "— Choose a vehicle to auto-fill —")}
                        </option>
                        {catalog.map((p: any) => (
                          <option key={p.id} value={p.id}>
                            {p.brand} — {p.name} (${Number(p.base_price || 0).toLocaleString()})
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="space-y-1 block">
                      <span className="text-[11px] font-semibold text-slate-600">Badge Brand</span>
                      <input
                        type="text"
                        value={card.brand}
                        onChange={(e) => updateCard(idx, { brand: e.target.value })}
                        placeholder="TOYOTA"
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs outline-none"
                      />
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-[11px] font-semibold text-slate-600">Title</span>
                      <input
                        type="text"
                        value={card.title}
                        onChange={(e) => updateCard(idx, { title: e.target.value })}
                        placeholder="BMW 330i"
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs outline-none"
                      />
                    </label>
                  </div>
                  <label className="space-y-1 block">
                    <span className="text-[11px] font-semibold text-slate-600">Subtitle (Price · Type · Year)</span>
                    <input
                      type="text"
                      value={card.subtitle}
                      onChange={(e) => updateCard(idx, { subtitle: e.target.value })}
                      placeholder="From $35,000 · SUV · 2025"
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs outline-none"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[11px] font-semibold text-slate-600">Image URL</span>
                    <input
                      type="text"
                      value={card.image}
                      onChange={(e) => updateCard(idx, { image: e.target.value })}
                      placeholder="/angles/suv_34.jpg or https://..."
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs outline-none"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[11px] font-semibold text-slate-600">Click Link URL</span>
                    <input
                      type="text"
                      value={card.link_url}
                      onChange={(e) => updateCard(idx, { link_url: e.target.value })}
                      placeholder="/shop or /product/..."
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs outline-none"
                    />
                  </label>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

