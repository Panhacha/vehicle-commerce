"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useLanguage } from "./LanguageContext";

export function SiteFooter() {
  const { t } = useLanguage();
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) {
      router.push("/shop");
    } else {
      router.push(`/shop?q=${encodeURIComponent(q)}`);
    }
  };

  return (
    <footer className="print:hidden bg-[#F5F5F7] border-t border-[#E5E5EA] text-[#1D1D1F]">
      <div className="w-full px-4 sm:px-8 lg:px-12 xl:px-16 py-10 space-y-10">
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
            <form onSubmit={handleSearch} className="w-full max-w-xs relative pt-1">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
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
  );
}

export default SiteFooter;

