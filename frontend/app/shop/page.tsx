"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Car,
  Fuel,
  Gauge,
  Users,
  Search,
  SlidersHorizontal,
  ArrowRight,
  ShieldCheck,
  Check,
  Filter,
  RotateCcw,
  X,
  ChevronRight,
  Eye,
  Building2,
  ChevronDown,
  Loader2,
  ShoppingCart,
  Plus,
  Heart
} from "lucide-react";
import { MOCK_PRODUCTS, MOCK_CATEGORIES, MOCK_BRANCHES } from "@/components/mockData";
import { Product, Branch } from "@/components/types";
import { useCart } from "@/components/CartContext";
import { LoanCalculatorModal } from "@/components/LoanCalculatorModal";
import { TradeInModal } from "@/components/TradeInModal";
import { CategoryBrandCarousel } from "@/components/CategoryBrandCarousel";
import { useCustomerAuth } from "@/components/CustomerAuthContext";
import { readStorage, writeStorage, useSavedVehicles } from "@/components/persistedState";
import { ProductDetailModal } from "@/components/ProductDetailModal";
import { useLanguage } from "@/components/LanguageContext";

const API_BASE =
  process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, "") ??
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:8080/api/v1";

// Body Types & Categories
const BODY_TYPE_FILTERS = [
  { id: "all", label: "All Vehicles" },
  { id: "suv", label: "SUV & Crossover" },
  { id: "sedan", label: "Sedan & Sport" },
  { id: "truck", label: "Truck & Pickup" },
  { id: "ev", label: "Electric & Hybrid" },
  { id: "minivan", label: "Minivan" },
  { id: "ebike", label: "E-Bikes" },
  { id: "parts", label: "Spare Parts" },
];

function ShopContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addItem, cart, totalItemCount } = useCart();
  const { isLoggedIn, openAuthModal } = useCustomerAuth();
  const { isSaved, toggleSave } = useSavedVehicles();
  const { t } = useLanguage();

  const handleBookCar = (carId: string, carName: string) => {
    if (!isLoggedIn) {
      openAuthModal(() => {
        router.push(`/checkout?id=${carId}`);
      }, `សូមចូលគណនី ឬចុះឈ្មោះជាមុនសិន ដើម្បីធ្វើការកក់រថយន្ត ${carName}!`);
    } else {
      router.push(`/checkout?id=${carId}`);
    }
  };

  // Add to Cart Animation & Feedback states
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [toastProduct, setToastProduct] = useState<Product | null>(null);

  // Auto-dismiss Toast
  useEffect(() => {
    if (!toastProduct) return;
    const timer = setTimeout(() => {
      setToastProduct(null);
    }, 4000);
    return () => clearTimeout(timer);
  }, [toastProduct]);

  const handleAddToCart = (e: React.MouseEvent, car: Product) => {
    e.preventDefault();
    e.stopPropagation();

    addItem(car, { color: car.colors?.[0]?.name || "Standard", trim: "Standard Edition" }, 1);

    setJustAddedId(car.id);
    setToastProduct(car);

    setTimeout(() => {
      setJustAddedId((prev) => (prev === car.id ? null : prev));
    }, 2200);
  };

  const [selectedBodyType, setSelectedBodyType] = useState<string>("all");
  const [selectedBrand, setSelectedBrand] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc" | "year-desc">("featured");
  const [selectedBranchId, setSelectedBranchId] = useState<string>(MOCK_BRANCHES[0]?.id || "");
  const [filtersHydrated, setFiltersHydrated] = useState<boolean>(false);

  // Restore saved filters on mount (URL params take priority when explicitly present)
  useEffect(() => {
    const saved = readStorage<{
      category?: string;
      brand?: string;
      q?: string;
      sortBy?: "featured" | "price-asc" | "price-desc" | "year-desc";
    }>("drivex_shop_filters_v1", {});

    const urlCat = searchParams.get("category");
    const urlBrand = searchParams.get("brand");
    const urlQ = searchParams.get("q");

    setSelectedBodyType(urlCat || saved.category || "all");
    setSelectedBrand(urlBrand || saved.brand || "all");
    setSearchQuery(urlQ !== null ? urlQ : saved.q || "");
    if (saved.sortBy) setSortBy(saved.sortBy);

    const savedBranch = readStorage<string>("drivex_selected_branch_id", "");
    if (savedBranch) setSelectedBranchId(savedBranch);

    const cached = readStorage<Product[]>("drivex_products_cache_v1", []);
    if (cached.length > 0) setProductsList(cached);

    setFiltersHydrated(true);
  }, [searchParams]);

  // Persist Shop filters on every change after initial hydration
  useEffect(() => {
    if (!filtersHydrated) return;
    writeStorage("drivex_shop_filters_v1", {
      category: selectedBodyType,
      brand: selectedBrand,
      q: searchQuery,
      sortBy,
    });
  }, [selectedBodyType, selectedBrand, searchQuery, sortBy, filtersHydrated]);

  // Live Database Products State
  const [productsList, setProductsList] = useState<Product[]>(MOCK_PRODUCTS);
  const [isLiveDbConnected, setIsLiveDbConnected] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

    // Fetch Live Products from Supabase DB via Go Backend API
    // Use stale-while-revalidate: show cached first, then update silently
  useEffect(() => {
    // Load from localStorage cache immediately (instant render)
    const cached = readStorage<Product[]>("drivex_products_cache_v1", []);
    if (cached.length > 0) {
      setProductsList(cached);
      setIsLiveDbConnected(true);
    }

    let isMounted = true;
    async function loadLiveProducts() {
      try {
        if (!cached.length) setIsLoading(true);
        const res = await fetch(`${API_BASE}/products`, {
          // tell browser to serve stale cache while revalidating in background
          cache: "default",
          next: { revalidate: 60 },
        } as RequestInit);
        if (res.ok) {
          const json = await res.json();
          if (json.data && Array.isArray(json.data) && json.data.length > 0) {
            const liveMerged: Product[] = json.data.map((liveProd: any) => {
              const mockMatch = MOCK_PRODUCTS.find(
                (m) =>
                  m.sku === liveProd.sku ||
                  m.id === liveProd.id ||
                  m.model?.toLowerCase() === liveProd.model?.toLowerCase()
              );

              let parsedImages: string[] = ["/angles/suv_34.jpg"];
              if (Array.isArray(liveProd.images) && liveProd.images.length > 0) {
                parsedImages = liveProd.images;
              } else if (typeof liveProd.images === "string") {
                try {
                  const arr = JSON.parse(liveProd.images);
                  if (Array.isArray(arr) && arr.length > 0) parsedImages = arr;
                } catch (e) { }
              } else if (mockMatch?.images && mockMatch.images.length > 0) {
                parsedImages = mockMatch.images;
              }

              let parsedSpecs: Record<string, any> = {};
              if (liveProd.specs && typeof liveProd.specs === "object") {
                parsedSpecs = liveProd.specs;
              } else if (typeof liveProd.specs === "string") {
                try {
                  parsedSpecs = JSON.parse(liveProd.specs);
                } catch (e) { }
              } else if (mockMatch?.specs) {
                parsedSpecs = mockMatch.specs;
              }

              const bodyType =
                liveProd.body_type ||
                mockMatch?.body_type ||
                (liveProd.name?.toLowerCase().includes("tacoma") || liveProd.name?.toLowerCase().includes("tundra")
                  ? "Truck"
                  : liveProd.name?.toLowerCase().includes("camry") ||
                    liveProd.name?.toLowerCase().includes("corolla") ||
                    liveProd.name?.toLowerCase().includes("prius")
                    ? "Sedan"
                    : liveProd.name?.toLowerCase().includes("sienna")
                      ? "Minivan"
                      : "SUV");

              return {
                ...mockMatch,
                id: liveProd.id || mockMatch?.id || `prod-${Math.random()}`,
                category_id: liveProd.category_id || mockMatch?.category_id || "",
                category_name: liveProd.category_name || mockMatch?.category_name,
                category_type: liveProd.category_type || mockMatch?.category_type,
                sku: liveProd.sku || mockMatch?.sku || "",
                name: liveProd.name || mockMatch?.name || "Vehicle",
                brand: liveProd.brand || mockMatch?.brand || "Toyota",
                model: liveProd.model || mockMatch?.model || "",
                year: liveProd.year || mockMatch?.year || 2026,
                base_price: Number(liveProd.base_price) || mockMatch?.base_price || 35000,
                as_shown_price: liveProd.as_shown_price || mockMatch?.as_shown_price,
                condition: liveProd.condition || mockMatch?.condition || "NEW",
                description: liveProd.description || mockMatch?.description || "",
                images: parsedImages,
                specs: parsedSpecs,
                is_active: liveProd.is_active ?? true,
                body_type: bodyType,
                mpg_range: liveProd.mpg_range || mockMatch?.mpg_range || parsedSpecs?.MPG || "24/30 MPG",
                seating: liveProd.seating || mockMatch?.seating || parsedSpecs?.Seating || 5,
                colors: mockMatch?.colors || [],
                top_label: liveProd.top_label || mockMatch?.top_label || parsedSpecs?.TopLabel || "Official Model",
              };
            });

            if (isMounted) {
              setProductsList(liveMerged);
              setIsLiveDbConnected(true);
              writeStorage("drivex_products_cache_v1", liveMerged);
            }
          }
        }
      } catch (err) {
        console.warn("Using offline catalog fallback for products:", err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadLiveProducts();
    return () => {
      isMounted = false;
    };
  }, []);

  // Modal States
  const [loanProduct, setLoanProduct] = useState<Product | null>(null);
  const [isLoanOpen, setIsLoanOpen] = useState(false);

  const [tradeInProduct, setTradeInProduct] = useState<Product | null>(null);
  const [isTradeInOpen, setIsTradeInOpen] = useState(false);

  const [detailProduct, setDetailProduct] = useState<Product | null>(null);

  // Available Brands list from live products
  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    productsList.forEach((p) => {
      if (p.brand) set.add(p.brand);
    });
    return Array.from(set);
  }, [productsList]);

  // Filtered & Sorted Products from live products
  const filteredProducts = useMemo(() => {
    let list = productsList.filter((prod) => {
      // 1. Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = prod.name.toLowerCase().includes(q);
        const matchesModel = prod.model.toLowerCase().includes(q);
        const matchesBrand = prod.brand.toLowerCase().includes(q);
        const matchesBody = (prod.body_type || "").toLowerCase().includes(q);
        if (!matchesName && !matchesModel && !matchesBrand && !matchesBody) {
          return false;
        }
      }

      // 2. Brand filter
      if (selectedBrand !== "all" && prod.brand.toLowerCase() !== selectedBrand.toLowerCase()) {
        return false;
      }

      // 3. Body Type / Category filter (ភេទនៃឡាន & ផលិតផល)
      if (selectedBodyType !== "all") {
        const body = (prod.body_type || "").toLowerCase();
        const catType = (prod.category_type || "").toLowerCase();
        const topLabel = (prod.top_label || "").toLowerCase();
        const name = prod.name.toLowerCase();

        if (selectedBodyType === "suv") {
          return body.includes("suv") || body.includes("crossover");
        }
        if (selectedBodyType === "sedan") {
          return body.includes("sedan") || body.includes("sport") || name.includes("camry") || name.includes("corolla") || name.includes("supra") || name.includes("crown");
        }
        if (selectedBodyType === "truck") {
          return body.includes("truck") || name.includes("tacoma") || name.includes("tundra");
        }
        if (selectedBodyType === "ev") {
          return (
            catType.includes("electric") ||
            topLabel.includes("hybrid") ||
            topLabel.includes("ev") ||
            name.includes("bz4x") ||
            name.includes("prius") ||
            name.includes("seal")
          );
        }
        if (selectedBodyType === "minivan") {
          return body.includes("van") || body.includes("minivan") || name.includes("sienna");
        }
        if (selectedBodyType === "ebike") {
          return (
            body.includes("bicycle") ||
            body.includes("bike") ||
            catType.includes("bicycle") ||
            name.includes("bike") ||
            name.includes("super73") ||
            name.includes("specialized") ||
            name.includes("vado")
          );
        }
        if (selectedBodyType === "parts") {
          return (
            body.includes("part") ||
            catType.includes("spare_part") ||
            name.includes("part") ||
            name.includes("brake") ||
            name.includes("brembo") ||
            name.includes("ceramic") ||
            name.includes("kit")
          );
        }
      }

      return true;
    });

    // Sorting
    if (sortBy === "price-asc") {
      list = [...list].sort((a, b) => a.base_price - b.base_price);
    } else if (sortBy === "price-desc") {
      list = [...list].sort((a, b) => b.base_price - a.base_price);
    } else if (sortBy === "year-desc") {
      list = [...list].sort((a, b) => b.year - a.year);
    }

    return list;
  }, [productsList, searchQuery, selectedBrand, selectedBodyType, sortBy]);

  // Selected Branch Object
  const currentBranch = useMemo(() => {
    return MOCK_BRANCHES.find((b) => b.id === selectedBranchId) || MOCK_BRANCHES[0];
  }, [selectedBranchId]);

  const handleOpenLoan = (prod: Product) => {
    setLoanProduct(prod);
    setIsLoanOpen(true);
  };

  const handleResetFilters = () => {
    setSelectedBodyType("all");
    setSelectedBrand("all");
    setSearchQuery("");
    setSortBy("featured");
  };

  return (
    <div className="min-h-screen bg-[#F9F9F9] dark:bg-[#000000] text-[#000000] dark:text-[#F9F9F9] font-sans transition-colors">
      {/* FULL-SCREEN DOCKED SIDEBAR + RIGHT INVENTORY COLUMN */}
      <main className="w-full px-4 pt-4 lg:p-0">
        <div className="flex flex-col lg:flex-row items-stretch">
          {/* Left Filter Sidebar: Full-Height Docked to Screen Edge (below sticky 80px Navbar) */}
          <aside className="w-full lg:w-auto shrink-0 lg:sticky lg:top-20 lg:h-[calc(100vh-5rem)] z-30 mb-4 lg:mb-0">
            <CategoryBrandCarousel
              selectedCategory={selectedBodyType}
              onSelectCategory={(id) => setSelectedBodyType(id)}
              selectedBrand={selectedBrand}
              onSelectBrand={(brand) => setSelectedBrand(brand)}
              products={productsList}
            />
          </aside>

          {/* Right Main Inventory Column */}
          <div className="flex-1 min-w-0 w-full flex flex-col">
            {/* 1. SEARCH & SORT TOOLBAR */}
            <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 lg:border-x-0 lg:border-t-0 shadow-2xs py-3.5 px-4 sm:px-6 lg:px-8 rounded-2xl lg:rounded-none mb-5 lg:mb-0">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                {/* Search Input */}
                <div className="relative w-full sm:max-w-md">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder={t("ស្វែងរកតាមឈ្មោះ ឬម៉ូឌែល...", "Search by model, brand or keyword...")}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Sort Filter & Reset */}
                <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
                  {/* Sort Filter */}
                  <div className="relative">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="appearance-none pl-3 pr-8 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
                    >
                      <option value="featured">{t("ការពេញនិយម", "Featured")}</option>
                      <option value="price-asc">{t("តម្លៃ៖ ទាបទៅខ្ពស់", "Price: Low to High")}</option>
                      <option value="price-desc">{t("តម្លៃ៖ ខ្ពស់ទៅទាប", "Price: High to Low")}</option>
                      <option value="year-desc">{t("ឆ្នាំផលិត៖ ថ្មីបំផុត", "Year: Newest")}</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>

                  {/* Reset button if filtered */}
                  {(selectedBodyType !== "all" || selectedBrand !== "all" || searchQuery) && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
                      title={t("សម្អាតតម្រងទាំងអស់", "Reset all filters")}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span className="hidden md:inline">{t("សម្អាត", "Reset")}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:px-8 lg:pt-6 pb-20">
              {/* Results Counter */}
              <div className="flex items-center justify-between mb-5">
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
                {t("រថយន្តក្នុងស្តុក៖", "Vehicles in Stock:")}{" "}
                <strong className="text-slate-900 dark:text-white font-mono text-sm">
                  {filteredProducts.length} {t("គ្រឿង", "units")}
                </strong>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>{t("ដឹកជូនទូទាំងប្រទេស", "Nationwide Delivery")}</span>
              </div>
            </div>

            {/* Empty State */}
            {filteredProducts.length === 0 && (
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center border border-slate-200 dark:border-slate-800 my-8">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-4 text-slate-400">
                  <Search className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">
                  {t("មិនមានរថយន្តត្រូវនឹងលក្ខខណ្ឌស្វែងរក", "No vehicles match your search")}
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  {t("សូមសាកល្បងប្តូរពាក្យគន្លឹះ ឬជ្រើសរើសប្រភេទផ្សេង", "Try changing your keyword or selecting another category")}
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-4 px-5 py-2.5 rounded-xl bg-[#E85002] text-[#F9F9F9] font-bold text-xs hover:bg-[#C10801] transition-colors cursor-pointer"
                >
                  {t("សម្អាតតម្រង", "Clear Filters")}
                </button>
              </div>
            )}

            {/* Vehicle Grid: Clean, Compact & Direct */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
          {filteredProducts.map((car) => {
            const monthlyEst = Math.round((car.base_price * 0.7 * 0.085) / 12);
            const isPartOrBike =
              car.category_type === "SPARE_PART" ||
              car.body_type === "Parts" ||
              car.category_type === "BICYCLE" ||
              car.body_type === "Bicycle";
            const inCartQty = cart.items
              .filter((it) => it.product_id === car.id)
              .reduce((sum, it) => sum + it.quantity, 0);
            const isJustAdded = justAddedId === car.id;
            const imgSrc = car.images?.[0] || "/angles/suv_34.jpg";
            const isStudioPhoto =
              imgSrc.includes("fmt=png-alpha") ||
              imgSrc.includes("bg=fff") ||
              imgSrc.includes("aemassets.toyota.com") ||
              imgSrc.includes("cosy.bmw") ||
              imgSrc.startsWith("/angles/");

            return (
              <div
                key={car.id}
                className={`bg-white dark:bg-slate-900 rounded-2xl border overflow-hidden transition-all duration-200 flex flex-col justify-between group ${
                  isJustAdded
                    ? "border-emerald-500 shadow-lg"
                    : "border-slate-200/80 dark:border-slate-800 hover:border-amber-400/80 hover:shadow-lg"
                }`}
              >
                {/* Edge-to-Edge Top Image Stage (No Cropping on Studio Renders) */}
                <Link
                  href={`/product/${car.id}`}
                  className={`relative h-48 flex items-center justify-center overflow-hidden cursor-pointer ${
                    isStudioPhoto
                      ? "bg-white dark:bg-slate-900 p-3"
                      : "bg-slate-100/70 dark:bg-slate-800/40"
                  }`}
                >
                  {inCartQty > 0 && (
                    <span className="absolute top-3 left-3 z-10 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center gap-1 shadow-xs">
                      <Check className="w-3 h-3 stroke-[2.5]" />
                      <span>ក្នុងកន្ត្រក ({inCartQty})</span>
                    </span>
                  )}

                  <span className="absolute top-3 right-3 z-10 px-2 py-0.5 rounded-md bg-slate-100/90 dark:bg-slate-800/90 text-slate-700 dark:text-slate-200 text-[10px] font-extrabold">
                    {car.year || 2026}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleSave({
                        id: car.id,
                        name: car.name,
                        brand: car.brand,
                        year: car.year || 2026,
                        base_price: car.base_price,
                        body_type: car.body_type,
                        imageUrl: imgSrc,
                      });
                    }}
                    aria-label="Save vehicle"
                    title={isSaved(car.id) ? "ដកចេញពីបញ្ជីចូលចិត្ត" : "រក្សាទុករថយន្តនេះ"}
                    className={`absolute bottom-2.5 right-2.5 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                      isSaved(car.id)
                        ? "bg-rose-500 text-white shadow-xs"
                        : "bg-white/90 dark:bg-slate-800/90 text-slate-400 hover:text-rose-500 opacity-0 group-hover:opacity-100 border border-slate-200/80 dark:border-slate-700"
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${isSaved(car.id) ? "fill-current" : ""}`} />
                  </button>

                  <img
                    src={imgSrc}
                    alt={car.name}
                    className={
                      isStudioPhoto
                        ? "max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                        : "w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    }
                    onError={(e: any) => {
                      e.target.src = "/angles/suv_34.jpg";
                    }}
                  />
                </Link>

                {/* Clean Card Body */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      {car.brand} • {car.body_type || "SUV"}
                    </div>
                    <Link
                      href={`/product/${car.id}`}
                      className="text-base font-black text-slate-900 dark:text-white hover:text-amber-500 transition-colors leading-snug line-clamp-1 mt-0.5 block"
                    >
                      {car.name}
                    </Link>
                  </div>

                  {/* Price & Monthly */}
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="text-xl font-black text-slate-900 dark:text-white font-mono">
                        ${car.base_price.toLocaleString()}
                      </div>
                      {!isPartOrBike && (
                        <button
                          type="button"
                          onClick={() => handleOpenLoan(car)}
                          className="text-xs font-bold text-slate-500 hover:text-amber-500 transition-colors cursor-pointer"
                        >
                          ~${monthlyEst}/{t("ខែ", "mo")}
                        </button>
                      )}
                    </div>

                    {/* Clean 2-Button Action Row */}
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        {isJustAdded && (
                          <div className="absolute -top-8 left-1/2 -translate-x-1/2 z-20 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black whitespace-nowrap pointer-events-none">
                            +1
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={(e) => handleAddToCart(e, car)}
                          title={t("ដាក់ចូលកន្ត្រក", "Add to Cart")}
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center transition-all cursor-pointer relative ${
                            isJustAdded
                              ? "bg-emerald-500 border-emerald-500 text-white"
                              : inCartQty > 0
                              ? "border-emerald-500/60 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400"
                              : "border-slate-200 dark:border-slate-700 hover:border-amber-400 text-slate-700 dark:text-slate-200"
                          }`}
                        >
                          {isJustAdded ? (
                            <Check className="w-4 h-4 stroke-[2.5]" />
                          ) : (
                            <ShoppingCart className="w-4 h-4" />
                          )}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleBookCar(car.id, car.name)}
                        className="flex-1 h-10 px-4 rounded-xl bg-[#E85002] hover:bg-[#C10801] text-[#F9F9F9] font-black text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                      >
                        <span>{isPartOrBike ? t("ទិញភ្លាមៗ", "Buy Now") : t("កក់ឡាននេះ", "Book Vehicle")}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
            </div>
            </div>
          </div>
        </div>
      </main>

      {/* Attractive Floating Toast Notification when item added to cart */}
      {toastProduct && (
        <div className="fixed bottom-6 right-4 sm:right-8 z-50 max-w-sm w-full bg-slate-950/95 dark:bg-slate-900/95 text-white p-3.5 sm:p-4 rounded-2xl border border-emerald-500/50 shadow-2xl shadow-emerald-500/20 backdrop-blur-md animate-in slide-in-from-bottom-5 duration-300 flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-slate-800 p-1 shrink-0 border border-slate-700 flex items-center justify-center overflow-hidden">
            <img
              src={toastProduct.images?.[0] || "/angles/suv_34.jpg"}
              alt={toastProduct.name}
              className="w-full h-full object-contain"
              onError={(e: any) => {
                e.target.src = "/angles/suv_34.jpg";
              }}
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-black">
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>បានដាក់ចូលកន្ត្រកជោគជ័យ!</span>
            </div>
            <button
              type="button"
              onClick={() => setDetailProduct(toastProduct)}
              className="text-xs font-bold text-white hover:text-amber-400 truncate mt-0.5 block text-left cursor-pointer"
            >
              {toastProduct.name} • មើលលម្អិត
            </button>
            <div className="text-[11px] font-mono text-slate-400">
              ${toastProduct.base_price.toLocaleString()} USD
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Link
              href="/checkout?mode=cart"
              className="px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-xs flex items-center gap-1 transition-all shadow-md shadow-emerald-500/25 cursor-pointer whitespace-nowrap"
            >
              <span>កន្ត្រក ({totalItemCount})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            <button
              type="button"
              onClick={() => setToastProduct(null)}
              className="w-7 h-7 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Loan Calculator Modal */}
      <LoanCalculatorModal
        isOpen={isLoanOpen}
        onClose={() => setIsLoanOpen(false)}
        initialProduct={loanProduct}
        branches={MOCK_BRANCHES}
      />

      {/* Trade-in Modal */}
      <TradeInModal
        isOpen={isTradeInOpen}
        onClose={() => setIsTradeInOpen(false)}
        targetProduct={tradeInProduct}
        products={MOCK_PRODUCTS}
        branches={MOCK_BRANCHES}
      />

      {/* Product Details Modal */}
      <ProductDetailModal
        isOpen={Boolean(detailProduct)}
        onClose={() => setDetailProduct(null)}
        product={detailProduct}
        onAddToCart={(prod) => {
          addItem(prod, { color: prod.colors?.[0]?.name || "Standard", trim: "Standard Edition" }, 1);
          setJustAddedId(prod.id);
          setToastProduct(prod);
        }}
        onBookNow={(prod) => handleBookCar(prod.id, prod.name)}
      />

    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
        </div>
      }
    >
      <ShopContent />
    </Suspense>
  );
}

