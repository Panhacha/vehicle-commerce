"use client";

import React from "react";
import Link from "next/link";
import { CarBrandLogo } from "./CategoryBrandCarousel";

const MARQUEE_BRANDS = [
  "Toyota",
  "Lexus",
  "BMW",
  "Mercedes-Benz",
  "Porsche",
  "Tesla",
  "BYD",
  "Ford",
  "Honda",
  "Audi",
  "Land Rover",
  "Jeep",
  "Hyundai",
  "Kia",
  "Nissan",
  "Mazda",
  "Volvo",
  "Volkswagen",
  "Chevrolet",
  "Subaru",
];

export const BrandMarquee: React.FC = () => {
  return (
    <section
      className="py-5 sm:py-6 bg-white border-t border-slate-200/70"
      aria-label="Vehicle brands marquee"
    >
      <div className="brand-marquee">
        <div className="brand-marquee-track py-1">
          {[0, 1].map((setIdx) => (
            <div
              key={setIdx}
              aria-hidden={setIdx === 1 ? true : undefined}
              className="flex items-center gap-14 pr-14 shrink-0"
            >
              {MARQUEE_BRANDS.map((brand) => (
                <Link
                  key={`${setIdx}-${brand}`}
                  href={`/shop?brand=${encodeURIComponent(brand)}`}
                  tabIndex={setIdx === 1 ? -1 : undefined}
                  className="group shrink-0 inline-flex items-center gap-3 text-[#1D1D1F] hover:text-[#0071E3] transition-colors duration-200"
                >
                  <span className="w-6 h-6 flex items-center justify-center shrink-0 opacity-85 group-hover:opacity-100 group-hover:scale-105 transition-all">
                    <CarBrandLogo brand={brand} className="w-6 h-6 object-contain" />
                  </span>
                  <span className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] whitespace-nowrap">
                    {brand}
                  </span>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BrandMarquee;
