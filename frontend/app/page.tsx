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
  const [testimonialIdx, setTestimonialIdx] = useState(0);

  const testimonials = useMemo(
    () => [
      {
        name: "សុខ វិបុល (Sok Vibol)",
        role: t("អតិថិជនទិញរថយន្ត • សាខាភ្នំពេញ", "Verified Buyer • Phnom Penh HQ"),
        quote: t(
          "សេវាកម្មទិញរថយន្តនៅទីនេះរហ័ស និងច្បាស់លាស់ណាស់! ខ្ញុំបានកក់ Toyota Land Cruiser តាមវេបសាយ ស្កេន Bakong KHQR ភ្លាម ប្រព័ន្ធបញ្ជាក់ការកក់ដោយស្វ័យប្រវត្តិ និងទទួលរថយន្តនៅសាខាយ៉ាងងាយស្រួល។",
          "I just had the smoothest car buying experience with AutoCar DriveX! The Bakong KHQR reservation was verified instantly, the staff in Phnom Penh were super helpful, and the 2026 vehicle condition was spotless."
        ),
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300",
      },
      {
        name: "ចាន់ ដារ៉ា (Chan Dara)",
        role: t("អតិថិជនបង់រំលស់ • សាខាសៀមរាប", "Financing Client • Siem Reap Branch"),
        quote: t(
          "ការគណនាប្រាក់បង់រំលស់ប្រចាំខែលើវេបសាយមានភាពច្បាស់លាស់ គ្មានថ្លៃលាក់កំបាំង។ បុគ្គលិកប្រឹក្សារហ័សទាន់ចិត្ត និងអាចតាមដានស្ថានភាពការដឹកជញ្ជូនរថយន្តបានគ្រប់ពេល។",
          "Their installment calculator was transparent with zero hidden fees. The Siem Reap showroom team approved my financing quickly and I could track every delivery step online."
        ),
        avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=300",
      },
      {
        name: "កញ្ញា លីនដា (Linda K.)",
        role: t("អតិថិជនដោះដូររថយន្ត • សាខាបាត់ដំបង", "Trade-In Client • Battambang Branch"),
        quote: t(
          "ខ្ញុំបានវាយតម្លៃដោះដូររថយន្តចាស់យករថយន្ត EV ថ្មីចំណាយពេលត្រឹមតែ ២០ នាទីប៉ុណ្ណោះ តម្លៃយុត្តិធម៌ និងមានការធានាផ្លូវការ ៣ ឆ្នាំពេញ។",
          "Trading in my old sedan for a new Hybrid SUV took barely 20 minutes with a very fair valuation and full 3-year official warranty."
        ),
        avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a9a2?auto=format&fit=crop&q=80&w=300",
      },
    ],
    [t]
  );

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
      <div className="min-h-screen bg-[#F9F9F9] dark:bg-[#000000] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#E85002] border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div
      className={`min-h-screen ${
        isDark ? "dark" : ""
      } bg-[#F9F9F9] dark:bg-[#000000] text-[#000000] dark:text-[#F9F9F9] flex flex-col justify-between transition-colors`}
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
        <section className="py-10 sm:py-12 bg-[#F9F9F9] dark:bg-[#000000]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            {/* Compact Trust Line */}
            <div className="flex items-center justify-center gap-3 text-center max-w-2xl mx-auto">
              <span className="w-8 h-8 rounded-lg bg-[#E85002] text-[#F9F9F9] flex items-center justify-center shrink-0 shadow-xs">
                <Sparkles className="w-4 h-4" />
              </span>
              <p className="text-xs sm:text-sm font-medium text-[#646464] dark:text-[#A7A7A7]">
                {t(
                  "ទទួលទិញ លក់ បង់រំលស់ និងដោះដូររថយន្តគ្រប់ប្រភេទ ទូទាត់សុវត្ថិភាពតាម Bakong KHQR ផ្លូវការ។",
                  "Certified multi-branch dealership in Cambodia — buy outright, finance monthly, or trade in with official Bakong KHQR."
                )}
              </p>
            </div>

            {/* 3 Warm-Sand Feature Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
              {/* Card 1 */}
              <div className="bg-[#D9C3AB]/18 dark:bg-[#141414] border border-[#D9C3AB]/55 dark:border-[#333333] rounded-2xl p-6 text-center flex flex-col items-center justify-between gap-4 hover:shadow-md transition-shadow">
                <div className="space-y-2.5 flex flex-col items-center">
                  <div className="flex items-center gap-2.5">
                    <span className="w-10 h-10 rounded-xl bg-white dark:bg-[#1F1F1F] border border-[#D9C3AB]/60 dark:border-[#333333] text-[#E85002] flex items-center justify-center shadow-2xs">
                      <Car className="w-5 h-5" />
                    </span>
                    <h3 className="text-base font-black text-[#000000] dark:text-[#F9F9F9] text-left leading-tight">
                      {t("ម៉ូដែលរថយន្តសម្បូរបែប", "Wide Range of Vehicles")}
                    </h3>
                  </div>
                  <p className="text-xs text-[#646464] dark:text-[#A7A7A7] leading-relaxed max-w-xs">
                    {t(
                      `ជ្រើសរើសរថយន្ត SUV, Sedan, Truck និង EV ជាង ${liveProducts.length}+ ម៉ូដែលគ្រប់សាខា។`,
                      `Choose from ${liveProducts.length}+ certified SUVs, Sedans, Trucks, and Electric vehicles across 3 showrooms.`
                    )}
                  </p>
                </div>
                <Link
                  href="/shop"
                  className="px-5 py-2 rounded-full bg-[#E85002] hover:bg-[#C10801] text-[#F9F9F9] text-xs font-extrabold tracking-wide transition-colors shadow-xs"
                >
                  {t("មើលរថយន្តទាំងអស់", "View Vehicles")}
                </Link>
              </div>

              {/* Card 2 */}
              <div className="bg-[#D9C3AB]/18 dark:bg-[#141414] border border-[#D9C3AB]/55 dark:border-[#333333] rounded-2xl p-6 text-center flex flex-col items-center justify-between gap-4 hover:shadow-md transition-shadow">
                <div className="space-y-2.5 flex flex-col items-center">
                  <div className="flex items-center gap-2.5">
                    <span className="w-10 h-10 rounded-xl bg-white dark:bg-[#1F1F1F] border border-[#D9C3AB]/60 dark:border-[#333333] text-[#E85002] flex items-center justify-center shadow-2xs">
                      <Calculator className="w-5 h-5" />
                    </span>
                    <h3 className="text-base font-black text-[#000000] dark:text-[#F9F9F9] text-left leading-tight">
                      {t("គម្រោងបង់រំលស់បត់បែន", "Flexible Financing Plans")}
                    </h3>
                  </div>
                  <p className="text-xs text-[#646464] dark:text-[#A7A7A7] leading-relaxed max-w-xs">
                    {t(
                      "គណនាប្រាក់បង់ប្រចាំខែភ្លាមៗ ជាមួយអត្រាការប្រាក់ទាប និងអនុម័តរហ័ស។",
                      "Calculate monthly payments instantly with competitive rates and fast branch approval."
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLoanProduct(null);
                    setIsLoanModalOpen(true);
                  }}
                  className="px-5 py-2 rounded-full bg-[#E85002] hover:bg-[#C10801] text-[#F9F9F9] text-xs font-extrabold tracking-wide transition-colors shadow-xs cursor-pointer"
                >
                  {t("គណនាប្រាក់កម្ចី", "Calculate Loan")}
                </button>
              </div>

              {/* Card 3 */}
              <div className="bg-[#D9C3AB]/18 dark:bg-[#141414] border border-[#D9C3AB]/55 dark:border-[#333333] rounded-2xl p-6 text-center flex flex-col items-center justify-between gap-4 hover:shadow-md transition-shadow">
                <div className="space-y-2.5 flex flex-col items-center">
                  <div className="flex items-center gap-2.5">
                    <span className="w-10 h-10 rounded-xl bg-white dark:bg-[#1F1F1F] border border-[#D9C3AB]/60 dark:border-[#333333] text-[#E85002] flex items-center justify-center shadow-2xs">
                      <Repeat className="w-5 h-5" />
                    </span>
                    <h3 className="text-base font-black text-[#000000] dark:text-[#F9F9F9] text-left leading-tight">
                      {t("ដោះដូររថយន្ត & ជំនួយ ២៤/៧", "Trade-In & 24/7 Support")}
                    </h3>
                  </div>
                  <p className="text-xs text-[#646464] dark:text-[#A7A7A7] leading-relaxed max-w-xs">
                    {t(
                      "វាយតម្លៃដោះដូររថយន្តចាស់យកថ្មីក្នុង ២០ នាទី ជាមួយការប្រឹក្សារហ័សទាន់ចិត្ត។",
                      "Transparent 20-minute trade-in appraisals and dedicated branch customer support."
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setTradeInTargetProduct(null);
                    setIsTradeInModalOpen(true);
                  }}
                  className="px-5 py-2 rounded-full bg-[#E85002] hover:bg-[#C10801] text-[#F9F9F9] text-xs font-extrabold tracking-wide transition-colors shadow-xs cursor-pointer"
                >
                  {t("វាយតម្លៃដោះដូរ", "Estimate Trade-In")}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ══════════════════════════════════════════════════
            3. POPULAR & FEATURED VEHICLES (4-CARD CLEAN GRID)
        ══════════════════════════════════════════════════ */}
        <section
          id="featured-vehicles"
          className="py-10 sm:py-14 bg-[#F9F9F9] dark:bg-[#000000] scroll-mt-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Centered Heading + Tabs */}
            <div className="text-center max-w-2xl mx-auto mb-8 space-y-2.5">
              <div className="inline-flex items-center justify-center gap-2">
                <h2 className="text-2xl sm:text-3xl font-black text-[#000000] dark:text-[#F9F9F9] tracking-tight">
                  {t("រថយន្តពេញនិយម", "Popular")} <span className="text-[#E85002]">{t("និងលេចធ្លោ", "Vehicles")}</span>
                </h2>
                <Car className="w-6 h-6 text-[#E85002]" />
              </div>
              <p className="text-xs sm:text-sm text-[#646464] dark:text-[#A7A7A7]">
                {t(
                  "ស្វែងរកម៉ូដែលដែលកំពុងលក់ដាច់ និងពេញនិយមបំផុតតាមសាខា",
                  "Explore our most-requested models ready for immediate showroom pickup or KHQR booking."
                )}
              </p>

              {/* Filter Tabs + Clear Button */}
              <div className="flex items-center justify-center gap-2 pt-2 flex-wrap">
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
                      className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border ${
                        active
                          ? "bg-[#000000] text-[#F9F9F9] border-[#000000] dark:bg-[#E85002] dark:border-[#E85002] shadow-xs"
                          : "bg-white dark:bg-[#141414] text-[#333333] dark:text-[#A7A7A7] border-[#A7A7A7]/40 dark:border-[#333333] hover:border-[#E85002] hover:text-[#E85002]"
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
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#D9C3AB]/30 dark:bg-[#333333] hover:bg-[#D9C3AB]/50 text-xs font-bold text-[#333333] dark:text-[#F9F9F9] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t("កំណត់ឡើងវិញ", "Clear Filter")}</span>
                  </button>
                )}
              </div>
            </div>

            {/* 4-Column White Studio Vehicle Cards */}
            {displayedCars.length === 0 ? (
              <div className="py-16 text-center bg-white dark:bg-[#141414] rounded-2xl border border-[#A7A7A7]/30 dark:border-[#333333]">
                <p className="text-sm font-bold text-[#333333] dark:text-[#A7A7A7]">
                  {t("មិនមានរថយន្តត្រូវនឹងលក្ខខណ្ឌស្វែងរកទេ។", "No vehicles match your selected filters.")}
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 px-6 py-2.5 rounded-full bg-[#E85002] hover:bg-[#C10801] text-[#F9F9F9] font-black text-xs uppercase tracking-wider cursor-pointer"
                >
                  {t("បង្ហាញរថយន្តទាំងអស់", "Show All Vehicles")}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
                {displayedCars.map((car) => {
                  const photoCount = Math.max(
                    car.images?.length || 1,
                    car.colors?.length || 1
                  );
                  const estMonthly = Math.max(120, Math.round((car.base_price * 0.8) / 60));

                  return (
                    <div
                      key={car.id}
                      className="group bg-white dark:bg-[#141414] border border-[#A7A7A7]/30 dark:border-[#333333] hover:border-[#E85002]/70 rounded-2xl overflow-hidden transition-all duration-200 hover:shadow-xl p-4 flex flex-col justify-between"
                    >
                      <div>
                        {/* Clean Studio Image Box */}
                        <div className="relative h-40 rounded-xl bg-[#F9F9F9] dark:bg-[#1F1F1F] flex items-center justify-center p-3 overflow-hidden">
                          <span className="absolute top-2 left-2 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/95 dark:bg-[#141414] border border-[#A7A7A7]/35 dark:border-[#333333] text-[#333333] dark:text-[#F9F9F9] text-[10px] font-bold">
                            <Camera className="w-3 h-3 text-[#E85002]" />
                            <span>{photoCount}</span>
                          </span>

                          {car.colors && car.colors.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setStudioProduct(car);
                                setIsStudioModalOpen(true);
                              }}
                              title={t("មើលពណ៌រថយន្ត", "Color Studio")}
                              className="absolute top-2 right-2 z-10 px-2 py-0.5 rounded-full bg-white/95 dark:bg-[#141414] border border-[#A7A7A7]/35 dark:border-[#333333] text-[10px] font-bold text-[#333333] dark:text-[#F9F9F9] hover:border-[#E85002] hover:text-[#E85002] cursor-pointer"
                            >
                              {car.colors.length} {t("ពណ៌", "Colors")}
                            </button>
                          )}

                          <Link
                            href={`/product/${car.id}`}
                            className="w-full h-full flex items-center justify-center"
                          >
                            <img
                              src={car.images?.[0] || "/angles/suv_34.jpg"}
                              alt={car.name}
                              className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                              onError={(e: any) => {
                                e.target.src = "/angles/suv_34.jpg";
                              }}
                            />
                          </Link>
                        </div>

                        {/* Title + Brand/Year */}
                        <Link href={`/product/${car.id}`} className="block mt-3.5">
                          <h3 className="text-sm font-black text-[#000000] dark:text-[#F9F9F9] group-hover:text-[#E85002] transition-colors leading-snug line-clamp-1">
                            {car.name}
                          </h3>
                          <p className="text-[11px] font-semibold text-[#646464] dark:text-[#A7A7A7] mt-0.5 truncate">
                            {car.brand} • {car.year || 2026} • {car.condition || "NEW"}
                          </p>
                        </Link>

                        {/* 3-Column Specs Row */}
                        <div className="grid grid-cols-3 gap-2 mt-3 py-2.5 border-y border-[#A7A7A7]/25 dark:border-[#333333] text-[11px]">
                          <div>
                            <div className="text-[10px] text-[#646464] dark:text-[#A7A7A7] flex items-center gap-1">
                              <Gauge className="w-3 h-3" />
                              <span>{t("ប្រភេទ", "Body")}</span>
                            </div>
                            <div className="font-bold text-[#333333] dark:text-[#F9F9F9] truncate mt-0.5">
                              {car.body_type || "SUV"}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-[#646464] dark:text-[#A7A7A7] flex items-center gap-1">
                              <Fuel className="w-3 h-3" />
                              <span>{t("ស៊ីសាំង", "Econ")}</span>
                            </div>
                            <div className="font-bold text-[#333333] dark:text-[#F9F9F9] truncate mt-0.5">
                              {car.mpg_range || "26 MPG"}
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] text-[#646464] dark:text-[#A7A7A7] flex items-center gap-1">
                              <Users className="w-3 h-3" />
                              <span>{t("កៅអី", "Seats")}</span>
                            </div>
                            <div className="font-bold text-[#333333] dark:text-[#F9F9F9] truncate mt-0.5">
                              {car.seating || 5} {t("នាក់", "Seats")}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Price + Branding Orange Pill CTA */}
                      <div className="mt-3.5 space-y-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-lg font-black text-[#E85002] font-mono">
                            ${car.base_price.toLocaleString()}
                          </span>
                          <span className="text-[11px] font-semibold text-[#646464] dark:text-[#A7A7A7]">
                            ~${estMonthly}/{t("ខែ", "mo")}
                          </span>
                        </div>

                        <Link
                          href={`/checkout?id=${car.id}`}
                          className="w-full py-2.5 px-4 rounded-full bg-[#E85002] hover:bg-[#C10801] text-[#F9F9F9] font-extrabold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                        >
                          <span>{t("កក់ / ទិញឥឡូវនេះ", "Book Now")}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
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
                className="px-8 py-3 rounded-full border-2 border-[#333333] dark:border-[#D9C3AB] text-[#000000] dark:text-[#F9F9F9] hover:bg-[#E85002] hover:border-[#E85002] hover:text-[#F9F9F9] font-black text-xs uppercase tracking-wider transition-colors inline-flex items-center gap-2"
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
        <section className="py-12 sm:py-16 bg-[#F2F2F2] dark:bg-[#111111] border-y border-[#A7A7A7]/25 dark:border-[#333333]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
              <h2 className="text-2xl sm:text-3xl font-black text-[#000000] dark:text-[#F9F9F9] tracking-tight">
                {t("ហេតុអ្វីត្រូវជ្រើសរើស", "Why Choose")}{" "}
                <span className="text-[#E85002]">AutoCar DriveX?</span>
              </h2>
              <p className="text-xs sm:text-sm text-[#646464] dark:text-[#A7A7A7]">
                {t(
                  "សេវាកម្មទិញ-លក់រថយន្តស្តង់ដារខ្ពស់ ទំនុកចិត្ត និងសុវត្ថិភាព ១០០%",
                  "Reliable service, transparent pricing, and a seamless multi-branch experience."
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
              {[
                {
                  icon: Car,
                  title: t("កក់អនឡាញងាយស្រួល", "Easy Online Booking"),
                  desc: t(
                    "កក់រថយន្តដែលអ្នកពេញចិត្តត្រឹមតែប៉ុន្មាននាទី ជាមួយការតាមដានផ្ទាល់។",
                    "Reserve your vehicle in minutes with real-time order tracking."
                  ),
                },
                {
                  icon: CreditCard,
                  title: t("ទូទាត់ Bakong KHQR ផ្លូវការ", "Official Bakong KHQR"),
                  desc: t(
                    "គ្មានថ្លៃលាក់កំបាំង — ស្កេនបង់ផ្ទាល់តាមប្រព័ន្ធធនាគារជាតិកម្ពុជា។",
                    "No hidden fees with instant official NBC Bakong KHQR verification."
                  ),
                },
                {
                  icon: Building2,
                  title: t("សាខាផ្លូវការ ៣ ខេត្ត-ក្រុង", "3 Official Showrooms"),
                  desc: t(
                    "មានវត្តមាននៅភ្នំពេញ សៀមរាប និងបាត់ដំបង រួមទាំងសេវាដឹកជញ្ជូន។",
                    "Visit our branches in Phnom Penh, Siem Reap, and Battambang."
                  ),
                },
                {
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
                    className="text-center flex flex-col items-center space-y-3 px-2"
                  >
                    <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#1A1A1A] border border-[#D9C3AB]/60 dark:border-[#333333] text-[#E85002] flex items-center justify-center shadow-xs">
                      <IconComp className="w-6 h-6 stroke-[1.8]" />
                    </div>
                    <h3 className="text-sm sm:text-base font-black text-[#000000] dark:text-[#F9F9F9]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#646464] dark:text-[#A7A7A7] leading-relaxed max-w-[240px]">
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
        <section id="locations" className="py-12 sm:py-16 bg-[#F9F9F9] dark:bg-[#000000]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#E85002]">
                <Headphones className="w-3.5 h-3.5" />
                <span>{t("ទំនុកចិត្តពីអតិថិជន", "Customer Stories")}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-[#000000] dark:text-[#F9F9F9] tracking-tight">
                {t("មតិយោបល់របស់", "What Customers Say About")}{" "}
                <span className="text-[#E85002]">AutoCar DriveX</span>
              </h2>
            </div>

            {(() => {
              const current = testimonials[testimonialIdx] || testimonials[0];
              return (
                <div className="relative bg-[#D9C3AB]/18 dark:bg-[#141414] border border-[#D9C3AB]/60 dark:border-[#333333] rounded-3xl p-6 sm:p-10 shadow-xs">
                  <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl overflow-hidden border-2 border-white dark:border-[#333333] shadow-md shrink-0 bg-[#F9F9F9]">
                      <img
                        src={current.avatar}
                        alt={current.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 text-center sm:text-left space-y-2.5">
                      <div>
                        <h3 className="text-base sm:text-lg font-black text-[#000000] dark:text-[#F9F9F9]">
                          {current.name}
                        </h3>
                        <p className="text-xs font-semibold text-[#E85002]">
                          {current.role}
                        </p>
                      </div>

                      <p className="text-xs sm:text-sm text-[#333333] dark:text-[#D9C3AB] leading-relaxed">
                        &ldquo;{current.quote}&rdquo;
                      </p>

                      <div className="flex items-center justify-center sm:justify-start gap-1 pt-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className="w-4 h-4 fill-[#F16001] text-[#F16001]"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="hidden md:flex items-center justify-center text-[#D9C3AB] shrink-0">
                      <Quote className="w-14 h-14 fill-[#D9C3AB]/30" />
                    </div>
                  </div>

                  {/* Carousel Controls */}
                  <div className="mt-6 pt-4 border-t border-[#D9C3AB]/40 dark:border-[#333333] flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      {testimonials.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          aria-label={`Review ${idx + 1}`}
                          onClick={() => setTestimonialIdx(idx)}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            idx === testimonialIdx
                              ? "w-6 bg-[#E85002]"
                              : "w-2 bg-[#A7A7A7]/60 dark:bg-[#333333]"
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Previous review"
                        onClick={() =>
                          setTestimonialIdx(
                            (i) => (i - 1 + testimonials.length) % testimonials.length
                          )
                        }
                        className="w-8 h-8 rounded-full bg-white dark:bg-[#1F1F1F] border border-[#A7A7A7]/40 dark:border-[#333333] flex items-center justify-center text-[#333333] dark:text-[#F9F9F9] hover:border-[#E85002] cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        aria-label="Next review"
                        onClick={() =>
                          setTestimonialIdx((i) => (i + 1) % testimonials.length)
                        }
                        className="w-8 h-8 rounded-full bg-white dark:bg-[#1F1F1F] border border-[#A7A7A7]/40 dark:border-[#333333] flex items-center justify-center text-[#333333] dark:text-[#F9F9F9] hover:border-[#E85002] cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </section>

        {/* ══════════════════════════════════════════════════
            6. BOTTOM STUDIO CAR BANNER + QUICK SEARCH BAR
        ══════════════════════════════════════════════════ */}
        <section className="py-10 sm:py-14 bg-gradient-to-b from-[#F9F9F9] via-[#F2F2F2] to-[#EBEBEB] dark:from-[#000000] dark:to-[#111111]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="relative max-w-3xl mx-auto">
              <img
                src="/angles/sedan_front.jpg"
                alt="AutoCar Studio Showcase"
                className="w-full max-h-60 sm:max-h-72 object-contain mx-auto mix-blend-multiply dark:mix-blend-normal [mask-image:radial-gradient(ellipse_at_center,black_62%,transparent_98%)]"
                onError={(e: any) => {
                  e.target.src = "/angles/suv_34.jpg";
                }}
              />
            </div>

            <form
              onSubmit={handleFooterSearch}
              className="mt-4 bg-white dark:bg-[#141414] rounded-2xl sm:rounded-full p-2.5 shadow-xl border border-[#A7A7A7]/35 dark:border-[#333333] flex flex-col sm:flex-row items-center gap-2 max-w-3xl mx-auto"
            >
              <div className="flex-1 w-full flex items-center gap-2.5 px-3">
                <Search className="w-4 h-4 text-[#E85002] shrink-0" />
                <input
                  type="text"
                  value={footerQuery}
                  onChange={(e) => setFooterQuery(e.target.value)}
                  placeholder={t("វាយឈ្មោះម៉ាក ឬម៉ូដែលរថយន្តដើម្បីស្វែងរក...", "Search any make or vehicle model...")}
                  className="w-full bg-transparent text-xs sm:text-sm font-semibold text-[#000000] dark:text-[#F9F9F9] placeholder:text-[#A7A7A7] focus:outline-none py-1.5"
                />
              </div>
              <button
                type="submit"
                className="w-full sm:w-auto px-7 py-2.5 rounded-xl sm:rounded-full bg-gradient-to-r from-[#E85002] to-[#C10801] hover:from-[#F16001] hover:to-[#C10801] text-[#F9F9F9] font-black text-xs sm:text-sm tracking-wide cursor-pointer transition-all shrink-0"
              >
                {t("ស្វែងរកឥឡូវនេះ", "Quick Search")}
              </button>
            </form>
          </div>
        </section>
      </main>

      {/* ══════════════════════════════════════════════════
          5. CLEAN COMPACT DARK FOOTER
      ══════════════════════════════════════════════════ */}
      <footer
        id="footer-contact"
        className="bg-[#000000] text-[#A7A7A7] border-t border-[#333333] py-8 select-none"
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
                className="w-full h-9 pl-3.5 pr-9 rounded-sm bg-[#333333]/50 text-[#F9F9F9] placeholder:text-[#A7A7A7] text-xs border border-[#333333] focus:outline-none focus:border-[#E85002]"
              />
              <button
                type="submit"
                aria-label="Search cars"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A7A7A7] hover:text-[#E85002] cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-medium text-[#A7A7A7]">
              <Link href="/shop" className="hover:text-[#F9F9F9] transition-colors">
                {t("រថយន្តទាំងអស់", "All Vehicles")}
              </Link>
              <button
                type="button"
                onClick={() => {
                  setLoanProduct(null);
                  setIsLoanModalOpen(true);
                }}
                className="hover:text-[#F9F9F9] transition-colors cursor-pointer"
              >
                {t("បង់រំលស់", "Installment Loan")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setTradeInTargetProduct(null);
                  setIsTradeInModalOpen(true);
                }}
                className="hover:text-[#F9F9F9] transition-colors cursor-pointer"
              >
                {t("វាយតម្លៃដោះដូរ", "Trade-In")}
              </button>
              <Link href="/sitemap" className="hover:text-[#F9F9F9] transition-colors">
                {t("ផែនទីគេហទំព័រ", "Sitemap")}
              </Link>
              <Link href="/admin" className="hover:text-[#E85002] transition-colors">
                {t("ផ្ទាំងគ្រប់គ្រង Admin", "Admin Portal")}
              </Link>
            </div>
          </div>

          {/* Bottom Copyright */}
          <div className="pt-5 border-t border-[#333333] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#646464]">
            <div>
              © 2026 <span className="text-[#F9F9F9] font-semibold">AUTOCAR DriveX</span> • Phnom Penh, Siem Reap &amp; Battambang
            </div>
            <div className="flex items-center gap-3">
              <span>+855 23 888 999</span>
              <span>•</span>
              <span className="text-[#D9C3AB] font-bold">Bakong KHQR Verified</span>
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
