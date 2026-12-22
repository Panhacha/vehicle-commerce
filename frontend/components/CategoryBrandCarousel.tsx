"use client";

import React, { useMemo, useState, useEffect } from "react";
import { Product } from "./types";
import {
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  RotateCcw,
  PanelLeftClose,
  PanelLeftOpen,
  Layers,
  Tag,
} from "lucide-react";
import { useLanguage } from "./LanguageContext";

export interface CategoryBrandCarouselProps {
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
  selectedBrand: string;
  onSelectBrand: (brand: string) => void;
  products: Product[];
  className?: string;
  darkVariant?: boolean;
}

interface FilterCategory {
  id: string;
  name: string;
}

const CATEGORY_DEFINITIONS: FilterCategory[] = [
  { id: "all", name: "All Vehicles" },
  { id: "suv", name: "SUV & Crossover" },
  { id: "sedan", name: "Sedan & Sport" },
  { id: "ev", name: "Electric & Hybrid" },
  { id: "truck", name: "Truck & Pickup" },
  { id: "minivan", name: "Minivan & Family" },
  { id: "ebike", name: "E-Bikes" },
  { id: "parts", name: "Spare Parts" },
];

/**
 * Clean monochrome black vector automotive category logos.
 */
const CategoryLogo: React.FC<{ id: string; className?: string }> = ({
  id,
  className = "w-4.5 h-4.5",
}) => {
  const stroke = "currentColor";

  switch (id) {
    case "all":
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="22" stroke={stroke} strokeWidth="4" />
          <circle cx="32" cy="32" r="5" fill={stroke} />
          <path d="M12 28 C20 24, 44 24, 52 28" stroke={stroke} strokeWidth="4" strokeLinecap="round" />
          <path d="M32 37 V53" stroke={stroke} strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case "suv":
      return (
        <svg viewBox="0 0 80 48" fill="none" className={className} aria-hidden="true">
          <path d="M24 11.5 H48" stroke={stroke} strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M8 31 V24 C8 21.5 10 20 13 19.5 L20 14.5 C22 13 24.5 12.5 28 12.5 H50 C54 12.5 57 14 60 17.5 L66 20.5 C70 21.5 72 24 72 27.5 V31 H64.5 A7.5 7.5 0 0 0 49.5 31 H29.5 A7.5 7.5 0 0 0 14.5 31 H8 Z"
            fill={stroke}
            fillOpacity="0.1"
            stroke={stroke}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <circle cx="22" cy="33" r="6" fill="none" stroke={stroke} strokeWidth="3.2" />
          <circle cx="57" cy="33" r="6" fill="none" stroke={stroke} strokeWidth="3.2" />
        </svg>
      );

    case "sedan":
      return (
        <svg viewBox="0 0 80 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M7 31 V26 C7 23.5 9 21.5 13 21 L22 15.5 C25 13.5 29 13 34 13 H47 C52 13 56 15 61 19 L69 21 C72 22 73 24.5 73 27.5 V31 H65.5 A7 7 0 0 0 51.5 31 H27.5 A7 7 0 0 0 13.5 31 H7 Z"
            fill={stroke}
            fillOpacity="0.1"
            stroke={stroke}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <circle cx="20.5" cy="32.5" r="5.5" fill="none" stroke={stroke} strokeWidth="3.2" />
          <circle cx="58.5" cy="32.5" r="5.5" fill="none" stroke={stroke} strokeWidth="3.2" />
        </svg>
      );

    case "ev":
      return (
        <svg viewBox="0 0 80 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M10 32 V25 C10 22 12.5 20 16 19.5 L23 14.5 C26 12.5 30 12 35 12 H48 C53 12 57 14 61 18.5 L67 20.5 C70 21.5 71 24 71 27 V32 H63.5 A6.5 6.5 0 0 0 50.5 32 H28.5 A6.5 6.5 0 0 0 15.5 32 H10 Z"
            fill={stroke}
            fillOpacity="0.1"
            stroke={stroke}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M42 15 L34 25 H40 L37 33 L47 22 H41 L42 15 Z" fill={stroke} />
          <circle cx="22" cy="33" r="5.2" fill="none" stroke={stroke} strokeWidth="3" />
          <circle cx="57" cy="33" r="5.2" fill="none" stroke={stroke} strokeWidth="3" />
        </svg>
      );

    case "truck":
      return (
        <svg viewBox="0 0 80 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M7 31 V22 C7 20 8.5 18.5 11 18.5 H26 V13.5 C26 12 27.5 11 29.5 11 H45 C48 11 50.5 12.5 52.5 15.5 L56 19.5 L68 21 C71 21.5 73 23.5 73 26.5 V31 H65.5 A7.5 7.5 0 0 0 50.5 31 H27.5 A7.5 7.5 0 0 0 12.5 31 H7 Z"
            fill={stroke}
            fillOpacity="0.1"
            stroke={stroke}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="33" r="6" fill="none" stroke={stroke} strokeWidth="3.2" />
          <circle cx="58" cy="33" r="6" fill="none" stroke={stroke} strokeWidth="3.2" />
        </svg>
      );

    case "minivan":
      return (
        <svg viewBox="0 0 80 48" fill="none" className={className} aria-hidden="true">
          <path
            d="M9 31 V19 C9 15 11.5 12 16 12 H48 C53 12 57 14 61 18.5 L67.5 21.5 C70.5 22.5 72 25 72 27.5 V31 H64.5 A7 7 0 0 0 50.5 31 H28.5 A7 7 0 0 0 14.5 31 H9 Z"
            fill={stroke}
            fillOpacity="0.1"
            stroke={stroke}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path d="M32.5 15 V30" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" opacity="0.5" />
          <circle cx="21.5" cy="32.5" r="5.5" fill="none" stroke={stroke} strokeWidth="3.2" />
          <circle cx="57.5" cy="32.5" r="5.5" fill="none" stroke={stroke} strokeWidth="3.2" />
        </svg>
      );

    case "ebike":
      return (
        <svg viewBox="0 0 72 48" fill="none" className={className} aria-hidden="true">
          <circle cx="18" cy="32" r="9.5" stroke={stroke} strokeWidth="3.2" />
          <circle cx="54" cy="32" r="9.5" stroke={stroke} strokeWidth="3.2" />
          <path d="M18 32 L30 18 H44 L54 32 M30 18 L36 32 H18 M44 18 L48 12 H53" stroke={stroke} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="22" stroke={stroke} strokeWidth="4" />
          <circle cx="32" cy="32" r="5.5" fill={stroke} />
          <path d="M32 10 V26 M32 38 V54 M10 32 H26 M38 32 H54" stroke={stroke} strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
  }
};

/**
 * Crisp car brand emblems.
 */
const CarBrandLogo: React.FC<{ brand: string; className?: string }> = ({
  brand,
  className = "w-4.5 h-4.5",
}) => {
  const b = brand.toLowerCase().trim();

  if (b === "all") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect x="3" y="3" width="8" height="8" rx="2" stroke="#1E293B" strokeWidth="2" />
        <rect x="13" y="3" width="8" height="8" rx="2" stroke="#1E293B" strokeWidth="2" />
        <rect x="3" y="13" width="8" height="8" rx="2" stroke="#1E293B" strokeWidth="2" />
        <rect x="13" y="13" width="8" height="8" rx="2" stroke="#1E293B" strokeWidth="2" />
      </svg>
    );
  }
  if (b === "toyota") {
    return (
      <svg viewBox="0 0 64 44" className={className} aria-hidden="true">
        <ellipse cx="32" cy="22" rx="28" ry="18" fill="none" stroke="#EB0A1E" strokeWidth="3.6" />
        <ellipse cx="32" cy="14" rx="18" ry="7.5" fill="none" stroke="#EB0A1E" strokeWidth="3.2" />
        <ellipse cx="32" cy="22" rx="7.5" ry="17" fill="none" stroke="#EB0A1E" strokeWidth="3.2" />
      </svg>
    );
  }
  if (b === "bmw") {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#111827" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="24" cy="24" r="14" fill="#FFFFFF" />
        <path d="M24 10 A14 14 0 0 1 38 24 L24 24 Z" fill="#0066B1" />
        <path d="M10 24 A14 14 0 0 0 24 38 L24 24 Z" fill="#0066B1" />
      </svg>
    );
  }
  if (b.includes("mercedes")) {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <circle cx="24" cy="24" r="20" fill="none" stroke="#334155" strokeWidth="3.2" />
        <path d="M24 5 L27 22 L40 34 L24 27 L8 34 L21 22 Z" fill="#475569" />
      </svg>
    );
  }
  if (b === "audi") {
    return (
      <svg viewBox="0 0 76 28" className={className} aria-hidden="true">
        <circle cx="14" cy="14" r="10" fill="none" stroke="#334155" strokeWidth="3.2" />
        <circle cx="30" cy="14" r="10" fill="none" stroke="#334155" strokeWidth="3.2" />
        <circle cx="46" cy="14" r="10" fill="none" stroke="#334155" strokeWidth="3.2" />
        <circle cx="62" cy="14" r="10" fill="none" stroke="#334155" strokeWidth="3.2" />
      </svg>
    );
  }
  if (b === "lexus") {
    return (
      <svg viewBox="0 0 60 40" className={className} aria-hidden="true">
        <ellipse cx="30" cy="20" rx="26" ry="16" fill="none" stroke="#1E293B" strokeWidth="3.2" />
        <path d="M27 8 L20 26 L42 26 L40 30 L14 30 L23 8 Z" fill="#1E293B" />
      </svg>
    );
  }
  if (b === "ford") {
    return (
      <svg viewBox="0 0 68 32" className={className} aria-hidden="true">
        <ellipse cx="34" cy="16" rx="31" ry="13" fill="#003478" />
        <text x="34" y="20.5" textAnchor="middle" fill="#FFF" fontSize="13" fontWeight="bold" fontStyle="italic">
          Ford
        </text>
      </svg>
    );
  }
  if (b === "chevrolet") {
    return (
      <svg viewBox="0 0 68 30" className={className} aria-hidden="true">
        <polygon points="4,11 24,11 24,5 44,5 44,11 64,11 59,19 44,19 44,25 24,25 24,19 9,19" fill="#D4AF37" stroke="#785A12" strokeWidth="2" />
      </svg>
    );
  }
  if (b === "honda") {
    return (
      <svg viewBox="0 0 48 42" className={className} aria-hidden="true">
        <rect x="5" y="5" width="38" height="32" rx="8" fill="none" stroke="#CC0000" strokeWidth="3.4" />
        <path d="M14 11 L19 11 L20 21 L28 21 L29 11 L34 11 L32 31 L27 31 L27 25 L21 25 L21 31 L16 31 Z" fill="#CC0000" />
      </svg>
    );
  }
  if (b === "tesla") {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <path d="M10 12 Q24 7 38 12 L36 16 Q24 12 12 16 Z" fill="#E82127" />
        <path d="M14 17 Q24 15 34 17 L27 21 L24 41 L21 21 Z" fill="#E82127" />
      </svg>
    );
  }
  if (b === "byd") {
    return (
      <svg viewBox="0 0 64 32" className={className} aria-hidden="true">
        <ellipse cx="32" cy="16" rx="29" ry="13" fill="#B91C1C" />
        <text x="32" y="20.5" textAnchor="middle" fill="#FFF" fontSize="12" fontWeight="900">
          BYD
        </text>
      </svg>
    );
  }
  if (b === "hyundai") {
    return (
      <svg viewBox="0 0 60 36" className={className} aria-hidden="true">
        <ellipse cx="30" cy="18" rx="26" ry="14" fill="none" stroke="#002C5F" strokeWidth="3.2" />
        <path d="M18 26 L23 10 L27 10 L25 17 L34 15 L37 10 L41 10 L36 26 L32 26 L34 19 L24 21 L22 26 Z" fill="#002C5F" />
      </svg>
    );
  }
  if (b === "kia") {
    return (
      <svg viewBox="0 0 64 28" className={className} aria-hidden="true">
        <rect x="2" y="4" width="60" height="20" rx="4" fill="#0F172A" />
        <text x="32" y="19" textAnchor="middle" fill="#FFF" fontSize="13" fontWeight="900">
          KIA
        </text>
      </svg>
    );
  }
  if (b === "nissan") {
    return (
      <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
        <circle cx="24" cy="24" r="18" fill="none" stroke="#C3002F" strokeWidth="3.5" />
        <rect x="4" y="19" width="40" height="10" rx="2" fill="#FFF" stroke="#C3002F" strokeWidth="2" />
        <text x="24" y="26.5" textAnchor="middle" fill="#1E293B" fontSize="7.5" fontWeight="900">
          NISSAN
        </text>
      </svg>
    );
  }
  if (b === "dodge") {
    return (
      <svg viewBox="0 0 48 36" className={className} aria-hidden="true">
        <polygon points="10,28 20,8 26,8 16,28" fill="#DC2626" />
        <polygon points="22,28 32,8 38,8 28,28" fill="#DC2626" />
      </svg>
    );
  }
  if (b === "lamborghini") {
    return (
      <svg viewBox="0 0 44 48" className={className} aria-hidden="true">
        <path d="M6 6 L38 6 L36 32 L22 44 L8 32 Z" fill="#111827" stroke="#D4AF37" strokeWidth="3" />
        <text x="22" y="27" textAnchor="middle" fill="#D4AF37" fontSize="14" fontWeight="900">
          L
        </text>
      </svg>
    );
  }

  return (
    <span className="w-4 h-4 rounded-full bg-slate-900 text-amber-400 text-[9px] font-black flex items-center justify-center uppercase">
      {brand.slice(0, 2)}
    </span>
  );
};

export const CategoryBrandCarousel: React.FC<CategoryBrandCarouselProps> = ({
  selectedCategory,
  onSelectCategory,
  selectedBrand,
  onSelectBrand,
  products = [],
  className = "",
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [catOpen, setCatOpen] = useState(true);
  const [brandsOpen, setBrandsOpen] = useState(true);
  const { t } = useLanguage();

  useEffect(() => {
    try {
      const saved = localStorage.getItem("drivex_shop_sidebar_collapsed_v1");
      if (saved === "true") setCollapsed(true);
    } catch {}
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("drivex_shop_sidebar_collapsed_v1", String(next));
      } catch {}
      return next;
    });
  };

  const getCategoryCount = (cid: string) => {
    if (cid === "all") return products.length;
    return products.filter((p) => {
      const b = (p.body_type || "").toLowerCase();
      const ct = (p.category_type || "").toLowerCase();
      const tl = (p.top_label || "").toLowerCase();
      const n = (p.name || "").toLowerCase();

      if (cid === "suv") return b.includes("suv") || b.includes("crossover");
      if (cid === "sedan")
        return (
          b.includes("sedan") ||
          b.includes("sport") ||
          b.includes("hatchback") ||
          n.includes("camry") ||
          n.includes("corolla") ||
          n.includes("supra") ||
          n.includes("crown")
        );
      if (cid === "truck")
        return b.includes("truck") || b.includes("pickup") || n.includes("tacoma") || n.includes("tundra");
      if (cid === "ev")
        return (
          ct.includes("electric") ||
          tl.includes("hybrid") ||
          tl.includes("ev") ||
          n.includes("bz") ||
          n.includes("prius") ||
          n.includes("seal")
        );
      if (cid === "minivan") return b.includes("van") || b.includes("minivan") || n.includes("sienna");
      if (cid === "ebike")
        return b.includes("bicycle") || b.includes("bike") || ct.includes("bicycle") || n.includes("bike");
      if (cid === "parts")
        return b.includes("part") || ct.includes("spare_part") || n.includes("brake") || n.includes("ceramic");
      return b.includes(cid) || ct.includes(cid);
    }).length;
  };

  const activeCategories = useMemo(
    () => CATEGORY_DEFINITIONS.filter((c) => c.id === "all" || getCategoryCount(c.id) > 0),
    [products]
  );

  const activeBrands = useMemo(() => {
    const brandCounts: Record<string, number> = {};
    products.forEach((p) => {
      const b = p.brand?.trim();
      if (b) brandCounts[b] = (brandCounts[b] || 0) + 1;
    });
    const list = Object.entries(brandCounts)
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([brand, count]) => ({ brand, count }));
    return [{ brand: "all", count: products.length }, ...list];
  }, [products]);

  const hasActiveFilter = selectedCategory !== "all" || selectedBrand !== "all";
  const selectedCatObj = activeCategories.find((c) => c.id === selectedCategory);
  const selectedCatLabel = selectedCatObj
    ? selectedCatObj.id === "all"
      ? t("រថយន្តទាំងអស់", "All Vehicles")
      : selectedCatObj.name
    : t("រថយន្តទាំងអស់", "All Vehicles");
  const selectedBrandLabel = selectedBrand === "all" ? t("ម៉ាកទាំងអស់", "All Brands") : selectedBrand;

  return (
    <div className={`w-full lg:h-full ${className}`}>
      {/* Mobile Accordion Toggle */}
      <button
        type="button"
        onClick={() => setMobileOpen((v) => !v)}
        className="lg:hidden w-full bg-gradient-to-r from-[#1A1A1A] to-[#000000] border border-[#333333] rounded-xl px-4 py-3 flex items-center justify-between text-xs font-bold text-[#F9F9F9] shadow-lg cursor-pointer mb-3"
      >
        <span className="flex items-center gap-2.5">
          <span className="w-6 h-6 rounded-lg bg-[#0071E3] text-[#F9F9F9] flex items-center justify-center">
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </span>
          <span>
            {selectedCatLabel} • {selectedBrandLabel}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#A7A7A7] transition-transform ${mobileOpen ? "rotate-180" : ""}`}
        />
      </button>

      {/* Matte Obsidian Docked Sidebar (Full-Height on Desktop: Expanded <-> Collapsed Rail) */}
      <div
        className={`${
          mobileOpen ? "flex flex-col" : "hidden"
        } lg:flex lg:flex-col lg:h-full bg-gradient-to-b from-[#1A1A1A] via-[#0E0E0E] to-[#000000] text-[#F9F9F9] border border-[#333333] lg:border-y-0 lg:border-l-0 rounded-2xl lg:rounded-none shadow-[0_18px_45px_rgba(0,0,0,0.35)] transition-all duration-200 overflow-hidden ${
          collapsed ? "lg:w-[64px]" : "w-full lg:w-[252px] xl:w-[264px]"
        }`}
      >
        {/* Top Brand Header (Click logo to expand/collapse) */}
        <div
          className={`shrink-0 px-4 py-3.5 border-b border-[#333333] flex items-center ${
            collapsed ? "justify-center px-2" : "justify-between gap-2"
          }`}
        >
          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? t("ពង្រីកម៉ឺនុយ", "Expand Menu") : t("បង្រួមម៉ឺនុយ", "Collapse Menu")}
            className="flex items-center gap-2.5 text-[#F9F9F9] hover:opacity-90 transition-opacity cursor-pointer"
          >
            {/* Minimalist geometric brand emblem */}
            <svg viewBox="0 0 28 28" className="w-5 h-5 shrink-0" aria-hidden="true">
              <path d="M5 14 L22 6 L20 22 Z" fill="#0071E3" />
              <path d="M5 14 L20 22 L15 23 Z" fill="#E5E5EA" />
            </svg>
            {!collapsed && (
              <span className="text-[14px] font-bold tracking-tight text-[#F9F9F9]">
                AutoCar
              </span>
            )}
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              title={t("បង្រួមម៉ឺនុយ", "Collapse")}
              className="hidden lg:inline-flex p-1 rounded-lg text-[#A7A7A7] hover:text-[#F9F9F9] hover:bg-[#333333]/60 transition-colors cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scrollable Middle Filter Area (Fills full screen height cleanly) */}
        <div className="lg:flex-1 lg:min-h-0 lg:overflow-y-auto sidebar-scroll">
          {/* Section 1: Categories */}
          <div className="py-2">
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCatOpen((v) => !v)}
              className="w-full px-4 py-2 flex items-center justify-between text-[12px] font-semibold text-[#E5E5EA] hover:text-[#F9F9F9] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Layers className="w-4 h-4 text-[#A7A7A7]" />
                <span>{t("ប្រភេទរថយន្ត", "Categories")}</span>
              </span>
              <ChevronUp
                className={`w-3.5 h-3.5 text-[#A7A7A7] transition-transform duration-200 ${
                  catOpen ? "" : "rotate-180"
                }`}
              />
            </button>
          )}

          {(collapsed || catOpen) && (
            <div className="space-y-0.5">
              {activeCategories.map((cat) => {
                const isSelected = selectedCategory.toLowerCase() === cat.id.toLowerCase();
                const count = getCategoryCount(cat.id);
                const label = cat.id === "all" ? t("រថយន្តទាំងអស់", "All Vehicles") : cat.name;

                return (
                  <button
                    key={cat.id}
                    type="button"
                    title={`${label} (${count})`}
                    onClick={() => {
                      onSelectCategory(cat.id);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center ${
                      collapsed ? "justify-center px-0 py-2.5" : "justify-between pl-4 pr-4 py-2"
                    } text-[13px] transition-all cursor-pointer select-none border-l-[3px] ${
                      isSelected
                        ? "bg-[#0071E3]/15 border-[#0071E3] text-[#F9F9F9] font-semibold"
                        : "border-transparent text-[#A7A7A7] hover:text-[#F9F9F9] hover:bg-[#333333]/50 font-normal"
                    }`}
                  >
                    <span className={`flex items-center ${collapsed ? "justify-center" : "gap-3 min-w-0"}`}>
                      <span
                        className={`w-5 h-5 flex items-center justify-center shrink-0 transition-colors ${
                          isSelected ? "text-[#2997FF]" : "text-[#A7A7A7]"
                        }`}
                      >
                        <CategoryLogo id={cat.id} className="w-4.5 h-4.5" />
                      </span>
                      {!collapsed && <span className="truncate">{label}</span>}
                    </span>

                    {!collapsed && (
                      <span
                        className={`text-[11px] tabular-nums ml-2 ${
                          isSelected ? "text-[#E5E5EA] font-semibold" : "text-[#646464]"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Hairline Separator */}
        <div className="border-t border-[#333333]" />

        {/* Section 2: Brands */}
        <div className="py-2">
          {!collapsed && (
            <button
              type="button"
              onClick={() => setBrandsOpen((v) => !v)}
              className="w-full px-4 py-2 flex items-center justify-between text-[12px] font-semibold text-[#E5E5EA] hover:text-[#F9F9F9] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Tag className="w-4 h-4 text-[#A7A7A7]" />
                <span>{t("ម៉ាករថយន្ត", "Brands")}</span>
              </span>
              <ChevronUp
                className={`w-3.5 h-3.5 text-[#A7A7A7] transition-transform duration-200 ${
                  brandsOpen ? "" : "rotate-180"
                }`}
              />
            </button>
          )}

          {(collapsed || brandsOpen) && (
            <div className="space-y-0.5 max-h-[280px] lg:max-h-none overflow-y-auto lg:overflow-visible sidebar-scroll">
              {(collapsed ? activeBrands.slice(0, 6) : activeBrands).map(({ brand, count }) => {
                const isSelected = selectedBrand.toLowerCase() === brand.toLowerCase();
                const label = brand === "all" ? t("ម៉ាកទាំងអស់", "All Brands") : brand;

                return (
                  <button
                    key={brand}
                    type="button"
                    title={`${label} (${count})`}
                    onClick={() => {
                      onSelectBrand(brand);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center ${
                      collapsed ? "justify-center px-0 py-2" : "justify-between pl-4 pr-4 py-1.5"
                    } text-[12.5px] transition-all cursor-pointer select-none border-l-[3px] ${
                      isSelected
                        ? "bg-[#0071E3]/15 border-[#0071E3] text-[#F9F9F9] font-semibold"
                        : "border-transparent text-[#A7A7A7] hover:text-[#F9F9F9] hover:bg-[#333333]/50 font-normal"
                    }`}
                  >
                    <span className={`flex items-center ${collapsed ? "justify-center" : "gap-3 min-w-0"}`}>
                      <span className="w-5 h-5 rounded-full bg-[#F9F9F9] flex items-center justify-center shrink-0 shadow-xs">
                        <CarBrandLogo brand={brand} className="w-3.5 h-3.5 object-contain" />
                      </span>
                      {!collapsed && <span className="truncate">{label}</span>}
                    </span>

                    {!collapsed && (
                      <span
                        className={`text-[11px] tabular-nums ml-2 ${
                          isSelected ? "text-[#E5E5EA] font-semibold" : "text-[#646464]"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
          </div>
        </div>

        {/* Bottom Sticky Footer Group */}
        <div className="mt-auto shrink-0">
          {/* Hairline Separator */}
          <div className="border-t border-[#333333]" />

          {/* Bottom Utility Links */}
          <div className="py-2 space-y-0.5">
          <button
            type="button"
            disabled={!hasActiveFilter}
            onClick={() => {
              onSelectCategory("all");
              onSelectBrand("all");
              setMobileOpen(false);
            }}
            title={t("សម្អាតតម្រង", "Reset Filters")}
            className={`w-full flex items-center ${
              collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-4 py-2"
            } text-[12.5px] border-l-[3px] border-transparent transition-colors ${
              hasActiveFilter
                ? "text-[#2997FF] hover:text-[#E5E5EA] hover:bg-[#333333]/50 cursor-pointer font-medium"
                : "text-[#646464] cursor-default"
            }`}
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            {!collapsed && <span>{t("សម្អាតតម្រង", "Reset Filters")}</span>}
          </button>

          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? t("ពង្រីករបារ", "Expand Menu") : t("បង្រួមរបារ", "Compact Rail")}
            className={`hidden lg:flex w-full items-center ${
              collapsed ? "justify-center px-0 py-2.5" : "gap-3 px-4 py-2"
            } text-[12.5px] border-l-[3px] border-transparent text-[#A7A7A7] hover:text-[#F9F9F9] hover:bg-[#333333]/50 transition-colors cursor-pointer`}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4 shrink-0" />
            ) : (
              <PanelLeftClose className="w-4 h-4 shrink-0" />
            )}
            {!collapsed && (
              <span>{collapsed ? t("ពង្រីករបារ", "Expand") : t("បង្រួមរបារ", "Compact View")}</span>
            )}
          </button>
        </div>

        {/* Bottom Footer Strip */}
        <div
          className={`border-t border-[#333333] px-3 py-3 flex items-center ${
            collapsed ? "justify-center" : "justify-between gap-2.5"
          } bg-[#000000]/40`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              onClick={collapsed ? toggleCollapsed : undefined}
              title={collapsed ? t("ពង្រីករបារ", "Expand Menu") : "AutoCar Showroom"}
              className={`w-8 h-8 rounded-lg bg-[#0071E3] text-[#F9F9F9] font-black text-[11px] flex items-center justify-center shrink-0 shadow-sm ${
                collapsed ? "cursor-pointer hover:scale-105 transition-transform" : ""
              }`}
            >
              AC
            </span>
            {!collapsed && (
              <div className="min-w-0 leading-tight">
                <div className="text-[12px] font-bold text-[#F9F9F9] truncate">
                  {t("តាំងបង្ហាញរថយន្ត", "AutoCar Desk")}
                </div>
                <div className="text-[10.5px] text-[#A7A7A7] truncate">
                  {products.length} {t("គ្រឿងក្នុងស្តុក", "models ready")}
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
