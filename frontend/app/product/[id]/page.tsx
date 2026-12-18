"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ShoppingCart,
  Fuel,
  Users,
  Car,
  ShieldCheck,
  Calculator,
  ChevronRight,
  Zap,
  Heart,
} from "lucide-react";
import { MOCK_PRODUCTS, MOCK_BRANCHES } from "@/components/mockData";
import { Product } from "@/components/types";
import { useCart } from "@/components/CartContext";
import { useCustomerAuth } from "@/components/CustomerAuthContext";
import { LoanCalculatorModal } from "@/components/LoanCalculatorModal";
import { readStorage, writeStorage, useSavedVehicles } from "@/components/persistedState";
import { useLanguage } from "@/components/LanguageContext";

const API_BASE =
  process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, "") ??
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:8080/api/v1";

interface ColorVariantCard {
  id: string;
  name: string;
  imageUrl: string;
}

function ProductDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const productId = decodeURIComponent(params?.id || "");

  const { addItem, cart, totalItemCount } = useCart();
  const { isLoggedIn, openAuthModal } = useCustomerAuth();
  const { isSaved, toggleSave } = useSavedVehicles();
  const { t } = useLanguage();

  const [catalog, setCatalog] = useState<Product[]>(MOCK_PRODUCTS);
  const [selectedColorIdx, setSelectedColorIdx] = useState<number>(0);
  const [addedFeedback, setAddedFeedback] = useState<boolean>(false);
  const [isLoanOpen, setIsLoanOpen] = useState<boolean>(false);

  useEffect(() => {
    const cached = readStorage<Product[]>("drivex_products_cache_v1", []);
    if (cached.length > 0) setCatalog(cached);

    let active = true;
    fetch(`${API_BASE}/products`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.data && Array.isArray(json.data) && json.data.length > 0) {
          const merged: Product[] = json.data.map((lp: any) => {
            const m = MOCK_PRODUCTS.find(
              (p) =>
                p.sku === lp.sku ||
                p.id === lp.id ||
                p.model?.toLowerCase() === lp.model?.toLowerCase()
            );
            return {
              ...m,
              ...lp,
              images:
                Array.isArray(lp.images) && lp.images.length > 0
                  ? lp.images
                  : m?.images || ["/angles/suv_34.jpg"],
              colors: m?.colors || lp.colors || [],
              specs:
                lp.specs && typeof lp.specs === "object"
                  ? lp.specs
                  : m?.specs || {},
              base_price: Number(lp.base_price) || m?.base_price || 35000,
              mpg_range: lp.mpg_range || m?.mpg_range || "24/30 MPG",
              seating: lp.seating || m?.seating || 5,
            };
          });
          setCatalog(merged);
          writeStorage("drivex_products_cache_v1", merged);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  const product = useMemo(() => {
    const q = productId.toLowerCase();
    return (
      catalog.find(
        (p) =>
          p.id.toLowerCase() === q ||
          p.sku?.toLowerCase() === q ||
          p.model?.toLowerCase() === q
      ) || null
    );
  }, [catalog, productId]);

  const swatches = useMemo<ColorVariantCard[]>(() => {
    if (!product) return [];
    if (product.colors && product.colors.length > 0) {
      return product.colors
        .filter((c) => Boolean(c.imageUrl))
        .map((c) => ({
          id: c.id,
          name: c.name,
          imageUrl: c.imageUrl,
        }));
    }
    const imgs = (product.images || []).filter(Boolean);
    if (imgs.length > 0) {
      return imgs.map((url, idx) => ({
        id: `img-${idx}`,
        name: imgs.length > 1 ? `ជម្រើសទី ${idx + 1}` : "ពណ៌ដើម (Standard)",
        imageUrl: url,
      }));
    }
    return [{ id: "default", name: "Standard", imageUrl: "/angles/suv_34.jpg" }];
  }, [product]);

  useEffect(() => {
    setSelectedColorIdx(0);
    setAddedFeedback(false);
  }, [product?.id]);

  const normalizedSpecs = useMemo(() => {
    if (!product) return { primaryItems: [], extraItems: [] };
    const rawSpecs = product.specs && typeof product.specs === "object" ? product.specs : {};
    const skipKeys = new Set(["mpg", "seating", "toplabel", "top_label", "powertrain", "fuel", "seats"]);
    const powertrainVal =
      (rawSpecs as Record<string, unknown>).Powertrain ||
      (rawSpecs as Record<string, unknown>).powertrain ||
      (product.powertrain_type ? product.powertrain_type.replaceAll("_", " ") : "");
    const mpgVal = product.mpg_range || (rawSpecs as Record<string, unknown>).MPG || "";
    const seatingVal = product.seating ? `${product.seating} កៅអី` : "";

    const primaryItems: Array<{ label: string; value: string; icon: "fuel" | "users" | "car" | "tag" }> = [];
    if (powertrainVal) primaryItems.push({ label: "ប្រព័ន្ធម៉ាស៊ីន", value: String(powertrainVal), icon: "car" });
    if (mpgVal) primaryItems.push({ label: "ស៊ីប្រេង / ចម្ងាយ", value: String(mpgVal), icon: "fuel" });
    if (seatingVal) primaryItems.push({ label: "កៅអីអង្គុយ", value: seatingVal, icon: "users" });
    if (product.body_type) {
      primaryItems.push({ label: "ប្រភេទរថយន្ត", value: `${product.body_type} (${product.year})`, icon: "tag" });
    }

    const extraItems = Object.entries(rawSpecs)
      .filter(([k, v]) => !skipKeys.has(k.toLowerCase()) && v !== undefined && v !== null && String(v).trim() !== "")
      .map(([k, v]) => ({ label: k, value: String(v) }));

    return { primaryItems, extraItems };
  }, [product]);

  if (!product) {
    return (
      <div className="min-h-screen bg-[#f8fafc] dark:bg-[#090d16] flex items-center justify-center p-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center max-w-md w-full space-y-4">
          <h1 className="text-xl font-black text-slate-900 dark:text-white">
            រកមិនឃើញព័ត៌មានរថយន្តនេះទេ
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            សូមត្រឡប់ទៅកាន់ Showroom ដើម្បីជ្រើសរើសម៉ូដែលផ្សេងទៀត។
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>ត្រឡប់ទៅ Showroom</span>
          </Link>
        </div>
      </div>
    );
  }

  const activeColor = swatches[selectedColorIdx] || swatches[0];
  const displayImage = activeColor?.imageUrl || product.images?.[0] || "/angles/suv_34.jpg";
  const monthlyEst = Math.round((product.base_price * 0.7 * 0.085) / 12);
  const hasHigherMsrp = Boolean(product.as_shown_price && product.as_shown_price > product.base_price);

  const inCartQty = cart.items
    .filter((it) => it.product_id === product.id)
    .reduce((sum, it) => sum + it.quantity, 0);

  const handleAddToCart = () => {
    addItem(
      product,
      {
        color: activeColor?.name || "Standard",
        trim: "Standard Edition",
      },
      1
    );
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 3000);
  };

  const handleBuyNow = () => {
    const colorParam = activeColor?.id ? `&color=${encodeURIComponent(activeColor.id)}` : "";
    const targetUrl = `/checkout?id=${encodeURIComponent(product.id)}${colorParam}`;
    if (!isLoggedIn) {
      openAuthModal(
        () => {
          router.push(targetUrl);
        },
        `សូមចូលគណនី ឬចុះឈ្មោះជាមុនសិន ដើម្បីទិញ / កក់រថយន្ត ${product.name}!`
      );
    } else {
      router.push(targetUrl);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#090d16] text-slate-900 dark:text-slate-100 pb-16 transition-colors">
      {/* Clean Top Breadcrumb */}
      <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 py-3">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-slate-800 dark:text-slate-200 hover:text-amber-500 transition-colors font-bold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Showroom</span>
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span>{product.brand}</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-900 dark:text-white font-bold truncate max-w-[200px] sm:max-w-none">
              {product.name}
            </span>
          </div>

          {totalItemCount > 0 && (
            <Link
              href="/checkout?mode=cart"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 text-xs font-bold hover:bg-emerald-500/20 transition-colors"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>កន្ត្រក ({totalItemCount}) →</span>
            </Link>
          )}
        </div>
      </div>

      {/* Main Clean Split Layout */}
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-5 sm:pt-7">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* LEFT COLUMN: SEAMLESS STUDIO PHOTO & REAL COLOR SELECTOR (7 COLS) */}
          <div className="lg:col-span-7 space-y-5">
            {/* Clean Studio Canvas — No Nested Boxes or Rectangular Shadows */}
            <div className="relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
              {inCartQty > 0 && (
                <div className="absolute top-3.5 left-3.5 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold">
                  <Check className="w-3 h-3" />
                  <span>ក្នុងកន្ត្រក ({inCartQty})</span>
                </div>
              )}

              <div className="h-[260px] sm:h-[360px] lg:h-[430px] bg-white dark:bg-slate-950/40 flex items-center justify-center p-4 sm:p-8">
                <img
                  src={displayImage}
                  alt={product.name}
                  className="max-h-full max-w-full object-contain transition-all duration-300"
                  onError={(e: any) => {
                    e.target.src = "/angles/suv_34.jpg";
                  }}
                />
              </div>

              {/* Real Color Selector Bar Attached Cleanly Below Canvas */}
              <div className="border-t border-slate-100 dark:border-slate-800 px-4 sm:px-6 py-4 bg-slate-50/40 dark:bg-slate-900/60">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-bold text-slate-500">
                    ជម្រើសពណ៌រថយន្ត ({swatches.length})
                  </span>
                  <span className="text-xs font-extrabold text-slate-900 dark:text-amber-400">
                    {activeColor?.name}
                  </span>
                </div>

                {swatches.length > 1 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                    {swatches.map((c, idx) => {
                      const active = idx === selectedColorIdx;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedColorIdx(idx)}
                          className={`group rounded-xl p-1.5 border transition-all cursor-pointer flex flex-col items-center gap-1 bg-white dark:bg-slate-950 ${
                            active
                              ? "border-slate-900 dark:border-amber-400 ring-1 ring-slate-900 dark:ring-amber-400"
                              : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                          }`}
                        >
                          <div className="w-full h-12 rounded-lg bg-white dark:bg-slate-900 flex items-center justify-center p-0.5 overflow-hidden">
                            <img
                              src={c.imageUrl}
                              alt={c.name}
                              className="max-h-full max-w-full object-contain"
                              onError={(e: any) => {
                                e.target.src = "/angles/suv_34.jpg";
                              }}
                            />
                          </div>
                          <span
                            className={`text-[11px] font-bold text-center leading-tight line-clamp-1 px-1 ${
                              active
                                ? "text-slate-900 dark:text-amber-400"
                                : "text-slate-500 dark:text-slate-400"
                            }`}
                          >
                            {c.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-3 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="w-14 h-9 flex items-center justify-center overflow-hidden">
                      <img
                        src={activeColor?.imageUrl || displayImage}
                        alt={activeColor?.name || product.name}
                        className="max-h-full max-w-full object-contain"
                      />
                    </div>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      {activeColor?.name}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Minimal Inline Trust Guarantees */}
            <div className="flex flex-wrap items-center justify-between gap-4 px-2 text-xs text-slate-600 dark:text-slate-400 font-semibold">
              <div className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>ធានាគុណភាព ៣ ឆ្នាំ</span>
              </div>
              <div className="inline-flex items-center gap-2">
                <Check className="w-4 h-4 text-amber-500 shrink-0" />
                <span>ធានាប្រាក់កក់ ១០០%</span>
              </div>
              <div className="inline-flex items-center gap-2">
                <Calculator className="w-4 h-4 text-blue-500 shrink-0" />
                <span>បង់រំលស់ចាប់ពី 8.5%/ឆ្នាំ</span>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: ESSENTIAL PURCHASE SUMMARY & CLEAN SPECS (5 COLS) */}
          <div className="lg:col-span-5 lg:sticky lg:top-20">
            <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-7 border border-slate-200/80 dark:border-slate-800 space-y-5">
              {/* Minimal Header Info */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {product.brand} • {product.year} • {product.body_type || "SUV"}
                  </span>
                  {product.top_label && (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[11px] font-bold">
                      {product.top_label}
                    </span>
                  )}
                </div>

                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                  {product.name}
                </h1>

                {product.sku && (
                  <div className="text-[11px] font-mono text-slate-400">SKU: {product.sku}</div>
                )}
              </div>

              {/* Price + Loan Estimate */}
              <div className="flex items-center justify-between gap-3 flex-wrap pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  {hasHigherMsrp && (
                    <div className="text-xs text-slate-400 line-through font-mono">
                      ${product.as_shown_price?.toLocaleString()} USD
                    </div>
                  )}
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-3xl font-black font-mono text-slate-900 dark:text-white">
                      ${product.base_price.toLocaleString()}
                    </span>
                    <span className="text-xs font-bold text-slate-400">USD</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      toggleSave({
                        id: product.id,
                        name: product.name,
                        brand: product.brand,
                        year: product.year || 2026,
                        base_price: product.base_price,
                        body_type: product.body_type,
                        imageUrl: displayImage,
                      })
                    }
                    title={isSaved(product.id) ? "ដកចេញពីបញ្ជីចូលចិត្ត" : "រក្សាទុកក្នុងគណនី"}
                    className={`p-2 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                      isSaved(product.id)
                        ? "border-rose-300 bg-rose-50 dark:bg-rose-950/30 text-rose-500"
                        : "border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500"
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isSaved(product.id) ? "fill-current" : ""}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsLoanOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer transition-colors"
                  >
                    <Calculator className="w-3.5 h-3.5 text-blue-500" />
                    <span>~${monthlyEst}/ខែ</span>
                  </button>
                </div>
              </div>

              {/* Description */}
              {product.description && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {product.description}
                </p>
              )}

              {/* Primary CTA Buttons — Immediately Visible Above the Fold */}
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    className={`py-3 px-4 rounded-xl border font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      addedFeedback
                        ? "bg-emerald-600 border-emerald-600 text-white"
                        : "border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    {addedFeedback ? (
                      <>
                        <Check className="w-4 h-4 stroke-[2.5]" />
                        <span>បានដាក់ចូលកន្ត្រក</span>
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="w-4 h-4" />
                        <span>{t("ដាក់ចូលកន្ត្រក", "Add to Cart")}{inCartQty > 0 ? ` (${inCartQty})` : ""}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleBuyNow}
                    className="py-3 px-4 rounded-xl bg-[#E85002] hover:bg-[#C10801] text-[#F9F9F9] font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                  >
                    <Zap className="w-4 h-4" />
                    <span>ទិញឥឡូវនេះ</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {addedFeedback && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between text-xs">
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                      បានបន្ថែមចូលកន្ត្រករួចរាល់
                    </span>
                    <Link
                      href="/checkout?mode=cart"
                      className="font-bold text-emerald-700 dark:text-emerald-300 underline"
                    >
                      ទៅកាន់កន្ត្រក →
                    </Link>
                  </div>
                )}
              </div>

              {/* Clean Deduplicated Key Specifications Table */}
              {normalizedSpecs.primaryItems.length > 0 && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                  <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    ព័ត៌មានបច្ចេកទេសសំខាន់ៗ
                  </h2>

                  <div className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 p-4">
                    {normalizedSpecs.primaryItems.map((item) => (
                      <div key={item.label} className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium">
                          {item.icon === "fuel" && <Fuel className="w-3 h-3 text-amber-500 shrink-0" />}
                          {item.icon === "users" && <Users className="w-3 h-3 text-blue-500 shrink-0" />}
                          {item.icon === "car" && <Car className="w-3 h-3 text-emerald-500 shrink-0" />}
                          <span>{item.label}</span>
                        </div>
                        <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                          {item.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  {normalizedSpecs.extraItems.length > 0 && (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs pt-1">
                      {normalizedSpecs.extraItems.map((extra) => (
                        <div key={extra.label} className="py-2 flex items-center justify-between gap-4">
                          <span className="text-slate-500 font-medium">{extra.label}</span>
                          <span className="font-bold text-slate-900 dark:text-white text-right">
                            {extra.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <LoanCalculatorModal
        isOpen={isLoanOpen}
        onClose={() => setIsLoanOpen(false)}
        initialProduct={product}
        branches={MOCK_BRANCHES}
      />
    </div>
  );
}

export default function ProductDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8fafc] dark:bg-[#090d16] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
        </div>
      }
    >
      <ProductDetailContent />
    </Suspense>
  );
}

