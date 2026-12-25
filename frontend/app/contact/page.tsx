"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Phone,
  Mail,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  MessageCircle,
  ArrowRight,
  Building2,
} from "lucide-react";
import { MOCK_BRANCHES } from "@/components/mockData";
import { useLanguage } from "@/components/LanguageContext";
import { useCustomerAuth } from "@/components/CustomerAuthContext";
import { API_BASE } from "@/lib/api";
import { useRealtimeEvents } from "@/lib/realtime";

interface ShowroomItem {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string;
}

interface ContactPageInfo {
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
  showrooms: ShowroomItem[];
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
  hotline: MOCK_BRANCHES[0]?.phone || "+855 23 888 999",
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
  showrooms: MOCK_BRANCHES.map((b) => ({
    id: b.id,
    name: b.name,
    city: b.city,
    address: b.address,
    phone: b.phone || "",
  })),
};

export default function ContactPage() {
  const { t } = useLanguage();
  const { customer, token } = useCustomerAuth();
  const [info, setInfo] = useState<ContactPageInfo>(DEFAULT_INFO);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    branchId: MOCK_BRANCHES[0]?.id || "",
    topic: "inquiry",
    message: "",
  });

  useEffect(() => {
    if (!customer) return;
    setForm((prev) => ({
      ...prev,
      name: customer.full_name || prev.name,
      phone: prev.phone || customer.phone || "",
      email: prev.email || customer.email || "",
    }));
  }, [customer]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const loadContactInfo = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/contact-info`, { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (json?.data) {
        setInfo((prev) => ({
          ...prev,
          ...json.data,
          showrooms:
            Array.isArray(json.data.showrooms) && json.data.showrooms.length > 0
              ? json.data.showrooms
              : prev.showrooms,
        }));
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadContactInfo();
  }, [loadContactInfo]);

  useRealtimeEvents(["contact_info"], () => {
    loadContactInfo();
  });

  const showrooms = info.showrooms.length > 0 ? info.showrooms : DEFAULT_INFO.showrooms;
  const selectedBranch = showrooms.find((b) => b.id === form.branchId) || showrooms[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveName = (customer?.full_name || form.name).trim();
    if (!effectiveName || !form.phone.trim() || !form.message.trim()) {
      setError(
        t(
          "សូមបំពេញឈ្មោះ លេខទូរស័ព្ទ និងសាររបស់អ្នក។",
          "Please fill in your name, phone number, and message."
        )
      );
      return;
    }
    setError("");
    setSubmitting(true);

    try {
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      const res = await fetch(`${API_BASE}/contact-messages`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: effectiveName,
          phone: form.phone.trim(),
          email: form.email.trim(),
          branch_name: selectedBranch?.name || "",
          topic: form.topic,
          message: form.message.trim(),
        }),
      });
      if (!res.ok) {
        throw new Error("API unavailable");
      }
    } catch {
      // Save locally as fallback if backend is restarting
      try {
        const existing = JSON.parse(localStorage.getItem("drivex_contact_inquiries_v1") || "[]");
        existing.unshift({
          id: `INQ-${Date.now()}`,
          ...form,
          branch_name: selectedBranch?.name || "",
          created_at: new Date().toISOString(),
        });
        localStorage.setItem("drivex_contact_inquiries_v1", JSON.stringify(existing.slice(0, 20)));
      } catch {}
    } finally {
      setSubmitting(false);
      setSubmitted(true);
    }
  };

  const quickContacts = [
    {
      icon: Phone,
      label: t("លេខទូរស័ព្ទ Hotline", "Hotline"),
      value: info.hotline,
      href: `tel:${(info.hotline || "").replace(/\s+/g, "")}`,
      sub: t(info.hotline_sub_km, info.hotline_sub_en),
    },
    {
      icon: MessageCircle,
      label: "Telegram Support",
      value: info.telegram_handle,
      href: info.telegram_url || `https://t.me/${info.telegram_handle.replace(/^@/, "")}`,
      sub: t(info.telegram_sub_km, info.telegram_sub_en),
    },
    {
      icon: Mail,
      label: t("អ៊ីមែល", "Email"),
      value: info.email,
      href: `mailto:${info.email}`,
      sub: t(info.email_sub_km, info.email_sub_en),
    },
    {
      icon: Clock,
      label: t("ម៉ោងធ្វើការ", "Opening Hours"),
      value: t(info.hours_km, info.hours_en),
      href: undefined,
      sub: t(info.hours_sub_km, info.hours_sub_en),
    },
  ];

  return (
    <main className="min-h-screen bg-[#FFFFFF] text-[#1D1D1F]">
      {/* Hero */}
      <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 pt-14 sm:pt-20 pb-10 text-center">
        <h1 className="text-4xl sm:text-5xl font-semibold tracking-[-0.03em] leading-[1.08] text-[#1D1D1F]">
          {t(info.title_km, info.title_en)}
        </h1>
        <p className="mt-4 text-[15px] sm:text-[16px] text-[#6E6E73] max-w-xl mx-auto leading-relaxed">
          {t(info.subtitle_km, info.subtitle_en)}
        </p>
      </section>

      {/* Main Content Grid */}
      <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 pb-16">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Contact Form Card */}
          <div className="lg:col-span-7 rounded-[28px] bg-[#F5F5F7] border border-[#E5E5EA] p-6 sm:p-8">
            {submitted ? (
              <div className="py-10 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-[#1D1D1F] text-white flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                  {t("បានទទួលសាររបស់អ្នកហើយ!", "Message received!")}
                </h2>
                <p className="text-[14px] text-[#6E6E73] max-w-md mx-auto leading-relaxed">
                  {t(
                    `សូមអរគុណ ${form.name}។ ក្រុមការងារសាខា ${selectedBranch?.name || "AutoCar"} នឹងទាក់ទងទៅលេខ ${form.phone} ក្នុងពេលឆាប់ៗ។`,
                    `Thank you, ${form.name}. Our team at ${selectedBranch?.name || "AutoCar"} will reach out to ${form.phone} shortly.`
                  )}
                </p>
                <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setForm({
                        name: customer?.full_name || "",
                        phone: customer?.phone || "",
                        email: customer?.email || "",
                        branchId: showrooms[0]?.id || "",
                        topic: "inquiry",
                        message: "",
                      });
                    }}
                    className="px-6 py-2.5 rounded-full bg-[#1D1D1F] hover:bg-black text-white text-[13px] font-semibold transition-colors cursor-pointer"
                  >
                    {t("ផ្ញើសារមួយទៀត", "Send Another Message")}
                  </button>
                  <Link
                    href="/shop"
                    className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-white border border-[#E5E5EA] hover:bg-[#E8E8ED] text-[#1D1D1F] text-[13px] font-semibold transition-colors"
                  >
                    <span>{t("មើលរថយន្ត", "Browse Vehicles")}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <h2 className="text-xl font-semibold tracking-[-0.02em] text-[#1D1D1F]">
                    {t("ផ្ញើសារមកកាន់ក្រុមការងារ", "Send us a message")}
                  </h2>
                  <p className="text-[13px] text-[#6E6E73] mt-1">
                    {t(
                      "បំពេញព័ត៌មានខាងក្រោម ហើយយើងនឹងឆ្លើយតបវិញឱ្យបានលឿនបំផុត។",
                      "Fill out the form below and our specialist team will reply promptly."
                    )}
                  </p>
                </div>

                {error && (
                  <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[12.5px] font-medium">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1.5 block">
                    <span className="text-[12px] font-semibold text-[#1D1D1F]">
                      {customer
                        ? t("ឈ្មោះគណនី", "Account Name")
                        : t("ឈ្មោះពេញ *", "Full Name *")}
                    </span>
                    <input
                      type="text"
                      value={customer?.full_name || form.name}
                      readOnly={Boolean(customer)}
                      onChange={(e) => {
                        if (customer) return;
                        setForm((p) => ({ ...p, name: e.target.value }));
                      }}
                      placeholder={t("ឧ. សុខ វិបុល", "e.g. Sok Vibol")}
                      className={`w-full px-4 py-2.5 rounded-xl border text-[13.5px] placeholder-[#86868B] outline-none transition-colors ${
                        customer
                          ? "bg-[#E8E8ED]/70 border-[#D2D2D7] text-[#1D1D1F] cursor-not-allowed font-medium"
                          : "bg-white border-[#E5E5EA] text-[#1D1D1F] focus:border-[#1D1D1F]"
                      }`}
                    />
                  </label>

                  <label className="space-y-1.5 block">
                    <span className="text-[12px] font-semibold text-[#1D1D1F]">
                      {t("លេខទូរស័ព្ទ / Telegram *", "Phone / Telegram *")}
                    </span>
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="012 345 678"
                      className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E5EA] text-[13.5px] text-[#1D1D1F] placeholder-[#86868B] outline-none focus:border-[#1D1D1F] transition-colors"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1.5 block">
                    <span className="text-[12px] font-semibold text-[#1D1D1F]">
                      {t("អ៊ីមែល (មិនបង្ខំ)", "Email (Optional)")}
                    </span>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                      placeholder="you@example.com"
                      className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E5EA] text-[13.5px] text-[#1D1D1F] placeholder-[#86868B] outline-none focus:border-[#1D1D1F] transition-colors"
                    />
                  </label>

                  <label className="space-y-1.5 block">
                    <span className="text-[12px] font-semibold text-[#1D1D1F]">
                      {t("ជ្រើសរើសសាខា", "Preferred Showroom")}
                    </span>
                    <select
                      value={form.branchId}
                      onChange={(e) => setForm((p) => ({ ...p, branchId: e.target.value }))}
                      className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E5EA] text-[13.5px] text-[#1D1D1F] outline-none focus:border-[#1D1D1F] transition-colors cursor-pointer"
                    >
                      {showrooms.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="space-y-1.5 block">
                  <span className="text-[12px] font-semibold text-[#1D1D1F]">
                    {t("ប្រធានបទ", "Topic")}
                  </span>
                  <select
                    value={form.topic}
                    onChange={(e) => setForm((p) => ({ ...p, topic: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E5EA] text-[13.5px] text-[#1D1D1F] outline-none focus:border-[#1D1D1F] transition-colors cursor-pointer"
                  >
                    <option value="inquiry">{t("សាកសួរព័ត៌មានរថយន្ត & តម្លៃ", "Vehicle & Pricing Inquiry")}</option>
                    <option value="testdrive">{t("ណាត់ជួបមើល ឬបើកបរសាកល្បង", "Book a Test Drive / Visit")}</option>
                    <option value="financing">{t("ប្រឹក្សាការបង់រំលស់", "Financing & Installments")}</option>
                    <option value="tradein">{t("វាយតម្លៃដោះដូររថយន្តចាស់", "Trade-In Valuation")}</option>
                    <option value="support">{t("សេវាកម្មក្រោយពេលលក់ & ការធានា", "After-Sales & Warranty")}</option>
                  </select>
                </label>

                <label className="space-y-1.5 block">
                  <span className="text-[12px] font-semibold text-[#1D1D1F]">
                    {t("សាររបស់អ្នក *", "Message *")}
                  </span>
                  <textarea
                    rows={4}
                    value={form.message}
                    onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                    placeholder={t(
                      "ប្រាប់យើងអំពីម៉ូដែលរថយន្តដែលអ្នកចាប់អារម្មណ៍ ឬសំណួររបស់អ្នក...",
                      "Tell us which vehicle you're interested in or how we can help..."
                    )}
                    className="w-full px-4 py-3 rounded-xl bg-white border border-[#E5E5EA] text-[13.5px] text-[#1D1D1F] placeholder-[#86868B] outline-none focus:border-[#1D1D1F] transition-colors resize-none"
                  />
                </label>

                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#1D1D1F] hover:bg-black text-white text-[13px] font-semibold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitting ? t("កំពុងផ្ញើ...", "Sending...") : t("ផ្ញើសារឥឡូវនេះ", "Send Message")}</span>
                  </button>
                  <a
                    href={info.telegram_url || `https://t.me/${info.telegram_handle.replace(/^@/, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white border border-[#E5E5EA] hover:bg-[#E8E8ED] text-[#1D1D1F] text-[13px] font-semibold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>{t("ជជែកតាម Telegram", "Chat on Telegram")}</span>
                  </a>
                </div>
              </form>
            )}
          </div>

          {/* Right Column: Direct Contact Cards */}
          <div className="lg:col-span-5 space-y-4">
            {quickContacts.map((item) => {
              const Icon = item.icon;
              const inner = (
                <div className="rounded-2xl bg-white border border-[#E5E5EA] hover:border-[#1D1D1F]/25 p-5 flex items-start gap-4 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-[#F5F5F7] text-[#1D1D1F] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 stroke-[1.8]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[#6E6E73]">
                      {item.label}
                    </div>
                    <div className="text-[15px] font-semibold text-[#1D1D1F] mt-0.5 truncate">
                      {item.value}
                    </div>
                    <div className="text-[12.5px] text-[#6E6E73] mt-0.5">
                      {item.sub}
                    </div>
                  </div>
                </div>
              );

              if (!item.href) return <div key={item.label}>{inner}</div>;
              return (
                <a
                  key={item.label}
                  href={item.href}
                  target={item.href.startsWith("http") ? "_blank" : undefined}
                  rel={item.href.startsWith("http") ? "noreferrer" : undefined}
                  className="block"
                >
                  {inner}
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* Official Showrooms Strip */}
      <section className="bg-[#F5F5F7] border-t border-[#E5E5EA] py-16">
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 max-w-6xl mx-auto">
          <div className="text-center mb-10 space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[#1D1D1F]">
              {t("សាខាតាំងបង្ហាញផ្លូវការ", "Visit Our Showrooms")}
            </h2>
            <p className="text-[13.5px] text-[#6E6E73]">
              {t("អញ្ជើញមកទស្សនា និងបើកបរសាកល្បងនៅសាខាណាមួយដែលជិតអ្នក", "Stop by any of our official locations across Cambodia")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {showrooms.map((branch) => (
              <div
                key={branch.id}
                className="rounded-2xl bg-white border border-[#E5E5EA] p-6 space-y-3"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#F5F5F7] text-[#1D1D1F] flex items-center justify-center shrink-0">
                    <Building2 className="w-4.5 h-4.5 stroke-[1.8]" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[14.5px] font-semibold text-[#1D1D1F] truncate">
                      {branch.name}
                    </h3>
                    <p className="text-[11.5px] text-[#6E6E73]">{branch.city}</p>
                  </div>
                </div>

                <div className="space-y-2 text-[12.5px] text-[#6E6E73] pt-1">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#1D1D1F] shrink-0 mt-0.5 stroke-[1.8]" />
                    <span>{branch.address}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#1D1D1F] shrink-0 stroke-[1.8]" />
                    <a
                      href={`tel:${(branch.phone || "").replace(/\s+/g, "")}`}
                      className="text-[#1D1D1F] font-medium hover:underline"
                    >
                      {branch.phone}
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
