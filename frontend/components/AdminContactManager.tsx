"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  MessageCircle,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  Inbox,
  Settings,
  RefreshCw,
} from "lucide-react";
import { adminApi } from "./adminApi";
import { useLanguage } from "./LanguageContext";
import { useRealtimeEvents } from "@/lib/realtime";

export interface ContactShowroom {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
}

export interface ContactPageInfo {
  eyebrow_km: string;
  eyebrow_en: string;
  title_km: string;
  title_en: string;
  subtitle_km: string;
  subtitle_en: string;
  hotline: string;
  hotline_sub_km: string;
  hotline_sub_en: string;
  telegram_handle: string;
  telegram_url: string;
  telegram_sub_km: string;
  telegram_sub_en: string;
  email: string;
  email_sub_km: string;
  email_sub_en: string;
  hours_km: string;
  hours_en: string;
  hours_sub_km: string;
  hours_sub_en: string;
  showrooms: ContactShowroom[];
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  email: string;
  branch_name: string;
  topic: string;
  message: string;
  status: "NEW" | "READ" | "RESOLVED";
  created_at: string;
}

const DEFAULT_INFO: ContactPageInfo = {
  eyebrow_km: "ទំនាក់ទំនង",
  eyebrow_en: "CONTACT US",
  title_km: "យើងរង់ចាំជួយអ្នក",
  title_en: "We’re here to help.",
  subtitle_km:
    "មានសំណួរអំពីរថយន្ត ការបង់រំលស់ ការដោះដូរ ឬចង់ណាត់ជួបមើលរថយន្តផ្ទាល់? ផ្ញើសារមកយើងបានគ្រប់ពេល។",
  subtitle_en:
    "Questions about a vehicle, financing, trade-in, or scheduling a showroom visit? Send us a message anytime.",
  hotline: "+855 23 888 999",
  hotline_sub_km: "ឆ្លើយតបរហ័ស 8:00 AM – 6:30 PM",
  hotline_sub_en: "Fast response 8:00 AM – 6:30 PM",
  telegram_handle: "@autocardrivex",
  telegram_url: "https://t.me/autocardrivex",
  telegram_sub_km: "ជជែកផ្ទាល់ជាមួយក្រុមការងារលក់",
  telegram_sub_en: "Chat directly with our sales team",
  email: "support@autocardrivex.com",
  email_sub_km: "សម្រាប់សំណួរទូទៅ & ភាពជាដៃគូ",
  email_sub_en: "General inquiries & partnerships",
  hours_km: "ច័ន្ទ – អាទិត្យ • 8:00 – 18:30",
  hours_en: "Mon – Sun • 8:00 AM – 6:30 PM",
  hours_sub_km: "បើកបម្រើជារៀងរាល់ថ្ងៃ",
  hours_sub_en: "Open 7 days a week",
  showrooms: [],
};

interface AdminContactManagerProps {
  token: string;
  onSuccess?: (msg: string) => void;
  onError?: (msg: string) => void;
}

export const AdminContactManager: React.FC<AdminContactManagerProps> = ({
  token,
  onSuccess,
  onError,
}) => {
  const { t } = useLanguage();
  const [subTab, setSubTab] = useState<"messages" | "settings">("messages");
  const [info, setInfo] = useState<ContactPageInfo>(DEFAULT_INFO);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [infoRes, msgRes] = await Promise.all([
        adminApi<{ data: ContactPageInfo }>("/admin/contact-info", token),
        adminApi<{ data: ContactMessage[] }>("/admin/contact-messages", token),
      ]);
      if (infoRes?.data) setInfo(infoRes.data);
      if (Array.isArray(msgRes?.data)) setMessages(msgRes.data);
    } catch (e: any) {
      onError?.(e?.message || "Failed to load contact data");
    } finally {
      setLoading(false);
    }
  }, [token, onError]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useRealtimeEvents(["contact_messages", "contact_info"], () => {
    loadAll();
  });

  const handleSaveInfo = async () => {
    setSaving(true);
    try {
      const res = await adminApi<{ data: ContactPageInfo; message: string }>(
        "/admin/contact-info",
        token,
        {
          method: "PUT",
          body: JSON.stringify(info),
        }
      );
      if (res?.data) setInfo(res.data);
      onSuccess?.(
        t("បានរក្សាទុកព័ត៌មានទំនាក់ទំនងរួចរាល់!", "Contact page settings saved!")
      );
    } catch (e: any) {
      onError?.(e?.message || "Failed to save contact settings");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: "NEW" | "READ" | "RESOLVED") => {
    try {
      const res = await adminApi<{ data: ContactMessage[] }>(
        `/admin/contact-messages/${encodeURIComponent(id)}`,
        token,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );
      if (Array.isArray(res?.data)) setMessages(res.data);
      onSuccess?.(t("បានធ្វើបច្ចុប្បន្នភាពស្ថានភាពសារ", "Message status updated"));
    } catch (e: any) {
      onError?.(e?.message || "Failed to update message");
    }
  };

  const handleDeleteMessage = async (id: string) => {
    try {
      const res = await adminApi<{ data: ContactMessage[] }>(
        `/admin/contact-messages/${encodeURIComponent(id)}`,
        token,
        { method: "DELETE" }
      );
      if (Array.isArray(res?.data)) setMessages(res.data);
      onSuccess?.(t("បានលុបសាររួចរាល់", "Message deleted"));
    } catch (e: any) {
      onError?.(e?.message || "Failed to delete message");
    }
  };

  const addShowroom = () => {
    setInfo((prev) => ({
      ...prev,
      showrooms: [
        ...(prev.showrooms || []),
        {
          id: `br-${Date.now()}`,
          name: "New Showroom Branch",
          city: "Phnom Penh",
          address: "",
          phone: "",
        },
      ],
    }));
  };

  const updateShowroom = (id: string, patch: Partial<ContactShowroom>) => {
    setInfo((prev) => ({
      ...prev,
      showrooms: (prev.showrooms || []).map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const removeShowroom = (id: string) => {
    setInfo((prev) => ({
      ...prev,
      showrooms: (prev.showrooms || []).filter((s) => s.id !== id),
    }));
  };

  const newCount = messages.filter((m) => m.status === "NEW").length;

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab("messages")}
            className={`px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              subTab === "messages"
                ? "bg-[#7C3AED] text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            <span>{t("សារពីអតិថិជន", "Customer Messages")}</span>
            {newCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-white text-[#120B21] text-[10px] font-bold">
                {newCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setSubTab("settings")}
            className={`px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
              subTab === "settings"
                ? "bg-[#7C3AED] text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>{t("កំណត់ព័ត៌មានទំព័រទំនាក់ទំនង", "Contact Page Settings")}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={loadAll}
          disabled={loading}
          className="px-3.5 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>{t("ផ្ទុកឡើងវិញ", "Refresh")}</span>
        </button>
      </div>

      {/* INBOX MESSAGES */}
      {subTab === "messages" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          {messages.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              {loading
                ? t("កំពុងទាញទិន្នន័យ...", "Loading messages...")
                : t("មិនទាន់មានសារពីអតិថិជននៅឡើយទេ។", "No customer messages yet.")}
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col md:flex-row md:items-start justify-between gap-4"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">{msg.name}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        msg.status === "NEW"
                          ? "bg-blue-50 text-blue-700 border-blue-200"
                          : msg.status === "RESOLVED"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      {msg.status}
                    </span>
                    <span className="text-[11px] text-slate-500">{msg.topic}</span>
                    {msg.branch_name && (
                      <span className="text-[11px] text-slate-500">• {msg.branch_name}</span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <a
                      href={`tel:${msg.phone.replace(/\s+/g, "")}`}
                      className="inline-flex items-center gap-1 font-medium hover:underline"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {msg.phone}
                    </a>
                    {msg.email && (
                      <a
                        href={`mailto:${msg.email}`}
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        {msg.email}
                      </a>
                    )}
                    <span className="text-[11px] text-slate-400">
                      {msg.created_at ? new Date(msg.created_at).toLocaleString() : ""}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pt-1 whitespace-pre-wrap">
                    {msg.message}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {msg.status !== "RESOLVED" && (
                    <button
                      type="button"
                      onClick={() => handleUpdateStatus(msg.id, "RESOLVED")}
                      className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-1 cursor-pointer hover:opacity-90"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t("បានដោះស្រាយ", "Resolve")}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteMessage(msg.id)}
                    className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 cursor-pointer hover:opacity-90"
                    title={t("លុប", "Delete")}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* SETTINGS EDITOR */}
      {subTab === "settings" && (
        <div className="space-y-5">
          {/* Direct Contact Channels */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              {t("ព័ត៌មានទំនាក់ទំនងផ្ទាល់", "Direct Contact Information")}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" /> Hotline Phone
                </span>
                <input
                  type="text"
                  value={info.hotline}
                  onChange={(e) => setInfo((p) => ({ ...p, hotline: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" /> Email
                </span>
                <input
                  type="email"
                  value={info.email}
                  onChange={(e) => setInfo((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5" /> Telegram Username
                </span>
                <input
                  type="text"
                  value={info.telegram_handle}
                  onChange={(e) => setInfo((p) => ({ ...p, telegram_handle: e.target.value }))}
                  placeholder="@autocardrivex"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5" /> Telegram Link URL
                </span>
                <input
                  type="text"
                  value={info.telegram_url}
                  onChange={(e) => setInfo((p) => ({ ...p, telegram_url: e.target.value }))}
                  placeholder="https://t.me/autocardrivex"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Opening Hours (KM)
                </span>
                <input
                  type="text"
                  value={info.hours_km}
                  onChange={(e) => setInfo((p) => ({ ...p, hours_km: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Opening Hours (EN)
                </span>
                <input
                  type="text"
                  value={info.hours_en}
                  onChange={(e) => setInfo((p) => ({ ...p, hours_en: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                />
              </label>
            </div>
          </div>

          {/* Page Heading */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              {t("ចំណងជើងទំព័រទំនាក់ទំនង", "Contact Page Heading")}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Title (KM)</span>
                <input
                  type="text"
                  value={info.title_km}
                  onChange={(e) => setInfo((p) => ({ ...p, title_km: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Title (EN)</span>
                <input
                  type="text"
                  value={info.title_en}
                  onChange={(e) => setInfo((p) => ({ ...p, title_en: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Subtitle (KM)</span>
                <textarea
                  rows={2}
                  value={info.subtitle_km}
                  onChange={(e) => setInfo((p) => ({ ...p, subtitle_km: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-xs font-semibold text-slate-700">Subtitle (EN)</span>
                <textarea
                  rows={2}
                  value={info.subtitle_en}
                  onChange={(e) => setInfo((p) => ({ ...p, subtitle_en: e.target.value }))}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                />
              </label>
            </div>
          </div>

          {/* Showrooms Manager */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <span>{t("សាខាតាំងបង្ហាញផ្លូវការ", "Official Showrooms")}</span>
              </h3>
              <button
                type="button"
                onClick={addShowroom}
                className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t("បន្ថែមសាខា", "Add Showroom")}</span>
              </button>
            </div>

            <div className="space-y-3">
              {(info.showrooms || []).map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
                >
                  <label className="md:col-span-3 space-y-1 block">
                    <span className="text-[11px] font-semibold text-slate-600">Name</span>
                    <input
                      type="text"
                      value={s.name}
                      onChange={(e) => updateShowroom(s.id, { name: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs outline-none"
                    />
                  </label>
                  <label className="md:col-span-2 space-y-1 block">
                    <span className="text-[11px] font-semibold text-slate-600">City</span>
                    <input
                      type="text"
                      value={s.city}
                      onChange={(e) => updateShowroom(s.id, { city: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs outline-none"
                    />
                  </label>
                  <label className="md:col-span-4 space-y-1 block">
                    <span className="text-[11px] font-semibold text-slate-600">Address</span>
                    <input
                      type="text"
                      value={s.address}
                      onChange={(e) => updateShowroom(s.id, { address: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs outline-none"
                    />
                  </label>
                  <label className="md:col-span-2 space-y-1 block">
                    <span className="text-[11px] font-semibold text-slate-600">Phone</span>
                    <input
                      type="text"
                      value={s.phone}
                      onChange={(e) => updateShowroom(s.id, { phone: e.target.value })}
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs outline-none"
                    />
                  </label>
                  <div className="md:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeShowroom(s.id)}
                      className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 cursor-pointer"
                      title={t("លុប", "Delete")}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSaveInfo}
              disabled={saving}
              className="px-6 py-2.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? t("កំពុងរក្សាទុក...", "Saving...") : t("រក្សាទុកការកំណត់", "Save Contact Settings")}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
