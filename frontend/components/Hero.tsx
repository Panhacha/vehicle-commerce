"use client";

import React, { useState, useMemo, useEffect } from "react";
import { Search } from "lucide-react";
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

  const handleTabChange = (tab: "all" | "new" | "ev") => {
    setConditionTab(tab);
    triggerFilter(tab, false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerFilter(conditionTab, true);
  };

  return (
    <section className="relative bg-[#0b101b] text-white overflow-hidden -mt-18 sm:-mt-20 pt-24 sm:pt-28 pb-12 sm:pb-14 select-none">
      {/* Scenic Dark Automotive Background */}
      <div className="absolute inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&q=85&w=2000"
          alt="Vehicle Showroom Lineup"
          className="w-full h-full object-cover object-center opacity-35 brightness-90"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#070b14]/85 via-[#0b101b]/70 to-[#0b101b]/95" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-10">
        {/* Highlight Stat Headline + Curved Arrow */}
        <div className="relative max-w-xl mb-8 sm:mb-10">
          <div className="text-4xl sm:text-5xl lg:text-6xl font-black text-amber-400 tracking-tight leading-none">
            {totalCount}+
          </div>
          <div className="text-xl sm:text-2xl font-bold text-white mt-1.5 tracking-tight">
            {t("រថយន្តមានក្នុងស្តុក", "Vehicles Available")}
          </div>

          {/* Subtle Decorative Curved Arrow pointing to Search Tabs */}
          <svg
            className="hidden sm:block absolute -left-8 top-9 w-10 h-16 text-white/75 pointer-events-none"
            viewBox="0 0 44 72"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M22 4 C8 20, 6 44, 24 64"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M17 61 L25 65 L27 56"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Tabbed Dark Search Dock */}
        <div id="hero-booking" className="scroll-mt-24">
          {/* Condition Tabs */}
          <div className="flex items-end gap-1">
            {[
              { id: "all", label: t("គ្រប់លក្ខខណ្ឌ", "All condition") },
              { id: "new", label: t("រថយន្តថ្មី", "New Cars") },
              { id: "ev", label: t("អគ្គិសនី & Hybrid", "Electric & Hybrid") },
            ].map((tab) => {
              const active = conditionTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id as "all" | "new" | "ev")}
                  className={`px-4 sm:px-6 py-2.5 text-xs sm:text-sm font-bold rounded-t-md transition-colors cursor-pointer ${
                    active
                      ? "bg-[#090d16] text-white border-t-2 border-amber-400"
                      : "bg-black/45 text-slate-300 hover:text-white hover:bg-black/65"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search Inputs Row */}
          <form
            onSubmit={handleSubmit}
            className="bg-[#090d16] p-4 sm:p-5 rounded-b-lg rounded-tr-lg border border-white/10 shadow-2xl"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {/* 1. Choose Make */}
              <div>
                <select
                  aria-label="Choose Make"
                  value={make}
                  onChange={(e) => setMake(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-sm bg-white text-slate-800 text-xs sm:text-sm font-semibold border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
                >
                  <option value="all">{t("ជ្រើសរើសម៉ាក", "Choose Make")}</option>
                  {availableMakes.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Choose Type / Model */}
              <div>
                <select
                  aria-label="Choose Type"
                  value={bodyType}
                  onChange={(e) => setBodyType(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-sm bg-white text-slate-800 text-xs sm:text-sm font-semibold border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
                >
                  <option value="all">{t("ជ្រើសរើសប្រភេទ", "Choose Type")}</option>
                  <option value="suv">SUV &amp; Crossover</option>
                  <option value="sedan">Sedan &amp; Sport</option>
                  <option value="truck">Truck &amp; Pickup</option>
                  <option value="minivan">Minivan &amp; Family</option>
                </select>
              </div>

              {/* 3. Max Price */}
              <div>
                <select
                  aria-label="Max Price"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-sm bg-white text-slate-800 text-xs sm:text-sm font-semibold border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer"
                >
                  <option value="all">{t("តម្លៃអតិបរមា", "Max Price")}</option>
                  <option value="30000">{t("ក្រោម $30,000", "Under $30,000")}</option>
                  <option value="45000">{t("ក្រោម $45,000", "Under $45,000")}</option>
                  <option value="60000">{t("ក្រោម $60,000", "Under $60,000")}</option>
                  <option value="85000">{t("ក្រោម $85,000", "Under $85,000")}</option>
                  <option value="150000">{t("ក្រោម $150,000", "Under $150,000")}</option>
                </select>
              </div>

              {/* 4. Model / Keyword */}
              <div>
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder={t("ម៉ូដែល ឬពាក្យគន្លឹះ...", "Model or keyword...")}
                  className="w-full h-11 px-3.5 rounded-sm bg-white text-slate-800 placeholder:text-slate-400 text-xs sm:text-sm font-medium border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>

              {/* 5. Yellow CTA Button */}
              <div>
                <button
                  type="submit"
                  className="w-full h-11 px-4 rounded-sm bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
                >
                  <Search className="w-4 h-4 stroke-[2.5]" />
                  <span>{t("ស្វែងរកឡាន", "GO CARS")}</span>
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
