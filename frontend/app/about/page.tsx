"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, MapPin, Phone, ShieldCheck, Car, Building2, CreditCard } from "lucide-react";
import { MOCK_BRANCHES } from "@/components/mockData";
import { useLanguage } from "@/components/LanguageContext";

export default function AboutPage() {
  const { t } = useLanguage();

  const stats = [
    { value: "50+", labelKm: "ម៉ូដែលរថយន្តក្នុងស្តុក", labelEn: "Certified Vehicles" },
    { value: "3", labelKm: "សាខាផ្លូវការនៅកម្ពុជា", labelEn: "Official Showrooms" },
    { value: "3 yrs", labelKm: "ការធានាបច្ចេកទេស", labelEn: "Official Warranty" },
    { value: "24/7", labelKm: "ការតាមដាន & គាំទ្រ", labelEn: "Tracking & Support" },
  ];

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
        <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#6E6E73]">
          {t("អំពី AUTOCAR", "ABOUT AUTOCAR")}
        </p>
        <h1 className="mt-3 text-4xl sm:text-6xl font-semibold tracking-[-0.03em] leading-[1.08] text-[#1D1D1F]">
          {t("បទពិសោធន៍ទិញរថយន្ត", "A simpler way to")}
          <span className="block text-[#6E6E73]">
            {t("ដែលងាយស្រួល និងទំនុកចិត្ត។", "drive what you love.")}
          </span>
        </h1>
        <p className="mt-6 text-[15px] sm:text-[17px] text-[#6E6E73] max-w-2xl mx-auto leading-relaxed">
          {t(
            "AutoCar DriveX គឺជាប្រព័ន្ធតាំងបង្ហាញ និងលក់រថយន្តពហុសាខានៅកម្ពុជា ដែលរួមបញ្ចូលបច្ចេកវិទ្យាកក់អនឡាញ ការបង់រំលស់ងាយស្រួល និងការទូទាត់ Bakong KHQR ផ្លូវការ។",
            "AutoCar DriveX brings modern vehicle shopping to Cambodia — connecting certified showrooms across three provinces with online reservations, transparent financing, and verified Bakong KHQR payments."
          )}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#1D1D1F] hover:bg-black text-white text-[13px] font-semibold transition-colors"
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

      {/* Studio Banner */}
      <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 pb-16">
        <div className="rounded-[28px] overflow-hidden bg-[#F5F5F7] border border-[#E5E5EA]">
          <img
            src="/hero-lineup-banner.jpg"
            alt="AutoCar DriveX Showroom Lineup"
            className="w-full h-[260px] sm:h-[400px] lg:h-[460px] object-cover object-center"
          />
        </div>
      </section>

      {/* Stats Strip */}
      <section className="bg-[#F5F5F7] border-y border-[#E5E5EA] py-14">
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {stats.map((s) => (
            <div key={s.labelEn} className="space-y-1">
              <div className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#1D1D1F] tabular-nums">
                {s.value}
              </div>
              <div className="text-[12.5px] text-[#6E6E73]">
                {t(s.labelKm, s.labelEn)}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Core Pillars */}
      <section className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-16 sm:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <h2 className="text-2xl sm:text-4xl font-semibold tracking-[-0.025em] text-[#1D1D1F]">
            {t("អ្វីដែលធ្វើឱ្យយើងខុសប្លែក", "Built around clarity and trust.")}
          </h2>
          <p className="text-[14px] text-[#6E6E73]">
            {t(
              "ផ្តោតលើភាពងាយស្រួល សុវត្ថិភាព និងបទពិសោធន៍ល្អបំផុតសម្រាប់អតិថិជន។",
              "Every detail is designed to make choosing and owning your next car effortless."
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {pillars.map((item) => {
            const IconComp = item.icon;
            return (
              <div
                key={item.titleEn}
                className="rounded-3xl bg-[#F5F5F7] border border-[#E5E5EA] p-7 space-y-4"
              >
                <div className="w-11 h-11 rounded-2xl bg-white border border-[#E5E5EA] text-[#1D1D1F] flex items-center justify-center">
                  <IconComp className="w-5 h-5 stroke-[1.8]" />
                </div>
                <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-[#1D1D1F]">
                  {t(item.titleKm, item.titleEn)}
                </h3>
                <p className="text-[13.5px] text-[#6E6E73] leading-relaxed">
                  {t(item.descKm, item.descEn)}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Official Showrooms */}
      <section className="bg-[#F5F5F7] border-t border-[#E5E5EA] py-16 sm:py-20">
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
            <h2 className="text-2xl sm:text-4xl font-semibold tracking-[-0.025em] text-[#1D1D1F]">
              {t("សាខាផ្លូវការរបស់យើង", "Our Official Showrooms")}
            </h2>
            <p className="text-[14px] text-[#6E6E73]">
              {t(
                "អញ្ជើញមកទស្សនា និងសាកល្បងបើកបរនៅសាខាដែលជិតអ្នកបំផុត។",
                "Visit us across Cambodia for inspections, test drives, and financing consultations."
              )}
            </p>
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
    </main>
  );
}

