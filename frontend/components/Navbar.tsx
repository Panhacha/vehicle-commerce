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
        className={`sticky top-0 z-50 transition-all duration-300 text-white select-none border-b ${
          isScrolled
            ? "border-white/15 shadow-2xl shadow-black/50"
            : "border-white/10"
        }`}
        style={{
          backgroundColor: isScrolled
            ? "rgba(0, 0, 0, 0.97)"
            : isHome
            ? "rgba(0, 0, 0, 0.95)"
            : "rgba(0, 0, 0, 0.94)",
          backdropFilter: "blur(18px) saturate(160%)",
          WebkitBackdropFilter: "blur(18px) saturate(160%)",
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 sm:h-20 flex items-center justify-between gap-4">
          {/* Left: Stacked Two-Tone Brand Wordmark + Logo */}
          <button
            type="button"
            onClick={handleNavHome}
            className="flex items-center gap-3 cursor-pointer shrink-0 group text-left py-1"
          >
            <img
              src="/logo-dark.png"
              alt="AUTOCAR"
              className="h-9 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
            />
            <div className="leading-none">
              <div className="text-base sm:text-lg font-extrabold tracking-tight text-[#F9F9F9] italic">
                autocar
              </div>
              <div className="text-xs sm:text-sm font-black tracking-wide text-[#E85002] -mt-0.5 ml-3">
                vehicles
              </div>
            </div>
          </button>

          {/* Center/Right: Clean Uppercase Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 xl:gap-7 text-xs font-extrabold uppercase tracking-wider whitespace-nowrap">
            {/* 1. HOME */}
            <button
              type="button"
              onClick={handleNavHome}
              className={`py-2 transition-colors cursor-pointer ${
                isHome ? "text-[#E85002]" : "text-[#F9F9F9]/85 hover:text-[#F16001]"
              }`}
            >
              {t("ទំព័រដើម", "HOME")}
            </button>

            {/* 2. ALL VEHICLES */}
            <div
              className="relative"
              onMouseEnter={() => setActiveDropdown("vehicles")}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button
                type="button"
                onClick={() => handleNavShop("all")}
                className={`py-2 transition-colors cursor-pointer ${
                  isShop ? "text-[#E85002]" : "text-[#F9F9F9]/85 hover:text-[#F16001]"
                }`}
              >
                {t("រថយន្តទាំងអស់", "ALL VEHICLES")}
              </button>

              {activeDropdown === "vehicles" && (
                <div className="absolute left-0 top-full pt-2 w-56 z-50">
                  <div className="bg-[#000000]/95 backdrop-blur-xl border border-[#333333] rounded-md shadow-2xl p-2 space-y-0.5">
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
                        className="w-full text-left px-3 py-2 rounded-sm text-[11px] font-bold text-[#F9F9F9]/85 hover:bg-[#E85002] hover:text-[#F9F9F9] transition-colors cursor-pointer block"
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 3. DEALERS LIST (Showroom Branches) */}
            <div
              className="relative"
              onMouseEnter={() => setActiveDropdown("dealers")}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button
                type="button"
                onClick={() =>
                  setActiveDropdown((prev) => (prev === "dealers" ? null : "dealers"))
                }
                className={`py-2 transition-colors cursor-pointer ${
                  activeDropdown === "dealers"
                    ? "text-[#E85002]"
                    : "text-[#F9F9F9]/85 hover:text-[#F16001]"
                }`}
              >
                {t("សាខា Showroom", "DEALERS LIST")}
              </button>

              {activeDropdown === "dealers" && (
                <div className="absolute left-0 top-full pt-2 w-72 z-50">
                  <div className="bg-[#000000]/95 backdrop-blur-xl border border-[#333333] rounded-md shadow-2xl p-2 space-y-1">
                    {branches.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => handleBranchSelect(b)}
                        className={`w-full text-left px-3 py-2 rounded-sm text-xs flex items-center justify-between transition-colors cursor-pointer ${
                          currentBranch?.id === b.id
                            ? "bg-[#E85002]/15 text-[#F16001] font-bold"
                            : "text-[#F9F9F9]/85 hover:bg-[#333333]"
                        }`}
                      >
                        <div>
                          <div className="font-bold">{b.name}</div>
                          <div className="text-[10px] text-[#A7A7A7] normal-case font-normal">
                            {b.city} • {b.phone}
                          </div>
                        </div>
                        {currentBranch?.id === b.id && <span className="text-[#E85002]">✓</span>}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* 4. SERVICES (Loan & Trade-In) */}
            <div
              className="relative"
              onMouseEnter={() => setActiveDropdown("services")}
              onMouseLeave={() => setActiveDropdown(null)}
            >
              <button
                type="button"
                onClick={() =>
                  setActiveDropdown((prev) => (prev === "services" ? null : "services"))
                }
                className={`py-2 transition-colors cursor-pointer ${
                  activeDropdown === "services"
                    ? "text-[#E85002]"
                    : "text-[#F9F9F9]/85 hover:text-[#F16001]"
                }`}
              >
                {t("សេវាកម្ម", "SERVICES")}
              </button>

              {activeDropdown === "services" && (
                <div className="absolute left-0 top-full pt-2 w-56 z-50">
                  <div className="bg-[#000000]/95 backdrop-blur-xl border border-[#333333] rounded-md shadow-2xl p-2 space-y-0.5">
                    <button
                      type="button"
                      onClick={handleLoanClick}
                      className="w-full text-left px-3 py-2 rounded-sm text-[11px] font-bold text-[#F9F9F9]/85 hover:bg-[#E85002] hover:text-[#F9F9F9] flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      <span>{t("គណនាបង់រំលស់", "Loan Calculator")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleTradeInClick}
                      className="w-full text-left px-3 py-2 rounded-sm text-[11px] font-bold text-[#F9F9F9]/85 hover:bg-[#E85002] hover:text-[#F9F9F9] flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Repeat className="w-3.5 h-3.5" />
                      <span>{t("វាយតម្លៃប្តូររថយន្ត", "Trade-In Appraisal")}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavShop("parts")}
                      className="w-full text-left px-3 py-2 rounded-sm text-[11px] font-bold text-[#F9F9F9]/85 hover:bg-[#E85002] hover:text-[#F9F9F9] flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{t("គ្រឿងបន្លាស់", "Spare Parts")}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 5. TRACKING */}
            <Link
              href="/tracking"
              className={`py-2 transition-colors ${
                pathname === "/tracking" ? "text-[#E85002]" : "text-[#F9F9F9]/85 hover:text-[#F16001]"
              }`}
            >
              {t("តាមដានការកុម្ម៉ង់", "TRACKING")}
            </Link>

            {/* 6. CONTACT US */}
            <button
              type="button"
              onClick={() => scrollToSection("footer-contact")}
              className="py-2 text-[#F9F9F9]/85 hover:text-[#F16001] transition-colors cursor-pointer"
            >
              {t("ទំនាក់ទំនង", "CONTACT US")}
            </button>
          </nav>

          {/* Right Action Cluster: Language Toggle + Cart + White User Circle */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <LanguageToggle variant="dark" />

            {/* Cart Link */}
            <Link
              href="/checkout?mode=cart"
              className={`relative p-2 text-[#F9F9F9]/85 hover:text-[#F16001] transition-colors ${
                isCheckout ? "text-[#E85002]" : ""
              }`}
              title={t("កន្ត្រកទំនិញ", "Shopping Cart")}
            >
              <ShoppingCart className="w-4.5 h-4.5" />
              {totalItemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#E85002] text-[#F9F9F9] text-[10px] font-black flex items-center justify-center">
                  {totalItemCount}
                </span>
              )}
            </Link>

            {/* Circular White User Button */}
            {isLoggedIn ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="w-9 h-9 rounded-full bg-[#F9F9F9] hover:bg-[#D9C3AB] text-[#000000] flex items-center justify-center font-black text-xs shadow-sm transition-colors cursor-pointer"
                  title={customer?.full_name || "Account"}
                >
                  {customer?.full_name?.charAt(0)?.toUpperCase() || <User className="w-4 h-4" />}
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-60 bg-[#000000]/95 backdrop-blur-xl border border-[#333333] rounded-xl shadow-2xl py-2 z-50 text-xs">
                    <div className="px-3.5 py-2.5 border-b border-[#333333]">
                      <div className="font-bold text-[#F9F9F9] truncate text-sm">{customer?.full_name}</div>
                      <div className="text-[11px] text-[#A7A7A7] font-mono truncate">
                        {customer?.phone}
                      </div>
                    </div>

                    <div className="py-1 border-b border-[#333333]">
                      <Link
                        href="/profile"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="w-full px-3.5 py-2 hover:bg-[#333333] text-[#F9F9F9]/85 hover:text-[#F16001] flex items-center gap-2.5 transition-colors"
                      >
                        <User className="w-3.5 h-3.5" />
                        <span>{t("គណនីរបស់ខ្ញុំ", "My Profile")}</span>
                      </Link>
                      <Link
                        href="/profile?tab=orders"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="w-full px-3.5 py-2 hover:bg-[#333333] text-[#F9F9F9]/85 hover:text-[#F16001] flex items-center gap-2.5 transition-colors"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>{t("ប្រវត្តិកុម្ម៉ង់ & តាមដាន", "My Orders & Tracking")}</span>
                      </Link>
                      <Link
                        href="/profile?tab=saved"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="w-full px-3.5 py-2 hover:bg-[#333333] text-[#F9F9F9]/85 hover:text-[#F16001] flex items-center gap-2.5 transition-colors"
                      >
                        <Heart className="w-3.5 h-3.5" />
                        <span>{t("រថយន្តដែលចូលចិត្ត", "Saved Vehicles")}</span>
                      </Link>
                      <Link
                        href="/profile?tab=security"
                        onClick={() => setIsUserMenuOpen(false)}
                        className="w-full px-3.5 py-2 hover:bg-[#333333] text-[#F9F9F9]/85 hover:text-[#F16001] flex items-center gap-2.5 transition-colors"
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
                      className="w-full text-left px-3.5 py-2 mt-1 hover:bg-[#333333] text-[#F16001] flex items-center gap-2.5 cursor-pointer"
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
                className="w-9 h-9 rounded-full bg-[#F9F9F9] hover:bg-[#D9C3AB] text-[#000000] flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                title={t("ចូលគណនី / ចុះឈ្មោះ", "Sign In / Register")}
                aria-label="Sign In"
              >
                <User className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Mobile View: Language + Cart + Hamburger */}
          <div className="lg:hidden flex items-center gap-2">
            <LanguageToggle variant="dark" compact />
            <Link
              href="/checkout?mode=cart"
              className="relative p-2 text-[#F9F9F9]/85 hover:text-[#F16001] transition-colors"
            >
              <ShoppingCart className="w-5 h-5" />
              {totalItemCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#E85002] text-[#F9F9F9] text-[10px] font-black flex items-center justify-center">
                  {totalItemCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="w-9 h-9 rounded-sm bg-[#333333]/60 text-[#F9F9F9] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {isMobileMenuOpen && (
          <div className="lg:hidden bg-[#000000]/95 backdrop-blur-xl border-t border-[#333333] px-4 py-4 space-y-2 text-xs font-extrabold uppercase tracking-wider shadow-2xl">
            <div className="p-3 rounded-sm bg-[#333333]/40 border border-[#333333] space-y-1.5">
              <div className="text-[10px] text-[#E85002] flex items-center justify-between">
                <span>Showroom</span>
                <ChevronDown className="w-3 h-3" />
              </div>
              <select
                value={currentBranch?.id || ""}
                onChange={(e) => {
                  const b = branches.find((br) => br.id === e.target.value);
                  if (b) handleBranchSelect(b);
                }}
                className="w-full bg-[#000000] text-[#F9F9F9] text-xs font-bold p-2 rounded-sm border border-[#333333] outline-none cursor-pointer"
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
              className={`w-full text-left px-3 py-2.5 rounded-sm ${
                isHome ? "text-[#E85002] bg-[#333333]/50" : "text-[#F9F9F9]/85 hover:bg-[#333333]/30"
              }`}
            >
              {t("ទំព័រដើម", "HOME")}
            </button>

            <button
              type="button"
              onClick={() => handleNavShop("all")}
              className={`w-full text-left px-3 py-2.5 rounded-sm ${
                isShop ? "text-[#E85002] bg-[#333333]/50" : "text-[#F9F9F9]/85 hover:bg-[#333333]/30"
              }`}
            >
              {t("រថយន្តទាំងអស់", "ALL VEHICLES")}
            </button>

            <button
              type="button"
              onClick={handleLoanClick}
              className="w-full text-left px-3 py-2.5 rounded-sm text-[#F9F9F9]/85 hover:bg-[#333333]/30"
            >
              {t("គណនាប្រាក់កម្ចី", "LOAN CALCULATOR")}
            </button>

            <button
              type="button"
              onClick={handleTradeInClick}
              className="w-full text-left px-3 py-2.5 rounded-sm text-[#F9F9F9]/85 hover:bg-[#333333]/30"
            >
              {t("វាយតម្លៃដោះដូរ", "TRADE-IN APPRAISAL")}
            </button>

            <Link
              href="/tracking"
              onClick={() => setIsMobileMenuOpen(false)}
              className={`block w-full text-left px-3 py-2.5 rounded-sm ${
                pathname === "/tracking" ? "text-[#E85002] bg-[#333333]/50" : "text-[#F9F9F9]/85 hover:bg-[#333333]/30"
              }`}
            >
              {t("តាមដានការបញ្ជាទិញ", "TRACKING")}
            </Link>

            <button
              type="button"
              onClick={() => scrollToSection("footer-contact")}
              className="w-full text-left px-3 py-2.5 rounded-sm text-[#F9F9F9]/85 hover:bg-[#333333]/30"
            >
              {t("ទំនាក់ទំនង", "CONTACT US")}
            </button>

            <div className="pt-3 border-t border-[#333333] space-y-2">
              {isLoggedIn ? (
                <div className="space-y-2">
                  <Link
                    href="/profile"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="p-3 rounded-sm bg-[#333333]/40 border border-[#333333] flex items-center justify-between hover:bg-[#333333]/60 transition-colors"
                  >
                    <div>
                      <div className="font-bold text-[#F9F9F9] text-xs">{customer?.full_name}</div>
                      <div className="text-[10px] text-[#A7A7A7] font-mono">{customer?.phone}</div>
                    </div>
                    <span className="text-[11px] font-bold text-[#E85002]">{t("គណនីរបស់ខ្ញុំ →", "My Account →")}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setIsMobileMenuOpen(false);
                    }}
                    className="w-full py-2 rounded-sm bg-[#C10801]/20 text-[#F16001] text-xs font-bold"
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
                  className="w-full py-2.5 rounded-sm border border-[#E85002] bg-[#E85002] text-[#F9F9F9] font-bold text-center"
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
