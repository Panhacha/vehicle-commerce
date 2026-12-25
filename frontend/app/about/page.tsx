"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { ArrowRight, MapPin, Phone, ShieldCheck, Car, Building2, CreditCard } from "lucide-react";
import { MOCK_BRANCHES } from "@/components/mockData";
import { useLanguage } from "@/components/LanguageContext";
import { API_BASE } from "@/lib/api";
import { useRealtimeEvents } from "@/lib/realtime";
import { SiteFooter } from "@/components/SiteFooter";
import { toVideoEmbedUrl, DEFAULT_ABOUT_STATS, type AboutBannerMedia } from "@/components/AdminAboutMediaManager";

const DEFAULT_ABOUT_MEDIA: AboutBannerMedia = {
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

export default function AboutPage() {
  const { t } = useLanguage();
  const [media, setMedia] = useState<AboutBannerMedia>(DEFAULT_ABOUT_MEDIA);

  const loadAboutMedia = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/about-media`, { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json().catch(() => ({}));
      if (json?.data) {
        setMedia({
          ...DEFAULT_ABOUT_MEDIA,
          ...json.data,
          type: json.data.type === "video" ? "video" : "image",
          stats:
            Array.isArray(json.data.stats) && json.data.stats.length > 0
              ? json.data.stats
              : DEFAULT_ABOUT_STATS,
        });
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadAboutMedia();
  }, [loadAboutMedia]);

  useRealtimeEvents(["about_media"], () => {
    loadAboutMedia();
  });

  const videoEmbedUrl =
    media.type === "video"
      ? toVideoEmbedUrl(media.url, media.autoplay, media.muted, media.loop)
      : null;

  const stats =
    Array.isArray(media.stats) && media.stats.length > 0
      ? media.stats
      : DEFAULT_ABOUT_STATS;

  const pillars = [
    {
      icon: Car,
      titleKm: "គុណភាពត្រួតពិនិត្យច្បាស់លាស់",
      titleEn: "Certified Quality",
      descKm:
        "រថយន្តគ្រប់គ្រឿងឆ្លងកាត់ការត្រួតពិនិត្យបច្ចេកទេសមុនដាក់តាំងលក់ ដើម្បីធានាសុវត្ថិភាព និងភាពជឿជាក់។",
      descEn:
        "Every vehicle undergoes multi-point inspection before showroom listing for complete peace of mind.",
    },
    {
      icon: CreditCard,
      titleKm: "តម្លៃតម្លាភាព & Bakong KHQR",
      titleEn: "Transparent Checkout",
      descKm:
        "គ្មានថ្លៃលាក់កំបាំង — អាចទិញផ្តាច់ បង់រំលស់ ឬកក់តាម Bakong KHQR ផ្លូវការដោយសុវត្ថិភាព។",
      descEn:
        "Clear pricing with no hidden fees. Pay outright, finance monthly, or reserve with official Bakong KHQR.",
    },
    {
      icon: ShieldCheck,
      titleKm: "សេវាកម្មក្រោយពេលលក់",
      titleEn: "After-Sales Care",
      descKm:
        "ក្រុមការងារជំនាញនៅភ្នំពេញ សៀមរាប និងបាត់ដំបង រង់ចាំជួយប្រឹក្សា និងថែទាំគ្រប់ពេល។",
      descEn:
        "Dedicated specialists across Phnom Penh, Siem Reap, and Battambang ready to support every mile.",
    },
  ];

  return (
    <main className="min-h-screen bg-[#FFFFFF] text-[#1D1D1F]">
      {/* Hero Section */}
      <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 pt-16 sm:pt-24 pb-12 text-center">
        <h1 className="text-4xl sm:text-6xl font-semibold tracking-[-0.03em] leading-[1.08] text-[#1D1D1F]">
          {t("បទពិសោធន៍ទិញរថយន្ត", "A simpler way to")}
          <span className="block text-blue-gradient pb-1">
            {t("ដែលងាយស្រួល និងទំនុកចិត្ត។", "drive what you love.")}
          </span>
        </h1>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-7 py-3 rounded-full btn-blue-gradient text-[13px] font-semibold"
          >
            <span>{t("មើលរថយន្តទាំងអស់", "Explore Vehicles")}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/tracking"
            className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#F5F5F7] hover:bg-[#E8E8ED] text-[#1D1D1F] text-[13px] font-semibold transition-colors"
          >
            <span>{t("តាមដានការកុម្ម៉ង់", "Track an Order")}</span>
          </Link>
        </div>
      </section>

      {/* Studio Banner (Image or Video — managed in Admin) */}
      <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 pb-16">
        <div className="rounded-[28px] overflow-hidden bg-[#F5F5F7] border border-[#E5E5EA]">
          {media.type === "video" ? (
            videoEmbedUrl ? (
              <div className="w-full h-[260px] sm:h-[400px] lg:h-[480px] bg-black">
                <iframe
                  src={videoEmbedUrl}
                  title={media.alt || "AutoCar DriveX Video"}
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
                controls={media.controls}
                playsInline
                className="w-full h-[260px] sm:h-[400px] lg:h-[480px] object-cover object-center bg-black"
              />
            )
          ) : (
            <img
              src={media.url || "/hero-lineup-banner.jpg"}
              alt={media.alt || "AutoCar DriveX Showroom Lineup"}
              className="w-full h-[260px] sm:h-[400px] lg:h-[460px] object-cover object-center"
            />
          )}
        </div>
      </section>

      {/* Stats Strip */}
      <section className="bg-[#F5F5F7] border-y border-[#E5E5EA] py-14">
        <div
          className={`w-full px-4 sm:px-8 lg:px-12 xl:px-16 grid gap-8 text-center ${
            stats.length <= 2
              ? "grid-cols-2"
              : stats.length === 3
                ? "grid-cols-1 sm:grid-cols-3"
                : "grid-cols-2 md:grid-cols-4"
          }`}
        >
          {stats.map((s, idx) => (
            <div key={`${s.label_en}-${idx}`} className="space-y-1">
              <div className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-blue-gradient tabular-nums">
                {s.value}
              </div>
              <div className="text-[12.5px] text-[#6E6E73]">
                {t(s.label_km, s.label_en)}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Core Pillars */}
      <section className="w-full px-4 sm:px-8 py-14 sm:py-16">
        <div className="max-w-5xl mx-auto">
          <div className="text-center max-w-xl mx-auto mb-9 space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#1D1D1F]">
              {t("អ្វីដែលធ្វើឱ្យយើងខុសប្លែក", "Built around clarity and trust.")}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {pillars.map((item) => {
              const IconComp = item.icon;
              return (
                <div
                  key={item.titleEn}
                  className="rounded-2xl bg-white border border-[#E5E5EA] hover:border-[#0071E3]/40 hover:shadow-[0_8px_24px_-12px_rgba(0,113,227,0.18)] p-6 space-y-3 transition-all text-center flex flex-col items-center"
                >
                  <div className="w-11 h-11 rounded-xl btn-blue-gradient flex items-center justify-center shrink-0">
                    <IconComp className="w-5 h-5 text-white stroke-[2]" />
                  </div>
                  <h3 className="text-[15.5px] font-bold tracking-[-0.015em] text-[#1D1D1F]">
                    {t(item.titleKm, item.titleEn)}
                  </h3>
                  <p className="text-[13px] text-[#515154] leading-relaxed">
                    {t(item.descKm, item.descEn)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Official Showrooms */}
      <section className="bg-[#F5F5F7] border-t border-[#E5E5EA] py-14 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-[-0.025em] text-[#1D1D1F]">
              {t("សាខាផ្លូវការរបស់យើង", "Our Official Showrooms")}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {MOCK_BRANCHES.map((branch) => (
              <div
                key={branch.id}
                className="rounded-3xl bg-white border border-[#E5E5EA] p-6 space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F5F5F7] text-[#1D1D1F] flex items-center justify-center">
                  <Building2 className="w-5 h-5 stroke-[1.8]" />
                </div>
                <div>
                  <h3 className="text-[16px] font-semibold text-[#1D1D1F]">
                    {branch.name}
                  </h3>
                  <p className="text-[12.5px] text-[#6E6E73] mt-0.5 flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#1D1D1F]" />
                    <span>
                      {branch.address || branch.city}
                    </span>
                  </p>
                </div>
                <div className="pt-2 border-t border-[#E5E5EA] text-[12.5px] text-[#1D1D1F] font-medium flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#1D1D1F]" />
                  <span>{branch.phone}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      <SiteFooter />
    </main>
  );
}

