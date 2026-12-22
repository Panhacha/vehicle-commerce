"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import React, { useState, useEffect, useRef } from "react";
import {
  ShoppingCart,
  Menu,
  X,
  Calculator,
  Repeat,
  Sparkles,
  User,
  LogOut,
  ChevronDown,
  ShoppingBag,
  Heart,
  Shield,
  Car,
} from "lucide-react";
import { Branch } from "./types";
import { useCart } from "./CartContext";
import { MOCK_BRANCHES } from "./mockData";
import { useCustomerAuth } from "./CustomerAuthContext";
import { readStorage, writeStorage } from "./persistedState";
import { useLanguage, LanguageToggle } from "./LanguageContext";

export interface NavbarProps {
  branches?: Branch[];
  selectedBranch?: Branch | null;
  onSelectBranch?: (branch: Branch) => void;
  isDark?: boolean;
  onToggleTheme?: () => void;
  activeTab?: string;
  setActiveTab?: (tab: "showroom") => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  categories?: any[];
  selectedCategory?: string;
  onSelectCategory?: (categorySlug: string) => void;
  products?: any[];
  selectedBrand?: string;
  onSelectBrand?: (brand: string) => void;
  onClearBrand?: () => void;
  onOpenLoanModal?: () => void;
  onOpenTradeInModal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  branches = MOCK_BRANCHES,
  selectedBranch: propSelectedBranch,
  onSelectBranch,
  setActiveTab,
  onOpenLoanModal,
  onOpenTradeInModal,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useLanguage();
  const { totalItemCount } = useCart();
  const { customer, isLoggedIn, openAuthModal, logout } = useCustomerAuth();

  const [internalBranch, setInternalBranch] = useState<Branch>(() => {
    return propSelectedBranch || branches[0] || MOCK_BRANCHES[0];
  });

  const currentBranch = propSelectedBranch || internalBranch;

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 15);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (propSelectedBranch) setInternalBranch(propSelectedBranch);
  }, [propSelectedBranch]);

  useEffect(() => {
    const savedId = readStorage<string>("drivex_selected_branch_id", "");
    if (savedId) {
      const match = branches.find((b) => b.id === savedId);
      if (match) setInternalBranch(match);
    }
    const handleSyncBranch = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      const match = branches.find((b) => b.id === id);
      if (match) setInternalBranch(match);
    };
    window.addEventListener("drivex-branch-change", handleSyncBranch);
    return () => window.removeEventListener("drivex-branch-change", handleSyncBranch);
  }, [branches]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setActiveDropdown(null);
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleBranchSelect = (b: Branch) => {
    setInternalBranch(b);
    writeStorage("drivex_selected_branch_id", b.id);
    window.dispatchEvent(new CustomEvent("drivex-branch-change", { detail: b.id }));
    if (onSelectBranch) onSelectBranch(b);
    setActiveDropdown(null);
  };

  const handleNavHome = () => {
    setIsMobileMenuOpen(false);
    setActiveDropdown(null);
    if (setActiveTab) setActiveTab("showroom");
    if (pathname === "/") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      router.push("/");
    }
  };

  const scrollToSection = (sectionId: string) => {
    setIsMobileMenuOpen(false);
    setActiveDropdown(null);
    if (pathname === "/") {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: "smooth" });
      else window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      router.push(`/#${sectionId}`);
    }
  };

  const handleLoanClick = () => {
    setActiveDropdown(null);
    setIsMobileMenuOpen(false);
    if (onOpenLoanModal) onOpenLoanModal();
    else if (pathname === "/") window.dispatchEvent(new CustomEvent("open-loan-modal"));
    else router.push("/#loan");
  };

  const handleTradeInClick = () => {
    setActiveDropdown(null);
    setIsMobileMenuOpen(false);
    if (onOpenTradeInModal) onOpenTradeInModal();
    else if (pathname === "/") window.dispatchEvent(new CustomEvent("open-tradein-modal"));
    else router.push("/#tradein");
  };

  const handleNavShop = (categorySlug?: string) => {
    setActiveDropdown(null);
    setIsMobileMenuOpen(false);
    if (!categorySlug || categorySlug === "all") router.push("/shop");
    else router.push(`/shop?category=${categorySlug}`);
  };

  const isHome = pathname === "/";
  const isShop = pathname === "/shop";
  const isCheckout = pathname === "/checkout" || pathname === "/cart";

  return (
    <>
      <header
        ref={navRef}
        className={`sticky top-0 z-50 transition-all duration-300 text-[#1D1D1F] select-none border-b ${
          isScrolled
            ? "border-black/[0.09] shadow-[0_1px_16px_rgba(0,0,0,0.04)]"
            : "border-black/[0.06]"
        }`}
        style={{
          backgroundColor: isScrolled
            ? "rgba(255, 255, 255, 0.78)"
            : "rgba(255, 255, 255, 0.88)",
          backdropFilter: "blur(20px) saturate(180%)",
          WebkitBackdropFilter: "blur(20px) saturate(180%)",
        }}
      >
        <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 h-14 sm:h-[60px] flex items-center justify-between gap-4">
          {/* Left: Custom Sharp Geometric Stencil Wordmark (RELX-inspired) */}
          <button
            type="button"
            onClick={handleNavHome}
            className="flex items-center cursor-pointer shrink-0 group text-left"
            aria-label="AUTOCAR Home"
          >
            <svg
              viewBox="0 0 264 32"
              width="165"
              height="20"
              fill="#1D1D1F"
              className="block shrink-0 transition-opacity duration-200 group-hover:opacity-75 select-none"
              style={{ width: 165, height: 20 }}
              role="img"
              aria-label="AUTOCAR"
            >
              {/* A */}
              <polygon points="0,30 11,2 21,2 32,30 23,30 16,11 9,30" />
              <polygon points="10.5,20 21.5,20 23.5,25.5 8.5,25.5" />
              {/* U */}
              <polygon points="37,2 45,2 45,22 59,22 59,2 67,2 67,24 61,30 43,30 37,24" />
              {/* T */}
              <polygon points="72,2 104,2 99,9 72,9" />
              <polygon points="84,12 92,12 92,30 84,30" />
              {/* O */}
              <path d="M116,2 H136 L142,8 V24 L136,30 H116 L110,24 V8 Z M118,9 V23 H134 V9 Z" fillRule="evenodd" />
              {/* C */}
              <polygon points="148,8 154,2 177,2 171,9 156,9 156,23 171,23 177,30 154,30 148,24" />
              {/* A */}
              <polygon points="182,30 193,2 203,2 214,30 205,30 198,11 191,30" />
              <polygon points="192.5,20 203.5,20 205.5,25.5 190.5,25.5" />
              {/* R (RELX-inspired diagonal cut & sharp angled leg) */}
              <path d="M219,2 H247 L254,9 V15 L248,19 H227 V30 H219 Z M227,9 V13 H245 V9 Z" fillRule="evenodd" />
              <polygon points="237,19 246,19 258,30 247,30" />
            </svg>
          </button>

          {/* Center: Clean, Readable Apple-Style Links */}
          <nav className="hidden lg:flex items-center gap-8 xl:gap-9 text-[15px] font-medium tracking-[-0.01em] whitespace-nowrap">
            {/* 1. Home */}
            <button
              type="button"
              onClick={handleNavHome}
              className={`py-2 px-1 transition-colors cursor-pointer ${
                isHome
                  ? "text-[#1D1D1F] font-semibold"
                  : "text-[#1D1D1F]/80 hover:text-[#1D1D1F]"
              }`}
            >
              {t("ទំព័រដើម", "Home")}
            </button>

            {/* 2. Vehicles */}
            <div
              className="relative"
              onMouseEnter={() => setActiveDropdown("vehicles")}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button
                type="button"
                onClick={() => handleNavShop("all")}
                className={`py-2 px-1 transition-colors cursor-pointer ${
                  isShop
                    ? "text-[#1D1D1F] font-semibold"
                    : "text-[#1D1D1F]/80 hover:text-[#1D1D1F]"
                }`}
              >
                {t("រថយន្តទាំងអស់", "Vehicles")}
              </button>

              {activeDropdown === "vehicles" && (
                <div className="absolute left-0 top-full pt-2 w-56 z-50">
                  <div className="bg-white/95 backdrop-blur-xl border border-black/[0.08] rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.08)] p-1.5 space-y-0.5">
                    {[
                      { name: t("រថយន្តទាំងអស់", "All Vehicles"), slug: "all" },
                      { name: t("SUV & Crossover", "SUV & Crossover"), slug: "suv" },
                      { name: t("Sedan & Sport", "Sedan & Sport"), slug: "sedan" },
                      { name: t("រថយន្តដឹកទំនិញ (Pickup)", "Truck & Pickup"), slug: "truck" },
                      { name: t("រថយន្តអគ្គិសនី & Hybrid", "Electric & Hybrid"), slug: "ev" },
                    ].map((cat) => (
                      <button
                        key={cat.slug}
                        type="button"
                        onClick={() => handleNavShop(cat.slug)}
                        className="w-full text-left px-3.5 py-2.5 rounded-xl text-[13.5px] font-medium text-[#1D1D1F]/80 hover:bg-[#F5F5F7] hover:text-[#1D1D1F] transition-colors cursor-pointer block"
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 4. About */}
            <Link
              href="/about"
              className={`py-2 px-1 transition-colors ${
                pathname === "/about"
                  ? "text-[#1D1D1F] font-semibold"
                  : "text-[#1D1D1F]/80 hover:text-[#1D1D1F]"
              }`}
            >
              {t("អំពីយើង", "About")}
            </Link>

            {/* 5. Track Order */}
            <Link
              href="/tracking"
              className={`py-2 px-1 transition-colors ${
                pathname === "/tracking"
                  ? "text-[#1D1D1F] font-semibold"
                  : "text-[#1D1D1F]/80 hover:text-[#1D1D1F]"
              }`}
            >
              {t("តាមដាន", "Tracking")}
            </Link>

            {/* 6. Support / Contact */}
            <Link
              href="/contact"
              className={`py-2 px-1 transition-colors ${
                pathname === "/contact"
                  ? "text-[#1D1D1F] font-semibold"
                  : "text-[#1D1D1F]/80 hover:text-[#1D1D1F]"
              }`}
            >
              {t("ទំនាក់ទំនង", "Contact")}
            </Link>
          </nav>

          {/* Right Action Cluster: Minimal Monochrome Controls */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            <LanguageToggle variant="light" compact />

            {/* Cart Link */}
            <Link
              href="/checkout?mode=cart"
              className={`relative p-1.5 text-[#1D1D1F]/80 hover:text-[#1D1D1F] transition-colors ${
                isCheckout ? "text-[#1D1D1F]" : ""
              }`}
              title={t("កន្ត្រកទំនិញ", "Shopping Cart")}
            >
              <ShoppingCart className="w-[17px] h-[17px] stroke-[1.7]" />
              {totalItemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#1D1D1F] text-white text-[9px] font-semibold flex items-center justify-center">
                  {totalItemCount}
                </span>
              )}
            </Link>

            {/* Subtle Monochrome User Button */}
            {isLoggedIn ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="w-7 h-7 rounded-full bg-[#1D1D1F] hover:bg-black text-white flex items-center justify-center font-semibold text-[11px] transition-all cursor-pointer"
                  title={customer?.full_name || "Account"}
                >
                  {customer?.full_name?.charAt(0)?.toUpperCase() || <User className="w-3.5 h-3.5" />}
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-60 bg-white/95 backdrop-blur-xl border border-black/[0.08] rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.08)] py-1.5 z-50 text-[12px]">
                    <div className="px-3.5 py-2.5 border-b border-[#E5E5EA]">
                      <div className="font-semibold text-[#1D1D1F] truncate">{customer?.full_name}</div>
                      <div className="text-[11px] text-[#6E6E73] font-mono truncate">
                        {customer?.phone}
                      </div>
                    </div>

                    <div className="py-1 border-b border-[#E5E5EA]">
                      <Link
                        href="/profile"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="w-full px-3.5 py-2 hover:bg-[#F5F5F7] text-[#1D1D1F]/80 hover:text-[#1D1D1F] flex items-center gap-2.5 transition-colors"
                      >
                        <User className="w-3.5 h-3.5" />
                        <span>{t("គណនីរបស់ខ្ញុំ", "My Profile")}</span>
                      </Link>
                      <Link
                        href="/profile?tab=orders"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="w-full px-3.5 py-2 hover:bg-[#F5F5F7] text-[#1D1D1F]/80 hover:text-[#1D1D1F] flex items-center gap-2.5 transition-colors"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>{t("ប្រវត្តិកុម្ម៉ង់ & តាមដាន", "My Orders & Tracking")}</span>
                      </Link>
                      <Link
                        href="/profile?tab=saved"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="w-full px-3.5 py-2 hover:bg-[#F5F5F7] text-[#1D1D1F]/80 hover:text-[#1D1D1F] flex items-center gap-2.5 transition-colors"
                      >
                        <Heart className="w-3.5 h-3.5" />
                        <span>{t("រថយន្តដែលចូលចិត្ត", "Saved Vehicles")}</span>
                      </Link>
                      <Link
                        href="/profile?tab=security"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="w-full px-3.5 py-2 hover:bg-[#F5F5F7] text-[#1D1D1F]/80 hover:text-[#1D1D1F] flex items-center gap-2.5 transition-colors"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>{t("សុវត្ថិភាពគណនី", "Account Security")}</span>
                      </Link>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        logout();
                      }}
                      className="w-full text-left px-3.5 py-2 mt-0.5 hover:bg-red-50 text-red-600 flex items-center gap-2.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>{t("ចាកចេញ", "Sign Out")}</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal()}
                className="w-7 h-7 rounded-full bg-[#F5F5F7] hover:bg-[#E5E5EA] text-[#1D1D1F] flex items-center justify-center transition-colors cursor-pointer"
                title={t("ចូលគណនី / ចុះឈ្មោះ", "Sign In / Register")}
                aria-label="Sign In"
              >
                <User className="w-3.5 h-3.5 stroke-[1.8]" />
              </button>
            )}
          </div>

          {/* Mobile View: Language + Cart + Hamburger */}
          <div className="lg:hidden flex items-center gap-2">
            <LanguageToggle variant="light" compact />
            <Link
              href="/checkout?mode=cart"
              className="relative p-2 text-slate-700 hover:text-[#0071E3] transition-colors"
            >
              <ShoppingCart className="w-5 h-5" />
              {totalItemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#0071E3] text-white text-[10px] font-black flex items-center justify-center">
                  {totalItemCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {isMobileMenuOpen && (
          <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2 text-xs font-extrabold uppercase tracking-wider shadow-xl">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <div className="text-[10px] text-[#0071E3] flex items-center justify-between">
                <span>Showroom</span>
                <ChevronDown className="w-3 h-3" />
              </div>
              <select
                value={currentBranch?.id || ""}
                onChange={(e) => {
                  const b = branches.find((br) => br.id === e.target.value);
                  if (b) handleBranchSelect(b);
                }}
                className="w-full bg-white text-slate-800 text-xs font-bold p-2 rounded-lg border border-slate-200 outline-none cursor-pointer"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.city})
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleNavHome}
              className={`w-full text-left px-3 py-2.5 rounded-lg ${
                isHome ? "text-[#0071E3] bg-orange-50" : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              {t("ទំព័រដើម", "HOME")}
            </button>

            <button
              type="button"
              onClick={() => handleNavShop("all")}
              className={`w-full text-left px-3 py-2.5 rounded-lg ${
                isShop ? "text-[#0071E3] bg-orange-50" : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              {t("រថយន្តទាំងអស់", "ALL VEHICLES")}
            </button>

            <Link
              href="/about"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg ${
                pathname === "/about" ? "text-[#1D1D1F] bg-[#F5F5F7] font-semibold" : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              {t("អំពីយើង", "ABOUT")}
            </Link>

            <Link
              href="/tracking"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg ${
                pathname === "/tracking" ? "text-[#0071E3] bg-orange-50" : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              {t("តាមដានការបញ្ជាទិញ", "TRACKING")}
            </Link>

            <Link
              href="/contact"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg ${
                pathname === "/contact" ? "text-[#1D1D1F] bg-[#F5F5F7] font-semibold" : "text-slate-700 hover:bg-slate-50"
              }`}
            >
              {t("ទំនាក់ទំនង", "CONTACT US")}
            </Link>

            <div className="pt-3 border-t border-slate-200 space-y-2">
              {isLoggedIn ? (
                <div className="space-y-2">
                  <Link
                    href="/profile"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between hover:bg-slate-100 transition-colors"
                  >
                    <div>
                      <div className="font-bold text-slate-900 text-xs">{customer?.full_name}</div>
                      <div className="text-[10px] text-slate-500 font-mono">{customer?.phone}</div>
                    </div>
                    <span className="text-[11px] font-bold text-[#0071E3]">{t("គណនីរបស់ខ្ញុំ →", "My Account →")}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full py-2 rounded-lg bg-red-50 text-red-600 text-xs font-bold"
                  >
                    {t("ចាកចេញ", "Sign Out")}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    openAuthModal();
                  }}
                  className="w-full py-2.5 rounded-lg border border-[#0071E3] bg-[#0071E3] hover:bg-[#0058B0] text-white font-bold text-center"
                >
                  {t("ចូល / ចុះឈ្មោះ", "LOGIN / REGISTER")}
                </button>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
};

export default Navbar;
