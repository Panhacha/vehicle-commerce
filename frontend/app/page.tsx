"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Hero, HeroSearchFilters } from "@/components/Hero";
import { MOCK_BRANCHES, MOCK_PRODUCTS } from "@/components/mockData";
import { Branch, Product } from "@/components/types";
import { LoanCalculatorModal } from "@/components/LoanCalculatorModal";
import { TradeInModal } from "@/components/TradeInModal";
import { ColorStudioModal } from "@/components/ColorStudioModal";
import { readStorage, writeStorage, usePersistedState } from "@/components/persistedState";
import { useLanguage } from "@/components/LanguageContext";
import {
  Car,
  Users,
  MessageSquare,
  ShieldCheck,
  Camera,
  Fuel,
  Gauge,
  Calendar,
  Search,
  X,
  ArrowRight,
  RotateCcw,
} from "lucide-react";

const API_BASE =
  process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, "") ??
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:8080/api/v1";

interface NewsArticle {
  id: string;
  title: string;
  date: string;
  category: string;
  ribbon?: string;
  badge?: string;
  image: string;
  summary: string;
  actionLabel: string;
  actionType: "shop" | "loan" | "tradein";
}

const NEWS_ARTICLES: NewsArticle[] = [
  {
    id: "ev-2026-lineup",
    title: "2026 Toyota Land Cruiser & Hybrid EV Lineup: Built for Cambodia",
    date: "November 26, 2026",
    category: "Showroom Review",
    ribbon: "NEW REVIEW",
    badge: "FEATURED",
    image:
      "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&q=80&w=900",
    summary:
      "Explore our newest 2026 SUV, Hybrid, and Electric models stocked across Phnom Penh HQ, Siem Reap, and Battambang showrooms with full 3-year factory warranty.",
    actionLabel: "Browse 2026 Inventory",
    actionType: "shop",
  },
  {
    id: "installment-guide",
    title: "Smart Guide: Apply for Low-Interest 8.5% APR Installment Financing",
    date: "November 20, 2026",
    category: "Auto Financing",
    image:
      "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&q=80&w=900",
    summary:
      "Calculate your monthly payments in seconds with flexible 12 to 72-month terms, low down payments starting from 20%, and 24-hour approval.",
    actionLabel: "Open Loan Calculator",
    actionType: "loan",
  },
  {
    id: "tradein-appraisal",
    title: "Trade-In & Upgrade: Get an Instant Appraisal for Your Current Car",
    date: "November 15, 2026",
    category: "Trade-In Service",
    image:
      "https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&q=80&w=900",
    summary:
      "Receive a transparent 20-minute trade-in valuation at any official AutoCar branch and apply your vehicle equity directly toward a brand-new model.",
    actionLabel: "Estimate Trade-In Value",
    actionType: "tradein",
  },
];

export default function Home() {
  const router = useRouter();
  const { t } = useLanguage();
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(MOCK_BRANCHES[0]);
  const [isDark, setIsDark] = useState<boolean>(false);
  const [mounted, setMounted] = useState<boolean>(false);
  const [liveProducts, setLiveProducts] = useState<Product[]>(MOCK_PRODUCTS);

  // Showcase sorting & hero search filters (persisted across reloads/navigation)
  const [showcaseTab, setShowcaseTab] = usePersistedState<"popular" | "recent" | "featured">(
    "drivex_home_showcase_tab_v1",
    "featured"
  );
  const [heroFilters, setHeroFilters] = usePersistedState<HeroSearchFilters>(
    "drivex_home_hero_filters_v1",
    {
      conditionTab: "all",
      make: "all",
      bodyType: "all",
      maxPrice: "all",
      keyword: "",
    }
  );
  const [footerQuery, setFooterQuery] = usePersistedState<string>("drivex_home_footer_query_v1", "");

  // Modals state
  const [isLoanModalOpen, setIsLoanModalOpen] = useState(false);
  const [loanProduct, setLoanProduct] = useState<Product | null>(null);

  const [isTradeInModalOpen, setIsTradeInModalOpen] = useState(false);
  const [tradeInTargetProduct, setTradeInTargetProduct] = useState<Product | null>(null);

  const [isStudioModalOpen, setIsStudioModalOpen] = useState(false);
  const [studioProduct, setStudioProduct] = useState<Product | null>(null);

  const [activeArticle, setActiveArticle] = useState<NewsArticle | null>(null);

  useEffect(() => {
    setMounted(true);
    const savedTheme = localStorage.getItem("vehiclehub_theme");
    if (
      savedTheme === "dark" ||
      (!savedTheme && window.matchMedia("(prefers-color-scheme: dark)").matches)
    ) {
      setIsDark(true);
    }

    const savedBranchId = readStorage<string>("drivex_selected_branch_id", "");
    if (savedBranchId) {
      const match = MOCK_BRANCHES.find((b) => b.id === savedBranchId);
      if (match) setSelectedBranch(match);
    }

    const cachedProducts = readStorage<Product[]>("drivex_products_cache_v1", []);
    if (cachedProducts.length > 0) {
      setLiveProducts(cachedProducts);
    }

    let active = true;
    fetch(`${API_BASE}/products`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.data && Array.isArray(json.data) && json.data.length > 0) {
          const merged = json.data.map((lp: any) => {
            const m = MOCK_PRODUCTS.find((p) => p.sku === lp.sku || p.id === lp.id);
            return {
              ...m,
              ...lp,
              images: Array.isArray(lp.images)
                ? lp.images
                : m?.images || ["/angles/suv_34.jpg"],
              base_price: Number(lp.base_price) || m?.base_price || 35000,
              mpg_range: lp.mpg_range || m?.mpg_range || "24/30 MPG",
              seating: lp.seating || m?.seating || 5,
            };
          });
          setLiveProducts(merged);
          writeStorage("drivex_products_cache_v1", merged);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Listen for global navbar modal events
  useEffect(() => {
    const handleOpenLoan = () => {
      setLoanProduct(null);
      setIsLoanModalOpen(true);
    };
    const handleOpenTradeIn = () => {
      setTradeInTargetProduct(null);
      setIsTradeInModalOpen(true);
    };
    window.addEventListener("open-loan-modal", handleOpenLoan);
    window.addEventListener("open-tradein-modal", handleOpenTradeIn);
    return () => {
      window.removeEventListener("open-loan-modal", handleOpenLoan);
      window.removeEventListener("open-tradein-modal", handleOpenTradeIn);
    };
  }, []);

  const hasActiveHeroFilter = useMemo(() => {
    return (
      heroFilters.conditionTab !== "all" ||
      heroFilters.make !== "all" ||
      heroFilters.bodyType !== "all" ||
      heroFilters.maxPrice !== "all" ||
      heroFilters.keyword.trim() !== ""
    );
  }, [heroFilters]);

  const displayedCars = useMemo(() => {
    let list = [...liveProducts];

    // Apply hero filters
    if (heroFilters.conditionTab === "new") {
      list = list.filter((p) => (p.condition || "NEW").toUpperCase() === "NEW");
    } else if (heroFilters.conditionTab === "ev") {
      list = list.filter((p) => {
        const ct = (p.category_type || "").toLowerCase();
        const pt = (p.powertrain_type || "").toLowerCase();
        const n = (p.name || "").toLowerCase();
        return (
          ct.includes("electric") ||
          pt.includes("ev") ||
          pt.includes("hybrid") ||
          n.includes("hybrid") ||
          n.includes("ev") ||
          n.includes("bz")
        );
      });
    }

    if (heroFilters.make !== "all") {
      list = list.filter(
        (p) => (p.brand || "").toLowerCase() === heroFilters.make.toLowerCase()
      );
    }

    if (heroFilters.bodyType !== "all") {
      const bt = heroFilters.bodyType.toLowerCase();
      list = list.filter((p) => (p.body_type || "").toLowerCase().includes(bt));
    }

    if (heroFilters.maxPrice !== "all") {
      const limit = Number(heroFilters.maxPrice);
      if (!Number.isNaN(limit)) {
        list = list.filter((p) => p.base_price <= limit);
      }
    }

    if (heroFilters.keyword.trim()) {
      const q = heroFilters.keyword.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.brand?.toLowerCase().includes(q) ||
          p.model?.toLowerCase().includes(q) ||
          p.body_type?.toLowerCase().includes(q)
      );
    }

    // Apply Showcase Tab ordering
    if (showcaseTab === "popular") {
      list.sort((a, b) => (b.available_units || 1) - (a.available_units || 1));
    } else if (showcaseTab === "recent") {
      list.sort((a, b) => (b.year || 2026) - (a.year || 2026));
    } else {
      // Featured: prioritize diverse brands/flagships when unfiltered
      if (!hasActiveHeroFilter) {
        const flagshipOrder = ["landcruiser", "4runner", "camry", "tacoma", "rav4", "highlander"];
        list.sort((a, b) => {
          const ai = flagshipOrder.findIndex((k) => a.id.toLowerCase().includes(k));
          const bi = flagshipOrder.findIndex((k) => b.id.toLowerCase().includes(k));
          if (ai !== -1 && bi !== -1) return ai - bi;
          if (ai !== -1) return -1;
          if (bi !== -1) return 1;
          return 0;
        });
      }
    }

    return list.slice(0, 8);
  }, [liveProducts, heroFilters, showcaseTab, hasActiveHeroFilter]);

  const resetFilters = () => {
    setHeroFilters({
      conditionTab: "all",
      make: "all",
      bodyType: "all",
      maxPrice: "all",
      keyword: "",
    });
  };

  const handleFooterSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = footerQuery.trim();
    router.push(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  };

  if (!mounted) {
    return (
      <div className="min-h-screen bg-white dark:bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen ${
        isDark ? "dark" : ""
      } bg-white dark:bg-[#090d16] text-slate-900 dark:text-slate-100 flex flex-col justify-between transition-colors`}
    >
      <main>
        {/* ══════════════════════════════════════════════════
            1. HERO BANNER WITH TABBED SEARCH DOCK
        ══════════════════════════════════════════════════ */}
        <Hero
          branches={MOCK_BRANCHES}
          selectedBranch={selectedBranch}
          onSelectBranch={(b) => {
            setSelectedBranch(b);
            writeStorage("drivex_selected_branch_id", b.id);
            window.dispatchEvent(new CustomEvent("drivex-branch-change", { detail: b.id }));
          }}
          onScrollToShowroom={() => router.push("/shop")}
          products={liveProducts}
          initialFilters={heroFilters}
          onApplyFilters={(filters) => setHeroFilters(filters)}
        />

        {/* ══════════════════════════════════════════════════
            2. NEW / FEATURED VEHICLES (8-CARD CLEAN GRID)
        ══════════════════════════════════════════════════ */}
        <section
          id="featured-vehicles"
          className="py-12 sm:py-16 bg-white dark:bg-[#090d16] scroll-mt-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Section Top Bar: Title Left + Tabs Right */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-8 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {t("រថយន្តថ្មី និងលេចធ្លោ", "New / Featured Vehicles")}
                </h2>
                {hasActiveHeroFilter && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-[11px] font-bold text-slate-600 dark:text-slate-300 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Clear Filter</span>
                  </button>
                )}
              </div>

              {/* Right Tabs: Popular Items | Recent Items | Featured Items */}
              <div className="flex items-center gap-2 sm:gap-3 text-xs font-bold">
                {[
                  { id: "popular", label: t("រថយន្តពេញនិយម", "Popular Items") },
                  { id: "recent", label: t("រថយន្តមកដល់ថ្មី", "Recent Items") },
                  { id: "featured", label: t("រថយន្តណែនាំ", "Featured Items") },
                ].map((tab) => {
                  const active = showcaseTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() =>
                        setShowcaseTab(tab.id as "popular" | "recent" | "featured")
                      }
                      className={`px-3.5 py-2 rounded-sm transition-all cursor-pointer ${
                        active
                          ? "bg-amber-400 text-slate-950 font-extrabold shadow-xs"
                          : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4-Column Vehicle Grid */}
            {displayedCars.length === 0 ? (
              <div className="py-16 text-center bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200 dark:border-slate-800">
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  No vehicles match your selected filters.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 px-5 py-2.5 rounded-sm bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer"
                >
                  Show All Vehicles
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {displayedCars.map((car) => {
                  const photoCount = Math.max(
                    car.images?.length || 1,
                    car.colors?.length || 1
                  );
                  const hasHigherMsrp =
                    car.as_shown_price && car.as_shown_price > car.base_price;

                  return (
                    <div
                      key={car.id}
                      className="group bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 hover:border-amber-400/70 rounded-md overflow-hidden transition-all duration-200 hover:shadow-lg flex flex-col justify-between"
                    >
                      {/* Car Image Box */}
                      <Link
                        href={`/product/${car.id}`}
                        className="relative h-44 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-center p-4 cursor-pointer overflow-hidden block"
                      >
                        {/* Top-left Photo / Color Count Badge */}
                        <span className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-slate-900/70 text-white text-[10px] font-bold">
                          <Camera className="w-3 h-3" />
                          <span>{photoCount}</span>
                        </span>

                        <img
                          src={car.images?.[0] || "/angles/suv_34.jpg"}
                          alt={car.name}
                          className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                          onError={(e: any) => {
                            e.target.src = "/angles/suv_34.jpg";
                          }}
                        />
                      </Link>

                      {/* Title + Yellow Price Tag */}
                      <div className="p-3.5 pt-3 flex-1 flex flex-col justify-between">
                        <div className="flex items-start justify-between gap-2.5">
                          <Link
                            href={`/product/${car.id}`}
                            className="min-w-0 cursor-pointer block"
                          >
                            <h3 className="text-xs sm:text-[13px] font-black uppercase text-slate-900 dark:text-white group-hover:text-amber-500 transition-colors leading-snug line-clamp-2">
                              {car.name}
                            </h3>
                            <div className="text-[11px] font-semibold text-slate-400 mt-0.5">
                              {car.year || 2026}
                            </div>
                          </Link>

                          {/* Yellow Price Block */}
                          <Link
                            href={`/checkout?id=${car.id}`}
                            className="shrink-0 bg-amber-400 hover:bg-amber-300 text-slate-950 px-2.5 py-1 rounded-sm text-right transition-colors"
                            title="Book this vehicle"
                          >
                            {hasHigherMsrp && (
                              <div className="text-[9px] font-bold line-through opacity-70 leading-tight">
                                ${car.as_shown_price?.toLocaleString()}
                              </div>
                            )}
                            <div className="text-xs font-black leading-tight whitespace-nowrap">
                              ${car.base_price.toLocaleString()}
                            </div>
                          </Link>
                        </div>

                        {/* Minimal Hairline Specs Row */}
                        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400 font-medium">
                          <span className="flex items-center gap-1 truncate">
                            <Fuel className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{car.mpg_range || "26 MPG"}</span>
                          </span>
                          <span className="flex items-center gap-1 shrink-0">
                            <Users className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{car.seating || 5} Seats</span>
                          </span>
                          <span className="flex items-center gap-1 truncate">
                            <Gauge className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{car.body_type || "SUV"}</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Centered SHOW ALL Button */}
            <div className="mt-10 flex justify-center">
              <Link
                href={
                  heroFilters.make !== "all"
                    ? `/shop?brand=${encodeURIComponent(heroFilters.make)}`
                    : heroFilters.bodyType !== "all"
                    ? `/shop?category=${encodeURIComponent(heroFilters.bodyType)}`
                    : "/shop"
                }
                className="px-9 py-3 rounded-sm bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-widest shadow-sm transition-colors"
              >
                {t("បង្ហាញរថយន្តទាំងអស់", "SHOW ALL")}
              </Link>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════
            3. DARK SCENIC STATS COUNTER BANNER
        ══════════════════════════════════════════════════ */}
        <section className="relative py-14 sm:py-20 bg-[#0b101b] text-white overflow-hidden select-none">
          <div className="absolute inset-0 z-0">
            <img
              src="https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&q=80&w=2000"
              alt="Automotive Showcase"
              className="w-full h-full object-cover object-center opacity-25"
            />
            <div className="absolute inset-0 bg-[#090d16]/75" />
          </div>

          <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10">
              {[
                {
                  icon: Car,
                  value: `${liveProducts.length}+`,
                  label: "CARS FOR SALE",
                },
                {
                  icon: Users,
                  value: "1,750+",
                  label: "VISITORS PER DAY",
                },
                {
                  icon: MessageSquare,
                  value: "3,500+",
                  label: "CUSTOMER REVIEWS",
                },
                {
                  icon: ShieldCheck,
                  value: `${MOCK_BRANCHES.length}`,
                  label: "OFFICIAL SHOWROOMS",
                },
              ].map((stat) => {
                const IconComp = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="flex items-center justify-center lg:justify-start gap-4"
                  >
                    <IconComp className="w-10 h-10 text-white/85 stroke-[1.4] shrink-0" />
                    <div>
                      <div className="text-2xl sm:text-3xl font-black text-white leading-none tracking-tight">
                        {stat.value}
                      </div>
                      <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-300 mt-1">
                        {stat.label}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════
            4. NEWS & REVIEWS (3-COLUMN CLEAN SECTION)
        ══════════════════════════════════════════════════ */}
        <section
          id="locations"
          className="py-12 sm:py-16 bg-white dark:bg-[#090d16]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-7">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {t("ព័ត៌មាន និងការវាយតម្លៃរថយន្ត", "News & Reviews")}
              </h2>
              <Link
                href="/shop"
                className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1"
              >
                <span>View Showroom</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {NEWS_ARTICLES.map((article) => (
                <article
                  key={article.id}
                  onClick={() => setActiveArticle(article)}
                  className="group bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 hover:border-amber-400/70 rounded-md overflow-hidden cursor-pointer transition-all duration-200 hover:shadow-lg flex flex-col"
                >
                  {/* 16:9 Thumbnail */}
                  <div className="relative h-48 overflow-hidden bg-slate-100 dark:bg-slate-800">
                    {article.ribbon && (
                      <div className="absolute top-3 -left-8 z-10 w-32 bg-amber-400 text-slate-950 text-[9px] font-black uppercase tracking-wider text-center py-1 -rotate-45 shadow-sm">
                        {article.ribbon}
                      </div>
                    )}
                    {article.badge && (
                      <span className="absolute top-3 right-3 z-10 px-2 py-0.5 rounded-sm bg-black/70 text-white text-[10px] font-bold uppercase tracking-wider">
                        {article.badge}
                      </span>
                    )}
                    <img
                      src={article.image}
                      alt={article.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>

                  {/* Content */}
                  <div className="p-4 flex-1 flex flex-col justify-between">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-amber-500 transition-colors leading-snug">
                      {article.title}
                    </h3>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400 font-medium">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3 h-3" />
                        <span>{article.date}</span>
                      </span>
                      <span>{article.category}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* ══════════════════════════════════════════════════
          5. CLEAN COMPACT DARK FOOTER
      ══════════════════════════════════════════════════ */}
      <footer
        id="footer-contact"
        className="bg-[#090d16] text-slate-300 border-t border-white/10 py-8 select-none"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          {/* Top Row: Search Bar + Quick Horizontal Links */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <form
              onSubmit={handleFooterSearch}
              className="w-full md:w-72 relative"
            >
              <input
                type="text"
                value={footerQuery}
                onChange={(e) => setFooterQuery(e.target.value)}
                placeholder={t("ស្វែងរកតាមម៉ាក ឬម៉ូដែល...", "Enter Make or Model")}
                className="w-full h-9 pl-3.5 pr-9 rounded-sm bg-white/10 text-white placeholder:text-slate-400 text-xs border border-white/10 focus:outline-none focus:border-amber-400"
              />
              <button
                type="submit"
                aria-label="Search cars"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-amber-400 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-slate-400">
              <Link href="/shop" className="hover:text-white transition-colors">
                {t("រថយន្តទាំងអស់", "All Vehicles")}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setLoanProduct(null);
                  setIsLoanModalOpen(true);
                }}
                className="hover:text-white transition-colors cursor-pointer"
              >
                {t("បង់រំលស់", "Installment Loan")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTradeInTargetProduct(null);
                  setIsTradeInModalOpen(true);
                }}
                className="hover:text-white transition-colors cursor-pointer"
              >
                {t("វាយតម្លៃដោះដូរ", "Trade-In")}
              </button>
              <Link href="/sitemap" className="hover:text-white transition-colors">
                {t("ផែនទីគេហទំព័រ", "Sitemap")}
              </Link>
              <Link href="/admin" className="hover:text-amber-400 transition-colors">
                {t("ផ្ទាំងគ្រប់គ្រង Admin", "Admin Portal")}
              </Link>
            </div>
          </div>

          {/* Bottom Copyright */}
          <div className="pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
            <div>
              © 2026 <span className="text-slate-300 font-semibold">AUTOCAR DriveX</span> • Phnom Penh, Siem Reap &amp; Battambang
            </div>
            <div className="flex items-center gap-3">
              <span>+855 23 888 999</span>
              <span>•</span>
              <span className="text-amber-400 font-bold">Bakong KHQR Verified</span>
            </div>
          </div>
        </div>
      </footer>

      {/* ══════════════════════════════════════════════════
          MODALS (Loan, Trade-In, Color Studio, Article)
      ══════════════════════════════════════════════════ */}
      <LoanCalculatorModal
        isOpen={isLoanModalOpen}
        onClose={() => setIsLoanModalOpen(false)}
        initialProduct={loanProduct}
        branches={MOCK_BRANCHES}
      />

      <TradeInModal
        isOpen={isTradeInModalOpen}
        onClose={() => setIsTradeInModalOpen(false)}
        targetProduct={tradeInTargetProduct}
        products={MOCK_PRODUCTS}
        branches={MOCK_BRANCHES}
      />

      <ColorStudioModal
        isOpen={isStudioModalOpen}
        onClose={() => {
          setIsStudioModalOpen(false);
          setStudioProduct(null);
        }}
        product={studioProduct}
        selectedBranch={selectedBranch}
        onOpenOrderModal={(product) => {
          router.push(`/checkout?id=${product.id}`);
        }}
        onOpenLoanModal={(product) => {
          setLoanProduct(product);
          setIsLoanModalOpen(true);
        }}
        onOpenTradeInModal={(product) => {
          setTradeInTargetProduct(product);
          setIsTradeInModalOpen(true);
        }}
      />

      {/* News & Reviews Reader Modal */}
      {activeArticle && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveArticle(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl max-w-lg w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative h-52">
              <img
                src={activeArticle.image}
                alt={activeArticle.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label="Close article"
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-500">
                {activeArticle.category} • {activeArticle.date}
              </div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                {activeArticle.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeArticle.summary}
              </p>
              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const type = activeArticle.actionType;
                    setActiveArticle(null);
                    if (type === "shop") router.push("/shop");
                    else if (type === "loan") {
                      setLoanProduct(null);
                      setIsLoanModalOpen(true);
                    } else {
                      setTradeInTargetProduct(null);
                      setIsTradeInModalOpen(true);
                    }
                  }}
                  className="px-5 py-2.5 rounded-sm bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer"
                >
                  {activeArticle.actionLabel}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
