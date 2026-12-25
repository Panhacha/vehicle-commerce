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
  Upload,
  Sparkles,
} from "lucide-react";
import { AdminProductMetric, BranchInventoryItem, CategoryRecord } from "./types";
import { MOCK_PRODUCTS } from "./mockData";
import { adminApi } from "./adminApi";
import { useLanguage } from "./LanguageContext";
import { removeImageBackground } from "@/lib/removeBg";
import {
  POPULAR_MAKES,
  NhtsaModel,
  fetchModelsForMakeYear,
  buildVehicleSku,
} from "@/lib/nhtsa";
import { NhtsaModelPicker } from "./NhtsaModelPicker";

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
    } catch { }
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
  const [formStockQty, setFormStockQty] = useState<number>(1);
  const [formBranchId, setFormBranchId] = useState<string>("");

  const availableBranches = useMemo(() => {
    const map = new Map<string, string>();
    inventory.forEach((it) => {
      if (it.branch_id && !map.has(it.branch_id)) {
        map.set(it.branch_id, it.branch_name || it.branch_id);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [inventory]);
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
    // Full Vehicle Specs Control
    top_label: "",
    body_type: "",
    powertrain: "",
    mpg_range: "",
    seating: "",
    transmission: "",
    drivetrain: "",
    horsepower: "",
    warranty: "",
  });

  // Dynamic Color Variants & Custom Specs
  const [formColors, setFormColors] = useState<
    Array<{ id: string; name: string; hex: string; imageUrl: string }>
  >([]);
  const [formCustomSpecs, setFormCustomSpecs] = useState<
    Array<{ id: string; label: string; value: string }>
  >([]);
  const [uploadingColorId, setUploadingColorId] = useState<string | null>(null);

  const parseRawSpecs = (raw: unknown): Record<string, any> => {
    if (!raw) return {};
    if (typeof raw === "object" && !Array.isArray(raw)) return { ...(raw as Record<string, any>) };
    if (typeof raw === "string") {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
      } catch {}
    }
    return {};
  };

  const handleColorImageFile = async (colorId: string, file: File | undefined) => {
    if (!file) return;
    setUploadingColorId(colorId);
    try {
      let dataUrl: string;
      if (autoRemoveBg) {
        dataUrl = await removeImageBackground(file, () => {});
      } else {
        dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Failed to read image"));
          reader.readAsDataURL(file);
        });
      }
      setFormColors((prev) =>
        prev.map((c) => (c.id === colorId ? { ...c, imageUrl: dataUrl } : c))
      );
    } catch {
      onError(t("មិនអាចបញ្ចូលរូបភាពពណ៌នេះបានទេ", "Failed to load color image."));
    } finally {
      setUploadingColorId(null);
    }
  };

  // AI Background Removal state
  const [autoRemoveBg, setAutoRemoveBg] = useState(true);
  const [removingBg, setRemovingBg] = useState(false);
  const [bgProgress, setBgProgress] = useState(0);
  const [bgStage, setBgStage] = useState("");

  // Multi-select & Bulk Actions state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkLabel, setBulkLabel] = useState("");
  const [bulkDone, setBulkDone] = useState(0);
  const [bulkTotal, setBulkTotal] = useState(0);

  // Free NHTSA vPIC Vehicle API auto-fill state
  const [nhtsaMake, setNhtsaMake] = useState("Toyota");
  const [nhtsaYear, setNhtsaYear] = useState(2026);
  const [nhtsaModels, setNhtsaModels] = useState<NhtsaModel[]>([]);
  const [nhtsaLoading, setNhtsaLoading] = useState(false);

  const handleFetchNhtsaModels = async () => {
    setNhtsaLoading(true);
    try {
      const models = await fetchModelsForMakeYear(nhtsaMake, nhtsaYear);
      setNhtsaModels(models);
      if (models.length === 0) {
        onError(
          t(
            `រកមិនឃើញម៉ូដែលសម្រាប់ ${nhtsaMake} ${nhtsaYear} ទេ (សាកឆ្នាំផ្សេង)`,
            `No models found for ${nhtsaMake} ${nhtsaYear}. Try another year.`
          )
        );
      } else {
        onSuccess(
          t(
            `ទាញបាន ${models.length} ម៉ូដែលពី NHTSA API (${nhtsaMake} ${nhtsaYear})!`,
            `Loaded ${models.length} official models from NHTSA API (${nhtsaMake} ${nhtsaYear})!`
          )
        );
      }
    } catch (err: any) {
      onError(err?.message || "Failed to fetch models from NHTSA API.");
    } finally {
      setNhtsaLoading(false);
    }
  };

  const applyNhtsaModel = (modelName: string, previewImageUrl?: string | null) => {
    if (!modelName) return;
    const mLower = modelName.toLowerCase();
    const bLower = nhtsaMake.toLowerCase();
    const matchedMock = MOCK_PRODUCTS.find(
      (mp) =>
        mp.brand.toLowerCase() === bLower &&
        (mp.model.toLowerCase() === mLower ||
          mp.name.toLowerCase().includes(mLower))
    );
    setFormState((s) => ({
      ...s,
      brand: nhtsaMake,
      model: modelName,
      year: nhtsaYear,
      name: `${nhtsaMake} ${modelName}`,
      sku: buildVehicleSku(nhtsaMake, modelName, nhtsaYear),
      image_url: matchedMock?.images?.[0] || previewImageUrl || s.image_url,
      base_price: matchedMock?.base_price || s.base_price,
      description: matchedMock?.description || s.description,
    }));
  };

  const runRemoveBg = async (source: File | string) => {
    setRemovingBg(true);
    setBgProgress(5);
    setBgStage(t("កំពុងរៀបចំ AI...", "Preparing AI..."));
    try {
      const pngDataUrl = await removeImageBackground(source, (pct, stage) => {
        setBgProgress(pct);
        setBgStage(stage);
      });
      setFormState((s) => ({ ...s, image_url: pngDataUrl }));
      onSuccess(
        t(
          "បានលុប background ដោយស្វ័យប្រវត្តិរួចរាល់! រូបភាពរថយន្តស្អាតដូច Showroom។",
          "Background removed automatically! Your vehicle image is now a clean transparent PNG."
        )
      );
    } catch (err: any) {
      onError(
        err?.message ||
        t(
          "មិនអាចលុប background បានទេ (សូមសាក upload រូបពីកុំព្យូទ័រ)។",
          "Could not remove background. If using a URL, try uploading the image file directly."
        )
      );
    } finally {
      setRemovingBg(false);
      setBgProgress(0);
      setBgStage("");
    }
  };

  const handleVehicleImageFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onError(t("សូមជ្រើសរើសឯកសាររូបភាព (JPG, PNG, WebP)។", "Please select an image file (JPG, PNG, WebP)."));
      return;
    }

    if (autoRemoveBg) {
      void runRemoveBg(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setFormState((s) => ({ ...s, image_url: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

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
    setFormStockQty(1);
    setFormBranchId(
      selectedBranchId && selectedBranchId !== "ALL"
        ? selectedBranchId
        : availableBranches[0]?.id || ""
    );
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
      top_label: "Official Model",
      body_type: "SUV",
      powertrain: "",
      mpg_range: "",
      seating: "5",
      transmission: "",
      drivetrain: "",
      horsepower: "",
      warranty: "",
    });
    setFormColors([]);
    setFormCustomSpecs([]);
    setUpsertOpen(true);
  };

  const openEditModal = (p: (typeof enrichedProducts)[0]) => {
    setEditingProduct(p);
    setFormStockQty(0);
    setFormBranchId(
      selectedBranchId && selectedBranchId !== "ALL"
        ? selectedBranchId
        : availableBranches[0]?.id || ""
    );
    const specs = parseRawSpecs(p.specs);
    const rawColors = Array.isArray(specs.colors) ? specs.colors : [];
    const hydratedColors = rawColors
      .filter((c: any) => c && (c.name || c.imageUrl))
      .map((c: any, idx: number) => ({
        id: String(c.id || `col-${Date.now()}-${idx}`),
        name: String(c.name || `Color ${idx + 1}`),
        hex: String(c.hex || "#111827"),
        imageUrl: String(c.imageUrl || ""),
      }));

    const knownKeys = new Set([
      "colors",
      "top_label",
      "toplabel",
      "body_type",
      "bodytype",
      "powertrain",
      "mpg",
      "mpg_range",
      "seating",
      "seats",
      "transmission",
      "drivetrain",
      "horsepower",
      "warranty",
    ]);
    const hydratedExtras = Object.entries(specs)
      .filter(
        ([k, v]) =>
          !knownKeys.has(k.toLowerCase()) &&
          v !== undefined &&
          v !== null &&
          typeof v !== "object" &&
          String(v).trim() !== ""
      )
      .map(([k, v], idx) => ({
        id: `spec-${Date.now()}-${idx}`,
        label: k,
        value: String(v),
      }));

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
      top_label: String(specs.top_label || specs.topLabel || ""),
      body_type: String(specs.body_type || specs.bodyType || ""),
      powertrain: String(specs.Powertrain || specs.powertrain || ""),
      mpg_range: String(specs.MPG || specs.mpg || specs.mpg_range || ""),
      seating: String(specs.Seating || specs.seating || specs.seats || ""),
      transmission: String(specs.Transmission || specs.transmission || ""),
      drivetrain: String(specs.Drivetrain || specs.drivetrain || ""),
      horsepower: String(specs.Horsepower || specs.horsepower || ""),
      warranty: String(specs.Warranty || specs.warranty || ""),
    });
    setFormColors(hydratedColors);
    setFormCustomSpecs(hydratedExtras);
    setUpsertOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.name.trim() || !formState.sku.trim() || !formState.category_id) {
      onError("សូមបំពេញឈ្មោះ, SKU និងប្រភេទ Product ជាមុនសិន!");
      return;
    }
    const parsedPrice = Number(formState.base_price);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      onError(t("សូមបញ្ចូលតម្លៃធំជាង 0 (ឧ. 0.01, 0.1, 1, 35000)", "Please enter a price greater than 0 (e.g. 0.01, 0.1, 1, 35000)."));
      return;
    }
    setSavingProduct(true);
    try {
      const cleanedColors = formColors
        .map((c, idx) => ({
          id: c.id || `col-${idx + 1}`,
          name: c.name.trim() || `Color ${idx + 1}`,
          hex: c.hex || "#111827",
          imageUrl: c.imageUrl.trim(),
        }))
        .filter((c) => Boolean(c.imageUrl) || Boolean(c.name));

      const specsPayload: Record<string, any> = {};
      if (formState.top_label.trim()) specsPayload.top_label = formState.top_label.trim();
      if (formState.body_type.trim()) specsPayload.body_type = formState.body_type.trim();
      if (formState.powertrain.trim()) specsPayload.Powertrain = formState.powertrain.trim();
      if (formState.mpg_range.trim()) specsPayload.MPG = formState.mpg_range.trim();
      if (formState.seating.trim()) specsPayload.Seating = formState.seating.trim();
      if (formState.transmission.trim()) specsPayload.Transmission = formState.transmission.trim();
      if (formState.drivetrain.trim()) specsPayload.Drivetrain = formState.drivetrain.trim();
      if (formState.horsepower.trim()) specsPayload.Horsepower = formState.horsepower.trim();
      if (formState.warranty.trim()) specsPayload.Warranty = formState.warranty.trim();
      for (const extra of formCustomSpecs) {
        const k = extra.label.trim();
        const v = extra.value.trim();
        if (k && v) specsPayload[k] = v;
      }
      if (cleanedColors.length > 0) {
        specsPayload.colors = cleanedColors;
      }

      const imageList: string[] = [];
      if (formState.image_url.trim()) imageList.push(formState.image_url.trim());
      for (const c of cleanedColors) {
        if (c.imageUrl && !imageList.includes(c.imageUrl)) {
          imageList.push(c.imageUrl);
        }
      }
      if (imageList.length === 0) imageList.push("/angles/suv_34.jpg");

      const payload = {
        category_id: formState.category_id,
        sku: formState.sku.trim(),
        name: formState.name.trim(),
        brand: formState.brand.trim() || "Toyota",
        model: formState.model.trim() || formState.name.trim(),
        year: Number(formState.year) || 2026,
        base_price: parsedPrice,
        condition: formState.condition,
        description: formState.description.trim(),
        images: imageList,
        specs: specsPayload,
        is_active: formState.is_active,
      };

      const addStockForProduct = async (
        productId: string,
        qtyRaw: number,
        branchId: string
      ) => {
        const qty = Math.min(50, Math.max(0, Math.floor(qtyRaw)));
        if (!productId || qty <= 0 || !branchId) return 0;

        const cat = categories.find((c) => c.id === payload.category_id);
        const catType = (cat?.type || "").toUpperCase();
        const isQuantityBased = catType === "SPARE_PART" || catType === "BICYCLE";

        if (isQuantityBased) {
          await adminApi("/admin/inventory/stock", token, {
            method: "POST",
            body: JSON.stringify({
              branch_id: branchId,
              product_id: productId,
              quantity: qty,
              min_threshold: 1,
            }),
          });
          return qty;
        }

        // Cars / EVs / SUVs use VIN-tracked vehicle units
        const cleanSku = payload.sku.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 8) || "VH";
        const stamp = String(Date.now()).slice(-5);
        for (let i = 0; i < qty; i++) {
          await adminApi("/admin/inventory/vehicles", token, {
            method: "POST",
            body: JSON.stringify({
              branch_id: branchId,
              product_id: productId,
              vin: `${cleanSku}${stamp}${String(i + 1).padStart(2, "0")}`,
              color: "Standard",
              mileage_km: 0,
              cost_price: Number(Math.max(0, payload.base_price * 0.85).toFixed(2)),
              selling_price: Number(Math.max(0.01, payload.base_price).toFixed(2)),
            }),
          });
        }
        return qty;
      };

      if (editingProduct) {
        await adminApi(`/admin/products/${editingProduct.id}`, token, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        if (formStockQty > 0 && formBranchId) {
          const added = await addStockForProduct(editingProduct.id, formStockQty, formBranchId);
          onSuccess(
            t(
              `បានកែប្រែ "${payload.name}" និងបន្ថែមស្តុក +${added} គ្រឿង!`,
              `Updated "${payload.name}" and added +${added} stock!`
            )
          );
        } else {
          onSuccess(`បានកែប្រែ Product "${payload.name}" រួចរាល់!`);
        }
      } else {
        const created = await adminApi<{ data?: { id?: string } }>("/admin/products", token, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        const newId = created?.data?.id;
        if (newId && formStockQty > 0 && formBranchId) {
          const added = await addStockForProduct(newId, formStockQty, formBranchId);
          onSuccess(
            t(
              `បានបង្កើត "${payload.name}" ជាមួយស្តុក ${added} គ្រឿង!`,
              `Created "${payload.name}" with ${added} units in stock!`
            )
          );
        } else {
          onSuccess(`បានបង្កើត Product ថ្មី "${payload.name}" រួចរាល់!`);
        }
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
      const res = await adminApi<{ status?: string; archived?: boolean; message?: string }>(
        `/admin/products/${p.id}`,
        token,
        { method: "DELETE" }
      );
      await reloadAdminProducts();
      if (res?.archived) {
        onSuccess(
          t(
            `"${p.name}" មានទិន្នន័យស្តុក ឬការកុម្ម៉ង់ — ប្រព័ន្ធបានលាក់វាពីគេហទំព័រអតិថិជន (Hidden) ដោយសុវត្ថិភាព!`,
            `"${p.name}" has existing stock or orders, so it was safely hidden (archived) from the storefront.`
          )
        );
      } else {
        onSuccess(
          t(
            `បានលុប "${p.name}" ចេញពីប្រព័ន្ធដោយជោគជ័យ!`,
            `"${p.name}" was permanently deleted.`
          )
        );
      }
    } catch (err: any) {
      onError(err?.message || "Failed to remove product.");
    }
  };

  // Multi-select helpers
  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allPageSelected =
    paginatedProducts.length > 0 && paginatedProducts.every((p) => selectedIds.has(p.id));

  const toggleSelectPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        paginatedProducts.forEach((p) => next.delete(p.id));
      } else {
        paginatedProducts.forEach((p) => next.add(p.id));
      }
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelectedIds(new Set(filteredProducts.map((p) => p.id)));
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
  };

  const selectedProducts = useMemo(
    () => enrichedProducts.filter((p) => selectedIds.has(p.id)),
    [enrichedProducts, selectedIds]
  );

  const handleBulkVisibility = async (isActive: boolean) => {
    if (selectedProducts.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    setBulkDone(0);
    setBulkTotal(selectedProducts.length);
    setBulkLabel(isActive ? t("កំពុងបង្ហាញ...", "Showing...") : t("កំពុងលាក់...", "Hiding..."));
    let ok = 0;
    let fail = 0;
    for (const p of selectedProducts) {
      try {
        await adminApi(`/admin/products/${p.id}/status`, token, {
          method: "PATCH",
          body: JSON.stringify({ is_active: isActive }),
        });
        ok++;
      } catch {
        fail++;
      }
      setBulkDone((n) => n + 1);
    }
    await reloadAdminProducts();
    setBulkBusy(false);
    setBulkLabel("");
    clearSelection();
    if (fail > 0) {
      onError(t(`ជោគជ័យ ${ok}, បរាជ័យ ${fail}`, `Updated ${ok} items, ${fail} failed.`));
    } else {
      onSuccess(
        isActive
          ? t(`បានបង្ហាញឡាន ${ok} គ្រឿងលើគេហទំព័រ!`, `Shown ${ok} vehicles on storefront!`)
          : t(`បានលាក់ឡាន ${ok} គ្រឿងពីគេហទំព័រ!`, `Hidden ${ok} vehicles from storefront!`)
      );
    }
  };

  const handleBulkDelete = async () => {
    if (selectedProducts.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    setBulkDone(0);
    setBulkTotal(selectedProducts.length);
    setBulkLabel(t("កំពុងលុប / លាក់...", "Deleting / Archiving..."));
    let deleted = 0;
    let archived = 0;
    let failed = 0;
    for (const p of selectedProducts) {
      try {
        const res = await adminApi<{ archived?: boolean }>(`/admin/products/${p.id}`, token, {
          method: "DELETE",
        });
        if (res?.archived) archived++;
        else deleted++;
      } catch {
        failed++;
      }
      setBulkDone((n) => n + 1);
    }
    await reloadAdminProducts();
    setBulkBusy(false);
    setBulkLabel("");
    clearSelection();
    const msg = t(
      `លុបដាច់ ${deleted} • លាក់ទុក (Hidden) ${archived}${failed > 0 ? ` • បរាជ័យ ${failed}` : ""}`,
      `Deleted ${deleted} • Archived (Hidden) ${archived}${failed > 0 ? ` • Failed ${failed}` : ""}`
    );
    if (failed > 0 && deleted === 0 && archived === 0) onError(msg);
    else onSuccess(msg);
  };

  const handleBulkRemoveBg = async () => {
    if (selectedProducts.length === 0 || bulkBusy) return;
    setBulkBusy(true);
    setBulkDone(0);
    setBulkTotal(selectedProducts.length);
    let ok = 0;
    let fail = 0;
    const failedNames: string[] = [];

    for (let i = 0; i < selectedProducts.length; i++) {
      const p = selectedProducts[i];
      setBulkLabel(
        t(
          `AI កំពុងលុប BG (${i + 1}/${selectedProducts.length}): ${p.name}`,
          `Removing BG (${i + 1}/${selectedProducts.length}): ${p.name}`
        )
      );
      try {
        if (!p.imageUrl) throw new Error("No image");
        const pngDataUrl = await removeImageBackground(p.imageUrl);
        await adminApi(`/admin/products/${p.id}`, token, {
          method: "PUT",
          body: JSON.stringify({
            category_id: p.category_id,
            sku: p.sku,
            name: p.name,
            brand: p.brand || "Toyota",
            model: p.model || p.name,
            year: Number(p.year) || 2026,
            base_price: Number(p.base_price) || 1000,
            condition: p.condition || "NEW",
            description: p.description || "",
            images: [pngDataUrl],
            is_active: p.is_active,
          }),
        });
        ok++;
      } catch {
        fail++;
        failedNames.push(p.name);
      }
      setBulkDone(i + 1);
    }

    await reloadAdminProducts();
    setBulkBusy(false);
    setBulkLabel("");
    clearSelection();

    if (fail > 0) {
      onError(
        t(
          `លុប BG បាន ${ok}/${selectedProducts.length} • បរាជ័យ ${fail} (${failedNames.slice(0, 3).join(", ")}${fail > 3 ? "..." : ""}) — អាចជាប់ CORS`,
          `Removed BG on ${ok}/${selectedProducts.length} • Failed ${fail} (${failedNames.slice(0, 3).join(", ")}${fail > 3 ? "..." : ""}) — may be blocked by CORS`
        )
      );
    } else {
      onSuccess(
        t(
          `AI បានលុប background លើឡានទាំង ${ok} គ្រឿងដោយជោគជ័យ!`,
          `AI removed backgrounds on all ${ok} vehicles successfully!`
        )
      );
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
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${active
                    ? "bg-slate-900 text-amber-400 border-slate-900 shadow-xs"
                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black ${active ? "bg-amber-400 text-slate-950" : "bg-white text-slate-700 border border-slate-200"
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
                className={`p-1.5 rounded-lg cursor-pointer ${viewMode === "list" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-400"
                  }`}
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                title="ទម្រង់កាត (Grid View)"
                className={`p-1.5 rounded-lg cursor-pointer ${viewMode === "grid" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-400"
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
        <div className="space-y-3">
          {currentRole !== "STAFF" && (selectedIds.size > 0 || bulkBusy) && (
            <div className="sticky top-2 z-30 bg-[#1D1D1F] text-white rounded-2xl px-4 py-3 shadow-xl border border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs font-bold">
                <span className="px-2.5 py-1 rounded-full bg-[#0071E3] text-white font-black tabular-nums">
                  {bulkBusy ? `${bulkDone}/${bulkTotal}` : `${selectedIds.size} ${t("បានជ្រើស", "selected")}`}
                </span>
                {bulkBusy ? (
                  <span className="inline-flex items-center gap-2 text-white/90">
                    <Loader2 className="w-4 h-4 animate-spin text-[#2997FF]" />
                    <span className="truncate max-w-[300px]">{bulkLabel}</span>
                  </span>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={selectAllFiltered}
                      className="text-white/80 hover:text-white underline cursor-pointer"
                    >
                      {t(`ជ្រើសទាំងអស់ (${filteredProducts.length})`, `Select all (${filteredProducts.length})`)}
                    </button>
                    <span className="text-white/30">·</span>
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="text-white/60 hover:text-white cursor-pointer"
                    >
                      {t("សម្អាត", "Clear")}
                    </button>
                  </div>
                )}
              </div>

              {!bulkBusy && (
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => void handleBulkRemoveBg()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0071E3] hover:bg-[#0058B0] text-white cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t("លុប BG (AI)", "Remove BG (AI)")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBulkVisibility(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{t("បង្ហាញ", "Show")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBulkVisibility(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>{t("លាក់", "Hide")}</span>
                  </button>
                  {currentRole === "SUPER_ADMIN" && (
                    <button
                      type="button"
                      onClick={() => void handleBulkDelete()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t("លុប", "Delete")}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {paginatedProducts.map((p) => {
              const avail = p.availStock;
              const isSelected = selectedIds.has(p.id);
              return (
                <div
                  key={p.id}
                  className={`bg-white rounded-2xl border p-4 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between ${isSelected
                      ? "border-[#0071E3] ring-2 ring-[#0071E3]/20"
                      : !p.is_active
                        ? "border-slate-300 opacity-75"
                        : "border-slate-200/80"
                    }`}
                >
                  <div className="space-y-2.5">
                    {/* Checkbox + Status + Price */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {currentRole !== "STAFF" && (
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleSelectOne(p.id)}
                            aria-label={`Select ${p.name}`}
                            className="w-4 h-4 rounded accent-[#0071E3] cursor-pointer"
                          />
                        )}
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${!p.is_active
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
                      </div>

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
                          className={`font-mono font-black ${p.total_sold > 0 ? "text-emerald-600" : "text-slate-400"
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
                        className={`py-1.5 px-2.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 border cursor-pointer ${p.is_active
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
        </div>
      ) : (
        <div className="space-y-3">
          {currentRole !== "STAFF" && (selectedIds.size > 0 || bulkBusy) && (
            <div className="sticky top-2 z-30 bg-[#1D1D1F] text-white rounded-2xl px-4 py-3 shadow-xl border border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-xs font-bold">
                <span className="px-2.5 py-1 rounded-full bg-[#0071E3] text-white font-black tabular-nums">
                  {bulkBusy ? `${bulkDone}/${bulkTotal}` : `${selectedIds.size} ${t("បានជ្រើស", "selected")}`}
                </span>
                {bulkBusy ? (
                  <span className="inline-flex items-center gap-2 text-white/90">
                    <Loader2 className="w-4 h-4 animate-spin text-[#2997FF]" />
                    <span className="truncate max-w-[340px]">{bulkLabel}</span>
                  </span>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={selectAllFiltered}
                      className="text-white/80 hover:text-white underline cursor-pointer"
                    >
                      {t(`ជ្រើសទាំងអស់ (${filteredProducts.length})`, `Select all (${filteredProducts.length})`)}
                    </button>
                    <span className="text-white/30">·</span>
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="text-white/60 hover:text-white cursor-pointer"
                    >
                      {t("សម្អាត", "Clear")}
                    </button>
                  </div>
                )}
              </div>

              {!bulkBusy && (
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => void handleBulkRemoveBg()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0071E3] hover:bg-[#0058B0] text-white cursor-pointer transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t("លុប BG (AI)", "Remove BG (AI)")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBulkVisibility(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{t("បង្ហាញ", "Show")}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBulkVisibility(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer transition-colors"
                  >
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>{t("លាក់", "Hide")}</span>
                  </button>
                  {currentRole === "SUPER_ADMIN" && (
                    <button
                      type="button"
                      onClick={() => void handleBulkDelete()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{t("លុប", "Delete")}</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
                  <tr>
                    {currentRole !== "STAFF" && (
                      <th className="py-3.5 pl-4 pr-1 w-10">
                        <input
                          type="checkbox"
                          checked={allPageSelected}
                          onChange={toggleSelectPage}
                          aria-label="Select all on page"
                          className="w-4 h-4 rounded accent-[#0071E3] cursor-pointer"
                        />
                      </th>
                    )}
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
                  {paginatedProducts.map((p) => {
                    const isSelected = selectedIds.has(p.id);
                    return (
                      <tr
                        key={p.id}
                        className={`hover:bg-slate-50/80 transition-colors ${isSelected
                            ? "bg-[#0071E3]/[0.06]"
                            : !p.is_active
                              ? "opacity-65 bg-slate-50/40"
                              : ""
                          }`}
                      >
                        {currentRole !== "STAFF" && (
                          <td className="py-3.5 pl-4 pr-1">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectOne(p.id)}
                              aria-label={`Select ${p.name}`}
                              className="w-4 h-4 rounded accent-[#0071E3] cursor-pointer"
                            />
                          </td>
                        )}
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
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold border ${!p.is_active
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
                                className={`px-2.5 py-1.5 rounded-lg font-bold text-xs inline-flex items-center gap-1 border cursor-pointer ${p.is_active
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
                    );
                  })}
                </tbody>
              </table>
            </div>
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
              {/* Free NHTSA vPIC Auto-Fill Strip */}
              <div className="rounded-xl bg-[#F5F5F7] border border-[#E5E5EA] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#1D1D1F]">
                    {t("ទាញឈ្មោះម៉ូដែលស្វ័យប្រវត្តិ (NHTSA API — ឥតគិតថ្លៃ)", "Auto-Fill Make & Model (Free NHTSA API)")}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <select
                    value={nhtsaMake}
                    onChange={(e) => {
                      setNhtsaMake(e.target.value);
                      setNhtsaModels([]);
                    }}
                    className="sm:col-span-4 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-900"
                  >
                    {POPULAR_MAKES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1995}
                    max={2027}
                    value={nhtsaYear}
                    onChange={(e) => {
                      setNhtsaYear(Number(e.target.value) || 2026);
                      setNhtsaModels([]);
                    }}
                    className="sm:col-span-3 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono font-bold text-slate-900"
                  />
                  <button
                    type="button"
                    disabled={nhtsaLoading}
                    onClick={() => void handleFetchNhtsaModels()}
                    className="sm:col-span-5 px-3 py-2 rounded-lg bg-[#1D1D1F] hover:bg-black disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {nhtsaLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Search className="w-3.5 h-3.5" />
                    )}
                    <span>{t("ទាញបញ្ជីម៉ូដែល", "Fetch Models")}</span>
                  </button>
                </div>
                {nhtsaModels.length > 0 && (
                  <NhtsaModelPicker
                    make={nhtsaMake}
                    year={nhtsaYear}
                    models={nhtsaModels}
                    onSelect={(name, imgUrl) => applyNhtsaModel(name, imgUrl)}
                  />
                )}
              </div>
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
                    min="0.01"
                    step="any"
                    required
                    placeholder="0.01"
                    value={formState.base_price === 0 ? "" : formState.base_price}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setFormState((s) => ({
                        ...s,
                        base_price: raw === "" ? 0 : Number(raw),
                      }));
                    }}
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

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {editingProduct
                      ? t("បន្ថែមស្តុក (+)", "Add Stock Quantity (+)")
                      : t("ចំនួនស្តុកដំបូង *", "Initial Stock Quantity *")}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formStockQty}
                    onChange={(e) => setFormStockQty(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-slate-900 font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    {t("សាខារក្សាទុកស្តុក", "Stock Branch")}
                  </label>
                  <select
                    value={formBranchId}
                    onChange={(e) => setFormBranchId(e.target.value)}
                    disabled={availableBranches.length === 0}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 font-bold"
                  >
                    {availableBranches.length === 0 ? (
                      <option value="">{t("គ្មានសាខា", "No branch found")}</option>
                    ) : (
                      availableBranches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="sm:col-span-2 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block font-bold text-slate-700">
                      {t("រូបភាពរថយន្ត (Upload / URL)", "Vehicle Image (Upload or URL)")}
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0071E3] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={autoRemoveBg}
                        onChange={(e) => setAutoRemoveBg(e.target.checked)}
                        className="rounded text-[#0071E3]"
                      />
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{t("លុប Background ស្វ័យប្រវត្តិ (AI)", "Auto Remove Background (AI)")}</span>
                    </label>
                  </div>

                  {/* Preview Stage (checkerboard highlights transparency) */}
                  {formState.image_url && (
                    <div
                      className="relative h-36 rounded-xl border border-slate-200 flex items-center justify-center p-2 overflow-hidden"
                      style={{
                        backgroundImage:
                          "linear-gradient(45deg, #f1f1f3 25%, transparent 25%), linear-gradient(-45deg, #f1f1f3 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f1f3 75%), linear-gradient(-45deg, transparent 75%, #f1f1f3 75%)",
                        backgroundSize: "16px 16px",
                        backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
                      }}
                    >
                      <img
                        src={formState.image_url}
                        alt="Vehicle preview"
                        className="max-h-full max-w-full object-contain"
                      />
                      {removingBg && (
                        <div className="absolute inset-0 bg-white/85 backdrop-blur-xs flex flex-col items-center justify-center gap-2 px-6">
                          <Loader2 className="w-5 h-5 animate-spin text-[#0071E3]" />
                          <div className="text-[11px] font-bold text-slate-800">
                            {bgStage} {bgProgress > 0 ? `${bgProgress}%` : ""}
                          </div>
                          <div className="w-full max-w-[200px] h-1.5 rounded-full bg-slate-200 overflow-hidden">
                            <div
                              className="h-full bg-[#0071E3] transition-all duration-300"
                              style={{ width: `${bgProgress}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {!formState.image_url && removingBg && (
                    <div className="h-24 rounded-xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center gap-2 px-6">
                      <Loader2 className="w-5 h-5 animate-spin text-[#0071E3]" />
                      <div className="text-[11px] font-bold text-slate-800">
                        {bgStage} {bgProgress > 0 ? `${bgProgress}%` : ""}
                      </div>
                      <div className="w-full max-w-[220px] h-1.5 rounded-full bg-slate-200 overflow-hidden">
                        <div
                          className="h-full bg-[#0071E3] transition-all duration-300"
                          style={{ width: `${bgProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* URL Input + Upload + Manual Remove BG Button */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <input
                      type="text"
                      value={formState.image_url}
                      onChange={(e) => setFormState((s) => ({ ...s, image_url: e.target.value }))}
                      placeholder={t("https://... ឬ /angles/suv_34.jpg", "https://... or /angles/suv_34.jpg")}
                      className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs text-slate-900"
                    />

                    <label
                      className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${removingBg ? "opacity-50 pointer-events-none" : ""
                        }`}
                    >
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          handleVehicleImageFile(e.target.files?.[0]);
                          e.currentTarget.value = "";
                        }}
                      />
                      <Upload className="w-3.5 h-3.5" />
                      <span>{t("បញ្ចូលរូប", "Upload")}</span>
                    </label>

                    {formState.image_url && !removingBg && (
                      <button
                        type="button"
                        onClick={() => void runRemoveBg(formState.image_url)}
                        title={t("លុបផ្ទៃខាងក្រោយរូបភាពនេះដោយ AI", "Remove background with AI")}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#0071E3] hover:bg-[#0058B0] text-white text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{t("លុប BG", "Remove BG")}</span>
                      </button>
                    )}
                  </div>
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

                {/* COLOR VARIANTS MANAGER */}
                <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs sm:text-sm font-black text-slate-900">
                        {t("ជម្រើសពណ៌រថយន្ត (Color Options)", "Color Options")} ({formColors.length})
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        {t(
                          "បន្ថែមឈ្មោះពណ៌ និងរូបភាពរថយន្តសម្រាប់ពណ៌នីមួយៗ ដើម្បីឲ្យអតិថិជនជ្រើសរើសបាន",
                          "Add color names and photos so customers can switch colors on the product page."
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setFormColors((prev) => [
                          ...prev,
                          {
                            id: `col-${Date.now()}-${prev.length + 1}`,
                            name: "",
                            hex: "#111827",
                            imageUrl: formState.image_url || "",
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-black text-white text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t("បន្ថែមពណ៌", "Add Color")}</span>
                    </button>
                  </div>

                  {formColors.length === 0 ? (
                    <div className="text-[11.5px] text-slate-500 italic py-2">
                      {t(
                        "មិនទាន់មានជម្រើសពណ៌បន្ថែមទេ — ទំព័រផលិតផលនឹងបង្ហាញរូបភាពដើម (Standard)។",
                        "No extra colors added yet — storefront will display the main image as Standard."
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {formColors.map((col, idx) => (
                        <div
                          key={col.id}
                          className="rounded-xl bg-white border border-slate-200 p-3 flex flex-col sm:flex-row sm:items-center gap-3"
                        >
                          <div className="w-16 h-12 rounded-lg bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center overflow-hidden">
                            {col.imageUrl ? (
                              <img
                                src={col.imageUrl}
                                alt={col.name || `Color ${idx + 1}`}
                                className="max-h-full max-w-full object-contain"
                              />
                            ) : (
                              <Car className="w-5 h-5 text-slate-400" />
                            )}
                          </div>

                          <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2 min-w-0">
                            <input
                              type="text"
                              value={col.name}
                              onChange={(e) =>
                                setFormColors((prev) =>
                                  prev.map((item) =>
                                    item.id === col.id ? { ...item, name: e.target.value } : item
                                  )
                                )
                              }
                              placeholder={t("ឈ្មោះពណ៌ (ឧ. Pearl White)", "Color name (e.g. Pearl White)")}
                              className="sm:col-span-4 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-900 font-semibold"
                            />
                            <div className="sm:col-span-2 flex items-center gap-1.5">
                              <input
                                type="color"
                                value={col.hex || "#111827"}
                                onChange={(e) =>
                                  setFormColors((prev) =>
                                    prev.map((item) =>
                                      item.id === col.id ? { ...item, hex: e.target.value } : item
                                    )
                                  )
                                }
                                title="Pick swatch color"
                                className="w-9 h-8 rounded border border-slate-200 cursor-pointer bg-white p-0.5"
                              />
                              <span className="text-[10px] font-mono text-slate-500 uppercase truncate">
                                {col.hex}
                              </span>
                            </div>
                            <div className="sm:col-span-6 flex items-center gap-1.5 min-w-0">
                              <input
                                type="text"
                                value={col.imageUrl}
                                onChange={(e) =>
                                  setFormColors((prev) =>
                                    prev.map((item) =>
                                      item.id === col.id ? { ...item, imageUrl: e.target.value } : item
                                    )
                                  )
                                }
                                placeholder="https://... or upload"
                                className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-mono text-slate-900"
                              />
                              <label className="shrink-0 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-black text-white text-[11px] font-bold cursor-pointer inline-flex items-center gap-1">
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={(e) => {
                                    void handleColorImageFile(col.id, e.target.files?.[0]);
                                    e.currentTarget.value = "";
                                  }}
                                />
                                {uploadingColorId === col.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Upload className="w-3.5 h-3.5" />
                                )}
                              </label>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setFormColors((prev) => prev.filter((item) => item.id !== col.id))
                            }
                            title={t("លុបពណ៌នេះ", "Remove color")}
                            className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer shrink-0 self-end sm:self-center"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* FULL VEHICLE SPECIFICATIONS CONTROL (100%) */}
                <div className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-slate-900">
                      {t("ព័ត៌មានបច្ចេកទេសលម្អិត (100% Specs Control)", "Full Vehicle Specifications")}
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      {t(
                        "កំណត់ព័ត៌មានទាំងអស់ដែលបង្ហាញលើទំព័ររថយន្ត (ម៉ាស៊ីន, ស៊ីប្រេង, កៅអី, ប្រអប់លេខ, ការធានា...)",
                        "Configure every detail shown on the customer product page."
                      )}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        {t("ស្លាក Badge ខាងលើ", "Top Badge Label")}
                      </label>
                      <input
                        type="text"
                        value={formState.top_label}
                        onChange={(e) => setFormState((s) => ({ ...s, top_label: e.target.value }))}
                        placeholder="Official Model"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        {t("ប្រភេទតួរថយន្ត (Body Type)", "Body Type")}
                      </label>
                      <input
                        type="text"
                        value={formState.body_type}
                        onChange={(e) => setFormState((s) => ({ ...s, body_type: e.target.value }))}
                        placeholder="SUV / Sedan / Pickup / EV"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        {t("ប្រព័ន្ធម៉ាស៊ីន (Powertrain)", "Powertrain / Engine")}
                      </label>
                      <input
                        type="text"
                        value={formState.powertrain}
                        onChange={(e) => setFormState((s) => ({ ...s, powertrain: e.target.value }))}
                        placeholder="2.5L Hybrid / Dual-Motor EV"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        {t("ស៊ីប្រេង / ចម្ងាយ (MPG / Range)", "Fuel Economy / Range")}
                      </label>
                      <input
                        type="text"
                        value={formState.mpg_range}
                        onChange={(e) => setFormState((s) => ({ ...s, mpg_range: e.target.value }))}
                        placeholder="24/30 MPG or 480 km"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        {t("ចំនួនកៅអីអង្គុយ (Seats)", "Seating Capacity")}
                      </label>
                      <input
                        type="text"
                        value={formState.seating}
                        onChange={(e) => setFormState((s) => ({ ...s, seating: e.target.value }))}
                        placeholder="5 or 7"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        {t("ប្រអប់លេខ (Transmission)", "Transmission")}
                      </label>
                      <input
                        type="text"
                        value={formState.transmission}
                        onChange={(e) => setFormState((s) => ({ ...s, transmission: e.target.value }))}
                        placeholder="8-Speed Automatic / e-CVT"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        {t("ប្រព័ន្ធបើកបរ (Drivetrain)", "Drivetrain")}
                      </label>
                      <input
                        type="text"
                        value={formState.drivetrain}
                        onChange={(e) => setFormState((s) => ({ ...s, drivetrain: e.target.value }))}
                        placeholder="AWD / FWD / 4WD"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        {t("កម្លាំងសេះ (Horsepower)", "Horsepower")}
                      </label>
                      <input
                        type="text"
                        value={formState.horsepower}
                        onChange={(e) => setFormState((s) => ({ ...s, horsepower: e.target.value }))}
                        placeholder="302 HP"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        {t("ការធានា (Warranty)", "Warranty")}
                      </label>
                      <input
                        type="text"
                        value={formState.warranty}
                        onChange={(e) => setFormState((s) => ({ ...s, warranty: e.target.value }))}
                        placeholder="3 Years / 100,000 km"
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                      />
                    </div>
                  </div>

                  {/* Custom Extra Specs */}
                  <div className="pt-2 border-t border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-600">
                        {t("ព័ត៌មានបន្ថែមផ្ទាល់ខ្លួន (Custom Specs)", "Custom Extra Specs")}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setFormCustomSpecs((prev) => [
                            ...prev,
                            { id: `cs-${Date.now()}-${prev.length + 1}`, label: "", value: "" },
                          ])
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-[11px] font-bold cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{t("បន្ថែមព័ត៌មាន", "Add Spec")}</span>
                      </button>
                    </div>
                    {formCustomSpecs.map((spec) => (
                      <div key={spec.id} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={spec.label}
                          onChange={(e) =>
                            setFormCustomSpecs((prev) =>
                              prev.map((s) => (s.id === spec.id ? { ...s, label: e.target.value } : s))
                            )
                          }
                          placeholder={t("ចំណងជើង (ឧ. Wheel Size)", "Label (e.g. Wheel Size)")}
                          className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                        />
                        <input
                          type="text"
                          value={spec.value}
                          onChange={(e) =>
                            setFormCustomSpecs((prev) =>
                              prev.map((s) => (s.id === spec.id ? { ...s, value: e.target.value } : s))
                            )
                          }
                          placeholder={t("តម្លៃ (ឧ. 20-inch Alloy)", "Value (e.g. 20-inch Alloy)")}
                          className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setFormCustomSpecs((prev) => prev.filter((s) => s.id !== spec.id))
                          }
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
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

