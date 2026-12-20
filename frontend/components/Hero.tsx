"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Search, Car, MapPin, DollarSign, Layers } from "lucide-react";
import { Branch, Product } from "./types";
import { useLanguage } from "./LanguageContext";

export interface HeroSearchFilters {
  conditionTab: "all" | "new" | "ev";
  make: string;
  bodyType: string;
  maxPrice: string;
  keyword: string;
}

interface HeroProps {
  branches?: Branch[];
  selectedBranch?: Branch | null;
  onSelectBranch?: (branch: Branch) => void;
  onScrollToShowroom: () => void;
  onSearchCars?: (query: string, type: string) => void;
  products?: Product[];
  initialFilters?: HeroSearchFilters;
  onApplyFilters?: (filters: HeroSearchFilters) => void;
}

export const Hero: React.FC<HeroProps> = ({
  products = [],
  initialFilters,
  onApplyFilters,
  onScrollToShowroom,
}) => {
  const { t } = useLanguage();
  const [conditionTab, setConditionTab] = useState<"all" | "new" | "ev">(
    initialFilters?.conditionTab || "all"
  );
  const [make, setMake] = useState<string>(initialFilters?.make || "all");
  const [bodyType, setBodyType] = useState<string>(initialFilters?.bodyType || "all");
  const [maxPrice, setMaxPrice] = useState<string>(initialFilters?.maxPrice || "all");
  const [keyword, setKeyword] = useState<string>(initialFilters?.keyword || "");

  useEffect(() => {
    if (!initialFilters) return;
    setConditionTab(initialFilters.conditionTab || "all");
    setMake(initialFilters.make || "all");
    setBodyType(initialFilters.bodyType || "all");
    setMaxPrice(initialFilters.maxPrice || "all");
    setKeyword(initialFilters.keyword || "");
  }, [initialFilters]);

  const availableMakes = useMemo(() => {
    const counts: Record<string, number> = {};
    products.forEach((p) => {
      const b = p.brand?.trim();
      if (b) counts[b] = (counts[b] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([brand]) => brand);
  }, [products]);

  const totalCount = products.length > 0 ? products.length : 45;

  const triggerFilter = (
    nextTab: "all" | "new" | "ev" = conditionTab,
    scroll = true
  ) => {
    if (onApplyFilters) {
      onApplyFilters({
        conditionTab: nextTab,
        make,
        bodyType,
        maxPrice,
        keyword,
      });
      if (scroll) {
        const el = document.getElementById("featured-vehicles");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } else {
      onScrollToShowroom();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerFilter(conditionTab, true);
  };

  return (
    <section className="relative bg-gradient-to-b from-[#F8FAFC] via-[#FFFFFF] to-[#FFFFFF] pt-10 sm:pt-14 pb-12 sm:pb-16 select-none overflow-hidden border-b border-slate-100">
      {/* Soft Subtle Studio Glow */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(232,80,2,0.06),transparent_68%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Centered Headline Block */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-orange-50 border border-orange-200/80 text-[11px] font-extrabold text-[#C2410C] tracking-wide uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E85002]" />
            <span>{t(`ស្តុករថយន្តជាង ${totalCount}+ គ្រឿង`, `${totalCount}+ Certified Vehicles in Stock`)}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-black text-slate-900 tracking-tight leading-[1.12]">
            {t("ស្វែងរករថយន្តក្នុងក្តីស្រមៃ", "Find Your Perfect Car")}{" "}
            <span className="text-[#E85002] block sm:inline">
              {t("សម្រាប់ការធ្វើដំណើរថ្មី", "For Every Journey")}
            </span>
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
            {t(
              "ទិញ-លក់ បង់រំលស់ និងប្តូររថយន្តស្តង់ដារខ្ពស់នៅសាខាភ្នំពេញ សៀមរាប និងបាត់ដំបង ជាមួយការទូទាត់ Bakong KHQR ផ្លូវការ។",
              "Buy, finance, or trade in certified vehicles across Phnom Penh, Siem Reap, and Battambang with verified Bakong KHQR checkout."
            )}
          </p>

          {/* Compact Condition Selector Pills */}
          <div className="flex items-center justify-center gap-2 pt-1">
            {[
              { id: "all", label: t("រថយន្តទាំងអស់", "All Vehicles") },
              { id: "new", label: t("រថយន្តថ្មី", "Brand New") },
              { id: "ev", label: t("អគ្គិសនី & Hybrid", "Electric & Hybrid") },
            ].map((tab) => {
              const active = conditionTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    const next = tab.id as "all" | "new" | "ev";
                    setConditionTab(next);
                    triggerFilter(next, false);
                  }}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                    active
                      ? "bg-[#E85002] text-white border-[#E85002] shadow-sm shadow-[#E85002]/20"
                      : "bg-white text-slate-700 border-slate-200 hover:border-[#E85002] hover:text-[#E85002]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Seamless 3-Car Studio Lineup Banner */}
        <div className="relative mt-4 sm:mt-6 max-w-5xl mx-auto">
          <div className="relative overflow-hidden rounded-3xl">
            <img
              src="/hero-lineup-banner.jpg"
              alt="AutoCar DriveX Studio Vehicle Lineup"
              className="w-full h-auto max-h-[250px] sm:max-h-[350px] lg:max-h-[400px] object-cover object-[center_64%] mx-auto select-none [mask-image:linear-gradient(to_bottom,transparent_0%,black_14%,black_94%,transparent_100%)]"
            />
          </div>

          {/* Floating Clean Studio Search Pill Bar */}
          <form
            id="hero-booking"
            onSubmit={handleSubmit}
            className="scroll-mt-24 relative z-20 -mt-5 sm:-mt-8 bg-white rounded-2xl lg:rounded-full p-2.5 sm:p-3 shadow-[0_18px_45px_-12px_rgba(15,23,42,0.12)] border border-slate-200"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 items-center gap-2 lg:gap-0 lg:divide-x divide-slate-200">
              {/* 1. Make */}
              <div className="lg:col-span-3 flex items-center gap-2 px-3 py-1">
                <Car className="w-4 h-4 text-[#E85002] shrink-0" />
                <select
                  aria-label="Choose Make"
                  value={make}
                  onChange={(e) => setMake(e.target.value)}
                  className="w-full bg-transparent text-slate-800 text-xs sm:text-sm font-bold focus:outline-none cursor-pointer"
                >
                  <option value="all">
                    {t("ជ្រើសរើសម៉ាក", "All Brands")}
                  </option>
                  {availableMakes.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Body Type */}
              <div className="lg:col-span-2 flex items-center gap-2 px-3 py-1">
                <Layers className="w-4 h-4 text-[#E85002] shrink-0" />
                <select
                  aria-label="Choose Type"
                  value={bodyType}
                  onChange={(e) => setBodyType(e.target.value)}
                  className="w-full bg-transparent text-slate-800 text-xs sm:text-sm font-bold focus:outline-none cursor-pointer"
                >
                  <option value="all">
                    {t("ប្រភេទរថយន្ត", "Body Type")}
                  </option>
                  <option value="suv">SUV &amp; Crossover</option>
                  <option value="sedan">Sedan &amp; Sport</option>
                  <option value="truck">Truck &amp; Pickup</option>
                  <option value="minivan">Minivan &amp; Family</option>
                </select>
              </div>

              {/* 3. Max Price */}
              <div className="lg:col-span-2 flex items-center gap-2 px-3 py-1">
                <DollarSign className="w-4 h-4 text-[#E85002] shrink-0" />
                <select
                  aria-label="Max Price"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full bg-transparent text-slate-800 text-xs sm:text-sm font-bold focus:outline-none cursor-pointer"
                >
                  <option value="all">
                    {t("តម្លៃអតិបរមា", "Max Price")}
                  </option>
                  <option value="30000">{t("ក្រោម $30k", "Under $30,000")}</option>
                  <option value="45000">{t("ក្រោម $45k", "Under $45,000")}</option>
                  <option value="60000">{t("ក្រោម $60k", "Under $60,000")}</option>
                  <option value="85000">{t("ក្រោម $85k", "Under $85,000")}</option>
                  <option value="150000">{t("ក្រោម $150k", "Under $150,000")}</option>
                </select>
              </div>

              {/* 4. Keyword */}
              <div className="lg:col-span-3 flex items-center gap-2 px-3 py-1">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder={t("ស្វែងរកម៉ូដែលរថយន្ត...", "Search model or keyword...")}
                  className="w-full bg-transparent text-slate-800 placeholder:text-slate-400 text-xs sm:text-sm font-semibold focus:outline-none"
                />
              </div>

              {/* 5. Brand Orange Gradient Search Button */}
              <div className="lg:col-span-2 lg:pl-2">
                <button
                  type="submit"
                  className="w-full h-11 px-5 rounded-xl lg:rounded-full bg-[#E85002] hover:bg-[#C2410C] text-white font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-[#E85002]/25"
                >
                  <Search className="w-4 h-4 stroke-[2.5]" />
                  <span>{t("ស្វែងរក", "Search")}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};

export default Hero;
