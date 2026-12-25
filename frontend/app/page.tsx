"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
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
import { CoverflowGallery } from "@/components/CoverflowGallery";
import { API_BASE } from "@/lib/api";
import { useRealtimeEvents } from "@/lib/realtime";
import { DEFAULT_TESTIMONIALS, TestimonialItem } from "@/components/AdminTestimonialsManager";
import {
  Car,
  CarFront,
  BadgePercent,
  Users,
  ShieldCheck,
  Camera,
  Fuel,
  Gauge,
  Search,
  X,
  ArrowRight,
  RotateCcw,
  Calculator,
  Repeat,
  Headphones,
  CreditCard,
  Building2,
  Star,
  Quote,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";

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
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [testimonialPaused, setTestimonialPaused] = useState(false);
  const [liveTestimonials, setLiveTestimonials] =
    useState<TestimonialItem[]>(DEFAULT_TESTIMONIALS);
  const [customFeaturedCards, setCustomFeaturedCards] = useState<
    Array<{ id: string; brand: string; title: string; subtitle: string; image: string; link_url: string }>
  >([]);

  const testimonials = useMemo(
    () =>
      (liveTestimonials.length > 0 ? liveTestimonials : DEFAULT_TESTIMONIALS).map((item) => ({
        name: item.name,
        role: t(item.role_km || item.role_en, item.role_en || item.role_km),
        quote: t(item.quote_km || item.quote_en, item.quote_en || item.quote_km),
        avatar:
          item.avatar ||
          "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300",
        rating: Math.min(5, Math.max(1, Number(item.rating) || 5)),
      })),
    [liveTestimonials, t]
  );

  useEffect(() => {
    if (testimonials.length <= 1 || testimonialPaused) return;
    const timer = setInterval(() => {
      setTestimonialIdx((i) => (i + 1) % testimonials.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [testimonials.length, testimonialPaused]);

  const fetchLiveProducts = useCallback(() => {
    fetch(`${API_BASE}/products`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.data && Array.isArray(json.data) && json.data.length > 0) {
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
      .catch(() => { });
  }, []);

  const fetchLiveTestimonials = useCallback(() => {
    fetch(`${API_BASE}/testimonials`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (Array.isArray(json?.items) && json.items.length > 0) {
          setLiveTestimonials(json.items);
          setTestimonialIdx((prev) => (prev >= json.items.length ? 0 : prev));
        }
      })
      .catch(() => { });
  }, []);

  const fetchFeaturedCards = useCallback(() => {
    fetch(`${API_BASE}/featured-cards`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (Array.isArray(json?.items)) {
          setCustomFeaturedCards(json.items);
        }
      })
      .catch(() => {});
  }, []);

  useRealtimeEvents(["products", "testimonials", "featured_cards"], (topic) => {
    if (topic === "products") fetchLiveProducts();
    if (topic === "testimonials") fetchLiveTestimonials();
    if (topic === "featured_cards") fetchFeaturedCards();
  });

  useEffect(() => {
    setMounted(true);
    setIsDark(false);

    const savedBranchId = readStorage<string>("drivex_selected_branch_id", "");
    if (savedBranchId) {
      const match = MOCK_BRANCHES.find((b) => b.id === savedBranchId);
      if (match) setSelectedBranch(match);
    }

    const cachedProducts = readStorage<Product[]>("drivex_products_cache_v1", []);
    if (cachedProducts.length > 0) {
      setLiveProducts(cachedProducts);
    }

    fetchLiveProducts();
    fetchLiveTestimonials();
    fetchFeaturedCards();
  }, [fetchLiveProducts, fetchLiveTestimonials, fetchFeaturedCards]);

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
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#0071E3] border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-white text-slate-900 flex flex-col justify-between transition-colors"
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
            2. TRUST BAR + 3 WARM-SAND FEATURE CARDS
        ══════════════════════════════════════════════════ */}
        <section className="py-8 sm:py-10 bg-white">
          <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
              {/* Card 1: Wide Range of Vehicles */}
              <Link
                href="/shop"
                className="group bg-[#F5F5F7]/75 hover:bg-white border border-slate-200/60 hover:border-[#0071E3]/35 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_28px_-10px_rgba(0,113,227,0.16)] transition-all duration-300"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-11 h-11 rounded-xl bg-white border border-slate-200/70 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <CarFront className="w-5 h-5 text-[#1D1D1F]" strokeWidth={1.9} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[15px] sm:text-base font-bold text-[#1D1D1F] leading-snug truncate">
                      {t("ម៉ូដែលរថយន្តសម្បូរបែប", "Wide Range of Vehicles")}
                    </h3>
                    <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[#0071E3]">
                      <span>{t("មើលរថយន្តទាំងអស់", "View Vehicles")}</span>
                    </span>
                  </div>
                </div>
                <span className="w-9 h-9 rounded-full btn-blue-gradient flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="w-4 h-4 text-white" />
                </span>
              </Link>

              {/* Card 2: Flexible Financing Plans */}
              <Link
                href="/financing"
                className="group bg-[#F5F5F7]/75 hover:bg-white border border-slate-200/60 hover:border-[#0071E3]/35 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:shadow-[0_12px_28px_-10px_rgba(0,113,227,0.16)] transition-all duration-300"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="w-11 h-11 rounded-xl bg-white border border-slate-200/70 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <BadgePercent className="w-5 h-5 text-[#1D1D1F]" strokeWidth={1.9} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[15px] sm:text-base font-bold text-[#1D1D1F] leading-snug truncate">
                      {t("គម្រោងបង់រំលស់បត់បែន", "Flexible Financing Plans")}
                    </h3>
                    <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-[#0071E3]">
                      <span>{t("គណនាប្រាក់កម្ចី", "Calculate Loan")}</span>
                    </span>
                  </div>
                </div>
                <span className="w-9 h-9 rounded-full btn-blue-gradient flex items-center justify-center shrink-0 group-hover:translate-x-0.5 transition-transform">
                  <ArrowRight className="w-4 h-4 text-white" />
                </span>
              </Link>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════
            3. POPULAR & FEATURED VEHICLES (4-CARD CLEAN GRID)
        ══════════════════════════════════════════════════ */}
        <section
          id="featured-vehicles"
          className="py-10 sm:py-14 bg-slate-50/70 scroll-mt-20 border-y border-slate-100"
        >
          <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16">
            {/* Centered Heading */}
            <div className="text-center max-w-2xl mx-auto mb-5">
              <div className="inline-flex items-center justify-center gap-2">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {t("រថយន្តពេញនិយម", "Popular")} <span className="text-[#0071E3]">{t("និងលេចធ្លោ", "Vehicles")}</span>
                </h2>
              </div>
            </div>

            {/* Single-Row Combined Filter Tabs + Category Pills Strip */}
            <div className="mb-6 flex items-center justify-start lg:justify-center gap-2 overflow-x-auto pb-2 sidebar-scroll max-w-7xl mx-auto">
              {[
                { id: "popular", label: t("ពេញនិយម", "Popular") },
                { id: "recent", label: t("មកដល់ថ្មី", "Recent") },
                { id: "featured", label: t("ណែនាំពិសេស", "Featured") },
              ].map((tab) => {
                const active = showcaseTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() =>
                      setShowcaseTab(tab.id as "popular" | "recent" | "featured")
                    }
                    className={`shrink-0 px-4 py-2 rounded-full text-xs font-extrabold transition-all cursor-pointer border ${active
                        ? "bg-[#0071E3] text-white border-[#0071E3] shadow-sm shadow-[#0071E3]/25"
                        : "bg-white text-slate-700 border-slate-200 hover:border-[#0071E3] hover:text-[#0071E3]"
                      }`}
                  >
                    {tab.label}
                  </button>
                );
              })}

              {hasActiveHeroFilter && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-orange-50 hover:bg-orange-100 border border-orange-200 text-xs font-bold text-[#0058B0] cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t("កំណត់ឡើងវិញ", "Clear Filter")}</span>
                </button>
              )}

              <span className="h-5 w-px bg-slate-200 shrink-0 mx-1" aria-hidden="true" />

              {[
                { label: t("ទាំងអស់", "All Cars"), slug: "all" },
                { label: t("SUV & Crossover", "SUV"), slug: "suv" },
                { label: t("Sedan & Sport", "Sedan"), slug: "sedan" },
                { label: t("Truck & Pickup", "Truck"), slug: "truck" },
                { label: t("EV & Hybrid", "EV & Hybrid"), slug: "ev" },
                { label: t("Minivan", "Minivan"), slug: "minivan" },
              ].map((cat) => (
                <Link
                  key={cat.slug}
                  href={cat.slug === "all" ? "/shop" : `/shop?category=${cat.slug}`}
                  className="shrink-0 px-4 py-2 rounded-full bg-white border border-slate-200 hover:border-[#0071E3] hover:text-[#0071E3] text-slate-700 text-xs font-bold transition-all shadow-2xs"
                >
                  {cat.label}
                </Link>
              ))}
            </div>

            {/* 4-Column Staggered Dark Portrait Showcase Cards */}
            {!hasActiveHeroFilter && customFeaturedCards.length > 0 ? (
              <CoverflowGallery
                items={customFeaturedCards.map((card, idx) => ({
                  id: String(card.id),
                  badge: `${String(idx + 1).padStart(2, "0")} / ${card.brand}`,
                  title: card.title,
                  subtitle: card.subtitle,
                  image: card.image || "/angles/suv_34.jpg",
                  href: card.link_url || "/shop",
                }))}
              />
            ) : displayedCars.length === 0 ? (
              <div className="py-16 text-center bg-white rounded-3xl border border-slate-200 shadow-2xs">
                <p className="text-sm font-bold text-slate-600">
                  {t("មិនមានរថយន្តត្រូវនឹងលក្ខខណ្ឌស្វែងរកទេ។", "No vehicles match your selected filters.")}
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 px-6 py-2.5 rounded-full bg-[#0071E3] hover:bg-[#0058B0] text-white font-black text-xs uppercase tracking-wider cursor-pointer shadow-sm"
                >
                  {t("បង្ហាញរថយន្តទាំងអស់", "Show All Vehicles")}
                </button>
              </div>
            ) : (
              <CoverflowGallery
                items={displayedCars.slice(0, 8).map((car, idx) => ({
                  id: String(car.id),
                  badge: `${String(idx + 1).padStart(2, "0")} / ${car.brand}`,
                  title: car.name,
                  subtitle: `${t("ចាប់ពី", "From")} $${car.base_price.toLocaleString()} · ${car.body_type || "SUV"} · ${car.year || 2026}`,
                  image: car.images?.[0] || "/angles/suv_34.jpg",
                  href: `/product/${car.id}`,
                }))}
              />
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
                className="px-7 py-3 rounded-full btn-blue-gradient font-semibold text-xs tracking-wide inline-flex items-center gap-2"
              >
                <span>{t("បង្ហាញរថយន្តទាំងអស់", "View All Vehicles")}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════
            4. WHY CHOOSE AUTOCAR DRIVEX (4-COLUMN BENEFITS)
        ══════════════════════════════════════════════════ */}
        <section className="py-12 sm:py-16 bg-white border-b border-slate-100">
          <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16">
            <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {t("ហេតុអ្វីត្រូវជ្រើសរើស", "Why Choose")}{" "}
                <span className="text-[#0071E3]">AutoCar DriveX?</span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                {t(
                  "សេវាកម្មទិញ-លក់រថយន្តស្តង់ដារខ្ពស់ ទំនុកចិត្ត និងសុវត្ថិភាព ១០០%",
                  "Reliable service, transparent pricing, and a seamless multi-branch experience."
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
              {[
                {
                  num: "01",
                  icon: Car,
                  title: t("កក់អនឡាញងាយស្រួល", "Easy Online Booking"),
                  desc: t(
                    "កក់រថយន្តដែលអ្នកពេញចិត្តត្រឹមតែប៉ុន្មាននាទី ជាមួយការតាមដានផ្ទាល់។",
                    "Reserve your vehicle in minutes with real-time order tracking."
                  ),
                },
                {
                  num: "02",
                  icon: CreditCard,
                  title: t("ទូទាត់ Bakong KHQR ផ្លូវការ", "Official Bakong KHQR"),
                  desc: t(
                    "គ្មានថ្លៃលាក់កំបាំង — ស្កេនបង់ផ្ទាល់តាមប្រព័ន្ធធនាគារជាតិកម្ពុជា។",
                    "No hidden fees with instant official NBC Bakong KHQR verification."
                  ),
                },
                {
                  num: "03",
                  icon: Building2,
                  title: t("សាខាផ្លូវការ ៣ ខេត្ត-ក្រុង", "3 Official Showrooms"),
                  desc: t(
                    "មានវត្តមាននៅភ្នំពេញ សៀមរាប និងបាត់ដំបង រួមទាំងសេវាដឹកជញ្ជូន។",
                    "Visit our branches in Phnom Penh, Siem Reap, and Battambang."
                  ),
                },
                {
                  num: "04",
                  icon: ShieldCheck,
                  title: t("ធានាតម្លៃ និងគុណភាព", "Best Price Guarantee"),
                  desc: t(
                    "រថយន្តនីមួយៗឆ្លងកាត់ការត្រួតពិនិត្យបច្ចេកទេស និងធានា ៣ ឆ្នាំពេញ។",
                    "Every vehicle passes certified inspection with a full 3-year warranty."
                  ),
                },
              ].map((item) => {
                const IconComp = item.icon;
                return (
                  <div
                    key={item.title}
                    className="relative bg-slate-50/70 hover:bg-white border border-slate-200 hover:border-orange-200 rounded-2xl p-6 text-center flex flex-col items-center space-y-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <span className="absolute top-3.5 right-4 text-[11px] font-black text-slate-300 font-mono">
                      {item.num}
                    </span>
                    <div className="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 text-slate-900 flex items-center justify-center shadow-2xs">
                      <IconComp className="w-6 h-6 stroke-[1.9]" />
                    </div>
                    <h3 className="text-sm sm:text-base font-black text-slate-900">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed max-w-[240px]">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════
            5. CUSTOMER TESTIMONIAL CARD
        ══════════════════════════════════════════════════ */}
        <section id="locations" className="py-10 sm:py-12 bg-slate-50/60">
          <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 space-y-6">
            <div className="text-center space-y-2">
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {t("មតិយោបល់របស់", "What Customers Say About")}{" "}
                <span className="text-[#0071E3]">AutoCar DriveX</span>
              </h2>
            </div>

            {(() => {
              const current = testimonials[testimonialIdx] || testimonials[0];
              return (
                <div
                  onMouseEnter={() => setTestimonialPaused(true)}
                  onMouseLeave={() => setTestimonialPaused(false)}
                  onClick={() =>
                    testimonials.length > 1 &&
                    setTestimonialIdx((i) => (i + 1) % testimonials.length)
                  }
                  className="relative max-w-3xl mx-auto bg-white border border-slate-200/70 rounded-2xl p-5 sm:p-6 shadow-xs cursor-pointer overflow-hidden hover:border-[#0071E3]/30 hover:shadow-md transition-all duration-300"
                >
                  <div
                    key={testimonialIdx}
                    className="testimonial-enter flex flex-col sm:flex-row items-center gap-4 sm:gap-6"
                  >
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-slate-100 shadow-sm shrink-0 bg-slate-50">
                      <img
                        src={current.avatar}
                        alt={current.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 text-center sm:text-left space-y-1.5">
                      <div>
                        <h3 className="text-sm sm:text-base font-bold text-slate-900">
                          {current.name}
                        </h3>
                        <p className="text-xs font-semibold text-[#0071E3]">
                          {current.role}
                        </p>
                      </div>

                      <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                        &ldquo;{current.quote}&rdquo;
                      </p>

                      <div className="flex items-center justify-center sm:justify-start gap-1 pt-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${s <= (current.rating || 5)
                                ? "fill-amber-400 text-amber-400"
                                : "text-slate-300"
                              }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="hidden md:flex items-center justify-center text-slate-200 shrink-0">
                      <Quote className="w-10 h-10 fill-slate-100" />
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </section>

      </main>

      {/* ══════════════════════════════════════════════════
          5. CLEAN LIGHT FOOTER
      ══════════════════════════════════════════════════ */}
      <footer
        id="footer-contact"
        className="bg-slate-50 text-slate-600 border-t border-slate-200 py-8 select-none"
      >
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-6 space-y-10">
          {/* 4-Column Structured Footer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
            {/* Col 1: Brand, Tagline & Search */}
            <div className="lg:col-span-4 space-y-4">
              <Link href="/" className="inline-block" aria-label="AUTOCAR Home">
                <svg
                  viewBox="0 0 264 32"
                  width="155"
                  height="19"
                  fill="#1D1D1F"
                  className="block"
                  style={{ width: 155, height: 19 }}
                  role="img"
                  aria-label="AUTOCAR"
                >
                  <polygon points="0,30 11,2 21,2 32,30 23,30 16,11 9,30" />
                  <polygon points="10.5,20 21.5,20 23.5,25.5 8.5,25.5" />
                  <polygon points="37,2 45,2 45,22 59,22 59,2 67,2 67,24 61,30 43,30 37,24" />
                  <polygon points="72,2 104,2 99,9 72,9" />
                  <polygon points="84,12 92,12 92,30 84,30" />
                  <path d="M116,2 H136 L142,8 V24 L136,30 H116 L110,24 V8 Z M118,9 V23 H134 V9 Z" fillRule="evenodd" />
                  <polygon points="148,8 154,2 177,2 171,9 156,9 156,23 171,23 177,30 154,30 148,24" />
                  <polygon points="182,30 193,2 203,2 214,30 205,30 198,11 191,30" />
                  <polygon points="192.5,20 203.5,20 205.5,25.5 190.5,25.5" />
                  <path d="M219,2 H247 L254,9 V15 L248,19 H227 V30 H219 Z M227,9 V13 H245 V9 Z" fillRule="evenodd" />
                  <polygon points="237,19 246,19 258,30 247,30" />
                </svg>
              </Link>
              <p className="text-[13px] text-[#6E6E73] leading-relaxed max-w-xs">
                {t(
                  "ប្រព័ន្ធតាំងបង្ហាញ និងលក់រថយន្តពហុសាខាឈានមុខនៅកម្ពុជា — តម្លៃតម្លាភាព ការបង់រំលស់ងាយស្រួល និង Bakong KHQR ផ្លូវការ។",
                  "Cambodia’s modern multi-branch vehicle showroom — transparent pricing, easy financing, and verified Bakong KHQR checkout."
                )}
              </p>
              <form
                onSubmit={handleFooterSearch}
                className="w-full max-w-xs relative pt-1"
              >
                <input
                  type="text"
                  value={footerQuery}
                  onChange={(e) => setFooterQuery(e.target.value)}
                  placeholder={t("ស្វែងរកតាមម៉ាក ឬម៉ូដែល...", "Search make or model...")}
                  className="w-full h-10 pl-4 pr-10 rounded-full bg-white text-[#1D1D1F] placeholder:text-[#86868B] text-[13px] border border-[#E5E5EA] focus:outline-none focus:border-[#0071E3] transition-colors"
                />
                <button
                  type="submit"
                  aria-label="Search cars"
                  className="absolute right-3 top-[calc(50%+2px)] -translate-y-1/2 text-[#6E6E73] hover:text-[#0071E3] cursor-pointer transition-colors"
                >
                  <Search className="w-4 h-4" />
                </button>
              </form>
            </div>

            {/* Col 2: Vehicles & Navigation */}
            <div className="lg:col-span-2 space-y-3.5">
              <h4 className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#1D1D1F]">
                {t("រថយន្ត & ទំព័រ", "Vehicles")}
              </h4>
              <ul className="space-y-2.5 text-[13px] text-[#6E6E73]">
                <li>
                  <Link href="/shop" className="hover:text-[#0071E3] transition-colors">
                    {t("រថយន្តទាំងអស់", "All Vehicles")}
                  </Link>
                </li>
                <li>
                  <Link href="/shop?category=suv" className="hover:text-[#0071E3] transition-colors">
                    SUV &amp; Crossover
                  </Link>
                </li>
                <li>
                  <Link href="/shop?category=sedan" className="hover:text-[#0071E3] transition-colors">
                    Sedan &amp; Sport
                  </Link>
                </li>
                <li>
                  <Link href="/shop?category=truck" className="hover:text-[#0071E3] transition-colors">
                    Truck &amp; Pickup
                  </Link>
                </li>
                <li>
                  <Link href="/shop?category=ev" className="hover:text-[#0071E3] transition-colors">
                    Electric &amp; Hybrid
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 3: Services & Company */}
            <div className="lg:col-span-3 space-y-3.5">
              <h4 className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#1D1D1F]">
                {t("សេវាកម្ម & ក្រុមហ៊ុន", "Services & Company")}
              </h4>
              <ul className="space-y-2.5 text-[13px] text-[#6E6E73]">
                <li>
                  <Link href="/financing" className="hover:text-[#0071E3] transition-colors">
                    {t("គណនាការបង់រំលស់", "Installment Loan")}
                  </Link>
                </li>
                <li>
                  <Link href="/tracking" className="hover:text-[#0071E3] transition-colors">
                    {t("តាមដានការកុម្ម៉ង់", "Order Tracking")}
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="hover:text-[#0071E3] transition-colors">
                    {t("អំពីយើង", "About Us")}
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-[#0071E3] transition-colors">
                    {t("ទំនាក់ទំនង", "Contact Us")}
                  </Link>
                </li>
                <li>
                  <Link href="/sitemap" className="hover:text-[#0071E3] transition-colors">
                    {t("ផែនទីគេហទំព័រ", "Sitemap")}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Col 4: Contact & Showrooms */}
            <div className="lg:col-span-3 space-y-3.5">
              <h4 className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#1D1D1F]">
                {t("ទំនាក់ទំនង & សាខា", "Contact & Showrooms")}
              </h4>
              <ul className="space-y-2.5 text-[13px] text-[#6E6E73]">
                <li>
                  <a href="tel:+85523888999" className="hover:text-[#0071E3] transition-colors font-medium text-[#1D1D1F]">
                    +855 23 888 999
                  </a>
                </li>
                <li>
                  <a href="mailto:support@autocardrivex.com" className="hover:text-[#0071E3] transition-colors">
                    support@autocardrivex.com
                  </a>
                </li>
                <li>
                  {t("ច័ន្ទ – អាទិត្យ • 8:00 AM – 6:30 PM", "Mon – Sun • 8:00 AM – 6:30 PM")}
                </li>
                <li className="pt-1 text-[12.5px] leading-relaxed">
                  {t("ភ្នំពេញ (HQ) • សៀមរាប • បាត់ដំបង", "Phnom Penh (HQ) • Siem Reap • Battambang")}
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Copyright */}
          <div className="pt-6 border-t border-[#E5E5EA] flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#6E6E73]">
            <div>
              © 2026 <span className="text-[#1D1D1F] font-bold">AUTOCAR</span> • {t("រក្សាសិទ្ធិគ្រប់យ៉ាង", "All rights reserved.")}
            </div>
            <div className="flex items-center gap-3">
              <span className="text-blue-gradient font-bold">Bakong KHQR Verified</span>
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
