"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Trash2,
  Save,
  Star,
  ArrowUp,
  ArrowDown,
  Loader2,
  Quote,
  Eye,
  EyeOff,
  RotateCw,
  Upload,
  Camera,
} from "lucide-react";
import { adminApi } from "./adminApi";
import { useLanguage } from "./LanguageContext";

export interface TestimonialItem {
  id: string;
  name: string;
  role_km: string;
  role_en: string;
  quote_km: string;
  quote_en: string;
  avatar: string;
  rating: number;
  active: boolean;
}

export const DEFAULT_TESTIMONIALS: TestimonialItem[] = [
  {
    id: "t-1",
    name: "សុខ វិបុល (Sok Vibol)",
    role_km: "អតិថិជនទិញរថយន្ត • សាខាភ្នំពេញ",
    role_en: "Verified Buyer • Phnom Penh HQ",
    quote_km:
      "សេវាកម្មទិញរថយន្តនៅទីនេះរហ័ស និងច្បាស់លាស់ណាស់! ខ្ញុំបានកក់ Toyota Land Cruiser តាមវេបសាយ ស្កេន Bakong KHQR ភ្លាម ប្រព័ន្ធបញ្ជាក់ការកក់ដោយស្វ័យប្រវត្តិ និងទទួលរថយន្តនៅសាខាយ៉ាងងាយស្រួល។",
    quote_en:
      "I just had the smoothest car buying experience with AutoCar DriveX! The Bakong KHQR reservation was verified instantly, the staff in Phnom Penh were super helpful, and the 2026 vehicle condition was spotless.",
    avatar:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300",
    rating: 5,
    active: true,
  },
  {
    id: "t-2",
    name: "ចាន់ ដារ៉ា (Chan Dara)",
    role_km: "អតិថិជនបង់រំលស់ • សាខាសៀមរាប",
    role_en: "Financing Client • Siem Reap Branch",
    quote_km:
      "ការគណនាប្រាក់បង់រំលស់ប្រចាំខែលើវេបសាយមានភាពច្បាស់លាស់ គ្មានថ្លៃលាក់កំបាំង។ បុគ្គលិកប្រឹក្សារហ័សទាន់ចិត្ត និងអាចតាមដានស្ថានភាពការដឹកជញ្ជូនរថយន្តបានគ្រប់ពេល។",
    quote_en:
      "Their installment calculator was transparent with zero hidden fees. The Siem Reap showroom team approved my financing quickly and I could track every delivery step online.",
    avatar:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=300",
    rating: 5,
    active: true,
  },
  {
    id: "t-3",
    name: "កញ្ញា លីនដា (Linda K.)",
    role_km: "អតិថិជនដោះដូររថយន្ត • សាខាបាត់ដំបង",
    role_en: "Trade-In Client • Battambang Branch",
    quote_km:
      "ខ្ញុំបានវាយតម្លៃដោះដូររថយន្តចាស់យករថយន្ត EV ថ្មីចំណាយពេលត្រឹមតែ ២០ នាទីប៉ុណ្ណោះ តម្លៃយុត្តិធម៌ និងមានការធានាផ្លូវការ ៣ ឆ្នាំពេញ។",
    quote_en:
      "Trading in my old sedan for a new Hybrid SUV took barely 20 minutes with a very fair valuation and full 3-year official warranty.",
    avatar:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a9a2?auto=format&fit=crop&q=80&w=300",
    rating: 5,
    active: true,
  },
];

interface AdminTestimonialsManagerProps {
  token: string;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export const AdminTestimonialsManager: React.FC<AdminTestimonialsManagerProps> = ({
  token,
  onSuccess,
  onError,
}) => {
  const { t } = useLanguage();
  const [items, setItems] = useState<TestimonialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadTestimonials = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi<{ items: TestimonialItem[] }>("/admin/testimonials", token);
      if (Array.isArray(res.items) && res.items.length > 0) {
        setItems(res.items);
      } else {
        setItems(DEFAULT_TESTIMONIALS);
      }
    } catch (err: any) {
      onError(err?.message || "Failed to load testimonials");
      setItems(DEFAULT_TESTIMONIALS);
    } finally {
      setLoading(false);
    }
  }, [token, onError]);

  useEffect(() => {
    loadTestimonials();
  }, [loadTestimonials]);

  const updateField = <K extends keyof TestimonialItem>(
    index: number,
    key: K,
    value: TestimonialItem[K]
  ) => {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, [key]: value } : it)));
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `t-${Date.now()}`,
        name: "",
        role_km: "អតិថិជនទិញរថយន្ត • សាខាភ្នំពេញ",
        role_en: "Verified Buyer • Phnom Penh HQ",
        quote_km: "",
        quote_en: "",
        avatar: "",
        rating: 5,
        active: true,
      },
    ]);
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    setItems((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy;
    });
  };

  const handleAvatarUpload = (index: number, file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onError(t("សូមជ្រើសរើសឯកសាររូបភាព (JPG, PNG, WebP)!", "Please choose an image file (JPG, PNG, WebP)."));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) return;

      const img = new Image();
      img.onload = () => {
        // Resize cleanly to max 320x320 JPEG to keep DB payload small & fast
        const maxSide = 320;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          updateField(index, "avatar", result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL("image/jpeg", 0.85);
        updateField(index, "avatar", compressed);
      };
      img.onerror = () => {
        onError(t("មិនអាចអានរូបភាពនេះបានទេ!", "Could not read this image file."));
      };
      img.src = result;
    };
    reader.onerror = () => {
      onError(t("មិនអាចបើករូបភាពនេះបានទេ!", "Could not open this image file."));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    const missing = items.find((i) => !i.name.trim() || (!i.quote_km.trim() && !i.quote_en.trim()));
    if (missing) {
      onError(
        t(
          "សូមបំពេញឈ្មោះអតិថិជន និងមតិយោបល់យ៉ាងហោចណាស់មួយភាសា!",
          "Please fill in the customer name and at least one quote (Khmer or English)."
        )
      );
      return;
    }

    setSaving(true);
    try {
      const res = await adminApi<{ items: TestimonialItem[]; message?: string }>(
        "/admin/testimonials",
        token,
        {
          method: "PUT",
          body: JSON.stringify({ items }),
        }
      );
      setItems(res.items || items);
      onSuccess(
        t(
          "រក្សាទុកមតិយោបល់អតិថិជនបានជោគជ័យ! ទំព័រដើមនឹងបង្ហាញភ្លាមៗ។",
          "Customer testimonials saved! The Home page is now updated."
        )
      );
    } catch (err: any) {
      onError(err?.message || "Failed to save testimonials");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-12 flex items-center justify-center gap-3 text-slate-500 text-sm font-medium">
        <Loader2 className="w-5 h-5 animate-spin text-[#E85002]" />
        <span>{t("កំពុងទាញយកមតិយោបល់អតិថិជន...", "Loading customer testimonials...")}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-orange-50 border border-orange-200/70 text-[#E85002] flex items-center justify-center shrink-0">
            <Quote className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900">
              {t("គ្រប់គ្រងមតិយោបល់អតិថិជន", "Customer Testimonials Manager")}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {t(
                "បន្ថែម កែប្រែ លាក់/បង្ហាញ ឬតម្រៀបលំដាប់មតិយោបល់ដែលបង្ហាញលើទំព័រដើម (Home Page)។",
                "Add, edit, hide/show, reorder, or remove customer reviews displayed on the Home page carousel."
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadTestimonials}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>{t("ផ្ទុកឡើងវិញ", "Refresh")}</span>
          </button>

          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>{t("បន្ថែមមតិថ្មី", "Add Review")}</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#E85002] hover:bg-[#C2410C] disabled:opacity-60 text-white text-xs font-extrabold whitespace-nowrap cursor-pointer transition-colors shadow-sm shadow-[#E85002]/20"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>{t("រក្សាទុក", "Save Changes")}</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {items.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center space-y-3">
          <p className="text-sm font-bold text-slate-600">
            {t("មិនទាន់មានមតិយោបល់នៅឡើយទេ", "No testimonials configured yet.")}
          </p>
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#E85002] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{t("បន្ថែមមតិដំបូង", "Add First Review")}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item, idx) => (
            <div
              key={item.id || idx}
              className={`bg-white border rounded-2xl p-5 shadow-2xs transition-all ${
                item.active ? "border-slate-200" : "border-slate-200 opacity-70 bg-slate-50/70"
              }`}
            >
              {/* Card Header Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <label
                    className="group relative w-14 h-14 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 hover:border-[#E85002] shrink-0 flex items-center justify-center text-slate-400 font-bold cursor-pointer transition-colors"
                    title={t("ចុចដើម្បីប្តូររូបថត", "Click to change photo")}
                  >
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handleAvatarUpload(idx, e.target.files?.[0]);
                        e.currentTarget.value = "";
                      }}
                    />
                    {item.avatar ? (
                      <img
                        key={item.avatar.slice(0, 64)}
                        src={item.avatar}
                        alt={item.name || "Avatar"}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{item.name?.charAt(0)?.toUpperCase() || "?"}</span>
                    )}
                    <span className="absolute inset-0 bg-black/50 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Camera className="w-4 h-4" />
                    </span>
                  </label>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-slate-400 font-mono">
                        #{idx + 1}
                      </span>
                      <span className="text-sm font-black text-slate-900">
                        {item.name || t("អតិថិជនថ្មី", "New Customer")}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          item.active
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-slate-200 text-slate-600"
                        }`}
                      >
                        {item.active ? t("កំពុងបង្ហាញ", "Visible") : t("បានលាក់", "Hidden")}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 mt-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => updateField(idx, "rating", star)}
                          className="cursor-pointer p-0.5"
                          title={`${star} stars`}
                        >
                          <Star
                            className={`w-4 h-4 ${
                              star <= item.rating
                                ? "fill-amber-400 text-amber-400"
                                : "text-slate-300"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                    title={t("ឡើងលើ", "Move Up")}
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === items.length - 1}
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                    title={t("ចុះក្រោម", "Move Down")}
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField(idx, "active", !item.active)}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {item.active ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>{t("លាក់", "Hide")}</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>{t("បង្ហាញ", "Show")}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                    title={t("លុប", "Delete")}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Form Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t("ឈ្មោះអតិថិជន *", "Customer Name *")}
                  </label>
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => updateField(idx, "name", e.target.value)}
                    placeholder="សុខ វិបុល (Sok Vibol)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#E85002] outline-none font-medium text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t("រូបថត (Upload ឬ URL)", "Avatar Photo (Upload or URL)")}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={item.avatar}
                      onChange={(e) => updateField(idx, "avatar", e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#E85002] outline-none font-medium text-slate-900"
                    />
                    <label className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-orange-50 hover:bg-[#E85002] text-[#E85002] hover:text-white border border-orange-200/80 font-bold cursor-pointer transition-colors whitespace-nowrap">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          handleAvatarUpload(idx, e.target.files?.[0]);
                          e.currentTarget.value = "";
                        }}
                      />
                      <Upload className="w-3.5 h-3.5" />
                      <span>{t("ប្តូររូប", "Upload")}</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t("តួនាទី / សាខា (ខ្មែរ)", "Role / Branch (Khmer)")}
                  </label>
                  <input
                    type="text"
                    value={item.role_km}
                    onChange={(e) => updateField(idx, "role_km", e.target.value)}
                    placeholder="អតិថិជនទិញរថយន្ត • សាខាភ្នំពេញ"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#E85002] outline-none font-medium text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t("តួនាទី / សាខា (English)", "Role / Branch (English)")}
                  </label>
                  <input
                    type="text"
                    value={item.role_en}
                    onChange={(e) => updateField(idx, "role_en", e.target.value)}
                    placeholder="Verified Buyer • Phnom Penh HQ"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#E85002] outline-none font-medium text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t("មតិយោបល់ (ខ្មែរ) *", "Quote (Khmer) *")}
                  </label>
                  <textarea
                    rows={3}
                    value={item.quote_km}
                    onChange={(e) => updateField(idx, "quote_km", e.target.value)}
                    placeholder="សរសេរមតិយោបល់ជាភាសាខ្មែរ..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#E85002] outline-none font-medium text-slate-900 resize-y"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t("មតិយោបល់ (English)", "Quote (English)")}
                  </label>
                  <textarea
                    rows={3}
                    value={item.quote_en}
                    onChange={(e) => updateField(idx, "quote_en", e.target.value)}
                    placeholder="Write review quote in English..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:border-[#E85002] outline-none font-medium text-slate-900 resize-y"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminTestimonialsManager;

