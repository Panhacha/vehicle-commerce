"use client";

import React, { useState, useEffect } from "react";
import { X, Check, ShoppingCart, ArrowRight, Fuel, Users, Car } from "lucide-react";
import { Product } from "./types";

interface ProductDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  onAddToCart?: (product: Product) => void;
  onBookNow?: (product: Product) => void;
  hideAddToCart?: boolean;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  isOpen,
  onClose,
  product,
  onAddToCart,
  onBookNow,
  hideAddToCart = false,
}) => {
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);

  useEffect(() => {
    setSelectedColorIdx(0);
  }, [product?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen || !product) return null;

  const variants =
    product.colors && product.colors.length > 0
      ? product.colors.filter((c) => Boolean(c.imageUrl)).map((c) => ({ id: c.id, name: c.name, imageUrl: c.imageUrl }))
      : (product.images || ["/angles/suv_34.jpg"]).map((url, idx) => ({
          id: `img-${idx}`,
          name: (product.images?.length || 0) > 1 ? `ជម្រើសទី ${idx + 1}` : "ពណ៌ដើម (Standard)",
          imageUrl: url,
        }));
  const activeColor = variants[selectedColorIdx] || variants[0];
  const displayImage = activeColor?.imageUrl || product.images?.[0] || "/angles/suv_34.jpg";
  const skipSpecKeys = new Set(["mpg", "seating", "toplabel", "top_label", "powertrain", "fuel", "seats"]);
  const rawSpecs = product.specs && typeof product.specs === "object" ? product.specs : {};
  const powertrainLabel =
    (rawSpecs as Record<string, unknown>).Powertrain ||
    (rawSpecs as Record<string, unknown>).powertrain ||
    (product.powertrain_type ? product.powertrain_type.replaceAll("_", " ") : "");
  const specEntries = Object.entries(rawSpecs).filter(
    ([k, v]) => !skipSpecKeys.has(k.toLowerCase()) && v !== undefined && v !== null && String(v).trim() !== ""
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 p-5 sm:p-6 border-b border-slate-100 dark:border-slate-800 sticky top-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md z-10">
          <div>
            <div className="flex items-center gap-2 flex-wrap text-[11px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <span>
                {product.brand} • {product.year} • {product.body_type || "Vehicle"}
              </span>
              {product.sku && <span className="text-slate-400 font-mono">• {product.sku}</span>}
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-0.5">
              {product.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* Studio Image Stage */}
          <div className="h-52 sm:h-60 rounded-xl bg-white dark:bg-slate-950/40 border border-slate-100 dark:border-slate-800 flex items-center justify-center p-4 overflow-hidden">
            <img
              src={displayImage}
              alt={product.name}
              className="max-h-full max-w-full object-contain transition-all duration-300"
              onError={(e: any) => {
                e.target.src = "/angles/suv_34.jpg";
              }}
            />
          </div>

          {/* Price + Real Car Photo Variants */}
          <div className="space-y-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <div className="text-[11px] font-bold text-slate-400 uppercase">តម្លៃផ្លូវការ (MSRP)</div>
              <div className="text-2xl sm:text-3xl font-black font-mono text-slate-900 dark:text-white">
                ${product.base_price.toLocaleString()}{" "}
                <span className="text-xs font-bold text-amber-500">USD</span>
              </div>
            </div>

            {variants.length > 1 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-500">ជម្រើសពណ៌ ({variants.length})៖</span>
                  <span className="font-extrabold text-amber-600 dark:text-amber-400">
                    {activeColor?.name}
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {variants.map((c, idx) => {
                    const active = idx === selectedColorIdx;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedColorIdx(idx)}
                        className={`rounded-xl p-1.5 border cursor-pointer transition-all flex flex-col items-center gap-1 ${
                          active
                            ? "border-amber-400 bg-amber-50/70 dark:bg-amber-950/30 ring-2 ring-amber-400/25"
                            : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 hover:border-slate-300"
                        }`}
                      >
                        <div className="w-full h-12 rounded-lg bg-white dark:bg-slate-900 flex items-center justify-center p-0.5">
                          <img
                            src={c.imageUrl}
                            alt={c.name}
                            className="max-h-full max-w-full object-contain"
                            onError={(e: any) => {
                              e.target.src = "/angles/suv_34.jpg";
                            }}
                          />
                        </div>
                        <span className="text-[10px] font-bold text-center leading-tight line-clamp-1">
                          {c.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Description */}
          {product.description && (
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {product.description}
            </p>
          )}

          {/* Quick Highlights & Specifications */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              លក្ខណៈបច្ចេកទេស (Specifications)
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {product.mpg_range && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-semibold">
                    <Fuel className="w-3.5 h-3.5 text-amber-500" />
                    <span>ស៊ីប្រេង / ចម្ងាយ</span>
                  </div>
                  <div className="text-xs sm:text-sm font-black mt-1">{product.mpg_range}</div>
                </div>
              )}

              {product.seating && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-semibold">
                    <Users className="w-3.5 h-3.5 text-blue-500" />
                    <span>ចំនួនកៅអី</span>
                  </div>
                  <div className="text-xs sm:text-sm font-black mt-1">{product.seating} កៅអី</div>
                </div>
              )}

              {powertrainLabel && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-semibold">
                    <Car className="w-3.5 h-3.5 text-emerald-500" />
                    <span>ប្រព័ន្ធដំណើរការ</span>
                  </div>
                  <div className="text-xs sm:text-sm font-black mt-1">
                    {String(powertrainLabel)}
                  </div>
                </div>
              )}

              {specEntries.map(([key, val]) => (
                <div
                  key={key}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800"
                >
                  <div className="text-[11px] text-slate-400 font-semibold">{key}</div>
                  <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white mt-0.5 leading-snug">
                    {String(val)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-5 sm:p-6 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-end gap-2.5">
          {!hideAddToCart && onAddToCart && (
            <button
              type="button"
              onClick={() => {
                onAddToCart(product);
                onClose();
              }}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>ដាក់ចូលកន្ត្រក</span>
            </button>
          )}

          {onBookNow && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onBookNow(product);
              }}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>កក់រថយន្តនេះ</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs sm:text-sm font-bold cursor-pointer"
          >
            បិទ
          </button>
        </div>
      </div>
    </div>
  );
};

