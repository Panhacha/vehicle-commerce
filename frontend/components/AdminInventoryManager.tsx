"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  Car,
  Search,
  Plus,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle,
  Clock,
  Flame,
  TrendingDown,
  Package,
  Grid,
  List,
  X,
  ArrowRightLeft,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { AdminProductMetric, BranchInventoryItem, CategoryRecord } from "./types";
import { MOCK_PRODUCTS } from "./mockData";
import { adminApi } from "./adminApi";
import { useLanguage } from "./LanguageContext";

type StockFilterType =
  | "ALL"
  | "IN_STOCK"
  | "LOW_STOCK"
  | "OUT_OF_STOCK"
  | "BEST_SELLER"
  | "NO_SALES"
  | "HIDDEN";

type SortOption = "BEST_SELLING" | "LOW_STOCK" | "HIGH_PRICE" | "LOW_PRICE" | "NEWEST";

interface AdminInventoryManagerProps {
  adminProducts: AdminProductMetric[];
  inventory: BranchInventoryItem[];
  categories: CategoryRecord[];
  selectedBranchId: string;
  token: string;
  currentRole: "SUPER_ADMIN" | "BRANCH_ADMIN" | "STAFF";
  onProductsChange: (next: AdminProductMetric[]) => void;
  onOpenAddUnit: () => void;
  onOpenAddPartsStock: () => void;
  onOpenTransfer: () => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

function resolveProductImages(raw: string[] | string | undefined, productId: string, sku: string, name: string): string[] {
  let list: string[] = [];
  if (Array.isArray(raw)) {
    list = raw.filter(Boolean);
  } else if (typeof raw === "string" && raw.trim().startsWith("[")) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed.filter(Boolean);
    } catch {}
  }
  if (list.length > 0) return list;

  const mock = MOCK_PRODUCTS.find(
    (m) =>
      m.id === productId ||
      (sku && m.sku?.toLowerCase() === sku.toLowerCase()) ||
      (name && m.name?.toLowerCase() === name.toLowerCase())
  );
  if (mock?.images && mock.images.length > 0) return mock.images;
  return ["/angles/suv_34.jpg"];
}

export const AdminInventoryManager: React.FC<AdminInventoryManagerProps> = ({
  adminProducts,
  inventory,
  categories,
  selectedBranchId,
  token,
  currentRole,
  onProductsChange,
  onOpenAddUnit,
  onOpenAddPartsStock,
  onOpenTransfer,
  onSuccess,
  onError,
}) => {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const [smartFilter, setSmartFilter] = useState<StockFilterType>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [brandFilter, setBrandFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<SortOption>("BEST_SELLING");
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [refreshing, setRefreshing] = useState(false);

  // Create / Edit Product Modal State
  const [upsertOpen, setUpsertOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProductMetric | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [formState, setFormState] = useState({
    category_id: categories[0]?.id || "",
    sku: "",
    name: "",
    brand: "",
    model: "",
    year: 2026,
    base_price: 35000,
    condition: "NEW",
    description: "",
    image_url: "",
    is_active: true,
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [smartFilter, categoryFilter, brandFilter, searchQuery, sortBy, pageSize, selectedBranchId]);

  const reloadAdminProducts = async () => {
    setRefreshing(true);
    try {
      const q = selectedBranchId && selectedBranchId !== "ALL" ? `?branch_id=${encodeURIComponent(selectedBranchId)}` : "";
      const res = await adminApi<{ data: AdminProductMetric[] }>(`/admin/products${q}`, token);
      if (Array.isArray(res?.data)) {
        onProductsChange(res.data);
      }
    } catch (err: any) {
      onError(err?.message || "Failed to refresh products.");
    } finally {
      setRefreshing(false);
    }
  };

  // Build branch stock lookup map so branch filter reflects accurately even before clicking Refresh
  const branchStockByProduct = useMemo(() => {
    const map = new Map<string, { total: number; avail: number; reserved: number }>();
    inventory
      .filter((i) => selectedBranchId === "ALL" || i.branch_id === selectedBranchId)
      .forEach((i) => {
        const cur = map.get(i.product_id) || { total: 0, avail: 0, reserved: 0 };
        const avail = i.available_qty ?? Math.max((i.quantity || 0) - (i.reserved_qty || 0), 0);
        cur.total += i.quantity || 0;
        cur.avail += avail;
        cur.reserved += i.reserved_qty || 0;
        map.set(i.product_id, cur);
      });
    return map;
  }, [inventory, selectedBranchId]);

  const enrichedProducts = useMemo(() => {
    return adminProducts.map((p) => {
      const branchSnap = branchStockByProduct.get(p.id);
      const totalStock = selectedBranchId === "ALL" ? p.total_stock : (branchSnap?.total ?? p.total_stock);
      const availStock = selectedBranchId === "ALL" ? p.available_stock : (branchSnap?.avail ?? p.available_stock);
      const reservedStock = selectedBranchId === "ALL" ? p.reserved_stock : (branchSnap?.reserved ?? p.reserved_stock);
      const imgs = resolveProductImages(p.images, p.id, p.sku, p.name);
      return {
        ...p,
        totalStock,
        availStock,
        reservedStock,
        imageUrl: imgs[0],
      };
    });
  }, [adminProducts, branchStockByProduct, selectedBranchId]);

  const counts = useMemo(() => {
    return {
      all: enrichedProducts.length,
      inStock: enrichedProducts.filter((p) => p.is_active && p.availStock > 2).length,
      lowStock: enrichedProducts.filter((p) => p.is_active && p.availStock > 0 && p.availStock <= 2).length,
      outOfStock: enrichedProducts.filter((p) => p.availStock === 0).length,
      bestSeller: enrichedProducts.filter((p) => p.total_sold >= 1).length,
      noSales: enrichedProducts.filter((p) => p.total_sold === 0).length,
      hidden: enrichedProducts.filter((p) => !p.is_active).length,
      totalUnits: enrichedProducts.reduce((s, p) => s + p.availStock, 0),
      totalReserved: enrichedProducts.reduce((s, p) => s + p.reservedStock, 0),
    };
  }, [enrichedProducts]);

  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    enrichedProducts.forEach((p) => {
      if (p.brand) set.add(p.brand);
    });
    return Array.from(set).sort();
  }, [enrichedProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = enrichedProducts.filter((p) => {
      const matchQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.model.toLowerCase().includes(q);

      const matchCat = categoryFilter === "ALL" || p.category_type === categoryFilter || p.category_id === categoryFilter;
      const matchBrand = brandFilter === "ALL" || p.brand === brandFilter;

      let matchSmart = true;
      if (smartFilter === "IN_STOCK") matchSmart = p.is_active && p.availStock > 2;
      else if (smartFilter === "LOW_STOCK") matchSmart = p.is_active && p.availStock > 0 && p.availStock <= 2;
      else if (smartFilter === "OUT_OF_STOCK") matchSmart = p.availStock === 0;
      else if (smartFilter === "BEST_SELLER") matchSmart = p.total_sold >= 1;
      else if (smartFilter === "NO_SALES") matchSmart = p.total_sold === 0;
      else if (smartFilter === "HIDDEN") matchSmart = !p.is_active;

      return matchQ && matchCat && matchBrand && matchSmart;
    });

    list.sort((a, b) => {
      if (sortBy === "BEST_SELLING") return b.total_sold - a.total_sold || b.availStock - a.availStock;
      if (sortBy === "LOW_STOCK") return a.availStock - b.availStock;
      if (sortBy === "HIGH_PRICE") return b.base_price - a.base_price;
      if (sortBy === "LOW_PRICE") return a.base_price - b.base_price;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    return list;
  }, [enrichedProducts, searchQuery, categoryFilter, brandFilter, smartFilter, sortBy]);

  const totalPages = pageSize === 0 ? 1 : Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(() => {
    if (pageSize === 0) return filteredProducts;
    const start = (safePage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, safePage, pageSize]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormState({
      category_id: categories[0]?.id || "",
      sku: `VH-${Math.floor(1000 + Math.random() * 9000)}`,
      name: "",
      brand: "Toyota",
      model: "",
      year: 2026,
      base_price: 35000,
      condition: "NEW",
      description: "",
      image_url: "",
      is_active: true,
    });
    setUpsertOpen(true);
  };

  const openEditModal = (p: (typeof enrichedProducts)[0]) => {
    setEditingProduct(p);
    setFormState({
      category_id: p.category_id || categories[0]?.id || "",
      sku: p.sku || "",
      name: p.name || "",
      brand: p.brand || "",
      model: p.model || "",
      year: p.year || 2026,
      base_price: Number(p.base_price) || 0,
      condition: p.condition || "NEW",
      description: p.description || "",
      image_url: p.imageUrl || "",
      is_active: p.is_active,
    });
    setUpsertOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.sku.trim() || !formState.category_id) {
      onError("សូមបំពេញឈ្មោះ, SKU និងប្រភេទ Product ជាមុនសិន!");
      return;
    }
    setSavingProduct(true);
    try {
      const payload = {
        category_id: formState.category_id,
        sku: formState.sku.trim(),
        name: formState.name.trim(),
        brand: formState.brand.trim() || "Toyota",
        model: formState.model.trim() || formState.name.trim(),
        year: Number(formState.year) || 2026,
        base_price: Number(formState.base_price) || 1000,
        condition: formState.condition,
        description: formState.description.trim(),
        images: formState.image_url.trim() ? [formState.image_url.trim()] : ["/angles/suv_34.jpg"],
        is_active: formState.is_active,
      };

      if (editingProduct) {
        await adminApi(`/admin/products/${editingProduct.id}`, token, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        onSuccess(`បានកែប្រែ Product "${payload.name}" រួចរាល់!`);
      } else {
        await adminApi("/admin/products", token, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        onSuccess(`បានបង្កើត Product ថ្មី "${payload.name}" រួចរាល់!`);
      }

      setUpsertOpen(false);
      await reloadAdminProducts();
    } catch (err: any) {
      onError(err?.message || "Failed to save product.");
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleVisibility = async (p: AdminProductMetric) => {
    const next = !p.is_active;
    try {
      await adminApi(`/admin/products/${p.id}/status`, token, {
        method: "PATCH",
        body: JSON.stringify({ is_active: next }),
      });
      onProductsChange(
        adminProducts.map((item) => (item.id === p.id ? { ...item, is_active: next } : item))
      );
      onSuccess(`Product "${p.name}" is now ${next ? "Visible on Storefront" : "Hidden"}.`);
    } catch (err: any) {
      onError(err?.message || "Failed to toggle visibility.");
    }
  };

  const handleDeleteProduct = async (p: AdminProductMetric) => {
    try {
      await adminApi(`/admin/products/${p.id}`, token, { method: "DELETE" });
      await reloadAdminProducts();
      onSuccess(`Product "${p.name}" deleted or archived.`);
    } catch (err: any) {
      onError(err?.message || "Failed to remove product.");
    }
  };

  const smartPills: Array<{ id: StockFilterType; label: string; count: number; color: string }> = [
    { id: "ALL", label: t("ទាំងអស់", "All"), count: counts.all, color: "slate" },
    { id: "LOW_STOCK", label: t("ជិតអស់ស្តុក", "Low Stock"), count: counts.lowStock, color: "amber" },
    { id: "OUT_OF_STOCK", label: t("អស់ស្តុក (0)", "Out of Stock (0)"), count: counts.outOfStock, color: "rose" },
    { id: "BEST_SELLER", label: t("លក់ដាច់ខ្លាំង", "Best Sellers"), count: counts.bestSeller, color: "emerald" },
    { id: "NO_SALES", label: t("លក់មិនដាច់សោះ", "No Sales"), count: counts.noSales, color: "indigo" },
    { id: "IN_STOCK", label: t("មានក្នុងស្តុកច្រើន", "In Stock"), count: counts.inStock, color: "emerald" },
    { id: "HIDDEN", label: t("កំពុងលាក់", "Hidden"), count: counts.hidden, color: "slate" },
  ];

  return (
    <div className="space-y-4">
      {/* KPI Summary Strip */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs">
        <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-100 gap-3 md:gap-0">
          <div className="py-1 md:py-0 md:px-4 first:pl-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Package className="w-3.5 h-3.5 text-blue-600" />
              <span>{t("ម៉ូដែលសរុប", "Total Product Models")}</span>
            </div>
            <div className="text-2xl font-black text-slate-900 mt-1">{counts.all}</div>
            <p className="text-xs text-slate-400">{counts.hidden} {t("កំពុងលាក់", "hidden from store")}</p>
          </div>

          <div className="py-1 md:py-0 md:px-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t("ស្តុកមានសរុប", "Available Units")}</span>
            </div>
            <div className="text-2xl font-black text-emerald-600 mt-1">{counts.totalUnits}</div>
            <p className="text-xs text-slate-400">{counts.totalReserved} {t("បានកក់ក្នុងការបញ្ជាទិញ", "reserved in orders")}</p>
          </div>

          <div className="py-1 md:py-0 md:px-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>{t("ជិតអស់ / អស់ស្តុក", "Low / Out of Stock")}</span>
            </div>
            <div className="text-2xl font-black text-rose-600 mt-1">
              {counts.lowStock + counts.outOfStock}
            </div>
            <p className="text-xs text-slate-400">
              {counts.lowStock} {t("ជិតអស់", "low")} • {counts.outOfStock} {t("អស់ស្តុក", "out of stock")}
            </p>
          </div>

          <div className="py-1 md:py-0 md:px-4 last:pr-0">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Flame className="w-3.5 h-3.5 text-orange-500" />
              <span>{t("លក់ដាច់ខ្លាំង", "Sales Performance")}</span>
            </div>
            <div className="text-2xl font-black text-slate-900 mt-1">{counts.bestSeller}</div>
            <p className="text-xs text-slate-400">{counts.noSales} {t("ម៉ូដែលមិនទាន់លក់ដាច់", "models with 0 sales")}</p>
          </div>
        </div>
      </div>

      {/* Control Toolbar + Smart Selector Pills */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-slate-900">
              {t("គ្រប់គ្រង Product និងស្តុក ១០០%", "100% Catalog & Stock Control")}
            </h3>
            <p className="text-xs text-slate-500">
              {t(
                `ជ្រើសរើសមើលតាមស្ថានភាពស្តុក ឬការលក់ (${pageSize === 0 ? "បង្ហាញទាំងអស់" : `បង្ហាញម្តង ${pageSize} គ្រឿង`}) ហើយអាចបង្កើត កែប្រែ ឬលាក់ Product បានភ្លាមៗ`,
                `Filter by stock or sales status (${pageSize === 0 ? "Showing all" : `${pageSize} per page`}) and create, edit, or hide products anytime.`
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {currentRole !== "STAFF" && (
              <button
                type="button"
                onClick={openCreateModal}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow-xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t("+ បង្កើត Product ថ្មី", "+ New Product")}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAddUnit}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              <Car className="w-3.5 h-3.5 text-amber-400" />
              <span>{t("+ បន្ថែម VIN", "+ Add VIN")}</span>
            </button>
            <button
              type="button"
              onClick={onOpenAddPartsStock}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t("+ បន្ថែមស្តុក", "+ Stock")}</span>
            </button>
            <button
              type="button"
              onClick={onOpenTransfer}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold cursor-pointer"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-blue-600" />
              <span>{t("ផ្ទេរស្តុក", "Transfer")}</span>
            </button>
            <button
              type="button"
              onClick={reloadAdminProducts}
              disabled={refreshing}
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
              title="Refresh Products"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Smart Selector Pills */}
        <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-100">
          {smartPills.map((pill) => {
            const active = smartFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setSmartFilter(pill.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                  active
                    ? "bg-slate-900 text-amber-400 border-slate-900 shadow-xs"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black ${
                    active ? "bg-amber-400 text-slate-950" : "bg-white text-slate-700 border border-slate-200"
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search, Category, Brand, Sort, PageSize & View Toggle */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 pt-1">
          <div className="lg:col-span-4 relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={t("ស្វែងរកឈ្មោះ, ម៉ាក, SKU...", "Search name, brand, SKU...")}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none cursor-pointer"
            >
              <option value="ALL">{t("គ្រប់ប្រភេទ", "All Types")}</option>
              <option value="ELECTRIC_VEHICLE">{t("⚡ រថយន្តអគ្គិសនី", "⚡ Electric Vehicles")}</option>
              <option value="GASOLINE_VEHICLE">{t("⛽ សាំង / ហាយប្រ៊ីដ", "⛽ Gasoline / Hybrid")}</option>
              <option value="BICYCLE">{t("🚲 កង់អគ្គិសនី", "🚲 E-Bikes")}</option>
              <option value="SPARE_PART">{t("🔧 គ្រឿងបន្លាស់", "🔧 Spare Parts")}</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none cursor-pointer"
            >
              <option value="ALL">{t("គ្រប់ម៉ាក", "All Brands")}</option>
              {availableBrands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none cursor-pointer"
            >
              <option value="BEST_SELLING">{t("🔥 លក់ដាច់ជាងគេ", "🔥 Best Selling")}</option>
              <option value="LOW_STOCK">{t("⚠️ ស្តុកតិចជាងគេ", "⚠️ Lowest Stock")}</option>
              <option value="HIGH_PRICE">{t("💰 តម្លៃខ្ពស់ → ទាប", "💰 Price High → Low")}</option>
              <option value="LOW_PRICE">{t("💲 តម្លៃទាប → ខ្ពស់", "💲 Price Low → High")}</option>
              <option value="NEWEST">{t("🆕 បង្កើតថ្មីបំផុត", "🆕 Newest")}</option>
            </select>
          </div>

          <div className="lg:col-span-2 flex items-center justify-between gap-2">
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="flex-1 px-2 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none cursor-pointer"
            >
              <option value={10}>{t("10 / ទំព័រ", "10 / page")}</option>
              <option value={20}>{t("20 / ទំព័រ", "20 / page")}</option>
              <option value={50}>{t("50 / ទំព័រ", "50 / page")}</option>
              <option value={0}>{t("ទាំងអស់ (All)", "Show All")}</option>
            </select>

            <div className="flex items-center bg-slate-100 rounded-xl p-0.5 border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                title="ទម្រង់ជួរដេក (Row / Table View)"
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewMode === "list" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-400"
                }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                title="ទម្រង់កាត (Grid View)"
                className={`p-1.5 rounded-lg cursor-pointer ${
                  viewMode === "grid" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-400"
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Product Cards / Table */}
      {paginatedProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
          <Package className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">
            មិនមាន Product ត្រូវនឹងលក្ខខណ្ឌជ្រើសរើសនេះទេ
          </p>
          <button
            type="button"
            onClick={() => {
              setSmartFilter("ALL");
              setCategoryFilter("ALL");
              setBrandFilter("ALL");
              setSearchQuery("");
            }}
            className="mt-2 px-4 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
          >
            បង្ហាញទាំងអស់វិញ
          </button>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {paginatedProducts.map((p) => {
            const avail = p.availStock;
            return (
              <div
                key={p.id}
                className={`bg-white rounded-2xl border p-4 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between ${
                  !p.is_active ? "border-slate-300 opacity-75" : "border-slate-200/80"
                }`}
              >
                <div className="space-y-2.5">
                  {/* Status + Price */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        !p.is_active
                          ? "bg-slate-100 text-slate-600 border-slate-200"
                          : avail === 0
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : avail <= 2
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200"
                      }`}
                    >
                      {!p.is_active
                        ? "Hidden"
                        : avail === 0
                          ? "Out of Stock"
                          : avail <= 2
                            ? "Low Stock"
                            : "In Stock"}
                    </span>

                    <span className="text-sm font-mono font-black text-slate-900">
                      ${Number(p.base_price || 0).toLocaleString()}
                    </span>
                  </div>

                  {/* Title & Brand */}
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {p.brand} • {p.year} • {p.sku}
                    </div>
                    <h4 className="text-sm font-black text-slate-900 truncate mt-0.5" title={p.name}>
                      {p.name}
                    </h4>
                  </div>

                  {/* Clean Studio Image */}
                  <div className="h-32 rounded-xl bg-white border border-slate-100 flex items-center justify-center p-2 overflow-hidden">
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      loading="lazy"
                      className="max-h-full max-w-full object-contain"
                      onError={(e: any) => {
                        e.target.src = "/angles/suv_34.jpg";
                      }}
                    />
                  </div>

                  {/* Stock & Sales Row */}
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                    <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                      <div className="text-slate-400 font-semibold">{t("ស្តុកនៅសល់", "Available Stock")}</div>
                      <div className="font-mono font-black text-slate-900">
                        {avail} <span className="text-slate-400 font-normal">/ Rsv {p.reservedStock}</span>
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-slate-50 border border-slate-100">
                      <div className="text-slate-400 font-semibold">{t("លក់បាន", "Sold")}</div>
                      <div
                        className={`font-mono font-black ${
                          p.total_sold > 0 ? "text-emerald-600" : "text-slate-400"
                        }`}
                      >
                        {p.total_sold} {t("គ្រឿង", "units")}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 100% Control Actions */}
                {currentRole !== "STAFF" && (
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(p)}
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>{t("កែប្រែ", "Edit")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleVisibility(p)}
                      title={p.is_active ? t("លាក់ពី Storefront", "Hide from storefront") : t("បង្ហាញលើ Storefront", "Show on storefront")}
                      className={`py-1.5 px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 border cursor-pointer ${
                        p.is_active
                          ? "border-slate-200 text-slate-600 hover:bg-slate-50"
                          : "border-emerald-200 bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {p.is_active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{p.is_active ? t("លាក់", "Hide") : t("បង្ហាញ", "Show")}</span>
                    </button>

                    {currentRole === "SUPER_ADMIN" && (
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p)}
                        title="លុប ឬបិទ"
                        className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
                <tr>
                  <th className="py-3.5 px-4">{t("ផលិតផល (ឈ្មោះ & រូបភាព)", "Product (Name & Photo)")}</th>
                  <th className="py-3.5 px-3">{t("ម៉ាក / SKU", "Brand / SKU")}</th>
                  <th className="py-3.5 px-3 text-right">{t("តម្លៃ", "Price")}</th>
                  <th className="py-3.5 px-3 text-center">{t("ស្តុកនៅសល់ / កក់", "Available / Rsv")}</th>
                  <th className="py-3.5 px-3 text-center">{t("លក់បាន & ចំណូល", "Sold & Revenue")}</th>
                  <th className="py-3.5 px-3 text-center">{t("ស្ថានភាព", "Status")}</th>
                  {currentRole !== "STAFF" && <th className="py-3.5 px-4 text-right">{t("គ្រប់គ្រង", "Actions")}</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-800">
                {paginatedProducts.map((p) => (
                  <tr key={p.id} className={`hover:bg-slate-50/80 transition-colors ${!p.is_active ? "opacity-65 bg-slate-50/40" : ""}`}>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-20 h-12 rounded-lg bg-white border border-slate-200/70 flex items-center justify-center p-1 shrink-0 overflow-hidden">
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            loading="lazy"
                            className="max-h-full max-w-full object-contain"
                            onError={(e: any) => {
                              e.target.src = "/angles/suv_34.jpg";
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="font-black text-sm text-slate-900 truncate max-w-[240px]" title={p.name}>
                            {p.name}
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                            {p.category_name} • {p.condition}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-[11px] text-slate-500">
                      <div className="font-sans font-bold text-slate-800">{p.brand} • {p.year}</div>
                      <div className="text-slate-400">{p.sku}</div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-black text-sm text-slate-900">
                      ${Number(p.base_price || 0).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <div className="font-mono font-black text-sm text-slate-900">{p.availStock}</div>
                      <div className="text-[10px] text-slate-400 font-mono">Rsv: {p.reservedStock}</div>
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <div className={`font-mono font-black text-sm ${p.total_sold > 0 ? "text-emerald-600" : "text-slate-400"}`}>
                        {p.total_sold} {t("គ្រឿង", "units")}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">
                        ${Number(p.total_revenue || 0).toLocaleString()}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-center">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                          !p.is_active
                            ? "bg-slate-100 text-slate-600 border-slate-200"
                            : p.availStock === 0
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : p.availStock <= 2
                                ? "bg-amber-50 text-amber-700 border-amber-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}
                      >
                        {!p.is_active
                          ? t("កំពុងលាក់", "Hidden")
                          : p.availStock === 0
                            ? t("អស់ស្តុក", "Out of Stock")
                            : p.availStock <= 2
                              ? t("ជិតអស់ស្តុក", "Low Stock")
                              : t("មានក្នុងស្តុក", "In Stock")}
                      </span>
                    </td>
                    {currentRole !== "STAFF" && (
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>{t("កែប្រែ", "Edit")}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleVisibility(p)}
                            title={p.is_active ? t("លាក់ពី Storefront", "Hide from storefront") : t("បង្ហាញលើ Storefront", "Show on storefront")}
                            className={`px-2.5 py-1.5 rounded-lg font-bold text-xs inline-flex items-center gap-1 border cursor-pointer ${
                              p.is_active
                                ? "border-slate-200 text-slate-600 hover:bg-slate-100"
                                : "border-emerald-200 bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {p.is_active ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            <span>{p.is_active ? t("លាក់", "Hide") : t("បង្ហាញ", "Show")}</span>
                          </button>
                          {currentRole === "SUPER_ADMIN" && (
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p)}
                              title={t("លុប ឬបិទ", "Delete or archive")}
                              className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Bar */}
      {filteredProducts.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-3">
            <span className="text-slate-500 font-semibold">
              {pageSize === 0 ? (
                <>
                  {t("កំពុងបង្ហាញទាំងអស់", "Showing all")}{" "}
                  <strong className="text-slate-900">{filteredProducts.length}</strong>{" "}
                  {t("ផលិតផល", "Products")}
                </>
              ) : (
                <>
                  {t("បង្ហាញ", "Showing")} {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredProducts.length)}{" "}
                  {t("នៃ", "of")} <strong className="text-slate-900">{filteredProducts.length}</strong>{" "}
                  {t("ផលិតផល", "Products")}
                </>
              )}
            </span>

            <button
              type="button"
              onClick={() => setPageSize(pageSize === 0 ? 10 : 0)}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold cursor-pointer transition-colors"
            >
              {pageSize === 0 ? t("បង្រួម (10/ទំព័រ)", "Compact (10/page)") : t("បង្ហាញទាំងអស់", "Show All")}
            </button>
          </div>

          {pageSize !== 0 && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-bold disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{t("មុន", "Prev")}</span>
              </button>
              <span className="px-3 font-mono font-bold text-slate-700">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-bold disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
              >
                <span>{t("បន្ទាប់", "Next")}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* CREATE / EDIT PRODUCT MODAL */}
      {upsertOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setUpsertOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-black text-slate-900">
                {editingProduct ? `${t("កែប្រែ Product", "Edit Product")} — ${editingProduct.name}` : t("បង្កើត Product ថ្មី", "Create New Product")}
              </h3>
              <button
                type="button"
                onClick={() => setUpsertOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-5 sm:p-6 space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t("ឈ្មោះផលិតផល *", "Product Name *")}</label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                    placeholder={t("ឧ. Toyota Camry 2026", "e.g. Toyota Camry 2026")}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 font-semibold focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">SKU *</label>
                  <input
                    type="text"
                    required
                    value={formState.sku}
                    onChange={(e) => setFormState((s) => ({ ...s, sku: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-slate-900 font-bold focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t("ប្រភេទ *", "Category *")}</label>
                  <select
                    required
                    value={formState.category_id}
                    onChange={(e) => setFormState((s) => ({ ...s, category_id: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 font-bold"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.type})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t("តម្លៃ ($ USD) *", "Price ($ USD) *")}</label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={formState.base_price}
                    onChange={(e) => setFormState((s) => ({ ...s, base_price: Number(e.target.value) }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-slate-900 font-black"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t("ម៉ាក *", "Brand *")}</label>
                  <input
                    type="text"
                    required
                    value={formState.brand}
                    onChange={(e) => setFormState((s) => ({ ...s, brand: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t("ម៉ូដែល *", "Model *")}</label>
                  <input
                    type="text"
                    required
                    value={formState.model}
                    onChange={(e) => setFormState((s) => ({ ...s, model: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 font-semibold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t("ឆ្នាំផលិត", "Year")}</label>
                  <input
                    type="number"
                    min="1990"
                    max="2035"
                    value={formState.year}
                    onChange={(e) => setFormState((s) => ({ ...s, year: Number(e.target.value) }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-slate-900 font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{t("ស្ថានភាព", "Condition")}</label>
                  <select
                    value={formState.condition}
                    onChange={(e) => setFormState((s) => ({ ...s, condition: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 font-bold"
                  >
                    <option value="NEW">NEW</option>
                    <option value="CERTIFIED">CERTIFIED</option>
                    <option value="USED">USED</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">{t("តំណភ្ជាប់រូបភាព", "Image URL")}</label>
                  <input
                    type="text"
                    value={formState.image_url}
                    onChange={(e) => setFormState((s) => ({ ...s, image_url: e.target.value }))}
                    placeholder={t("https://... ឬ /angles/suv_34.jpg", "https://... or /angles/suv_34.jpg")}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs text-slate-900"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">{t("ការពិពណ៌នា", "Description")}</label>
                  <textarea
                    rows={3}
                    value={formState.description}
                    onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={formState.is_active}
                  onChange={(e) => setFormState((s) => ({ ...s, is_active: e.target.checked }))}
                  className="rounded text-blue-600"
                />
                <span>{t("បង្ហាញលើគេហទំព័រអតិថិជន", "Active on Storefront")}</span>
              </label>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setUpsertOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  {t("បោះបង់", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {savingProduct && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingProduct ? t("រក្សាទុកការកែប្រែ", "Save Changes") : t("បង្កើត Product", "Create Product")}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

