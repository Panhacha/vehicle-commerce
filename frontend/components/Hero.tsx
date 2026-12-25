"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  Search,
  Car,
  MapPin,
  DollarSign,
  Layers,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
} from "lucide-react";
import { Branch, Product } from "./types";
import { useLanguage } from "./LanguageContext";
import { API_BASE } from "@/lib/api";
import { useRealtimeEvents } from "@/lib/realtime";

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

interface BannerSlide {
  id: string;
  badgeKm: string;
  badgeEn: string;
  titleKm: string;
  titleEn: string;
  highlightKm: string;
  highlightEn: string;
  descKm: string;
  descEn: string;
  ctaKm: string;
  ctaEn: string;
  image: string;
  imageAlt: string;
  objectPosition?: string;
  filterPatch: Partial<HeroSearchFilters>;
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

  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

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

  const defaultSlides: BannerSlide[] = useMemo(
    () => [
      {
        id: "lineup",
        badgeKm: `ស្តុករថយន្តជាង ${totalCount}+ គ្រឿង`,
        badgeEn: `${totalCount}+ Certified Vehicles`,
        titleKm: "ស្វែងរករថយន្តក្នុងក្តីស្រមៃ",
        titleEn: "Find Your Perfect Car",
        highlightKm: "សម្រាប់ការធ្វើដំណើរថ្មី",
        highlightEn: "For Every Journey",
        descKm:
          "ទិញ-លក់ បង់រំលស់ និងប្តូររថយន្តស្តង់ដារខ្ពស់នៅសាខាភ្នំពេញ សៀមរាប និងបាត់ដំបង ជាមួយការទូទាត់ Bakong KHQR ផ្លូវការ។",
        descEn:
          "Buy, finance, or trade in certified vehicles across Phnom Penh, Siem Reap, and Battambang with verified Bakong KHQR checkout.",
        ctaKm: "មើលរថយន្តទាំងអស់",
        ctaEn: "Explore All Vehicles",
        image: "/hero-lineup-banner.jpg",
        imageAlt: "AutoCar DriveX Certified Vehicle Lineup",
        objectPosition: "object-center",
        filterPatch: { conditionTab: "all", bodyType: "all" },
      },
      {
        id: "suv",
        badgeKm: "រថយន្ត SUV & Crossover",
        badgeEn: "SUV & Crossover Collection",
        titleKm: "រថយន្ត SUV ទំនើប",
        titleEn: "Command Every Road",
        highlightKm: "រឹងមាំ ផាសុកភាពខ្ពស់",
        highlightEn: "In Comfort & Style",
        descKm:
          "ជម្រើសរថយន្តគ្រួសារ និងដំណើរផ្សងព្រេង ធន់មាំ សន្សំសំចៃ និងអាចបង់រំលស់ប្រចាំខែបានងាយស្រួល។",
        descEn:
          "Spacious family SUVs and crossovers inspected across all branches with flexible monthly installment plans.",
        ctaKm: "មើលប្រភេទ SUV",
        ctaEn: "Browse SUVs",
        image: "/angles/suv_34.jpg",
        imageAlt: "Luxury SUV 3/4 Showroom View",
        objectPosition: "object-center",
        filterPatch: { conditionTab: "all", bodyType: "suv" },
      },
      {
        id: "sedan",
        badgeKm: "រថយន្ត Sedan & Sport",
        badgeEn: "Sedan & Sport Lineup",
        titleKm: "រថយន្ត Sedan ប្រណិត",
        titleEn: "Sleek Modern Sedans",
        highlightKm: "សន្សំសំចៃ ងាយស្រួលបើកបរ",
        highlightEn: "Built For City Life",
        descKm:
          "សាកសមសម្រាប់ការបើកបរប្រចាំថ្ងៃក្នុងទីក្រុង ជាមួយការរចនាស្អាតទាន់សម័យ និងបច្ចេកវិទ្យាសុវត្ថិភាពពេញលេញ។",
        descEn:
          "Refined design, smooth efficiency, and smart safety features tailored for everyday driving in Cambodia.",
        ctaKm: "មើលប្រភេទ Sedan",
        ctaEn: "Browse Sedans",
        image: "/angles/sedan_front.jpg",
        imageAlt: "Modern Sedan Front Studio View",
        objectPosition: "object-center",
        filterPatch: { conditionTab: "all", bodyType: "sedan" },
      },
      {
        id: "ev",
        badgeKm: "អគ្គិសនី & Hybrid",
        badgeEn: "Electric & Hybrid",
        titleKm: "បច្ចេកវិទ្យាអនាគត",
        titleEn: "Drive Electric Today",
        highlightKm: "សន្សំសំចៃ & មិនប៉ះពាល់បរិស្ថាន",
        highlightEn: "Smart & Eco-Friendly",
        descKm:
          "ជម្រើសរថយន្ត EV និង Hybrid ស៊េរីថ្មី ចំណាយតិច ជិះស្ងាត់ស្រួល និងមានការធានាពីសាខាផ្លូវការ។",
        descEn:
          "Discover next-generation electric and hybrid vehicles with lower running costs and full showroom warranty.",
        ctaKm: "មើលរថយន្ត EV & Hybrid",
        ctaEn: "Explore EV & Hybrid",
        image: "/angles/suv_front.jpg",
        imageAlt: "Electric and Hybrid SUV Front View",
        objectPosition: "object-center",
        filterPatch: { conditionTab: "ev", bodyType: "all" },
      },
    ],
    [totalCount]
  );

  const [remoteSlides, setRemoteSlides] = useState<BannerSlide[] | null>(null);

  const fetchBanners = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/banners`, { cache: "no-store" });
      if (!res.ok) return;
      const json = await res.json();
      if (!Array.isArray(json?.items) || json.items.length === 0) return;
      const mapped: BannerSlide[] = json.items.map((b: any) => {
        const target = String(b.filter_target || "all").toLowerCase();
        const filterPatch: Partial<HeroSearchFilters> =
          target === "ev"
            ? { conditionTab: "ev", bodyType: "all" }
            : target === "new"
            ? { conditionTab: "new", bodyType: "all" }
            : target === "all"
            ? { conditionTab: "all", bodyType: "all" }
            : { conditionTab: "all", bodyType: target };
        return {
          id: b.id || String(Math.random()),
          badgeKm: "",
          badgeEn: "",
          titleKm: b.title_km || "",
          titleEn: b.title_en || "",
          highlightKm: b.highlight_km || "",
          highlightEn: b.highlight_en || "",
          descKm: b.desc_km || "",
          descEn: b.desc_en || "",
          ctaKm: b.cta_km || "មើលរថយន្តទាំងអស់",
          ctaEn: b.cta_en || "Explore Vehicles",
          image: b.image || "/hero-lineup-banner.jpg",
          imageAlt: b.title_en || "Banner",
          objectPosition: "object-center",
          filterPatch,
        };
      });
      setRemoteSlides(mapped);
      setCurrentSlide((prev) => (prev >= mapped.length ? 0 : prev));
    } catch {}
  }, []);

  useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  useRealtimeEvents(["banners"], () => {
    fetchBanners();
  });

  const slides: BannerSlide[] = remoteSlides && remoteSlides.length > 0 ? remoteSlides : defaultSlides;

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(nextSlide, 5000);
    return () => window.clearInterval(timer);
  }, [isPaused, nextSlide]);

  const triggerFilter = (
    override: Partial<HeroSearchFilters> = {},
    scroll = true
  ) => {
    const nextTab = override.conditionTab ?? conditionTab;
    const nextBody = override.bodyType ?? bodyType;
    if (override.conditionTab !== undefined) setConditionTab(override.conditionTab);
    if (override.bodyType !== undefined) setBodyType(override.bodyType);

    if (onApplyFilters) {
      onApplyFilters({
        conditionTab: nextTab,
        make: override.make ?? make,
        bodyType: nextBody,
        maxPrice: override.maxPrice ?? maxPrice,
        keyword: override.keyword ?? keyword,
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
    triggerFilter({}, true);
  };

  return (
    <section className="relative bg-gradient-to-b from-[#F8FAFC] via-[#FFFFFF] to-[#FFFFFF] pt-5 sm:pt-7 pb-8 sm:pb-10 select-none overflow-hidden border-b border-slate-100">
      <div className="relative z-10 w-full px-4 sm:px-8 lg:px-12 xl:px-16">
        {/* Auto-Playing Clean White Banner Carousel */}
        <div
          className="relative rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-[0_14px_40px_-18px_rgba(15,23,42,0.12)]"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          aria-roledescription="carousel"
          aria-label="Featured vehicles banner"
        >
          {/* Sliding Track */}
          <div
            className="flex transition-transform duration-700 ease-out"
            style={{ transform: `translateX(-${currentSlide * 100}%)` }}
          >
            {slides.map((slide, idx) => (
              <div
                key={slide.id}
                className="w-full shrink-0 grid grid-cols-1 lg:grid-cols-12 items-center bg-gradient-to-br from-white via-white to-slate-50/90"
              >
                {/* Left Content Column */}
                <div className="lg:col-span-5 p-6 sm:p-10 lg:pl-20 lg:pr-10 lg:py-14 space-y-4 text-center lg:text-left order-2 lg:order-1">
                  <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-black text-slate-900 tracking-tight leading-[1.15]">
                    {t(slide.titleKm, slide.titleEn)}{" "}
                    <span className="text-[#0071E3] block mt-1">
                      {t(slide.highlightKm, slide.highlightEn)}
                    </span>
                  </h1>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-md mx-auto lg:mx-0">
                    {t(slide.descKm, slide.descEn)}
                  </p>

                  <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => triggerFilter(slide.filterPatch, true)}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0071E3] hover:bg-[#0058B0] text-white text-xs sm:text-sm font-extrabold tracking-wide shadow-sm shadow-[#0071E3]/25 transition-all cursor-pointer"
                    >
                      <span>{t(slide.ctaKm, slide.ctaEn)}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    {/* Compact Condition Pills on Desktop */}
                    <div className="hidden sm:flex items-center gap-1.5">
                      {[
                        { id: "all", label: t("ទាំងអស់", "All") },
                        { id: "new", label: t("ថ្មី", "New") },
                        { id: "ev", label: t("EV", "EV") },
                      ].map((tab) => {
                        const active = conditionTab === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() =>
                              triggerFilter({ conditionTab: tab.id as "all" | "new" | "ev" }, false)
                            }
                            className={`px-3 py-1.5 rounded-full text-[11px] font-bold transition-all cursor-pointer border ${active
                                ? "bg-slate-900 text-white border-slate-900"
                                : "bg-white text-slate-600 border-slate-200 hover:border-[#0071E3] hover:text-[#0071E3]"
                              }`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right Vehicle Image Column */}
                <div className="lg:col-span-7 relative h-[240px] sm:h-[340px] lg:h-[460px] xl:h-[520px] bg-gradient-to-br from-slate-50 to-slate-100/80 overflow-hidden order-1 lg:order-2">
                  <img
                    src={slide.image}
                    alt={slide.imageAlt}
                    loading={idx === 0 ? "eager" : "lazy"}
                    className={`w-full h-full object-cover ${slide.objectPosition || "object-center"
                      } select-none`}
                  />
                  {/* Subtle soft fade along left edge on desktop for seamless blend */}
                  <div
                    className="hidden lg:block pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-white via-white/40 to-transparent"
                    aria-hidden="true"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Previous / Next Arrow Controls */}
          <button
            type="button"
            onClick={prevSlide}
            aria-label="Previous banner slide"
            className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/90 hover:bg-[#0071E3] text-slate-700 hover:text-white border border-slate-200/80 shadow-md flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs z-20"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next banner slide"
            className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/90 hover:bg-[#0071E3] text-slate-700 hover:text-white border border-slate-200/80 shadow-md flex items-center justify-center transition-all cursor-pointer backdrop-blur-xs z-20"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Bottom Dot Pagination Pills */}
          <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/85 backdrop-blur-xs border border-slate-200/70 shadow-xs z-20">
            {slides.map((slide, idx) => {
              const active = idx === currentSlide;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setCurrentSlide(idx)}
                  aria-label={`Go to slide ${idx + 1}: ${slide.badgeEn}`}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${active
                      ? "w-7 bg-[#0071E3]"
                      : "w-2 bg-slate-300 hover:bg-slate-400"
                    }`}
                />
              );
            })}
          </div>
        </div>

        {/* Clean Studio Search Bar Directly Below Banner */}
        <form
          id="hero-booking"
          onSubmit={handleSubmit}
          className="scroll-mt-24 relative z-20 mt-4 sm:mt-5 bg-white rounded-2xl lg:rounded-full p-2.5 sm:p-3 shadow-[0_14px_35px_-14px_rgba(15,23,42,0.12)] border border-slate-200"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 items-center gap-2 lg:gap-0 lg:divide-x divide-slate-200">
            {/* 1. Make */}
            <div className="lg:col-span-3 flex items-center gap-2 px-3 py-1">
              <Car className="w-4 h-4 text-slate-900 shrink-0" />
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
              <Layers className="w-4 h-4 text-slate-900 shrink-0" />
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
              <DollarSign className="w-4 h-4 text-slate-900 shrink-0" />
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
              <MapPin className="w-4 h-4 text-slate-900 shrink-0" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder={t("ស្វែងរកម៉ូដែលរថយន្ត...", "Search model or keyword...")}
                className="w-full bg-transparent text-slate-800 placeholder:text-slate-400 text-xs sm:text-sm font-semibold focus:outline-none"
              />
            </div>

            {/* 5. Brand Orange Search Button */}
            <div className="lg:col-span-2 lg:pl-2">
              <button
                type="submit"
                className="w-full h-11 px-5 rounded-xl lg:rounded-full bg-[#0071E3] hover:bg-[#0058B0] text-white font-black text-xs sm:text-sm tracking-wide flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-[#0071E3]/25"
              >
                <Search className="w-4 h-4 stroke-[2.5]" />
                <span>{t("ស្វែងរក", "Search")}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
};

export default Hero;
