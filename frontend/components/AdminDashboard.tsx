"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import {
  LayoutDashboard,
  Car,
  Package,
  ArrowRightLeft,
  History,
  ShoppingCart,
  CreditCard,
  Repeat,
  Calendar,
  Bot,
  Users,
  Search,
  Plus,
  Filter,
  Download,
  X,
  CheckCircle,
  AlertTriangle,
  Clock,
  Building2,
  RefreshCw,
  LogOut,
  ChevronRight,
  TrendingUp,
  DollarSign,
  Send,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  Shield,
  KeyRound,
  UserCheck,
  UserX,
  Check,
  Phone,
  Mail,
  Grid,
  List,
  Sparkles,
  ArrowUpRight,
  SlidersHorizontal,
  ChevronDown,
  Palette,
  Image as ImageIcon,
  Upload,
  QrCode,
  Banknote,
  Printer,
} from "lucide-react";
import { InstallmentReceiptModal } from "./InstallmentReceiptModal";
import { PaymentReceiptModal, PaymentReceiptData } from "./PaymentReceiptModal";
import {
  AdminUser,
  AdminCustomerSummary,
  AdminProductMetric,
  CategoryRecord,
  Branch,
  Order,
  TradeInRequest,
  InstallmentApplication,
  InstallmentPaymentSchedule,
  BranchInventoryItem,
  NotificationLog,
  Product,
  StockMovement,
  StockTransfer,
  TelegramStatus,
} from "./types";
import { adminApi } from "./adminApi";
import { MarqueeAdminModal } from "./MarqueeAdminModal";
import { AdminCustomerMonitor } from "./AdminCustomerMonitor";
import { AdminInventoryManager } from "./AdminInventoryManager";
import { AdminBakongSettings } from "./AdminBakongSettings";
import { AdminContactManager } from "./AdminContactManager";
import { AdminHomeContentHub } from "./AdminHomeContentHub";
import { readStorage, writeStorage } from "./persistedState";
import { LanguageToggle, useLanguage } from "./LanguageContext";

interface AdminDashboardProps {
  branches?: Branch[];
  orders?: Order[];
  tradeIns?: TradeInRequest[];
  installments?: InstallmentApplication[];
  inventory?: BranchInventoryItem[];
  products?: Product[];
  adminProducts?: AdminProductMetric[];
  categories?: CategoryRecord[];
  transfers?: StockTransfer[];
  movements?: StockMovement[];
  schedules?: InstallmentPaymentSchedule[];
  users?: AdminUser[];
  customers?: AdminCustomerSummary[];
  telegramStatus?: TelegramStatus | null;
  notificationLogs?: NotificationLog[];
  token: string;
  currentRole: "SUPER_ADMIN" | "BRANCH_ADMIN" | "STAFF";
  currentUserID: string;
  assignedBranchID: string;
  onExitAdmin: () => void;
}

type TabType =
  | "overview"
  | "inventory"
  | "transfers"
  | "history"
  | "orders"
  | "payments"
  | "payment_tracking"
  | "tradein"
  | "customers"
  | "loans"
  | "schedules"
  | "telegram"
  | "bakong"
  | "testimonials"
  | "banners"
  | "featured_cards"
  | "contact"
  | "users"
  | "categories";

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  branches = [],
  orders: initialOrders = [],
  tradeIns: initialTradeIns = [],
  installments: initialInstallments = [],
  inventory: initialInventory = [],
  products = [],
  adminProducts: initialAdminProducts = [],
  categories = [],
  transfers: initialTransfers = [],
  movements: initialMovements = [],
  schedules: initialSchedules = [],
  users: initialUsers = [],
  customers: initialCustomers = [],
  telegramStatus: initialTelegramStatus = null,
  notificationLogs: initialNotificationLogs = [],
  token,
  currentRole,
  currentUserID,
  assignedBranchID,
  onExitAdmin,
}) => {
  const { t } = useLanguage();
  // Navigation & Filtering State (persisted across reloads/navigation)
  const [activeTab, setActiveTab] = useState<TabType>("overview");
  const [lastTabBySection, setLastTabBySection] = useState<Record<string, TabType>>({});
  const [quickNavOpen, setQuickNavOpen] = useState(false);
  const [quickNavQuery, setQuickNavQuery] = useState("");
  const [headerSearchHintIdx, setHeaderSearchHintIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setHeaderSearchHintIdx((prev) => (prev + 1) % 5);
    }, 2800);
    return () => clearInterval(timer);
  }, []);
  const [selectedBranchId, setSelectedBranchId] = useState<string>(assignedBranchID || "ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [sidebarSearch, setSidebarSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<"ALL" | "PAID" | "PARTIAL" | "UNPAID">("ALL");
  const [paymentSearchQuery, setPaymentSearchQuery] = useState("");
  const [uiHydrated, setUiHydrated] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [bgModalOpen, setBgModalOpen] = useState(false);
  const [bgUrlInput, setBgUrlInput] = useState("");
  const [adminBg, setAdminBg] = useState<{
    type: "image" | "gradient";
    value: string;
    overlay: number;
    glassAlpha: number;
    blur: number;
  }>({
    type: "image",
    value: "/admin-bg.jpg",
    overlay: 18,
    glassAlpha: 42,
    blur: 8,
  });

  useEffect(() => {
    try {
      setSidebarCollapsed(localStorage.getItem("drivex_admin_sidebar_collapsed_v1") === "1");
      const savedBg = localStorage.getItem("drivex_admin_bg_v1");
      if (savedBg) {
        const parsed = JSON.parse(savedBg);
        if (parsed && typeof parsed.value === "string") {
          setAdminBg({
            type: parsed.type === "gradient" ? "gradient" : "image",
            value: parsed.value,
            overlay: typeof parsed.overlay === "number" ? parsed.overlay : 18,
            glassAlpha: typeof parsed.glassAlpha === "number" ? parsed.glassAlpha : 42,
            blur: typeof parsed.blur === "number" ? parsed.blur : 8,
          });
        }
      }
    } catch { }
  }, []);

  const updateAdminBg = (
    next: Partial<{ type: "image" | "gradient"; value: string; overlay: number; glassAlpha: number; blur: number }>
  ) => {
    setAdminBg((prev) => {
      const updated = { ...prev, ...next };
      try {
        localStorage.setItem("drivex_admin_bg_v1", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const handleUploadAdminBg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1600;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.78);
        updateAdminBg({ type: "image", value: dataUrl });
        notifySuccess(t("បានប្តូរ Background ថ្មីរួចរាល់!", "Background image updated!"));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("drivex_admin_sidebar_collapsed_v1", next ? "1" : "0");
      } catch { }
      return next;
    });
  };
  // Keep visited tabs mounted (hidden via CSS) so open modals, form drafts,
  // running AI tasks, filters, and scroll position persist when switching tabs.
  const [visitedTabs, setVisitedTabs] = useState<Set<TabType>>(() => new Set(["overview"]));

  useEffect(() => {
    setVisitedTabs((prev) => {
      if (prev.has(activeTab)) return prev;
      const next = new Set(prev);
      next.add(activeTab);
      return next;
    });
  }, [activeTab]);

  useEffect(() => {
    const saved = readStorage<{
      activeTab?: TabType;
      selectedBranchId?: string;
      searchQuery?: string;
      viewMode?: "grid" | "list";
    }>("drivex_admin_ui_state_v1", {});
    if (
      saved.activeTab &&
      saved.activeTab !== "categories"
    ) {
      if (["testimonials", "featured_cards"].includes(saved.activeTab)) {
        setActiveTab("banners");
      } else {
        setActiveTab(saved.activeTab);
      }
    }
    if (saved.selectedBranchId && (!assignedBranchID || currentRole === "SUPER_ADMIN")) {
      setSelectedBranchId(saved.selectedBranchId);
    }
    if (typeof saved.searchQuery === "string") setSearchQuery(saved.searchQuery);
    if (saved.viewMode) setViewMode(saved.viewMode);
    setUiHydrated(true);
  }, [assignedBranchID, currentRole]);

  useEffect(() => {
    if (!uiHydrated) return;
    writeStorage("drivex_admin_ui_state_v1", {
      activeTab,
      selectedBranchId,
      searchQuery,
      viewMode,
    });
  }, [activeTab, selectedBranchId, searchQuery, viewMode, uiHydrated]);

  // Collapsible Accordion Groups State
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    inventory: true,
    sales: true,
    finance: false,
    system: false,
  });

  const toggleGroup = (groupKey: string) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [groupKey]: !prev[groupKey],
    }));
  };

  // Automatically expand group containing active tab
  useEffect(() => {
    if (["inventory", "transfers", "history"].includes(activeTab)) {
      setExpandedGroups((prev) => ({ ...prev, inventory: true }));
    } else if (["orders", "payments", "payment_tracking", "tradein", "customers"].includes(activeTab)) {
      setExpandedGroups((prev) => ({ ...prev, sales: true }));
    } else if (["loans", "schedules"].includes(activeTab)) {
      setExpandedGroups((prev) => ({ ...prev, finance: true }));
    } else if (["telegram", "bakong", "testimonials", "banners", "featured_cards", "contact", "categories", "users"].includes(activeTab)) {
      setExpandedGroups((prev) => ({ ...prev, system: true }));
    }
  }, [activeTab]);

  // Data State
  const [inventoryList, setInventoryList] = useState(initialInventory ?? []);
  const [ordersList, setOrdersList] = useState(initialOrders ?? []);
  const [tradeInsList, setTradeInsList] = useState(initialTradeIns ?? []);
  const [installmentsList, setInstallmentsList] = useState(initialInstallments ?? []);
  const [transfersList, setTransfersList] = useState(initialTransfers ?? []);
  const [movementsList] = useState(initialMovements ?? []);
  const [schedulesList, setSchedulesList] = useState(initialSchedules ?? []);
  const [selectedScheduleOrder, setSelectedScheduleOrder] = useState<string | null>(null);
  const [scheduleSearchQuery, setScheduleSearchQuery] = useState("");
  const [payModalSchedule, setPayModalSchedule] = useState<InstallmentPaymentSchedule | null>(null);
  const [payMethodChoice, setPayMethodChoice] = useState<"QR_CODE" | "IN_PERSON">("QR_CODE");
  const [payDateChoice, setPayDateChoice] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [isRecordingPay, setIsRecordingPay] = useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = useState(false);
  const [activePaymentReceipt, setActivePaymentReceipt] = useState<PaymentReceiptData | null>(null);
  const [usersList, setUsersList] = useState(initialUsers ?? []);
  const [customersList, setCustomersList] = useState<AdminCustomerSummary[]>(initialCustomers ?? []);
  const [adminProductsList, setAdminProductsList] = useState<AdminProductMetric[]>(initialAdminProducts ?? []);
  const [telegramStatus, setTelegramStatus] = useState(initialTelegramStatus);
  const [notificationLogsList, setNotificationLogsList] = useState(initialNotificationLogs ?? []);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Sync state if parent props update
  useEffect(() => {
    if (initialOrders) setOrdersList(initialOrders);
  }, [initialOrders]);

  useEffect(() => {
    if (initialInventory) setInventoryList(initialInventory);
  }, [initialInventory]);

  useEffect(() => {
    if (initialCustomers) setCustomersList(initialCustomers);
  }, [initialCustomers]);

  useEffect(() => {
    if (initialAdminProducts) setAdminProductsList(initialAdminProducts);
  }, [initialAdminProducts]);

  // Real-time Fetch & Refresh Orders and Inventory from Backend & Supabase
  const fetchOrdersAndData = useCallback(async (silent = false) => {
    if (!silent) setIsRefreshing(true);
    try {
      const isSuperAdmin = currentRole === "SUPER_ADMIN";
      const branchQuery = !isSuperAdmin && assignedBranchID ? `?branch_id=${encodeURIComponent(assignedBranchID)}` : "";

      const ordersRes = await adminApi<{ data: Order[] }>(`/admin/orders${branchQuery}`, token);
      if (ordersRes && Array.isArray(ordersRes.data)) {
        setOrdersList(ordersRes.data);
      }

      const invRes = await adminApi<{ data: BranchInventoryItem[] }>(`/admin/inventory${branchQuery}`, token).catch(() => null);
      if (invRes && Array.isArray(invRes.data)) {
        setInventoryList(invRes.data);
      }

      const prodRes = await adminApi<{ data: AdminProductMetric[] }>(`/admin/products${branchQuery}`, token).catch(() => null);
      if (prodRes && Array.isArray(prodRes.data)) {
        setAdminProductsList(prodRes.data);
      }
    } catch (e: any) {
      console.warn("Failed to refresh orders in Admin:", e);
    } finally {
      if (!silent) setIsRefreshing(false);
    }
  }, [currentRole, assignedBranchID, token]);

  // Auto-refresh when switching to Orders tab, on cross-tab order events, or periodically
  useEffect(() => {
    if (activeTab === "orders") {
      fetchOrdersAndData(true);
    }
  }, [activeTab, fetchOrdersAndData]);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "drivex_last_order_ts" || e.key === "drivex_user_bookings") {
        fetchOrdersAndData(true);
      }
    };
    window.addEventListener("storage", handleStorageChange);

    const interval = setInterval(() => {
      fetchOrdersAndData(true);
    }, 60000); // 60s auto-refresh to conserve API bandwidth

    return () => {
      window.removeEventListener("storage", handleStorageChange);
      clearInterval(interval);
    };
  }, [fetchOrdersAndData]);

  // UI Modals
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [stockModalOpen, setStockModalOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [editUserModalOpen, setEditUserModalOpen] = useState(false);
  const [selectedUserForEdit, setSelectedUserForEdit] = useState<AdminUser | null>(null);
  const [editUserForm, setEditUserForm] = useState({
    full_name: "",
    phone: "",
    role: "STAFF" as AdminUser["role"],
    branch_id: "",
    status: "ACTIVE",
    new_password: "",
  });
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [deleteUserModalOpen, setDeleteUserModalOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);
  const [staffSearchQuery, setStaffSearchQuery] = useState("");
  const [staffRoleFilter, setStaffRoleFilter] = useState<string>("ALL");
  const [staffBranchFilter, setStaffBranchFilter] = useState<string>("ALL");
  const [appraiseModalItem, setAppraiseModalItem] = useState<TradeInRequest | null>(null);
  const [appraiseAmount, setAppraiseAmount] = useState<number>(0);

  // Status / Alert Feedback
  const [apiError, setApiError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Product categories (use adminProductsList first so even Hidden parts/bikes remain selectable!)
  const allCatalogProducts = useMemo(
    () => (adminProductsList.length > 0 ? adminProductsList : products ?? []),
    [adminProductsList, products]
  );
  const stockableProducts = useMemo(
    () =>
      allCatalogProducts.filter(
        (p) => p.category_type === "SPARE_PART" || p.category_type === "BICYCLE"
      ),
    [allCatalogProducts]
  );
  const vehicleProducts = useMemo(
    () =>
      allCatalogProducts.filter(
        (p) => p.category_type === "GASOLINE_VEHICLE" || p.category_type === "ELECTRIC_VEHICLE"
      ),
    [allCatalogProducts]
  );

  // Transfer Form State
  const [fromBranchId, setFromBranchId] = useState(assignedBranchID || branches[0]?.id || "");
  const [toBranchId, setToBranchId] = useState(branches.find((b) => b.id !== (assignedBranchID || branches[0]?.id))?.id || "");
  const [transferProductId, setTransferProductId] = useState(stockableProducts[0]?.id || products[0]?.id || "");
  const [transferQty, setTransferQty] = useState(1);
  const [transferNotes, setTransferNotes] = useState("");

  // Stock Form State
  const [stockBranchID, setStockBranchID] = useState(assignedBranchID || branches[0]?.id || "");
  const [stockProductID, setStockProductID] = useState(stockableProducts[0]?.id || "");
  const [stockQuantity, setStockQuantity] = useState(5);
  const [stockThreshold, setStockThreshold] = useState(2);

  // Vehicle Form State
  const [vehicleForm, setVehicleForm] = useState({
    branch_id: assignedBranchID || branches[0]?.id || "",
    product_id: vehicleProducts[0]?.id || "",
    vin: "",
    engine_no: "",
    color: "Black Metallic",
    mileage_km: 0,
    plate_number: "",
    cost_price: 35000,
    selling_price: 42000,
  });

  // Sync default selected IDs whenever product catalog updates asynchronously
  useEffect(() => {
    if (stockableProducts.length > 0 && !stockableProducts.some((p) => p.id === stockProductID)) {
      setStockProductID(stockableProducts[0].id);
    }
    if (stockableProducts.length > 0 && !stockableProducts.some((p) => p.id === transferProductId)) {
      setTransferProductId(stockableProducts[0].id);
    }
  }, [stockableProducts, stockProductID, transferProductId]);

  useEffect(() => {
    if (vehicleProducts.length > 0 && !vehicleProducts.some((p) => p.id === vehicleForm.product_id)) {
      setVehicleForm((prev) => ({ ...prev, product_id: vehicleProducts[0].id }));
    }
  }, [vehicleProducts, vehicleForm.product_id]);

  // User Form State
  const [userForm, setUserForm] = useState({
    username: "",
    email: "",
    password: "",
    full_name: "",
    phone: "",
    role: "STAFF" as AdminUser["role"],
    branch_id: branches[0]?.id || "",
  });

  // History date filters
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // POS Payment Lookup State
  const [paymentOrderReference, setPaymentOrderReference] = useState("");
  const [resolvedPaymentOrder, setResolvedPaymentOrder] = useState<Order | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");

  const notifySuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(""), 4000);
  };

  // ==========================================
  // API ACTIONS
  // ==========================================

  const handleExecuteTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fromBranchId === toBranchId) {
      setApiError("Source and destination branch cannot be the same.");
      return;
    }
    setApiError("");
    try {
      await adminApi("/admin/inventory/transfers", token, {
        method: "POST",
        body: JSON.stringify({
          from_branch_id: fromBranchId,
          to_branch_id: toBranchId,
          product_id: transferProductId,
          quantity: transferQty,
          notes: transferNotes,
        }),
      });
      const response = await adminApi<{ data: StockTransfer[] }>("/admin/inventory/transfers", token);
      setTransfersList(response.data);
      notifySuccess("Stock transfer request created successfully.");
      setTransferModalOpen(false);
      setTransferNotes("");
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Stock transfer failed.");
    }
  };

  const handleTransferAction = async (transferID: string, action: "approve" | "receive" | "reject") => {
    setApiError("");
    try {
      await adminApi(`/admin/inventory/transfers/${transferID}/${action}`, token, { method: "PATCH" });
      const [transfersRes, inventoryRes] = await Promise.all([
        adminApi<{ data: StockTransfer[] }>("/admin/inventory/transfers", token),
        adminApi<{ data: BranchInventoryItem[] }>("/admin/inventory", token),
      ]);
      setTransfersList(transfersRes.data);
      setInventoryList(inventoryRes.data);
      notifySuccess(`Transfer status updated to ${action.toUpperCase()}.`);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Transfer action failed.");
    }
  };

  const handleAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError("");
    try {
      await adminApi("/admin/inventory/stock", token, {
        method: "POST",
        body: JSON.stringify({
          branch_id: stockBranchID,
          product_id: stockProductID,
          quantity: stockQuantity,
          min_threshold: stockThreshold,
        }),
      });
      await fetchOrdersAndData(true);
      notifySuccess("Inventory stock replenished successfully.");
      setStockModalOpen(false);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Stock update failed.");
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError("");
    try {
      await adminApi("/admin/inventory/vehicles", token, {
        method: "POST",
        body: JSON.stringify(vehicleForm),
      });
      await fetchOrdersAndData(true);
      notifySuccess(`Vehicle unit (VIN: ${vehicleForm.vin || "Auto"}) registered successfully.`);
      setVehicleModalOpen(false);
      setVehicleForm({
        branch_id: assignedBranchID || branches[0]?.id || "",
        product_id: vehicleProducts[0]?.id || "",
        vin: "",
        engine_no: "",
        color: "Black Metallic",
        mileage_km: 0,
        plate_number: "",
        cost_price: 35000,
        selling_price: 42000,
      });
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Vehicle registration failed.");
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    setApiError("");
    try {
      await adminApi(`/admin/orders/${orderId}/status`, token, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      setOrdersList((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)));
      notifySuccess(`Order #${orderId.slice(0, 8)} updated to ${newStatus}.`);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Order update failed.");
    }
  };

  const handleFindPaymentOrder = async () => {
    setApiError("");
    setResolvedPaymentOrder(null);
    try {
      const response = await adminApi<{ data: Order }>(
        `/admin/orders/lookup?reference=${encodeURIComponent(paymentOrderReference)}`,
        token
      );
      setResolvedPaymentOrder(response.data);
      setPaymentAmount(response.data.balance_due ? String(response.data.balance_due) : String(response.data.total_amount));
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Order lookup failed. Check Order # or Reference.");
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedPaymentOrder) return;
    setApiError("");
    try {
      await adminApi(`/admin/orders/${encodeURIComponent(resolvedPaymentOrder.id)}/payments`, token, {
        method: "POST",
        body: JSON.stringify({
          amount: parseFloat(paymentAmount),
          payment_method: paymentMethod,
        }),
      });
      notifySuccess(`Payment of $${parseFloat(paymentAmount).toLocaleString()} recorded successfully.`);
      setResolvedPaymentOrder(null);
      setPaymentOrderReference("");
      setPaymentAmount("");
      const ordersRes = await adminApi<{ data: Order[] }>("/admin/orders", token);
      setOrdersList(ordersRes.data);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Payment recording failed.");
    }
  };

  const handleAppraiseTradeIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appraiseModalItem) return;
    setApiError("");
    try {
      await adminApi(`/admin/trade-in/${appraiseModalItem.id}/appraise`, token, {
        method: "PATCH",
        body: JSON.stringify({
          appraised_value: appraiseAmount,
          status: "APPRAISED",
          notes: "Approved by Senior Vehicle Inspector.",
        }),
      });
      setTradeInsList((prev) =>
        prev.map((t) =>
          t.id === appraiseModalItem.id
            ? { ...t, appraised_value: appraiseAmount, status: "APPRAISED", appraisal_notes: "Approved by Senior Inspector" }
            : t
        )
      );
      notifySuccess("Trade-in appraisal completed.");
      setAppraiseModalItem(null);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Appraisal failed.");
    }
  };

  const handleApproveLoan = async (loanId: string, status: "APPROVED" | "REJECTED" | "PENDING") => {
    setApiError("");
    try {
      await adminApi(`/admin/installments/${loanId}/status`, token, {
        method: "PATCH",
        body: JSON.stringify({ status, notes: `Reviewed by ${currentRole}.` }),
      });
      setInstallmentsList((prev) =>
        prev.map((l) => (l.id === loanId ? { ...l, status, reviewer_notes: `Reviewed by ${currentRole}.` } : l))
      );
      notifySuccess(`Installment application ${status}.`);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Loan update failed.");
    }
  };

  const handleRecordSchedulePayment = async (
    scheduleID: string,
    paymentMethod: "QR_CODE" | "IN_PERSON" = "IN_PERSON",
    paidAt?: string
  ) => {
    setApiError("");
    setIsRecordingPay(true);
    try {
      const chosenDate = (paidAt || new Date().toISOString().slice(0, 10)).trim();
      await adminApi(`/admin/installment-schedules/${scheduleID}/payment`, token, {
        method: "PATCH",
        body: JSON.stringify({ payment_method: paymentMethod, paid_at: chosenDate }),
      });
      setSchedulesList((prev) =>
        prev.map((s) =>
          s.id === scheduleID
            ? {
                ...s,
                payment_status: "PAID",
                payment_method: paymentMethod,
                paid_at: chosenDate,
                overdue_days: 0,
              }
            : s
        )
      );
      setPayModalSchedule(null);
      notifySuccess(
        paymentMethod === "QR_CODE"
          ? "Installment payment confirmed via QR Code."
          : "Installment payment confirmed In-Person."
      );
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Schedule payment failed.");
    } finally {
      setIsRecordingPay(false);
    }
  };

  const handleSendPaymentReminder = async (scheduleID: string) => {
    setApiError("");
    try {
      await adminApi(`/admin/installment-schedules/${scheduleID}/reminder`, token, { method: "POST" });
      notifySuccess("Telegram reminder dispatched to customer.");
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Reminder failed.");
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError("");

    if (userForm.password.length < 8) {
      setApiError("Password must be at least 8 characters (ពាក្យសម្ងាត់យ៉ាងតិច ៨ តួ)។");
      return;
    }

    try {
      const payload = {
        ...userForm,
        branch_id: userForm.role === "SUPER_ADMIN" ? "" : userForm.branch_id,
      };
      await adminApi("/admin/users", token, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const response = await adminApi<{ data: AdminUser[] }>("/admin/users", token);
      setUsersList(response.data);
      notifySuccess(`Showroom staff account "${userForm.username}" created successfully.`);
      setUserModalOpen(false);
      setUserForm({ username: "", email: "", password: "", full_name: "", phone: "", role: "STAFF", branch_id: branches[0]?.id || "" });
      setShowCreatePassword(false);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Staff creation failed.");
    }
  };

  const handleOpenEditUser = (user: AdminUser) => {
    setSelectedUserForEdit(user);
    setEditUserForm({
      full_name: user.full_name || "",
      phone: user.phone || "",
      role: user.role,
      branch_id: user.branch_id || (branches[0]?.id ?? ""),
      status: user.status || "ACTIVE",
      new_password: "",
    });
    setShowEditPassword(false);
    setEditUserModalOpen(true);
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForEdit) return;
    setApiError("");

    if (editUserForm.new_password && editUserForm.new_password.length < 8) {
      setApiError("New password must be at least 8 characters (ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៨ តួ)។");
      return;
    }

    try {
      const payload: any = {
        full_name: editUserForm.full_name,
        phone: editUserForm.phone,
        role: editUserForm.role,
        branch_id: editUserForm.role === "SUPER_ADMIN" ? "" : editUserForm.branch_id,
        status: editUserForm.status,
      };
      if (editUserForm.new_password) {
        payload.password = editUserForm.new_password;
      }

      await adminApi(`/admin/users/${selectedUserForEdit.id}`, token, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      const response = await adminApi<{ data: AdminUser[] }>("/admin/users", token);
      setUsersList(response.data);
      notifySuccess(`Staff member "${editUserForm.full_name || selectedUserForEdit.username}" updated.`);
      setEditUserModalOpen(false);
      setSelectedUserForEdit(null);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Staff account update failed.");
    }
  };

  const handleOpenDeleteUser = (user: AdminUser) => {
    setUserToDelete(user);
    setDeleteUserModalOpen(true);
  };

  const handleConfirmDeleteUser = async () => {
    if (!userToDelete) return;
    setApiError("");
    try {
      await adminApi(`/admin/users/${userToDelete.id}`, token, {
        method: "DELETE",
      });
      const response = await adminApi<{ data: AdminUser[] }>("/admin/users", token);
      setUsersList(response.data);
      notifySuccess(`Staff account "${userToDelete.full_name}" (@${userToDelete.username}) removed or archived.`);
      setDeleteUserModalOpen(false);
      setUserToDelete(null);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to remove staff account.");
    }
  };

  const handleToggleUserStatus = async (user: AdminUser) => {
    setApiError("");
    try {
      const nextStatus = user.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
      await adminApi(`/admin/users/${user.id}`, token, {
        method: "PATCH",
        body: JSON.stringify({ role: user.role, branch_id: user.branch_id || "", status: nextStatus }),
      });
      setUsersList((prev) => prev.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u)));
      notifySuccess(`Account status changed to ${nextStatus}.`);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "User status update failed.");
    }
  };

  const handleTriggerTelegramTest = async (type: string) => {
    setApiError("");
    try {
      const res = await adminApi<{ message: string }>("/admin/telegram/test", token, {
        method: "POST",
        body: JSON.stringify({ message: type }),
      });
      const logs = await adminApi<{ data: NotificationLog[] }>("/admin/telegram/logs", token);
      setNotificationLogsList(logs.data);
      notifySuccess(res.message || "Telegram test alert sent.");
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Telegram test failed.");
    }
  };

  const exportStockHistory = () => {
    const csvEscape = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
    const rows = [
      ["Date", "Branch", "Type", "Item", "Quantity", "Performed By"],
      ...filteredMovements.map((m) => [m.created_at, m.branch_name, m.transaction_type, m.product_name, m.quantity, m.performed_by]),
    ];
    const blob = new Blob([rows.map((row) => row.map(csvEscape).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `stock-movements-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ==========================================
  // FILTERED DATA
  // ==========================================
  const filteredOrders = useMemo(
    () =>
      (ordersList ?? []).filter((o) => {
        const matchesBranch = selectedBranchId === "ALL" || o.branch_id === selectedBranchId;
        const matchesSearch =
          !searchQuery ||
          o.order_no?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          o.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          o.customer_phone?.includes(searchQuery);
        return matchesBranch && matchesSearch;
      }),
    [ordersList, selectedBranchId, searchQuery]
  );

  const filteredInventory = useMemo(
    () =>
      (inventoryList ?? []).filter((i) => {
        const matchesBranch = selectedBranchId === "ALL" || i.branch_id === selectedBranchId;
        const matchesSearch =
          !searchQuery ||
          i.product_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          i.branch_name?.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesBranch && matchesSearch;
      }),
    [inventoryList, selectedBranchId, searchQuery]
  );

  const filteredTradeIns = useMemo(
    () =>
      (tradeInsList ?? []).filter((t) => {
        const matchesBranch = selectedBranchId === "ALL" || t.target_branch_id === selectedBranchId;
        const matchesSearch =
          !searchQuery ||
          t.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.current_model?.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesBranch && matchesSearch;
      }),
    [tradeInsList, selectedBranchId, searchQuery]
  );

  const filteredLoans = useMemo(
    () =>
      (installmentsList ?? []).filter((l) => {
        const matchesBranch = selectedBranchId === "ALL" || l.branch_id === selectedBranchId;
        const matchesSearch = !searchQuery || l.customer_name?.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesBranch && matchesSearch;
      }),
    [installmentsList, selectedBranchId, searchQuery]
  );

  const filteredTransfers = useMemo(
    () =>
      (transfersList ?? []).filter((t) => {
        const matchesBranch = selectedBranchId === "ALL" || t.from_branch_id === selectedBranchId || t.to_branch_id === selectedBranchId;
        const matchesSearch = !searchQuery || t.product_name?.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesBranch && matchesSearch;
      }),
    [transfersList, selectedBranchId, searchQuery]
  );

  const filteredMovements = useMemo(
    () =>
      (movementsList ?? []).filter((m) => {
        const date = m.created_at?.slice(0, 10) ?? "";
        const matchesBranch = selectedBranchId === "ALL" || m.branch_id === selectedBranchId;
        const matchesDate = (!fromDate || date >= fromDate) && (!toDate || date <= toDate);
        const matchesSearch = !searchQuery || m.product_name?.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesBranch && matchesDate && matchesSearch;
      }),
    [movementsList, selectedBranchId, fromDate, toDate, searchQuery]
  );

  const filteredSchedules = useMemo(
    () =>
      (schedulesList ?? []).filter((s) => {
        const matchesBranch = selectedBranchId === "ALL" || s.branch_id === selectedBranchId;
        const matchesSearch = !searchQuery || s.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) || s.order_no?.includes(searchQuery);
        return matchesBranch && matchesSearch;
      }),
    [schedulesList, selectedBranchId, searchQuery]
  );

  const filteredUsers = useMemo(
    () =>
      (usersList ?? []).filter((u) => {
        const q = staffSearchQuery.toLowerCase().trim();
        const matchesSearch =
          !q ||
          (u.full_name && u.full_name.toLowerCase().includes(q)) ||
          (u.username && u.username.toLowerCase().includes(q)) ||
          (u.email && u.email.toLowerCase().includes(q)) ||
          (u.phone && u.phone.toLowerCase().includes(q));

        const matchesRole = staffRoleFilter === "ALL" || u.role === staffRoleFilter;
        const matchesBranch =
          staffBranchFilter === "ALL" ||
          (staffBranchFilter === "HQ" && (!u.branch_id || u.role === "SUPER_ADMIN")) ||
          u.branch_id === staffBranchFilter;

        return matchesSearch && matchesRole && matchesBranch;
      }),
    [usersList, staffSearchQuery, staffRoleFilter, staffBranchFilter]
  );

  const activeStaffCount = useMemo(
    () => (usersList ?? []).filter((u) => u.status === "ACTIVE").length,
    [usersList]
  );
  const disabledStaffCount = useMemo(
    () => (usersList ?? []).filter((u) => u.status === "DISABLED").length,
    [usersList]
  );

  // Executive KPI calculations
  const totalVehiclesInStock = useMemo(
    () => filteredInventory.reduce((acc, curr) => acc + (curr.available_qty ?? (curr.quantity - (curr.reserved_qty || 0))), 0),
    [filteredInventory]
  );
  const totalOrdersAmount = useMemo(
    () => filteredOrders.reduce((acc, curr) => acc + (curr.total_amount || 0), 0),
    [filteredOrders]
  );
  const pendingOrdersCount = useMemo(
    () => filteredOrders.filter((o) => o.status === "PENDING" || o.status === "PROCESSING").length,
    [filteredOrders]
  );
  const pendingTransfersCount = useMemo(
    () => (transfersList ?? []).filter((t) => t.status === "PENDING").length,
    [transfersList]
  );
  const overdueSchedulesCount = useMemo(
    () => (schedulesList ?? []).filter((s) => s.payment_status !== "PAID" && (s.overdue_days || 0) > 0).length,
    [schedulesList]
  );
  const pendingLoansCount = useMemo(
    () => (installmentsList ?? []).filter((l) => l.status === "PENDING" || l.status === "SUBMITTED").length,
    [installmentsList]
  );

  const branchStats = useMemo(() => {
    return (branches || []).map((b) => {
      const branchItems = (inventoryList || []).filter((item) => item.branch_id === b.id);
      const totalQty = branchItems.reduce((acc, curr) => acc + (curr.quantity || 0), 0);
      const reservedQty = branchItems.reduce((acc, curr) => acc + (curr.reserved_qty || 0), 0);
      const availableQty = branchItems.reduce(
        (acc, curr) => acc + (curr.available_qty ?? (curr.quantity - (curr.reserved_qty || 0))),
        0
      );
      return {
        branch: b,
        totalQty,
        reservedQty,
        availableQty,
        itemCount: branchItems.length,
      };
    });
  }, [branches, inventoryList]);

  const lowStockItems = useMemo(() => {
    return (inventoryList || []).filter((i) => {
      const avail = i.available_qty ?? (i.quantity - (i.reserved_qty || 0));
      return avail <= (i.min_threshold || 2);
    });
  }, [inventoryList]);

  const currentBranchName = useMemo(() => {
    if (selectedBranchId === "ALL") return "All Branches (Consolidated)";
    return branches.find((b) => b.id === selectedBranchId)?.name || "Assigned Branch";
  }, [selectedBranchId, branches]);

  // Helper to find image for product cleanly (without Red Camry fallback)
  const getProductImage = (productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (prod && prod.images && prod.images.length > 0) {
      return prod.images[0];
    }
    const adminProd = adminProductsList.find((p) => p.id === productId);
    if (adminProd && Array.isArray(adminProd.images) && adminProd.images.length > 0) {
      return adminProd.images[0];
    }
    return "/angles/suv_34.jpg";
  };

  const getProductInfo = (productId: string) => {
    return products.find((p) => p.id === productId);
  };

  const adminBgStyle = useMemo(() => {
    const overlayAlpha = Math.max(0, Math.min(80, adminBg.overlay)) / 100;
    const glassAlpha = Math.max(12, Math.min(90, adminBg.glassAlpha)) / 100;
    const blurPx = Math.max(0, Math.min(24, adminBg.blur));
    const backgroundImage =
      adminBg.type === "gradient"
        ? `linear-gradient(rgba(7,4,13,${overlayAlpha}), rgba(7,4,13,${Math.min(0.85, overlayAlpha + 0.08)})), ${adminBg.value}`
        : `linear-gradient(rgba(7,4,13,${overlayAlpha}), rgba(7,4,13,${Math.min(0.85, overlayAlpha + 0.08)})), url("${adminBg.value}")`;
    return {
      backgroundImage,
      ["--admin-glass-alpha" as string]: String(glassAlpha),
      ["--admin-glass-blur" as string]: `${blurPx}px`,
    } as React.CSSProperties;
  }, [adminBg]);

  type AdminNavItem = {
    id: TabType;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
    badgeTone?: "blue" | "amber" | "rose" | "neutral";
    keywords: string;
  };
  type AdminNavSection = {
    key: string;
    title: string;
    shortTitle: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
    badgeTone?: "blue" | "amber" | "rose" | "neutral";
    items: AdminNavItem[];
  };

  const isSuperAdmin = currentRole === "SUPER_ADMIN";
  const isManagerRole = isSuperAdmin || currentRole === "BRANCH_ADMIN";

  const rawSections: AdminNavSection[] = [
    {
      key: "main",
      title: t("ទិដ្ឋភាពទូទៅ", "Overview"),
      shortTitle: "HOME",
      icon: LayoutDashboard,
      items: [
        {
          id: "overview",
          label: t("ទិដ្ឋភាពទូទៅ", "Dashboard Overview"),
          icon: LayoutDashboard,
          keywords: "dashboard overview home ទិដ្ឋភាពទូទៅ",
        },
      ],
    },
    {
      key: "inventory",
      title: t("ឃ្លាំង និងស្តុកយានយន្ត", "Inventory & Stock"),
      shortTitle: "STOCK",
      icon: Car,
      badge: inventoryList.length,
      badgeTone: "blue",
      items: [
        {
          id: "inventory",
          label: t("យានយន្ត និងឃ្លាំងស្តុក", "Vehicles & Warehouse"),
          icon: Car,
          badge: inventoryList.length,
          badgeTone: "blue",
          keywords: "inventory vehicles warehouse stock car ឃ្លាំង ឡាន",
        },
        {
          id: "history",
          label: t("ប្រវត្តិចលនាស្តុក", "Stock Audit Movements"),
          icon: History,
          keywords: "history movements audit log ប្រវត្តិ",
        },
      ],
    },
    {
      key: "sales",
      title: t("ការលក់ និងការកុម្ម៉ង់", "Sales & Orders"),
      shortTitle: "SALES",
      icon: ShoppingCart,
      badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
      badgeTone: "blue",
      items: [
        {
          id: "orders",
          label: t("ការកុម្ម៉ង់អតិថិជន", "Customer Orders"),
          icon: ShoppingCart,
          badge: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
          badgeTone: "blue",
          keywords: "orders sales booking ការកុម្ម៉ង់",
        },
        {
          id: "payment_tracking",
          label: t("តាមដានការទូទាត់", "Payment Tracking"),
          icon: CheckCircle,
          badge: ordersList.filter((o) => o.payment_status === "PAID").length || undefined,
          badgeTone: "neutral",
          keywords: "payment tracking paid unpaid bakong khqr ទូទាត់ ប្រាក់",
        },
        {
          id: "payments",
          label: t("បញ្ជរទូទាត់ POS", "POS Payment Desk"),
          icon: CreditCard,
          keywords: "pos payments cash desk ទូទាត់",
        },
        ...(isManagerRole
          ? [
              {
                id: "customers" as TabType,
                label: t("តាមដានអតិថិជន", "Customer Tracking"),
                icon: Users,
                badge: customersList.length,
                badgeTone: "neutral" as const,
                keywords: "customers tracking crm អតិថិជន",
              },
            ]
          : []),
      ],
    },
    {
      key: "finance",
      title: t("ហិរញ្ញវត្ថុ និងប្រាក់កម្ចី", "Finance & Loans"),
      shortTitle: "LOANS",
      icon: DollarSign,
      badge: pendingLoansCount + overdueSchedulesCount > 0 ? pendingLoansCount + overdueSchedulesCount : undefined,
      badgeTone: overdueSchedulesCount > 0 ? "rose" : "amber",
      items: [
        {
          id: "loans",
          label: t("សំណើបង់រំលស់", "Financing & Loans"),
          icon: DollarSign,
          badge: pendingLoansCount > 0 ? pendingLoansCount : undefined,
          badgeTone: "amber",
          keywords: "finance loans installment credit បង់រំលស់",
        },
        {
          id: "schedules",
          label: t("តារាងបង់ប្រាក់ប្រចាំខែ", "Payment Schedules"),
          icon: Calendar,
          badge: overdueSchedulesCount > 0 ? overdueSchedulesCount : undefined,
          badgeTone: "rose",
          keywords: "schedules overdue payment monthly តារាងបង់ប្រាក់",
        },
      ],
    },
    {
      key: "system",
      title: t("ប្រព័ន្ធ និងការកំណត់", "System & Settings"),
      shortTitle: "SYS",
      icon: SlidersHorizontal,
      items: [
        {
          id: "telegram",
          label: t("ការជូនដំណឹង Telegram", "Telegram Bot Alerts"),
          icon: Bot,
          keywords: "telegram bot alerts notification",
        },
        ...(isManagerRole
          ? [
              {
                id: "banners" as TabType,
                label: t("Banner & ទំព័រដើម", "Banners & Home"),
                icon: ImageIcon,
                badge: "All",
                badgeTone: "blue" as const,
                keywords: "banner hero slide home cards popular vehicles testimonials reviews កាត រូបភាព មតិយោបល់",
              },
              {
                id: "contact" as TabType,
                label: t("ទំនាក់ទំនង & សារ", "Contact & Inbox"),
                icon: Phone,
                keywords: "contact inbox message support hotline ទំនាក់ទំនង សារ",
              },
            ]
          : []),
        ...(isSuperAdmin
          ? [
              {
                id: "bakong" as TabType,
                label: t("តភ្ជាប់ Bakong KHQR", "Bakong KHQR API"),
                icon: Shield,
                badge: "NBC",
                badgeTone: "rose" as const,
                keywords: "bakong khqr qr nbc bank payment",
              },
              {
                id: "users" as TabType,
                label: t("បុគ្គលិក និងសិទ្ធិ", "Staff & Roles"),
                icon: UserCheck,
                badge: usersList.length,
                badgeTone: "neutral" as const,
                keywords: "staff users roles permissions បុគ្គលិក",
              },
            ]
          : []),
      ],
    },
  ];

  const visibleSections = rawSections.filter((section) => section.items.length > 0);
  const activeSection =
    visibleSections.find((section) => section.items.some((item) => item.id === activeTab)) ||
    visibleSections[0];
  const activeNavItem = activeSection?.items.find((item) => item.id === activeTab);

  // Remember last visited sub-tab per main category & support Ctrl+K Quick Jump
  useEffect(() => {
    if (activeSection) {
      setLastTabBySection((prev) =>
        prev[activeSection.key] === activeTab ? prev : { ...prev, [activeSection.key]: activeTab }
      );
    }
  }, [activeTab, activeSection?.key]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setQuickNavQuery("");
        setQuickNavOpen((prev) => !prev);
      } else if (e.key === "Escape" && quickNavOpen) {
        setQuickNavOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [quickNavOpen]);

  const handleSelectSection = (section: AdminNavSection) => {
    if (activeSection?.key === section.key) return;
    const remembered = lastTabBySection[section.key];
    const target =
      remembered && section.items.some((item) => item.id === remembered)
        ? remembered
        : section.items[0]?.id;
    if (target) setActiveTab(target);
  };

  const navBadgeClass = (tone?: AdminNavItem["badgeTone"], active?: boolean) => {
    if (active) return "bg-white/20 text-white";
    if (tone === "blue") return "bg-[#2563EB] text-white";
    if (tone === "amber") return "bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]";
    if (tone === "rose") return "bg-rose-100 text-rose-700 border border-rose-200";
    return "bg-[#E4E4E7] text-[#18181B]";
  };

  return (
    <div className="admin-obsidian h-screen w-full bg-[#EFF4FA] text-[#111113] flex font-sans antialiased overflow-hidden selection:bg-[#2563EB] selection:text-white relative">
      {/* ======================================================== */}
      {/* 1. LUNERA-STYLE CLEAN LIGHT SIDEBAR                      */}
      {/* ======================================================== */}
      <aside
        className={`${sidebarCollapsed ? "w-[76px]" : "w-[264px]"
          } h-screen bg-white border-r border-[#E4E4E7] flex flex-col justify-between shrink-0 select-none sticky top-0 z-30 transition-all duration-200 ${sidebarCollapsed ? "overflow-visible" : "overflow-y-auto sidebar-scroll"
          }`}
      >
        <div className="flex flex-col">
          {/* Top macOS Window Dots + Collapse Button */}
          <div
            className={`pt-4 pb-2 px-4 flex items-center ${sidebarCollapsed ? "justify-center flex-col gap-3" : "justify-between"
              }`}
          >
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F57]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#FEBC2E]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#28C840]" />
            </div>
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              title={sidebarCollapsed ? t("ពង្រីកម៉ឺនុយ", "Expand sidebar") : t("បង្រួមម៉ឺនុយ", "Collapse sidebar")}
              className="w-7 h-7 rounded-full bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#18181B] flex items-center justify-center transition-colors cursor-pointer shrink-0"
              aria-label="Toggle sidebar"
            >
              <ChevronRight
                className={`w-3.5 h-3.5 transition-transform duration-200 ${sidebarCollapsed ? "" : "rotate-180"
                  }`}
              />
            </button>
          </div>

          {/* Blue Circular Brand Emblem + AUTOCAR Wordmark */}
          <div
            className={`px-4 py-3 border-b border-[#E4E4E7] flex items-center ${sidebarCollapsed ? "justify-center" : "gap-3"
              }`}
          >
            <div
              onClick={toggleSidebarCollapsed}
              className="w-9 h-9 rounded-full bg-[#2563EB] text-white flex items-center justify-center shrink-0 cursor-pointer shadow-sm"
              title="AutoCar Admin"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 4 L19 19 H14.8 L12 13 L9.2 19 H5 Z" fill="#FFFFFF" stroke="none" />
              </svg>
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <svg
                  viewBox="0 0 262 32"
                  className="h-3.5 w-auto fill-[#111113]"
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
                <p className="text-[11px] text-[#71717A] truncate mt-1">Showroom Control</p>
              </div>
            )}
          </div>

          {sidebarCollapsed ? (
            <nav className="py-3 px-2 flex flex-col items-center gap-2">
              {visibleSections.map((section) => {
                const Icon = section.icon;
                const active = activeSection?.key === section.key;
                const showDotCount = typeof section.badge === "number" && section.badge > 0;
                return (
                  <div key={section.key} className="relative group">
                    <button
                      type="button"
                      onClick={() => handleSelectSection(section)}
                      className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                        active
                          ? "bg-[#09090B] text-white shadow-sm"
                          : "text-[#52525B] hover:text-[#09090B] hover:bg-[#F4F4F5]"
                      }`}
                      aria-label={section.title}
                    >
                      <Icon className="w-4.5 h-4.5" />
                      {showDotCount && (
                        <span
                          className={`absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-bold flex items-center justify-center ${
                            section.badgeTone === "rose"
                              ? "bg-rose-500 text-white"
                              : section.badgeTone === "amber"
                                ? "bg-amber-500 text-white"
                                : "bg-[#2563EB] text-white"
                          }`}
                        >
                          {section.badge}
                        </span>
                      )}
                    </button>
                    <span className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 px-3 py-1.5 rounded-full bg-[#09090B] text-white text-xs font-semibold whitespace-nowrap shadow-lg opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all z-50">
                      {section.title}
                      {section.badge !== undefined ? ` (${section.badge})` : ""}
                    </span>
                  </div>
                );
              })}
            </nav>
          ) : (
            <nav className="px-3 py-4 space-y-1.5 text-xs">
              <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#71717A]">
                {t("ម៉ឺនុយគោល", "MAIN NAVIGATION")}
              </div>
              {visibleSections.map((section) => {
                const Icon = section.icon;
                const active = activeSection?.key === section.key;
                return (
                  <button
                    key={section.key}
                    type="button"
                    onClick={() => handleSelectSection(section)}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl transition-all cursor-pointer ${
                      active
                        ? "bg-[#09090B] text-white font-semibold shadow-sm"
                        : "text-[#3F3F46] hover:text-[#09090B] hover:bg-[#F4F4F5]"
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? "text-white" : "text-[#71717A]"
                        }`}
                      />
                      <span className="truncate text-[14px]">{section.title}</span>
                    </span>
                    {section.badge !== undefined && (
                      <span
                        className={`shrink-0 ml-2 min-w-[20px] h-[18px] px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center ${navBadgeClass(
                          section.badgeTone,
                          active
                        )}`}
                      >
                        {section.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        {/* Bottom User Profile & Exit */}
        <div className="p-3 border-t border-[#E4E4E7] bg-[#FAFAFA]">
          {/* User profile & Exit */}
          <div className={`flex items-center ${sidebarCollapsed ? "justify-center flex-col gap-2" : "justify-between"} text-xs`}>
            <div className="flex items-center gap-2.5 overflow-hidden">
              <img
                src="/admin-avatar.jpg"
                alt={currentRole}
                className="w-8 h-8 rounded-full object-cover border border-[#E4E4E7] shrink-0"
              />
              {!sidebarCollapsed && (
                <div className="truncate">
                  <p className="font-semibold text-[#111113] text-[12px] truncate">
                    {currentRole === "SUPER_ADMIN" ? t("អ្នកគ្រប់គ្រងជាន់ខ្ពស់", "Super Admin") : t("ប្រធានសាខា", "Branch Admin")}
                  </p>
                  <p className="text-[10px] text-[#71717A] font-medium uppercase">{currentRole}</p>
                </div>
              )}
            </div>
            <button
              onClick={onExitAdmin}
              title="Logout / Exit"
              className="p-1.5 rounded-lg text-[#71717A] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ======================================================== */}
      {/* 2. MAIN CONTENT AREA (Lunera Light Canvas)               */}
      {/* ======================================================== */}
      <main className="flex-1 h-screen flex flex-col min-w-0 overflow-y-auto overflow-x-hidden relative z-10 bg-transparent">
        {/* Top Header Bar (comfortable floating card with breathing room) */}
        <div className="sticky top-0 z-20 px-5 pt-3 pb-1 pointer-events-none">
          <header className="pointer-events-auto w-full min-h-[68px] px-6 py-3 rounded-2xl bg-white/95 backdrop-blur-xl border border-[#E4E4E7] shadow-sm grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-5">
          {/* Left: Section Icon + Page Title */}
          <div className="flex items-center gap-3 min-w-0">
            {activeSection && (() => {
              const HeaderIcon = activeSection.icon;
              return (
                <span className="w-9 h-9 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                  <HeaderIcon className="w-4 h-4" />
                </span>
              );
            })()}
            <h1 className="text-[17px] font-bold text-[#111113] tracking-[-0.02em] truncate">
                {activeTab === "overview" && t("ប្រតិបត្តិការឃ្លាំង និងសាខាលក់រថយន្ត", "Warehouse & Showroom Operations")}
                {activeTab === "inventory" && t("ស្តុកយានយន្ត និងផលិតផល ១០០%", "Vehicles & Warehouse Inventory")}
                {activeTab === "transfers" && t("ការផ្ទេរស្តុករវាងសាខា", "Inter-Branch Stock Transfers")}
                {activeTab === "history" && t("កំណត់ត្រាចលនាស្តុក", "Audit Log & Stock Movements")}
                {activeTab === "orders" && t("ការកុម្ម៉ង់ និងការកក់របស់អតិថិជន", "Customer Orders & Reservations")}
                {activeTab === "payment_tracking" && t("តាមដានការទូទាត់ប្រាក់របស់អតិថិជន", "Customer Payment Tracking")}
                {activeTab === "payments" && t("បញ្ជរទូទាត់ប្រាក់ POS", "Point of Sale (POS) Payment Desk")}
                {activeTab === "tradein" && t("ការវាយតម្លៃដោះដូររថយន្ត", "Trade-In Vehicle Valuations")}
                {activeTab === "customers" && t("គណនី និងការតាមដានអតិថិជន", "Customer Accounts & Activity Tracking")}
                {activeTab === "loans" && t("សំណើប្រាក់កម្ចីបង់រំលស់", "Installment Financing Loans")}
                {activeTab === "schedules" && t("តារាងកាលវិភាគបង់ប្រាក់ប្រចាំខែ", "Customer Monthly Payment Schedules")}
                {activeTab === "telegram" && t("ការតាមដានប្រព័ន្ធ Telegram", "Telegram Dispatch Monitor")}
                {activeTab === "bakong" && t("ការតភ្ជាប់ Bakong Open API & KHQR", "Bakong Open API & KHQR Settings")}
                {activeTab === "banners" && t("គ្រប់គ្រង Banner & ទំព័រដើមទាំងអស់", "Banners & Home Content Hub")}
                {activeTab === "contact" && t("គ្រប់គ្រងទំព័រទំនាក់ទំនង & សារអតិថិជន", "Contact Page & Customer Inbox")}
                {activeTab === "users" && t("គណនីបុគ្គលិក និងសិទ្ធិប្រើប្រាស់", "Staff Accounts & Role Permissions")}
                {activeTab === "categories" && t("ប្រភេទ ម៉ាក និងល្បឿន Marquee", "Categories, Brands & Marquee Speed Controls")}
              </h1>
          </div>

          {/* Center: Quick Jump Search Pill with Animated Text */}
          <div className="hidden md:flex justify-center">
            <button
              type="button"
              onClick={() => {
                setQuickNavQuery("");
                setQuickNavOpen(true);
              }}
              title={t("ស្វែងរកមុខងាររហ័ស (Ctrl+K)", "Quick Jump to Any Feature (Ctrl+K)")}
              className="w-[340px] lg:w-[400px] px-4 py-2.5 rounded-full border border-[#E4E4E7] bg-[#F4F4F5] hover:bg-[#EAEAEF] text-[#111113] transition-all text-[13px] font-medium flex items-center justify-between gap-2.5 cursor-pointer"
            >
              <span className="flex items-center gap-2.5 min-w-0 overflow-hidden">
                <Search className="w-4 h-4 text-[#2563EB] shrink-0" />
                <span
                  key={headerSearchHintIdx}
                  className="truncate text-[#52525B] animate-[fadeIn_0.35s_ease-out]"
                >
                  {[
                    t("ស្វែងរកមុខងារ ឬ លេខកុម្ម៉ង់...", "Search features, orders, customers..."),
                    t("ស្វែងរក #VH / #LN ការកុម្ម៉ង់...", "Search #VH / #LN orders..."),
                    t("ស្វែងរក ឈ្មោះអតិថិជន / ទូរស័ព្ទ...", "Search customers or phone..."),
                    t("ស្វែងរក រថយន្ត / ម៉ាក / SKU...", "Search vehicles, brands, SKU..."),
                    t("បើក តារាងបង់ប្រាក់ប្រចាំខែ...", "Jump to Payment Schedules..."),
                  ][headerSearchHintIdx]}
                </span>
              </span>
              <kbd className="shrink-0 px-2 py-0.5 text-[10.5px] rounded-full bg-white text-[#52525B] border border-[#E4E4E7] font-semibold">
                Ctrl+K
              </kbd>
            </button>
          </div>

          {/* Right: Mobile Search, Language Switcher, Refresh */}
          <div className="flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setQuickNavQuery("");
                setQuickNavOpen(true);
              }}
              title={t("ស្វែងរកមុខងាររហ័ស (Ctrl+K)", "Quick Jump (Ctrl+K)")}
              className="md:hidden w-10 h-10 rounded-full border border-[#E4E4E7] bg-[#F4F4F5] text-[#111113] hover:bg-[#E4E4E7] transition-all flex items-center justify-center cursor-pointer"
            >
              <Search className="w-4 h-4 text-[#2563EB]" />
            </button>

            <LanguageToggle variant="light" compact />

            <button
              onClick={async () => {
                await fetchOrdersAndData(false);
                notifySuccess(t("បានធ្វើបច្ចុប្បន្នភាពទិន្នន័យពី Cloud រួចរាល់។", "Data refreshed from Supabase Cloud."));
              }}
              disabled={isRefreshing}
              title={t("ធ្វើបច្ចុប្បន្នភាពទិន្នន័យ", "Refresh data from Cloud")}
              className="w-10 h-10 rounded-full border border-[#E4E4E7] bg-[#F4F4F5] text-[#111113] hover:bg-[#E4E4E7] transition-all flex items-center justify-center cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin text-[#2563EB]" : ""}`} />
            </button>
          </div>
          </header>
        </div>

        {/* Sub-Feature Floating Pill Head Navbar (Lunera-style, visible when active category has 2+ features) */}
        {activeSection && activeSection.items.length > 1 && (() => {
          const SectionIcon = activeSection.icon;
          return (
            <div
              className="sticky top-[84px] z-10 px-6 py-2.5 flex justify-center pointer-events-none"
              style={{
                background:
                  "linear-gradient(to bottom, rgba(239, 244, 250, 0.94) 0%, rgba(239, 244, 250, 0.65) 70%, rgba(239, 244, 250, 0) 100%)",
              }}
            >
              <nav
                aria-label={activeSection.title}
                style={{
                  backgroundColor: "#FFFFFF",
                  color: "#111113",
                  boxShadow: "0 12px 32px -8px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.2)",
                }}
                className="pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full max-w-full overflow-x-auto no-scrollbar"
              >
                {/* Category Label Badge (left side, like brand mark) */}
                <div
                  className="hidden md:flex items-center gap-2 pl-1.5 pr-3.5 py-1 mr-0.5 shrink-0"
                  style={{ borderRight: "1px solid #E4E4E7" }}
                >
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                    style={{ backgroundColor: "#2563EB", color: "#FFFFFF" }}
                  >
                    <SectionIcon className="w-3.5 h-3.5" />
                  </span>
                  <span
                    className="text-xs font-bold tracking-tight whitespace-nowrap"
                    style={{ color: "#111113" }}
                  >
                    {activeSection.title}
                  </span>
                </div>

                {/* Feature Tabs */}
                {activeSection.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      style={
                        active
                          ? { backgroundColor: "#09090B", color: "#FFFFFF" }
                          : { backgroundColor: "transparent", color: "#3F3F46" }
                      }
                      className={`shrink-0 flex items-center gap-1.5 rounded-full text-[13px] transition-all cursor-pointer ${
                        active
                          ? "px-4 py-1.5 font-semibold shadow-sm"
                          : "px-3.5 py-1.5 font-medium hover:bg-[#F4F4F5] hover:text-[#09090B]"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="whitespace-nowrap">{item.label}</span>
                      {item.badge !== undefined && (
                        <span
                          className="min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center"
                          style={
                            active
                              ? { backgroundColor: "rgba(255, 255, 255, 0.22)", color: "#FFFFFF" }
                              : { backgroundColor: "#E4E4E7", color: "#18181B" }
                          }
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>
          );
        })()}

        {/* Quick Jump Command Modal (Ctrl+K) */}
        {quickNavOpen && (() => {
          const q = quickNavQuery.trim().toLowerCase();
          const filteredSections = visibleSections
            .map((section) => ({
              ...section,
              matchedItems: section.items.filter(
                (item) =>
                  !q ||
                  item.label.toLowerCase().includes(q) ||
                  item.keywords.toLowerCase().includes(q) ||
                  section.title.toLowerCase().includes(q)
              ),
            }))
            .filter((section) => section.matchedItems.length > 0);
          const firstMatch = filteredSections[0]?.matchedItems[0];

          const matchedOrders = q
            ? ordersList
                .filter(
                  (o) =>
                    o.order_no?.toLowerCase().includes(q) ||
                    o.customer_name?.toLowerCase().includes(q) ||
                    o.customer_phone?.toLowerCase().includes(q) ||
                    o.status?.toLowerCase().includes(q) ||
                    o.payment_status?.toLowerCase().includes(q)
                )
                .slice(0, 6)
            : [];

          const matchedCustomers = q
            ? customersList
                .filter(
                  (c) =>
                    c.full_name?.toLowerCase().includes(q) ||
                    c.phone?.toLowerCase().includes(q) ||
                    c.email?.toLowerCase().includes(q) ||
                    c.national_id?.toLowerCase().includes(q)
                )
                .slice(0, 5)
            : [];

          const matchedVehicles = q
            ? inventoryList
                .filter(
                  (v) =>
                    v.product_name?.toLowerCase().includes(q) ||
                    v.product_id?.toLowerCase().includes(q)
                )
                .slice(0, 5)
            : [];

          const matchedLoans = q
            ? installmentsList
                .filter(
                  (l) =>
                    l.customer_name?.toLowerCase().includes(q) ||
                    l.order_no?.toLowerCase().includes(q) ||
                    l.status?.toLowerCase().includes(q)
                )
                .slice(0, 4)
            : [];

          const hasAnyResult =
            filteredSections.length > 0 ||
            matchedOrders.length > 0 ||
            matchedCustomers.length > 0 ||
            matchedVehicles.length > 0 ||
            matchedLoans.length > 0;

          return (
            <div
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-start justify-center pt-16 px-4"
              onClick={() => setQuickNavOpen(false)}
            >
              <div
                style={{ backgroundColor: "#FFFFFF", color: "#111113", borderColor: "#E4E4E7" }}
                className="w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  style={{ borderBottom: "1px solid #E4E4E7" }}
                  className="flex items-center gap-2.5 px-4 py-3.5"
                >
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                    style={{ backgroundColor: "#2563EB", color: "#FFFFFF" }}
                  >
                    <Search className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="text"
                    autoFocus
                    value={quickNavQuery}
                    onChange={(e) => setQuickNavQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        if (firstMatch) {
                          e.preventDefault();
                          setActiveTab(firstMatch.id);
                          setQuickNavOpen(false);
                        } else if (matchedOrders[0]) {
                          e.preventDefault();
                          setPaymentSearchQuery(matchedOrders[0].order_no);
                          setActiveTab("payment_tracking");
                          setQuickNavOpen(false);
                        } else if (matchedCustomers[0]) {
                          e.preventDefault();
                          setActiveTab("customers");
                          setQuickNavOpen(false);
                        } else if (matchedVehicles[0]) {
                          e.preventDefault();
                          setActiveTab("inventory");
                          setQuickNavOpen(false);
                        } else if (matchedLoans[0]) {
                          e.preventDefault();
                          setActiveTab("loans");
                          setQuickNavOpen(false);
                        }
                      }
                    }}
                    placeholder={t(
                      "ស្វែងរកមុខងារ, លេខកុម្ម៉ង់ (#VH/#LN), ឈ្មោះអតិថិជន, ទូរស័ព្ទ, ឬរថយន្ត...",
                      "Search features, orders (#VH/#LN), customers, phone, or vehicles..."
                    )}
                    style={{ backgroundColor: "transparent", color: "#111113", border: "none" }}
                    className="flex-1 text-sm font-medium outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setQuickNavOpen(false)}
                    style={{ backgroundColor: "#F4F4F5", color: "#3F3F46", border: "1px solid #E4E4E7" }}
                    className="px-2.5 py-1 rounded-full text-[10px] font-bold hover:opacity-80 cursor-pointer"
                  >
                    ESC
                  </button>
                </div>

                <div className="max-h-[420px] overflow-y-auto p-3 space-y-4">
                  {!hasAnyResult ? (
                    <div className="py-10 text-center text-xs" style={{ color: "#71717A" }}>
                      {t("រកមិនឃើញទិន្នន័យ ឬមុខងារដែលត្រូវនឹងការស្វែងរកទេ។", "No matching features, orders, customers, or vehicles found.")}
                    </div>
                  ) : (
                    <>
                      {/* 1. Matched Orders */}
                      {matchedOrders.length > 0 && (
                        <div className="space-y-1">
                          <div
                            className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider flex items-center justify-between"
                            style={{ color: "#2563EB" }}
                          >
                            <span>{t("ការកុម្ម៉ង់អតិថិជន (Orders)", "Customer Orders")}</span>
                            <span>{matchedOrders.length}</span>
                          </div>
                          {matchedOrders.map((o) => (
                            <div
                              key={o.id}
                              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs hover:bg-[#F4F4F5] transition-all gap-3"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setPaymentSearchQuery(o.order_no);
                                  setPaymentStatusFilter("ALL");
                                  setActiveTab("payment_tracking");
                                  setQuickNavOpen(false);
                                }}
                                className="flex-1 flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                              >
                                <ShoppingCart className="w-4 h-4 text-[#2563EB] shrink-0" />
                                <div className="min-w-0">
                                  <div className="font-bold text-[#111113] truncate">
                                    #{o.order_no} • {o.customer_name || t("អតិថិជន", "Customer")}
                                  </div>
                                  <div className="text-[11px] text-[#71717A] font-mono truncate">
                                    {o.customer_phone || "-"} • ${Number(o.total_amount || 0).toLocaleString()} • {o.payment_status || "UNPAID"} ({o.status})
                                  </div>
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setActivePaymentReceipt({
                                    receiptNo: `REC-${o.order_no}`,
                                    orderNo: o.order_no,
                                    customerName: o.customer_name || "Customer",
                                    customerPhone: o.customer_phone,
                                    branchName: o.branch_name,
                                    itemLabel:
                                      (o as any).vehicle_name ||
                                      (o as any).items?.map((i: any) => i.item_name || i.product_name).filter(Boolean).join(", ") ||
                                      "Vehicle Order Payment",
                                    amount: Number(o.paid_amount || o.total_amount || 0),
                                    paymentMethod: o.payment_method,
                                    paymentStatus: o.payment_status || o.status,
                                    paidAt: o.created_at,
                                  });
                                  setQuickNavOpen(false);
                                }}
                                className="shrink-0 px-2.5 py-1 rounded-full bg-[#09090B] text-white text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer hover:opacity-90"
                              >
                                <Printer className="w-3 h-3" />
                                <span>{t("វិក្កយបត្រ", "Receipt")}</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* 2. Matched Customers */}
                      {matchedCustomers.length > 0 && (
                        <div className="space-y-1">
                          <div
                            className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider flex items-center justify-between"
                            style={{ color: "#047857" }}
                          >
                            <span>{t("អតិថិជន (Customers)", "Customers")}</span>
                            <span>{matchedCustomers.length}</span>
                          </div>
                          {matchedCustomers.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setActiveTab("customers");
                                setQuickNavOpen(false);
                              }}
                              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs hover:bg-[#F4F4F5] transition-all cursor-pointer text-left"
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <Users className="w-4 h-4 text-emerald-600 shrink-0" />
                                <span className="min-w-0">
                                  <span className="block font-bold text-[#111113] truncate">{c.full_name}</span>
                                  <span className="block text-[11px] text-[#71717A] font-mono truncate">
                                    {c.phone || c.email} • {c.total_orders || 0} {t("ការបញ្ជាទិញ", "orders")}
                                  </span>
                                </span>
                              </span>
                              <span className="text-[11px] font-mono font-bold text-[#111113] shrink-0">
                                ${Number(c.total_spent || 0).toLocaleString()}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {/* 3. Matched Vehicles */}
                      {matchedVehicles.length > 0 && (
                        <div className="space-y-1">
                          <div
                            className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider flex items-center justify-between"
                            style={{ color: "#7C3AED" }}
                          >
                            <span>{t("យានយន្ត និងស្តុក (Vehicles)", "Vehicles & Inventory")}</span>
                            <span>{matchedVehicles.length}</span>
                          </div>
                          {matchedVehicles.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => {
                                setActiveTab("inventory");
                                setQuickNavOpen(false);
                              }}
                              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs hover:bg-[#F4F4F5] transition-all cursor-pointer text-left"
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <Car className="w-4 h-4 text-purple-600 shrink-0" />
                                <span className="min-w-0">
                                  <span className="block font-bold text-[#111113] truncate">{v.product_name}</span>
                                  <span className="block text-[11px] text-[#71717A] font-mono truncate">
                                    {t("សល់", "Avail")}: {v.available_qty ?? v.quantity} • {t("កក់", "Reserved")}: {v.reserved_qty || 0}
                                  </span>
                                </span>
                              </span>
                              <span className="text-[11px] font-mono font-bold text-[#2563EB] shrink-0">
                                {v.quantity} {t("គ្រឿង", "units")}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {/* 4. Matched Installment Loans */}
                      {matchedLoans.length > 0 && (
                        <div className="space-y-1">
                          <div
                            className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider flex items-center justify-between"
                            style={{ color: "#1D4ED8" }}
                          >
                            <span>{t("ប្រាក់កម្ចីបង់រំលស់ (Loans)", "Installment Loans")}</span>
                            <span>{matchedLoans.length}</span>
                          </div>
                          {matchedLoans.map((l) => (
                            <button
                              key={l.id}
                              type="button"
                              onClick={() => {
                                if (l.status === "APPROVED" && l.order_no) {
                                  setSelectedScheduleOrder(l.order_no);
                                  setActiveTab("schedules");
                                } else {
                                  setActiveTab("loans");
                                }
                                setQuickNavOpen(false);
                              }}
                              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs hover:bg-[#F4F4F5] transition-all cursor-pointer text-left"
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <DollarSign className="w-4 h-4 text-blue-600 shrink-0" />
                                <span className="min-w-0">
                                  <span className="block font-bold text-[#111113] truncate">
                                    {l.customer_name} {l.order_no ? `(#${l.order_no})` : ""}
                                  </span>
                                  <span className="block text-[11px] text-[#71717A] font-mono truncate">
                                    ${Number(l.loan_amount || 0).toLocaleString()} • {l.term_months} {t("ខែ", "mos")} • {l.status}
                                  </span>
                                </span>
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {/* 5. Matched Admin Features */}
                      {filteredSections.map((section) => (
                        <div key={section.key} className="space-y-1">
                          <div
                            className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider"
                            style={{ color: "#71717A" }}
                          >
                            {section.title}
                          </div>
                          {section.matchedItems.map((item) => {
                            const ItemIcon = item.icon;
                            const isCurr = activeTab === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  setActiveTab(item.id);
                                  setQuickNavOpen(false);
                                }}
                                style={
                                  isCurr
                                    ? { backgroundColor: "#09090B", color: "#FFFFFF" }
                                    : { backgroundColor: "transparent", color: "#18181B" }
                                }
                                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs transition-all cursor-pointer ${
                                  isCurr ? "font-semibold shadow-sm" : "font-medium hover:bg-[#F4F4F5]"
                                }`}
                              >
                                <span className="flex items-center gap-2.5">
                                  <ItemIcon
                                    className={`w-4 h-4 shrink-0 ${isCurr ? "text-white" : "text-[#52525B]"}`}
                                  />
                                  <span>{item.label}</span>
                                </span>
                                {item.badge !== undefined && (
                                  <span
                                    className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                                    style={
                                      isCurr
                                        ? { backgroundColor: "rgba(255, 255, 255, 0.2)", color: "#FFFFFF" }
                                        : { backgroundColor: "#F4F4F5", color: "#18181B", border: "1px solid #E4E4E7" }
                                    }
                                  >
                                    {item.badge}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </>
                  )}
                </div>

                <div
                  style={{ borderTop: "1px solid #E4E4E7", backgroundColor: "#FAFAFA", color: "#71717A" }}
                  className="px-4 py-2 text-[10px] font-medium flex items-center justify-between"
                >
                  <span>{t("ស្វែងរកបានទាំង មុខងារ, ការកុម្ម៉ង់, អតិថិជន, រថយន្ត និងកម្ចី", "Search features, orders, customers, vehicles & loans")}</span>
                  <span>{t("Ctrl+K ដើម្បីបើក/បិទ", "Ctrl+K to toggle")}</span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Global Feedback Alert */}
        {apiError && (
          <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-rose-950/60 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="font-semibold">{apiError}</span>
            </div>
            <button onClick={() => setApiError("")} className="text-rose-500 hover:text-rose-800 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
        {successMsg && (
          <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">{successMsg}</span>
            </div>
            <button onClick={() => setSuccessMsg("")} className="text-emerald-500 hover:text-emerald-800 cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="p-4 sm:p-5 space-y-4">
          {/* ======================================================== */}
          {/* 1. VIEW: DASHBOARD OVERVIEW (Executive Command Center) */}
          {/* ======================================================== */}
          {activeTab === "overview" && (
            <div className="space-y-4">
              {/* Top Segmented KPI Card (Reference RWA Glass Style) */}
              <div className="bg-[#0c101b]/90 border border-white/[0.08] p-3.5 sm:p-4 rounded-2xl shadow-xl backdrop-blur-md">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div>
                      <h3 className="text-sm font-bold text-white tracking-tight">{t("ទិដ្ឋភាពទូទៅនៃឃ្លាំង និងស្តុករថយន្ត", "Warehouse & Fleet Overview")}</h3>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500 font-medium font-mono">{t("ធ្វើបច្ចុប្បន្នភាពចុងក្រោយ", "Last updated")}: {t("ថ្ងៃនេះ", "Today")}</span>
                </div>

                {/* 4 Connected KPI Columns */}
                <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-white/[0.06] gap-3 md:gap-0">
                  <div className="py-1 md:py-0 md:px-4 first:pl-0">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                      <Car className="w-3.5 h-3.5 text-blue-400" />
                      <span>{t("រថយន្តក្នុងស្តុកសរុប", "Vehicles inside")}</span>
                    </div>
                    <div className="mt-1.5">
                      <span className="text-2xl font-black text-white tracking-tight">{totalVehiclesInStock}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 font-medium">{filteredInventory.length} {t("ម៉ូដែលមានក្នុងស្តុក", "model variants available")}</p>
                  </div>

                  <div className="py-1 md:py-0 md:px-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                      <ShoppingCart className="w-3.5 h-3.5 text-indigo-400" />
                      <span>{t("ការដឹកជញ្ជូន និងកុម្ម៉ង់សរុប", "Total shipments & orders")}</span>
                    </div>
                    <div className="mt-1.5">
                      <span className="text-2xl font-black text-white tracking-tight">{filteredOrders.length}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 font-medium">{pendingOrdersCount} {t("កំពុងរង់ចាំដឹកជញ្ជូន", "pending delivery")}</p>
                  </div>

                  <div className="py-1 md:py-0 md:px-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                      <DollarSign className="w-3.5 h-3.5 text-purple-400" />
                      <span>{t("កម្ចីបង់រំលស់សកម្ម", "Active financing loans")}</span>
                    </div>
                    <div className="mt-1.5">
                      <span className="text-2xl font-black text-white tracking-tight">{filteredLoans.length}</span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 font-medium">{pendingLoansCount} {t("កំពុងរង់ចាំពិនិត្យ", "awaiting credit review")}</p>
                  </div>

                  <div className="py-1 md:py-0 md:px-4 last:pr-0">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                      <Clock className="w-3.5 h-3.5 text-rose-400" />
                      <span>{t("ការជូនដំណឹងបង់យឺត", "Overdue payment alerts")}</span>
                    </div>
                    <div className="mt-1.5">
                      <span className="text-2xl font-black text-rose-400 tracking-tight">
                        {overdueSchedulesCount < 10 ? `0${overdueSchedulesCount}` : overdueSchedulesCount}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 font-medium">{t("រួចរាល់សម្រាប់រំលឹកតាម Telegram", "Ready for Telegram reminder")}</p>
                  </div>
                </div>
              </div>

              {/* Recent Customer Orders (Full Width) */}
              <div className="bg-[#0c101b]/90 border border-white/[0.08] rounded-2xl overflow-hidden shadow-xl backdrop-blur-md flex flex-col justify-between">
                  <div>
                    <div className="p-3.5 border-b border-white/[0.06] flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-bold text-white">{t("ការកុម្ម៉ង់ថ្មីៗរបស់អតិថិជន", "Recent Customer Orders")}</h4>
                        <p className="text-xs text-slate-400 mt-0.5">{t("ការកក់ និងការលក់រថយន្តចុងក្រោយតាមសាខា", "Latest vehicle bookings and sales across showrooms")}</p>
                      </div>
                      <button
                        onClick={() => setActiveTab("orders")}
                        className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <span>{t(`មើលការកុម្ម៉ង់ទាំងអស់ (${filteredOrders.length})`, `View All Orders (${filteredOrders.length})`)}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#0e1322] text-slate-400 font-bold uppercase tracking-wider text-[11px] border-b border-white/[0.06]">
                          <tr>
                            <th className="py-2.5 px-3.5">{t("លេខកុម្ម៉ង់", "Order ID")}</th>
                            <th className="py-2.5 px-3">{t("អតិថិជន", "Customer")}</th>
                            <th className="py-2.5 px-3">{t("សាខា", "Branch")}</th>
                            <th className="py-2.5 px-3 text-right">{t("ទឹកប្រាក់", "Amount")}</th>
                            <th className="py-2.5 px-3 text-center">{t("ការទូទាត់", "Payment")}</th>
                            <th className="py-2.5 px-3 text-center">{t("ស្ថានភាព", "Status")}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.04] text-slate-200">
                          {filteredOrders.slice(0, 5).map((o) => (
                            <tr key={o.id} className="hover:bg-white/[0.02] transition-colors">
                              <td className="py-2.5 px-3.5 font-mono font-bold text-blue-400">#{o.order_no}</td>
                              <td className="py-2.5 px-3">
                                <span className="font-bold text-white block truncate max-w-[120px]">{o.customer_name}</span>
                                <span className="text-[10px] text-slate-400 font-mono">{o.customer_phone}</span>
                              </td>
                              <td className="py-2.5 px-3 text-slate-400 truncate max-w-[110px]">{o.branch_name}</td>
                              <td className="py-2.5 px-3 text-right font-mono font-bold text-white">
                                ${o.total_amount?.toLocaleString()}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${o.payment_status === "PAID" ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" : "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                                    }`}
                                >
                                  {o.payment_status || "UNPAID"}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${o.status === "COMPLETED"
                                      ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                      : o.status === "CONFIRMED"
                                        ? "bg-blue-500/15 text-blue-400 border border-blue-500/30"
                                        : o.status === "CANCELLED"
                                          ? "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                                          : "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                                    }`}
                                >
                                  {o.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                          {filteredOrders.length === 0 && (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-slate-500">
                                <ShoppingCart className="w-8 h-8 mx-auto mb-1 opacity-25 text-slate-500" />
                                <p className="font-medium text-xs">{t("មិនទាន់មានការកុម្ម៉ង់ថ្មីៗទេ", "No recent customer orders")}</p>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="p-2.5 bg-[#0e1322]/60 border-t border-white/[0.06] flex items-center justify-between text-xs">
                    <span className="text-[11px] text-slate-400 font-medium">
                      {t("កំពុងបង្ហាញ ៥ កុម្ម៉ង់ចុងក្រោយ", "Showing latest 5 orders")}
                    </span>
                    <span className="text-slate-400 text-xs">
                      {t("ទំហំលក់សរុប", "Total Sales Volume")}: <strong className="text-white font-bold font-mono">${totalOrdersAmount.toLocaleString()}</strong>
                    </span>
                  </div>
              </div>

              {/* Bottom 2 Smart Cards: Low Stock Warning & Recent Movements */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Low Stock Warning Card */}
                <div className="bg-[#0c101b]/90 border border-white/[0.08] p-4 rounded-2xl shadow-xl backdrop-blur-md">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#2563EB] animate-pulse shadow-[0_0_8px_rgba(37,99,235,0.45)]"></span>
                      <h4 className="text-sm font-bold text-white">{t("ការព្រមានស្តុកជិតអស់", "Low Stock & Restock Warnings")}</h4>
                    </div>
                    <span className="text-[11px] font-bold text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded-full border border-amber-500/30">
                      {lowStockItems.length} {t("មុខ", "Variants")}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {lowStockItems.slice(0, 3).map((item) => {
                      const avail = item.available_qty ?? (item.quantity - (item.reserved_qty || 0));
                      return (
                        <div key={item.id} className="flex items-center justify-between p-2.5 rounded-xl bg-[#0e1322]/80 border border-white/[0.06] text-xs">
                          <div className="truncate max-w-[180px]">
                            <p className="font-bold text-white truncate">{item.product_name}</p>
                            <p className="text-[10px] text-slate-400 truncate">{item.branch_name}</p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-xs font-bold text-amber-400 bg-amber-500/15 px-2 py-0.5 rounded border border-amber-500/30">
                              {avail} {t("នៅសល់", "in stock")}
                            </span>
                            <button
                              onClick={() => {
                                setStockProductID(item.product_id);
                                setStockModalOpen(true);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 text-[11px] font-bold border border-white/10 shadow-2xs cursor-pointer"
                            >
                              {t("+ បន្ថែមស្តុក", "+ Stock")}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                    {lowStockItems.length === 0 && (
                      <div className="py-6 text-center text-slate-500">
                        <CheckCircle className="w-6 h-6 text-emerald-400 mx-auto mb-1 opacity-60" />
                        <p className="text-xs font-medium text-slate-400">{t("ស្តុករថយន្តទាំងអស់នៅមានគ្រប់គ្រាន់", "All vehicles are well-stocked above thresholds")}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Recent Stock Audit Ledger */}
                <div className="bg-[#0c101b]/90 border border-white/[0.08] p-4 rounded-2xl shadow-xl backdrop-blur-md">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <History className="w-4 h-4 text-blue-400" />
                      <h4 className="text-sm font-bold text-white">{t("ចលនាស្តុកថ្មីៗ", "Recent Stock Movements")}</h4>
                    </div>
                    <button
                      onClick={() => setActiveTab("history")}
                      className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer"
                    >
                      <span>{t("ប្រវត្តិលម្អិត", "Audit Ledger")}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2">
                    {filteredMovements.slice(0, 3).map((m) => (
                      <div key={m.id} className="flex items-center justify-between p-2.5 rounded-xl bg-[#0e1322]/80 border border-white/[0.06] text-xs">
                        <div className="truncate max-w-[180px]">
                          <p className="font-bold text-white truncate">{m.product_name}</p>
                          <p className="text-[10px] text-slate-500 font-mono">{m.created_at?.slice(0, 16).replace("T", " ")}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${m.transaction_type === "INBOUND"
                                ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                                : m.transaction_type === "TRANSFER_OUT"
                                  ? "bg-indigo-500/15 text-indigo-400 border border-indigo-500/30"
                                  : "bg-blue-500/15 text-blue-400 border border-blue-500/30"
                              }`}
                          >
                            {m.transaction_type}
                          </span>
                          <span className="font-mono font-bold text-white">+{m.quantity}</span>
                        </div>
                      </div>
                    ))}
                    {filteredMovements.length === 0 && (
                      <div className="py-6 text-center text-slate-500">
                        <p className="text-xs font-medium">{t("មិនទាន់មានចលនាស្តុកថ្មីៗទេ", "No recent stock movements recorded")}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* 2. VIEW: VEHICLES & INVENTORY (Keep-Alive so modals/AI/drafts survive tab switches) */}
          {/* ======================================================== */}
          {visitedTabs.has("inventory") && (
            <div className={activeTab === "inventory" ? "" : "hidden"}>
              <AdminInventoryManager
                adminProducts={adminProductsList}
                inventory={inventoryList}
                categories={categories}
                selectedBranchId={selectedBranchId}
                token={token}
                currentRole={currentRole}
                onProductsChange={setAdminProductsList}
                onOpenAddUnit={() => setVehicleModalOpen(true)}
                onOpenAddPartsStock={() => setStockModalOpen(true)}
                onOpenTransfer={() => setTransferModalOpen(true)}
                onSuccess={notifySuccess}
                onError={setApiError}
              />
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW: INTER-BRANCH TRANSFERS */}
          {/* ======================================================== */}
          {activeTab === "transfers" && (
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Inter-Branch Stock Transfers</h3>
                </div>
                <button
                  onClick={() => setTransferModalOpen(true)}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ New Transfer</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600 font-extrabold uppercase tracking-wider text-xs border-b border-slate-200">
                    <tr>
                      <th className="py-4 px-6">Item Name</th>
                      <th className="py-4 px-5">From Branch</th>
                      <th className="py-4 px-5">To Branch</th>
                      <th className="py-4 px-5 text-center">Quantity</th>
                      <th className="py-4 px-5 text-center">Status</th>
                      <th className="py-4 px-5">Notes</th>
                      <th className="py-4 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {filteredTransfers.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-4 px-6 font-bold text-slate-900">{t.product_name}</td>
                        <td className="py-4 px-5 text-slate-600 font-medium">{t.from_branch_name}</td>
                        <td className="py-4 px-5 text-slate-600 font-medium">{t.to_branch_name}</td>
                        <td className="py-4 px-5 text-center font-mono font-black text-slate-900">{t.quantity}</td>
                        <td className="py-4 px-5 text-center">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold ${t.status === "COMPLETED"
                                ? "bg-emerald-50 text-emerald-700"
                                : t.status === "APPROVED"
                                  ? "bg-blue-50 text-blue-700"
                                  : t.status === "REJECTED"
                                    ? "bg-rose-50 text-rose-700"
                                    : "bg-amber-50 text-amber-700"
                              }`}
                          >
                            {t.status}
                          </span>
                        </td>
                        <td className="py-4 px-5 text-slate-500 truncate max-w-xs">{t.notes || "—"}</td>
                        <td className="py-4 px-6 text-right space-x-2">
                          {t.status === "PENDING" && currentRole !== "STAFF" && (
                            <>
                              <button
                                onClick={() => handleTransferAction(t.id, "approve")}
                                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleTransferAction(t.id, "reject")}
                                className="px-3.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 font-bold text-xs"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {t.status === "APPROVED" && (
                            <button
                              onClick={() => handleTransferAction(t.id, "receive")}
                              className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
                            >
                              Receive (Confirm)
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {filteredTransfers.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-slate-400 font-medium text-sm">
                          No pending stock transfers recorded.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW: STOCK AUDIT MOVEMENTS */}
          {/* ======================================================== */}
          {activeTab === "history" && (
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
              <div className="p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Stock Movements Audit Log</h3>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="bg-white border border-slate-200 text-sm px-3.5 py-2 rounded-xl text-slate-700 outline-none shadow-2xs font-medium"
                  />
                  <span className="text-sm text-slate-400 font-medium">to</span>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="bg-white border border-slate-200 text-sm px-3.5 py-2 rounded-xl text-slate-700 outline-none shadow-2xs font-medium"
                  />
                  <button
                    onClick={exportStockHistory}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-sm font-bold border border-slate-200 shadow-2xs cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600 font-extrabold uppercase tracking-wider text-xs border-b border-slate-200">
                    <tr>
                      <th className="py-4 px-6">Timestamp</th>
                      <th className="py-4 px-5">Branch</th>
                      <th className="py-4 px-5">Transaction Type</th>
                      <th className="py-4 px-5">Product Name</th>
                      <th className="py-4 px-5 text-center">Quantity</th>
                      <th className="py-4 px-6">Performed By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {filteredMovements.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-4 px-6 font-mono text-xs text-slate-500">{m.created_at?.slice(0, 19).replace("T", " ")}</td>
                        <td className="py-4 px-5 font-bold text-slate-800">{m.branch_name}</td>
                        <td className="py-4 px-5">
                          <span
                            className={`px-2.5 py-1 rounded-md text-xs font-bold ${m.transaction_type === "INBOUND"
                                ? "bg-emerald-50 text-emerald-700"
                                : m.transaction_type === "TRANSFER_OUT"
                                  ? "bg-indigo-50 text-indigo-700"
                                  : "bg-blue-50 text-blue-700"
                              }`}
                          >
                            {m.transaction_type}
                          </span>
                        </td>
                        <td className="py-4 px-5 font-bold text-slate-900">{m.product_name}</td>
                        <td className="py-4 px-5 text-center font-mono font-black text-slate-900">{m.quantity}</td>
                        <td className="py-4 px-6 text-slate-600 font-medium">{m.performed_by}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW: CUSTOMER ORDERS */}
          {/* ======================================================== */}
          {activeTab === "orders" && (
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">{t("ការលក់ និងការកក់របស់អតិថិជន", "Customer Sales & Reservations")}</h3>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600 font-extrabold uppercase tracking-wider text-xs border-b border-slate-200">
                    <tr>
                      <th className="py-4 px-6">{t("លេខកុម្ម៉ង់", "Order ID")}</th>
                      <th className="py-4 px-5">{t("ព័ត៌មានអតិថិជន", "Customer Details")}</th>
                      <th className="py-4 px-5">{t("សាខា", "Branch")}</th>
                      <th className="py-4 px-5 text-right">{t("ទឹកប្រាក់", "Order Value")}</th>
                      <th className="py-4 px-5 text-center">{t("ស្ថានភាពទូទាត់", "Payment Status")}</th>
                      <th className="py-4 px-5 text-center">{t("ស្ថានភាពកុម្ម៉ង់", "Fulfillment Status")}</th>
                      <th className="py-4 px-6 text-right">{t("កែប្រែស្ថានភាព", "Update Status")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-16 text-center text-slate-400">
                          <ShoppingCart className="w-10 h-10 mx-auto mb-2 opacity-30 text-slate-400" />
                          <p className="font-bold text-sm text-slate-700">{t("មិនមានការកុម្ម៉ង់ទេ", "No customer orders found")}</p>
                          <p className="text-xs text-slate-400 mt-1">{t("ការកុម្ម៉ង់ថ្មីៗរបស់អតិថិជននឹងបង្ហាញនៅទីនេះដោយស្វ័យប្រវត្តិ។", "Orders placed by customers will automatically appear here in real-time.")}</p>
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((o) => (
                        <tr key={o.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-4 px-6 font-mono font-black text-emerald-700">#{o.order_no}</td>
                          <td className="py-4 px-5">
                            <p className="font-bold text-slate-900">{o.customer_name}</p>
                            <p className="text-xs text-slate-400 font-mono mt-0.5">{o.customer_phone}</p>
                          </td>
                          <td className="py-4 px-5 text-slate-600 font-medium">{o.branch_name}</td>
                          <td className="py-4 px-5 text-right font-mono font-black text-slate-900">
                            ${o.total_amount?.toLocaleString()}
                          </td>
                          <td className="py-4 px-5 text-center">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-bold ${o.payment_status === "PAID" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                                }`}
                            >
                              {o.payment_status || "UNPAID"}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-center">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-bold ${o.status === "COMPLETED"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : o.status === "CONFIRMED"
                                    ? "bg-blue-50 text-blue-700"
                                    : o.status === "CANCELLED"
                                      ? "bg-rose-50 text-rose-700"
                                      : "bg-amber-50 text-amber-700"
                                }`}
                            >
                              {o.status}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-right">
                            <div className="inline-flex items-center gap-2 justify-end">
                              <button
                                type="button"
                                onClick={() =>
                                  setActivePaymentReceipt({
                                    receiptNo: `REC-${o.order_no}`,
                                    orderNo: o.order_no,
                                    customerName: o.customer_name || "Customer",
                                    customerPhone: o.customer_phone,
                                    branchName: o.branch_name,
                                    itemLabel:
                                      (o as any).vehicle_name ||
                                      (o as any).items?.map((i: any) => i.item_name || i.product_name).filter(Boolean).join(", ") ||
                                      "Vehicle Order Payment",
                                    amount: Number(o.paid_amount || o.total_amount || 0),
                                    paymentMethod: o.payment_method,
                                    paymentStatus: o.payment_status || o.status,
                                    paidAt: o.created_at,
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                                title="មើល & ព្រីនវិក្កយបត្រ"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>វិក្កយបត្រ</span>
                              </button>
                              <select
                                value={o.status}
                                onChange={(e) => handleUpdateOrderStatus(o.id, e.target.value)}
                                className="bg-slate-50 border border-slate-200 text-slate-800 text-xs px-3 py-1.5 rounded-xl outline-none font-bold cursor-pointer shadow-2xs"
                              >
                                <option value="PENDING">PENDING (រង់ចាំការបញ្ជាក់)</option>
                                <option value="CONFIRMED">CONFIRMED (បានយល់ព្រមលក់)</option>
                                <option value="PROCESSING">PROCESSING (កំពុងដឹកជញ្ជូន / In-Transit)</option>
                                <option value="READY_FOR_PICKUP">READY_FOR_PICKUP (មកដល់ Showroom)</option>
                                <option value="COMPLETED">COMPLETED (បានប្រគល់ជូនជោគជ័យ)</option>
                                <option value="CANCELLED">CANCELLED (បានបោះបង់)</option>
                              </select>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW: PAYMENT TRACKING (PAYMENTS ONLY)                   */}
          {/* ======================================================== */}
          {activeTab === "payment_tracking" && (() => {
            const paidOrders = filteredOrders.filter((o) => o.payment_status === "PAID");
            const partialOrders = filteredOrders.filter((o) => o.payment_status === "PARTIAL");
            const unpaidOrders = filteredOrders.filter(
              (o) => o.payment_status !== "PAID" && o.payment_status !== "PARTIAL"
            );

            const totalCollected = filteredOrders.reduce((sum, o) => {
              if (typeof o.paid_amount === "number" && o.paid_amount > 0) return sum + o.paid_amount;
              return o.payment_status === "PAID" ? sum + (o.total_amount || 0) : sum;
            }, 0);

            const totalOutstanding = filteredOrders.reduce((sum, o) => {
              if (o.payment_status === "PAID") return sum;
              if (typeof o.balance_due === "number") return sum + Math.max(0, o.balance_due);
              const paid = typeof o.paid_amount === "number" ? o.paid_amount : 0;
              return sum + Math.max(0, (o.total_amount || 0) - paid);
            }, 0);

            const q = paymentSearchQuery.trim().toLowerCase();
            const paymentRows = filteredOrders.filter((o) => {
              const matchesStatus =
                paymentStatusFilter === "ALL" ||
                (paymentStatusFilter === "UNPAID"
                  ? o.payment_status !== "PAID" && o.payment_status !== "PARTIAL"
                  : o.payment_status === paymentStatusFilter);
              const matchesSearch =
                !q ||
                (o.order_no || "").toLowerCase().includes(q) ||
                (o.customer_name || "").toLowerCase().includes(q) ||
                (o.customer_phone || "").toLowerCase().includes(q) ||
                (o.payment_method || "").toLowerCase().includes(q);
              return matchesStatus && matchesSearch;
            });

            const fmtMoney = (v: number) =>
              `$${Number(v || 0).toLocaleString(undefined, {
                minimumFractionDigits: 0,
                maximumFractionDigits: 2,
              })}`;

            return (
              <div className="space-y-5">
                {/* KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
                      <span>{t("ប្រាក់ទទួលបានសរុប", "Total Collected")}</span>
                      <DollarSign className="w-4 h-4 text-emerald-500" />
                    </div>
                    <div className="text-2xl font-black font-mono text-emerald-600">
                      {fmtMoney(totalCollected)}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {paidOrders.length} {t("ការបង់ពេញ", "fully paid")}
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
                      <span>{t("បង់ប្រាក់រួច (PAID)", "Paid Orders")}</span>
                      <CheckCircle className="w-4 h-4 text-emerald-500" />
                    </div>
                    <div className="text-2xl font-black font-mono text-slate-900">
                      {paidOrders.length}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {t("ផ្ទៀងផ្ទាត់រួចរាល់", "Verified & settled")}
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
                      <span>{t("បង់ខ្លះ (PARTIAL)", "Partial Payments")}</span>
                      <Clock className="w-4 h-4 text-amber-500" />
                    </div>
                    <div className="text-2xl font-black font-mono text-amber-500">
                      {partialOrders.length}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {t("នៅសល់ប្រាក់ត្រូវបង់", "Balance remaining")}
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
                      <span>{t("មិនទាន់បង់ (UNPAID)", "Unpaid / Balance Due")}</span>
                      <AlertTriangle className="w-4 h-4 text-rose-500" />
                    </div>
                    <div className="text-2xl font-black font-mono text-rose-500">
                      {fmtMoney(totalOutstanding)}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {unpaidOrders.length} {t("ការកក់មិនទាន់បង់", "unpaid orders")}
                    </p>
                  </div>
                </div>

                {/* Filter Toolbar + Table */}
                <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
                  <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        {t("បញ្ជីតាមដានការទូទាត់អតិថិជន", "Customer Payment Ledger")}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {t(
                          "បង្ហាញតែព័ត៌មានបង់ប្រាក់របស់អតិថិជនប៉ុណ្ណោះ (Auto-refresh រៀងរាល់ 10 វិនាទី)",
                          "Focused strictly on user payments (auto-refreshes every 10s)"
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(["ALL", "PAID", "PARTIAL", "UNPAID"] as const).map((st) => {
                        const count =
                          st === "ALL"
                            ? filteredOrders.length
                            : st === "PAID"
                            ? paidOrders.length
                            : st === "PARTIAL"
                            ? partialOrders.length
                            : unpaidOrders.length;
                        const active = paymentStatusFilter === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setPaymentStatusFilter(st)}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                              active
                                ? "bg-[#7C3AED] text-white border-[#7C3AED]"
                                : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            {st} ({count})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="px-5 py-3 border-b border-slate-100 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={paymentSearchQuery}
                        onChange={(e) => setPaymentSearchQuery(e.target.value)}
                        placeholder={t(
                          "ស្វែងរក Order ID, ឈ្មោះ, លេខទូរស័ព្ទ, ឬវិធីបង់...",
                          "Search Order ID, customer, phone, or method..."
                        )}
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs outline-none"
                      />
                    </div>
                    <span className="text-xs text-slate-500 font-medium">
                      {t("បង្ហាញ", "Showing")} <strong>{paymentRows.length}</strong>{" "}
                      {t("ប្រតិបត្តិការ", "payments")}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          <th className="py-3 px-4">Order ID</th>
                          <th className="py-3 px-2.5">{t("អតិថិជន", "Customer")}</th>
                          <th className="py-3 px-2.5">{t("សាខា", "Branch")}</th>
                          <th className="py-3 px-2.5">{t("វិធីបង់ប្រាក់", "Method")}</th>
                          <th className="py-3 px-2.5 text-right">{t("តម្លៃសរុប", "Total")}</th>
                          <th className="py-3 px-2.5 text-right">{t("បានបង់", "Paid")}</th>
                          <th className="py-3 px-2.5 text-right">{t("នៅសល់", "Balance")}</th>
                          <th className="py-3 px-2.5 text-center">{t("ស្ថានភាព", "Status")}</th>
                          <th className="py-3 px-2.5">{t("កាលបរិច្ឆេទ", "Date")}</th>
                          <th className="py-3 px-4 text-right">{t("សកម្មភាព", "Action")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {paymentRows.length === 0 ? (
                          <tr>
                            <td colSpan={10} className="py-12 text-center text-slate-500">
                              {t("មិនមានទិន្នន័យបង់ប្រាក់ត្រូវនឹងលក្ខខណ្ឌទេ។", "No payment records match your filter.")}
                            </td>
                          </tr>
                        ) : (
                          paymentRows.map((o) => {
                            const paidAmt =
                              typeof o.paid_amount === "number"
                                ? o.paid_amount
                                : o.payment_status === "PAID"
                                ? o.total_amount || 0
                                : 0;
                            const balanceAmt =
                              o.payment_status === "PAID"
                                ? 0
                                : typeof o.balance_due === "number"
                                ? Math.max(0, o.balance_due)
                                : Math.max(0, (o.total_amount || 0) - paidAmt);
                            return (
                              <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                                <td className="py-3.5 px-4 font-mono font-bold text-blue-600 whitespace-nowrap">
                                  #{o.order_no}
                                </td>
                                <td className="py-3.5 px-2.5">
                                  <div className="font-bold text-slate-900">{o.customer_name || "-"}</div>
                                  <div className="text-[11px] font-mono text-slate-500">{o.customer_phone || ""}</div>
                                </td>
                                <td className="py-3.5 px-2.5 text-slate-600 max-w-[130px] truncate">
                                  {o.branch_name || "-"}
                                </td>
                                <td className="py-3.5 px-2.5">
                                  <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold text-[10px] uppercase whitespace-nowrap">
                                    {o.payment_method || "KHQR"}
                                  </span>
                                </td>
                                <td className="py-3.5 px-2.5 text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                                  {fmtMoney(o.total_amount)}
                                </td>
                                <td className="py-3.5 px-2.5 text-right font-mono font-bold text-emerald-600 whitespace-nowrap">
                                  {fmtMoney(paidAmt)}
                                </td>
                                <td className="py-3.5 px-2.5 text-right font-mono font-semibold text-rose-500 whitespace-nowrap">
                                  {fmtMoney(balanceAmt)}
                                </td>
                                <td className="py-3.5 px-2.5 text-center">
                                  <span
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                      o.payment_status === "PAID"
                                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                        : o.payment_status === "PARTIAL"
                                        ? "bg-amber-50 text-amber-700 border-amber-200"
                                        : "bg-rose-50 text-rose-700 border-rose-200"
                                    }`}
                                  >
                                    {o.payment_status || "UNPAID"}
                                  </span>
                                </td>
                                <td className="py-3.5 px-2.5 text-[11px] font-mono text-slate-500 whitespace-nowrap">
                                  {o.created_at ? new Date(o.created_at).toLocaleDateString() : "-"}
                                </td>
                                <td className="py-3.5 px-4 text-right">
                                  <div className="inline-flex items-center gap-1.5 justify-end">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setActivePaymentReceipt({
                                          receiptNo: `REC-${o.order_no}`,
                                          orderNo: o.order_no,
                                          customerName: o.customer_name || "Customer",
                                          customerPhone: o.customer_phone,
                                          branchName: o.branch_name,
                                          itemLabel:
                                            (o as any).vehicle_name ||
                                            (o as any).items?.map((i: any) => i.item_name || i.product_name).filter(Boolean).join(", ") ||
                                            "Vehicle Order Payment",
                                          amount: Number(paidAmt || o.total_amount || 0),
                                          paymentMethod: o.payment_method,
                                          paymentStatus: o.payment_status || o.status,
                                          paidAt: o.created_at,
                                        })
                                      }
                                      className="px-2.5 py-1 rounded-lg bg-[#09090B] hover:bg-[#27272A] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shadow-xs"
                                      title={t("មើល & ព្រីនវិក្កយបត្រ", "View & Print Receipt")}
                                    >
                                      <Printer className="w-3 h-3" />
                                      <span>{t("វិក្កយបត្រ", "Receipt")}</span>
                                    </button>
                                    {balanceAmt > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setPaymentOrderReference(o.order_no);
                                          setActiveTab("payments");
                                        }}
                                        className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 hover:bg-blue-100 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                                      >
                                        {t("បង់ POS", "POS")}
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ======================================================== */}
          {/* VIEW: POS PAYMENTS */}
          {/* ======================================================== */}
          {activeTab === "payments" && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-sm">
                <h3 className="text-lg font-bold text-slate-900 mb-1">Point of Sale (POS) Payment Desk</h3>
                <p className="text-sm text-slate-500 mb-6">Look up customer orders and log physical cash or KHQR payments</p>

                <div className="flex gap-2.5">
                  <input
                    type="text"
                    placeholder="Enter Order # or Reference (e.g. ORD-202611-001)..."
                    value={paymentOrderReference}
                    onChange={(e) => setPaymentOrderReference(e.target.value)}
                    className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 outline-none focus:border-emerald-500"
                  />
                  <button
                    onClick={handleFindPaymentOrder}
                    className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center gap-2 shadow-sm cursor-pointer"
                  >
                    <Search className="w-4 h-4" />
                    <span>Find Order</span>
                  </button>
                </div>

                {resolvedPaymentOrder && (
                  <form onSubmit={handleRecordPayment} className="mt-6 pt-6 border-t border-slate-100 space-y-5">
                    <div className="p-5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5 text-sm">
                      <div className="flex justify-between">
                        <span className="text-slate-500 font-medium">Customer:</span>
                        <span className="font-bold text-slate-900">{resolvedPaymentOrder.customer_name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500 font-medium">Total Price:</span>
                        <span className="font-mono font-bold text-slate-900">${resolvedPaymentOrder.total_amount?.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500 font-bold">Remaining Balance Due:</span>
                        <span className="font-mono font-black text-rose-600 text-base">
                          ${resolvedPaymentOrder.balance_due ? resolvedPaymentOrder.balance_due.toLocaleString() : resolvedPaymentOrder.total_amount?.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1.5">Payment Amount ($ USD)</label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={paymentAmount}
                          onChange={(e) => setPaymentAmount(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 outline-none font-black font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-slate-700 mb-1.5">Payment Channel</label>
                        <select
                          value={paymentMethod}
                          onChange={(e) => setPaymentMethod(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 outline-none font-bold cursor-pointer"
                        >
                          <option value="CASH">Cash Payment (USD / KHR)</option>
                          <option value="KHQR">Bakong KHQR</option>
                          <option value="ABA_PAY">ABA Payway</option>
                          <option value="BANK_TRANSFER">Bank Wire Transfer</option>
                        </select>
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/20 cursor-pointer"
                    >
                      Record Transaction & Issue Receipt
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW: TRADE-IN VALUATIONS */}
          {/* ======================================================== */}
          {activeTab === "tradein" && (
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
              <div className="p-6 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-900">Trade-In Vehicle Valuations</h3>
                <p className="text-sm text-slate-500 mt-0.5">Appraise customer trade-in units against new showroom models</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600 font-extrabold uppercase tracking-wider text-xs border-b border-slate-200">
                    <tr>
                      <th className="py-4 px-6">Customer</th>
                      <th className="py-4 px-5">Trade-In Vehicle</th>
                      <th className="py-4 px-5">Target Model</th>
                      <th className="py-4 px-5 text-right">Expected ($)</th>
                      <th className="py-4 px-5 text-right">Appraised ($)</th>
                      <th className="py-4 px-5 text-center">Status</th>
                      <th className="py-4 px-6 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {filteredTradeIns.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-4 px-6">
                          <p className="font-bold text-slate-900">{t.customer_name}</p>
                          <p className="text-xs text-slate-400 font-mono mt-0.5">{t.customer_phone}</p>
                        </td>
                        <td className="py-4 px-5">
                          <p className="font-bold text-slate-800">
                            {t.current_brand} {t.current_model} ({t.current_year})
                          </p>
                          <p className="text-xs text-slate-400 font-mono mt-0.5">{t.current_mileage?.toLocaleString()} km</p>
                        </td>
                        <td className="py-4 px-5 text-emerald-700 font-bold">{t.target_product_name || "Showroom Model"}</td>
                        <td className="py-4 px-5 text-right font-mono font-medium text-slate-500">${t.customer_expected_price?.toLocaleString()}</td>
                        <td className="py-4 px-5 text-right font-mono font-black text-emerald-700">
                          {t.appraised_value ? `$${t.appraised_value.toLocaleString()}` : "Pending"}
                        </td>
                        <td className="py-4 px-5 text-center">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold ${t.status === "APPRAISED"
                                ? "bg-emerald-50 text-emerald-700"
                                : t.status === "COMPLETED"
                                  ? "bg-blue-50 text-blue-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                          >
                            {t.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <button
                            onClick={() => {
                              setAppraiseModalItem(t);
                              setAppraiseAmount(t.appraised_value || t.customer_expected_price || 20000);
                            }}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm cursor-pointer"
                          >
                            Appraise Unit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW: FINANCING & LOANS */}
          {/* ======================================================== */}
          {activeTab === "loans" && (
            <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
              <div className="p-6 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-900">Installment Financing Loan Applications</h3>
                <p className="text-sm text-slate-500 mt-0.5">Credit committee review and loan terms appraisal</p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600 font-extrabold uppercase tracking-wider text-xs border-b border-slate-200">
                    <tr>
                      <th className="py-4 px-6">Customer</th>
                      <th className="py-4 px-5 text-right">Car Price</th>
                      <th className="py-4 px-5 text-right">Down Payment</th>
                      <th className="py-4 px-5 text-right">Loan Principal</th>
                      <th className="py-4 px-5 text-center">Term (Months)</th>
                      <th className="py-4 px-5 text-right">Monthly Dues</th>
                      <th className="py-4 px-5 text-center">Status</th>
                      <th className="py-4 px-6 text-right">Review Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-800">
                    {filteredLoans.map((l) => (
                      <tr key={l.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-4 px-6 font-bold text-slate-900">{l.customer_name}</td>
                        <td className="py-4 px-5 text-right font-mono font-medium">${l.vehicle_price?.toLocaleString()}</td>
                        <td className="py-4 px-5 text-right font-mono text-slate-500">
                          ${l.down_payment?.toLocaleString()} ({l.down_payment_percentage}%)
                        </td>
                        <td className="py-4 px-5 text-right font-mono font-black text-slate-900">${l.loan_amount?.toLocaleString()}</td>
                        <td className="py-4 px-5 text-center font-mono font-semibold">{l.term_months} mos</td>
                        <td className="py-4 px-5 text-right font-mono font-black text-emerald-700">
                          ${l.monthly_installment?.toLocaleString()}
                        </td>
                        <td className="py-4 px-5 text-center">
                          <span
                            className={`text-xs font-bold ${l.status === "APPROVED"
                                ? "text-emerald-700"
                                : l.status === "REJECTED"
                                  ? "text-rose-600"
                                  : "text-blue-600"
                              }`}
                          >
                            {l.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right whitespace-nowrap space-x-3">
                          {(l.status === "PENDING" || l.status === "SUBMITTED") && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleApproveLoan(l.id, "APPROVED")}
                                className="text-emerald-700 hover:text-emerald-900 font-bold text-xs cursor-pointer transition-colors"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleApproveLoan(l.id, "REJECTED")}
                                className="text-rose-600 hover:text-rose-800 font-bold text-xs cursor-pointer transition-colors"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {l.status === "APPROVED" && (
                            <>
                              <button
                                type="button"
                                onClick={() => setActiveTab("schedules")}
                                className="text-blue-600 hover:text-blue-800 font-bold text-xs cursor-pointer transition-colors"
                              >
                                Schedules
                              </button>
                              <button
                                type="button"
                                onClick={() => handleApproveLoan(l.id, "PENDING")}
                                className="text-slate-600 hover:text-slate-900 font-bold text-xs cursor-pointer transition-colors"
                              >
                                Reset
                              </button>
                            </>
                          )}
                          {l.status === "REJECTED" && (
                            <button
                              type="button"
                              onClick={() => handleApproveLoan(l.id, "APPROVED")}
                              className="text-emerald-700 hover:text-emerald-900 font-bold text-xs cursor-pointer transition-colors"
                            >
                              Approve
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW: PAYMENT SCHEDULES (CUSTOMER LIST + OFFICIAL PAY) */}
          {/* ======================================================== */}
          {activeTab === "schedules" && (() => {
            // Group schedules by customer installment contract (order_no)
            const groupedMap = new Map<
              string,
              {
                order_no: string;
                customer_id: string;
                customer_name: string;
                customer_phone?: string;
                branch_name: string;
                term_months: number;
                loan_amount: number;
                items: InstallmentPaymentSchedule[];
              }
            >();
            filteredSchedules.forEach((s) => {
              const key = s.order_no || s.id;
              const existing = groupedMap.get(key);
              if (existing) {
                existing.items.push(s);
              } else {
                groupedMap.set(key, {
                  order_no: key,
                  customer_id: s.customer_id || "",
                  customer_name: s.customer_name,
                  customer_phone: s.customer_phone,
                  branch_name: s.branch_name,
                  term_months: s.term_months || 0,
                  loan_amount: s.loan_amount || 0,
                  items: [s],
                });
              }
            });
            const allContracts = Array.from(groupedMap.values());
            const sq = scheduleSearchQuery.trim().toLowerCase();
            const customerContracts = sq
              ? allContracts.filter(
                  (c) =>
                    c.customer_name.toLowerCase().includes(sq) ||
                    c.order_no.toLowerCase().includes(sq) ||
                    (c.customer_phone || "").toLowerCase().includes(sq) ||
                    c.items.some((i) => (i.customer_id || "").toLowerCase().includes(sq))
                )
              : allContracts;
            const activeContract = selectedScheduleOrder
              ? groupedMap.get(selectedScheduleOrder) || null
              : null;

            const formatTermLabel = (months: number) => {
              if (!months) return "—";
              const yrs = Math.floor(months / 12);
              const rem = months % 12;
              if (yrs > 0 && rem === 0) return `${months} ខែ (${yrs} ឆ្នាំ)`;
              if (yrs > 0) return `${months} ខែ (${yrs} ឆ្នាំ ${rem} ខែ)`;
              return `${months} ខែ`;
            };

            const formatPaymentWindow = (dueDateStr: string) => {
              const clean = String(dueDateStr || "").slice(0, 10);
              const d = new Date(`${clean}T00:00:00Z`);
              if (Number.isNaN(d.getTime())) return clean;
              const end = new Date(d.getTime() + 4 * 24 * 60 * 60 * 1000);
              return `${clean} → ${end.toISOString().slice(0, 10)} (5 ថ្ងៃ)`;
            };

            return (
              <div className="space-y-5">
                {!activeContract ? (
                  /* 1. INITIAL VIEW: CLEAN MASTER CUSTOMER TABLE (CLICK ROW TO VIEW FULL DETAILS) */
                  <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
                    <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">
                          បញ្ជីអតិថិជនបង់រំលស់ប្រចាំខែ ({customerContracts.length})
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                          ចុចលើអតិថិជនណាមួយដើម្បីមើលព័ត៌មានលម្អិត និងកាលវិភាគបង់ប្រាក់ពេញលេញ
                        </p>
                      </div>
                      <div className="relative w-full sm:w-72">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={scheduleSearchQuery}
                          onChange={(e) => setScheduleSearchQuery(e.target.value)}
                          placeholder="ស្វែងរកឈ្មោះ ឬ ID អតិថិជន..."
                          className="w-full pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition-colors"
                        />
                        {scheduleSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setScheduleSearchQuery("")}
                            aria-label="Clear search"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
                          <tr>
                            <th className="py-3.5 px-6">Name User</th>
                            <th className="py-3.5 px-4">Loan Amount</th>
                            <th className="py-3.5 px-4">Monthly</th>
                            <th className="py-3.5 px-4">Term / Progress</th>
                            <th className="py-3.5 px-4">Next Due</th>
                            <th className="py-3.5 px-4 text-center">Status</th>
                            <th className="py-3.5 px-6 text-right">Control</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-slate-800">
                          {customerContracts.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                                មិនមានអតិថិជនត្រូវនឹងការស្វែងរកទេ
                              </td>
                            </tr>
                          ) : (
                            customerContracts.map((contract, cIdx) => {
                              const totalMonths = contract.term_months || contract.items.length;
                              const paidCount = contract.items.filter((i) => i.payment_status === "PAID").length;
                              const overdueCount = contract.items.filter(
                                (i) => i.payment_status !== "PAID" && (i.overdue_days || 0) > 4
                              ).length;
                              const monthly = contract.items[0]?.monthly_amount || 0;
                              const nextPending = contract.items.find((i) => i.payment_status !== "PAID");
                              const matchedCust = (customersList || []).find(
                                (cu) =>
                                  (contract.customer_phone && cu.phone === contract.customer_phone) ||
                                  cu.full_name?.toLowerCase() === contract.customer_name?.toLowerCase()
                              );
                              const shortId = contract.customer_id
                                ? contract.customer_id.slice(0, 8).toUpperCase()
                                : `CUS-${String(cIdx + 1).padStart(3, "0")}`;

                              const statusBadge =
                                paidCount >= totalMonths
                                  ? {
                                      label: "Paid Off",
                                      dot: "bg-emerald-500",
                                      pill: "bg-emerald-500/15 text-emerald-700 border-emerald-500/30",
                                    }
                                  : overdueCount > 0
                                  ? {
                                      label: `Overdue (${overdueCount})`,
                                      dot: "bg-rose-500",
                                      pill: "bg-rose-500/15 text-rose-700 border-rose-500/30",
                                    }
                                  : {
                                      label: "Paying",
                                      dot: "bg-blue-500",
                                      pill: "bg-blue-500/15 text-blue-700 border-blue-500/30",
                                    };

                              return (
                                <tr
                                  key={contract.order_no}
                                  onClick={() => setSelectedScheduleOrder(contract.order_no)}
                                  className="hover:bg-slate-50 transition-colors cursor-pointer group"
                                >
                                  <td className="py-3.5 px-6">
                                    <div className="flex items-center gap-3">
                                      <img
                                        src={matchedCust?.avatar_url || "/default-avatar-v4.jpg"}
                                        alt={contract.customer_name}
                                        onError={(e) => {
                                          if (!e.currentTarget.src.includes("default-avatar-v4.jpg")) {
                                            e.currentTarget.src = "/default-avatar-v4.jpg";
                                          }
                                        }}
                                        className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                                      />
                                      <div className="min-w-0">
                                        <div className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                                          {contract.customer_name}
                                        </div>
                                        <div className="text-[11px] font-mono text-slate-400">
                                          ID: {shortId} · #{contract.order_no}
                                        </div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                                    ${Number(contract.loan_amount || monthly * totalMonths).toLocaleString()}
                                  </td>
                                  <td className="py-3.5 px-4 font-mono font-semibold text-slate-700">
                                    ${Number(monthly).toLocaleString()}
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <div className="text-xs font-bold text-slate-800">
                                      {formatTermLabel(totalMonths)}
                                    </div>
                                    <div className="text-[11px] font-mono text-slate-500">
                                      {paidCount} / {totalMonths} ខែ
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                                    {nextPending ? String(nextPending.due_date).slice(0, 10) : "Completed"}
                                  </td>
                                  <td className="py-3.5 px-4 text-center">
                                    <span
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${statusBadge.pill}`}
                                    >
                                      <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dot}`} />
                                      <span>{statusBadge.label}</span>
                                    </span>
                                  </td>
                                  <td className="py-3.5 px-6 text-right">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setSelectedScheduleOrder(contract.order_no);
                                      }}
                                      className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                                      title="មើលព័ត៌មានលម្អិត"
                                    >
                                      <Pencil className="w-4 h-4" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  /* 2. FULL USER DETAIL & MONTHLY SCHEDULE VIEW */
                  <div className="space-y-4">
                    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedScheduleOrder(null)}
                          className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>← ត្រឡប់ទៅបញ្ជីអតិថិជន</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setReceiptModalOpen(true)}
                          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                          <span>មើល &amp; ព្រីនបង្កាន់ដៃ</span>
                        </button>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-lg sm:text-xl font-black text-slate-900">
                              {activeContract.customer_name}
                            </h3>
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">
                              ID: {activeContract.customer_id ? activeContract.customer_id.slice(0, 8).toUpperCase() : "—"}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-slate-100 text-slate-700">
                              #{activeContract.order_no}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-500 mt-1">
                            ទូរស័ព្ទ៖ <strong className="text-slate-800">{activeContract.customer_phone || "—"}</strong>{" "}
                            · សាខា៖ <strong className="text-slate-800">{activeContract.branch_name}</strong>{" "}
                            · រយៈពេលបង់ប្រចាំខែ៖ <strong className="text-blue-600">៣ – ៥ ថ្ងៃ</strong>
                          </p>
                        </div>

                        <div className="flex items-center gap-6 text-right">
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">រយៈពេលបង់ផ្តាច់</span>
                            <span className="text-sm font-black text-slate-900">
                              {formatTermLabel(activeContract.term_months || activeContract.items.length)}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] font-bold uppercase text-slate-400 block">បានបង់រួច</span>
                            <span className="text-sm font-black font-mono text-emerald-600">
                              {activeContract.items.filter((i) => i.payment_status === "PAID").length} /{" "}
                              {activeContract.term_months || activeContract.items.length} ខែ
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead className="bg-slate-50 text-slate-600 font-extrabold uppercase tracking-wider text-xs border-b border-slate-200">
                            <tr>
                              <th className="py-3.5 px-4">ខែទី</th>
                              <th className="py-3.5 px-4">ថ្ងៃត្រូវបង់ &amp; ចន្លោះ ៣-៥ ថ្ងៃ</th>
                              <th className="py-3.5 px-4 text-right">ប្រាក់ប្រចាំខែ</th>
                              <th className="py-3.5 px-4 text-center">ស្ថានភាព</th>
                              <th className="py-3.5 px-4 text-center">វិធីបង់ប្រាក់</th>
                              <th className="py-3.5 px-4 text-center">ថ្ងៃបានបង់</th>
                              <th className="py-3.5 px-4 text-right">សកម្មភាព</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-slate-800">
                            {activeContract.items.map((s, mIdx) => {
                              const isOverdue = s.payment_status !== "PAID" && (s.overdue_days || 0) > 4;
                              return (
                                <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                                  <td className="py-3.5 px-4 font-mono font-bold text-slate-700 whitespace-nowrap">
                                    ខែទី {mIdx + 1} / {activeContract.term_months || activeContract.items.length}
                                  </td>
                                  <td className="py-3.5 px-4">
                                    <div className="font-mono text-xs font-semibold text-slate-800">
                                      {formatPaymentWindow(s.due_date)}
                                    </div>
                                  </td>
                                  <td className="py-3.5 px-4 text-right font-mono font-black text-slate-900">
                                    ${s.monthly_amount?.toLocaleString()}
                                  </td>
                                  <td className="py-3.5 px-4 text-center">
                                    {s.payment_status === "PAID" ? (
                                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700">
                                        PAID
                                      </span>
                                    ) : isOverdue ? (
                                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                        Overdue ({s.overdue_days}d)
                                      </span>
                                    ) : (
                                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700">
                                        PENDING
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-3.5 px-4 text-center">
                                    {s.payment_status === "PAID" ? (
                                      s.payment_method === "QR_CODE" ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
                                          <QrCode className="w-3 h-3" />
                                          <span>QR Code</span>
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                                          <Banknote className="w-3 h-3" />
                                          <span>បង់ផ្ទាល់</span>
                                        </span>
                                      )
                                    ) : (
                                      <span className="text-xs text-slate-400">—</span>
                                    )}
                                  </td>
                                  <td className="py-3.5 px-4 text-center font-mono text-xs text-slate-700 font-semibold whitespace-nowrap">
                                    {s.payment_status === "PAID" && s.paid_at
                                      ? String(s.paid_at).slice(0, 10)
                                      : "—"}
                                  </td>
                                  <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                                    {s.payment_status !== "PAID" ? (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setPayMethodChoice("QR_CODE");
                                            setPayDateChoice(new Date().toISOString().slice(0, 10));
                                            setPayModalSchedule(s);
                                          }}
                                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
                                        >
                                          បញ្ជាក់បង់ប្រាក់
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleSendPaymentReminder(s.id)}
                                          className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs inline-flex items-center gap-1 shadow-2xs cursor-pointer"
                                          title="Send Telegram Reminder"
                                        >
                                          <Send className="w-3.5 h-3.5 text-blue-600" />
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setActivePaymentReceipt({
                                            receiptNo: `REC-${activeContract.order_no}-M${mIdx + 1}`,
                                            orderNo: activeContract.order_no,
                                            customerName: activeContract.customer_name,
                                            customerPhone: activeContract.customer_phone,
                                            branchName: activeContract.branch_name,
                                            itemLabel: `ការបង់រំលស់ប្រចាំខែ (ខែទី ${mIdx + 1} / ${activeContract.term_months || activeContract.items.length})`,
                                            amount: Number(s.monthly_amount || 0),
                                            paymentMethod: s.payment_method,
                                            paymentStatus: "PAID",
                                            paidAt: s.paid_at,
                                          })
                                        }
                                        className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Printer className="w-3 h-3" />
                                        <span>វិក្កយបត្រ</span>
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. OFFICIAL PAYMENT CONFIRMATION MODAL (QR CODE vs IN-PERSON + PAID DATE) */}
                {payModalSchedule && (
                  <div
                    className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
                    onClick={() => !isRecordingPay && setPayModalSchedule(null)}
                  >
                    <div
                      className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="text-lg font-black text-slate-900">
                            បញ្ជាក់ការបង់ប្រាក់ប្រចាំខែ
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {payModalSchedule.customer_name} · #{payModalSchedule.order_no} ·{" "}
                            {formatPaymentWindow(payModalSchedule.due_date)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => !isRecordingPay && setPayModalSchedule(null)}
                          className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-500">ទឹកប្រាក់ត្រូវបង់</span>
                        <span className="text-xl font-black font-mono text-emerald-700">
                          ${payModalSchedule.monthly_amount?.toLocaleString()}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-extrabold uppercase tracking-wider text-slate-600 block">
                          កាលបរិច្ឆេទបង់ប្រាក់ជាក់ស្តែង (Paid Date)
                        </label>
                        <input
                          type="date"
                          value={payDateChoice}
                          onChange={(e) => setPayDateChoice(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-xs font-extrabold uppercase tracking-wider text-slate-600 block">
                          ជ្រើសរើសវិធីសាស្ត្របង់ប្រាក់ផ្លូវការ
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => setPayMethodChoice("QR_CODE")}
                            className={`p-4 rounded-xl border text-left flex flex-col gap-2 transition-all cursor-pointer ${
                              payMethodChoice === "QR_CODE"
                                ? "bg-blue-50 border-blue-600 ring-2 ring-blue-500/20 text-blue-900"
                                : "bg-white border-slate-200 hover:border-slate-300 text-slate-700"
                            }`}
                          >
                            <QrCode className="w-6 h-6 text-blue-600" />
                            <span className="text-sm font-black">បង់តាម QR Code</span>
                            <span className="text-[11px] text-slate-500">Bakong KHQR / Bank Transfer</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPayMethodChoice("IN_PERSON")}
                            className={`p-4 rounded-xl border text-left flex flex-col gap-2 transition-all cursor-pointer ${
                              payMethodChoice === "IN_PERSON"
                                ? "bg-emerald-50 border-emerald-600 ring-2 ring-emerald-500/20 text-emerald-900"
                                : "bg-white border-slate-200 hover:border-slate-300 text-slate-700"
                            }`}
                          >
                            <Banknote className="w-6 h-6 text-emerald-600" />
                            <span className="text-sm font-black">បង់នៅកន្លែងផ្ទាល់</span>
                            <span className="text-[11px] text-slate-500">Showroom Cash / POS</span>
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2.5 pt-2">
                        <button
                          type="button"
                          disabled={isRecordingPay}
                          onClick={() => setPayModalSchedule(null)}
                          className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                        >
                          បោះបង់
                        </button>
                        <button
                          type="button"
                          disabled={isRecordingPay}
                          onClick={() =>
                            handleRecordSchedulePayment(
                              payModalSchedule.id,
                              payMethodChoice,
                              payDateChoice
                            )
                          }
                          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                        >
                          {isRecordingPay ? "កំពុងរក្សាទុក..." : "បញ្ជាក់ការបង់ប្រាក់ជាផ្លូវការ"}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                {/* 4. PRINTABLE INSTALLMENT RECEIPT MODAL */}
                {activeContract && (
                  <InstallmentReceiptModal
                    open={receiptModalOpen}
                    onClose={() => setReceiptModalOpen(false)}
                    customerId={activeContract.customer_id}
                    customerName={activeContract.customer_name}
                    customerPhone={activeContract.customer_phone}
                    orderNo={activeContract.order_no}
                    branchName={activeContract.branch_name}
                    termMonths={activeContract.term_months || activeContract.items.length}
                    loanAmount={activeContract.loan_amount}
                    schedules={activeContract.items}
                  />
                )}
              </div>
            );
          })()}

          {/* OFFICIAL PAYMENT RECEIPT MODAL (ADMIN) */}
          <PaymentReceiptModal
            receipt={activePaymentReceipt}
            onClose={() => setActivePaymentReceipt(null)}
          />

          {/* ======================================================== */}
          {/* VIEW: TELEGRAM BOT MONITOR */}
          {/* ======================================================== */}
          {activeTab === "telegram" && (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200/80 p-8 shadow-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2.5">
                      <Bot className="w-6 h-6 text-emerald-600" />
                      <span>Telegram Dispatch Alert Integration</span>
                    </h3>
                    <p className="text-sm text-slate-500 mt-1">
                      Automated high-priority notifications sent to Telegram showroom groups
                    </p>
                  </div>
                  <span className="px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>{telegramStatus?.connection_status || "OPERATIONAL"}</span>
                  </span>
                </div>

                <div className="mt-6 pt-6 border-t border-slate-100 flex flex-wrap gap-3.5">
                  <button
                    onClick={() => handleTriggerTelegramTest("New Order Notification")}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center gap-2 shadow-sm cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Test: New Order Notification</span>
                  </button>
                  <button
                    onClick={() => handleTriggerTelegramTest("Low Stock Warning")}
                    className="px-5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 text-sm font-bold flex items-center gap-2 shadow-2xs cursor-pointer"
                  >
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span>Test: Low Stock Warning</span>
                  </button>
                </div>
              </div>

              {/* Notification Logs */}
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
                <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900">
                    {t("ប្រវត្តិការជូនដំណឹង Telegram ថ្មីៗ", "Recent Notification Dispatches")}
                  </h3>
                  <span className="text-xs font-semibold text-slate-500">
                    {notificationLogsList.slice(0, 15).length} {t("ប្រតិបត្តិការ", "dispatches")}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600 font-extrabold uppercase tracking-wider text-xs border-b border-slate-200">
                      <tr>
                        <th className="py-4 px-6">{t("កាលបរិច្ឆេទ និងម៉ោង", "Timestamp")}</th>
                        <th className="py-4 px-5">{t("ប្រភេទព្រឹត្តិការណ៍", "Event Trigger")}</th>
                        <th className="py-4 px-5">{t("ព័ត៌មានលម្អិត", "Details")}</th>
                        <th className="py-4 px-6 text-center">{t("ស្ថានភាព", "Status")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-800">
                      {notificationLogsList.slice(0, 15).map((log) => {
                        const rawPayload = (log.message_payload || "").trim();
                        const matchedLoan = installmentsList.find((l) => l.id === rawPayload);
                        const matchedOrder = ordersList.find((o) => o.id === rawPayload || o.order_no === rawPayload);
                        const matchedCustomer = customersList.find((c) => c.id === rawPayload);
                        const matchedStaff = usersList.find((u) => u.id === rawPayload);

                        const eventLabelMap: Record<string, string> = {
                          NEW_INSTALLMENT_APPLICATION: t("សំណើបង់រំលស់ថ្មី", "New Installment Application"),
                          LOAN_PAYMENT_REMINDER: t("រំលឹកការបង់ប្រាក់ប្រចាំខែ", "Monthly Loan Payment Reminder"),
                          NEW_ORDER: t("ការកុម្ម៉ង់រថយន្តថ្មី", "New Vehicle Order"),
                          ORDER_PAID: t("ការទូទាត់ប្រាក់បានជោគជ័យ", "Order Payment Confirmed"),
                          NEW_CONTACT_MESSAGE: t("សារទំនាក់ទំនងពីអតិថិជន", "New Customer Contact Message"),
                          USER_LOGIN: t("ការចូលប្រើប្រាស់គណនី", "User Account Login"),
                          NEW_USER_REGISTER: t("ការចុះឈ្មោះគណនីថ្មី", "New User Registration"),
                          LOW_STOCK_WARNING: t("ការព្រមានស្តុកជិតអស់", "Low Stock Warning"),
                        };
                        const eventLabel =
                          eventLabelMap[log.event_type] ||
                          log.event_type.replace(/_/g, " ");

                        let readableDetail = rawPayload;
                        if (matchedLoan) {
                          readableDetail = `${matchedLoan.customer_name || t("អតិថិជន", "Customer")} • ${t("កម្ចី", "Loan")} $${Number(matchedLoan.loan_amount || 0).toLocaleString()} (${matchedLoan.term_months} ${t("ខែ", "mos")})`;
                        } else if (matchedOrder) {
                          readableDetail = `#${matchedOrder.order_no} • ${matchedOrder.customer_name || t("អតិថិជន", "Customer")} • $${Number(matchedOrder.total_amount || 0).toLocaleString()}`;
                        } else if (matchedCustomer) {
                          readableDetail = `${matchedCustomer.full_name || t("អតិថិជន", "Customer")}${matchedCustomer.phone ? ` (${matchedCustomer.phone})` : ""}`;
                        } else if (matchedStaff) {
                          readableDetail = `${matchedStaff.full_name} (${matchedStaff.role})`;
                        } else if (rawPayload.startsWith("MSG-")) {
                          readableDetail = t(`លេខយោងសារ៖ ${rawPayload}`, `Message Ref: ${rawPayload}`);
                        } else if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(rawPayload)) {
                          readableDetail = t(`លេខសម្គាល់ប្រព័ន្ធ៖ #${rawPayload.slice(0, 8).toUpperCase()}`, `Record ID: #${rawPayload.slice(0, 8).toUpperCase()}`);
                        }

                        const isSuccess =
                          log.delivery_status === "SENT" ||
                          log.delivery_status === "DELIVERED" ||
                          log.delivery_status === "SUCCESS";

                        return (
                          <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-4 px-6 font-mono text-xs text-slate-500 whitespace-nowrap">
                              {log.timestamp?.slice(0, 19).replace("T", " ")}
                            </td>
                            <td className="py-4 px-5 font-bold text-slate-900 whitespace-nowrap">
                              {eventLabel}
                            </td>
                            <td className="py-4 px-5 text-slate-700 font-medium truncate max-w-md" title={rawPayload}>
                              {readableDetail || "-"}
                            </td>
                            <td className="py-4 px-6 text-center">
                              <span
                                className={`text-xs font-bold ${
                                  isSuccess ? "text-emerald-700" : "text-rose-600"
                                }`}
                              >
                                {isSuccess ? t("បានផ្ញើ (SENT)", "SENT") : t("បរាជ័យ (FAILED)", log.delivery_status || "FAILED")}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW: STAFF & ROLES (Super Admin Only) */}
          {/* ======================================================== */}
          {activeTab === "users" && currentRole === "SUPER_ADMIN" && (
            <div className="space-y-4">
              {/* Header Card with KPIs and Create Action */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                        <Users className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">
                          Showroom Team & Staff Management (ការគ្រប់គ្រងគណនីបុគ្គលិក)
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                          គ្រប់គ្រងសិទ្ធិបុគ្គលិក កំណត់សាខា Showroom ប្តូរពាក្យសម្ងាត់ និងសុវត្ថិភាពគណនី
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 flex-wrap">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                      <span>សរុប៖</span>
                      <span className="font-mono text-emerald-700">{usersList.length} នាក់</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                      <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                      <span>Active:</span>
                      <span className="font-mono text-emerald-700">{activeStaffCount}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                      <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                      <span>Disabled:</span>
                      <span className="font-mono text-rose-700">{disabledStaffCount}</span>
                    </div>
                    <button
                      onClick={() => setUserModalOpen(true)}
                      className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>+ បង្កើតបុគ្គលិកថ្មី (New Staff)</span>
                    </button>
                  </div>
                </div>

                {/* Filter & Search Toolbar */}
                <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-8 relative">
                    <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
                    <input
                      type="text"
                      placeholder="ស្វែងរកឈ្មោះ, @username, email, ឬលេខទូរស័ព្ទ..."
                      value={staffSearchQuery}
                      onChange={(e) => setStaffSearchQuery(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-slate-800 outline-none focus:border-emerald-500 focus:bg-white transition-colors"
                    />
                    {staffSearchQuery && (
                      <button
                        onClick={() => setStaffSearchQuery("")}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 text-xs"
                      >
                        ✕
                      </button>
                    )}
                  </div>

                  <div className="sm:col-span-4">
                    <select
                      value={staffRoleFilter}
                      onChange={(e) => setStaffRoleFilter(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 font-bold outline-none cursor-pointer focus:border-emerald-500"
                    >
                      <option value="ALL">គ្រប់ Role ទាំងអស់ (All Roles)</option>
                      <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                      <option value="BRANCH_ADMIN">MANAGER</option>
                      <option value="STAFF">STAFF</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Table Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600 font-extrabold uppercase tracking-wider text-xs border-b border-slate-200">
                      <tr>
                        <th className="py-3.5 px-6">{t("បុគ្គលិក", "Staff")}</th>
                        <th className="py-3.5 px-4 text-center">{t("តួនាទី", "Role")}</th>
                        <th className="py-3.5 px-4 text-center">{t("ស្ថានភាព", "Status")}</th>
                        <th className="py-3.5 px-6 text-right">{t("គ្រប់គ្រង", "Actions")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-800">
                      {filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-12 text-center text-slate-500">
                            <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                            <p className="font-bold text-slate-700">រកមិនឃើញគណនីបុគ្គលិកដែលត្រូវគ្នានឹងការស្វែងរកឡើយ</p>
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((u) => {
                          const isSelf = u.id === currentUserID;

                          const roleBadge = () => {
                            switch (u.role) {
                              case "SUPER_ADMIN":
                                return (
                                  <span className="text-xs font-bold text-purple-700 whitespace-nowrap">
                                    SUPER_ADMIN
                                  </span>
                                );
                              case "BRANCH_ADMIN":
                                return (
                                  <span className="text-xs font-bold text-blue-700 whitespace-nowrap">
                                    BRANCH_ADMIN
                                  </span>
                                );
                              default:
                                return (
                                  <span className="text-xs font-bold text-emerald-700 whitespace-nowrap">
                                    STAFF
                                  </span>
                                );
                            }
                          };

                          return (
                            <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-3.5 px-6">
                                <div className="flex items-center gap-3">
                                  <img
                                    src="/admin-avatar.jpg"
                                    alt={u.full_name}
                                    className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                      <span className="font-bold text-slate-900 truncate">{u.full_name}</span>
                                      {isSelf && (
                                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold whitespace-nowrap">
                                          {t("អ្នកផ្ទាល់", "You")}
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5 font-mono truncate">
                                      {u.phone || u.email}
                                    </p>
                                  </div>
                                </div>
                              </td>

                              <td className="py-3.5 px-4 text-center">{roleBadge()}</td>

                              <td className="py-3.5 px-4 text-center">
                                <span
                                  className={`inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap ${u.status === "ACTIVE"
                                      ? "text-emerald-700"
                                      : "text-rose-700"
                                    }`}
                                >
                                  <span
                                    className={`w-1.5 h-1.5 rounded-full ${u.status === "ACTIVE" ? "bg-emerald-500" : "bg-rose-400"
                                      }`}
                                  ></span>
                                  <span>{u.status === "ACTIVE" ? "ACTIVE" : "DISABLED"}</span>
                                </span>
                              </td>

                              <td className="py-4 px-6 text-right">
                                <div className="flex items-center justify-end gap-3">
                                  {/* Edit Staff Details & Reset Password */}
                                  <button
                                    onClick={() => handleOpenEditUser(u)}
                                    title="កែសម្រួលព័ត៌មាន និងប្តូរពាក្យសម្ងាត់ (Edit / Reset Password)"
                                    className="text-slate-600 hover:text-slate-950 cursor-pointer transition-colors"
                                  >
                                    <Pencil className="w-4 h-4" />
                                  </button>

                                  {/* Toggle Active / Disabled */}
                                  {!isSelf && (
                                    <button
                                      onClick={() => handleToggleUserStatus(u)}
                                      title={u.status === "ACTIVE" ? "ផ្អាកគណនី (Disable)" : "បើកគណនី (Enable)"}
                                      className={`text-xs font-bold cursor-pointer transition-colors ${u.status === "ACTIVE"
                                          ? "text-rose-600 hover:text-rose-800"
                                          : "text-emerald-600 hover:text-emerald-800"
                                        }`}
                                    >
                                      {u.status === "ACTIVE" ? "Disable" : "Enable"}
                                    </button>
                                  )}

                                  {/* Delete / Archive Account */}
                                  {!isSelf && (
                                    <button
                                      onClick={() => handleOpenDeleteUser(u)}
                                      title="លុប ឬផ្អាកដំណើរការជាអចិន្ត្រៃយ៍ (Delete / Archive)"
                                      className="text-rose-500 hover:text-rose-700 cursor-pointer transition-colors"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {visitedTabs.has("customers") && (currentRole === "SUPER_ADMIN" || currentRole === "BRANCH_ADMIN") && (
            <div className={activeTab === "customers" ? "" : "hidden"}>
              <AdminCustomerMonitor
                customers={customersList}
                token={token}
                currentRole={currentRole}
                onCustomersChange={setCustomersList}
                onSuccess={notifySuccess}
                onError={setApiError}
              />
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW: CATEGORIES, BRANDS & MARQUEE CONTROLS */}
          {/* ======================================================== */}
          {activeTab === "categories" && (
            <div className="space-y-4">
              <MarqueeAdminModal
                isOpen={true}
                onClose={() => { }}
                isEmbedded={true}
              />
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW: BAKONG OPEN API & KHQR SETTINGS */}
          {/* ======================================================== */}
          {visitedTabs.has("bakong") && currentRole === "SUPER_ADMIN" && (
            <div className={activeTab === "bakong" ? "" : "hidden"}>
              <AdminBakongSettings
                token={token}
                onSuccess={notifySuccess}
                onError={setApiError}
              />
            </div>
          )}

          {/* ======================================================== */}
          {/* VIEW: CUSTOMER TESTIMONIALS MANAGER */}
          {/* ======================================================== */}
          {/* ======================================================== */}
          {/* VIEW: UNIFIED BANNERS & HOME CONTENT HUB                 */}
          {/* ======================================================== */}
          {(visitedTabs.has("banners") ||
            visitedTabs.has("featured_cards") ||
            visitedTabs.has("testimonials")) &&
            (currentRole === "SUPER_ADMIN" || currentRole === "BRANCH_ADMIN") && (
              <div
                className={
                  activeTab === "banners" ||
                  activeTab === "featured_cards" ||
                  activeTab === "testimonials"
                    ? ""
                    : "hidden"
                }
              >
                <AdminHomeContentHub
                  token={token}
                  onSuccess={notifySuccess}
                  onError={setApiError}
                  initialTab={
                    activeTab === "featured_cards"
                      ? "popular"
                      : activeTab === "testimonials"
                      ? "reviews"
                      : "banners"
                  }
                />
              </div>
            )}

          {/* ======================================================== */}
          {/* VIEW: CONTACT PAGE & CUSTOMER INBOX                      */}
          {/* ======================================================== */}
          {visitedTabs.has("contact") &&
            (currentRole === "SUPER_ADMIN" || currentRole === "BRANCH_ADMIN") && (
              <div className={activeTab === "contact" ? "" : "hidden"}>
                <AdminContactManager
                  token={token}
                  onSuccess={notifySuccess}
                  onError={setApiError}
                />
              </div>
            )}
        </div>
      </main>

      {/* ======================================================== */}
      {/* 3. POP-UP MODALS (CLEAN DIALOGS WITH WHITE/EMERALD THEME) */}
      {/* ======================================================== */}

      {/* MODAL: REGISTER VEHICLE UNIT (VIN) */}
      {vehicleModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl border border-slate-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2.5">
                <Car className="w-5 h-5 text-emerald-600" />
                <span>Register New Vehicle Unit (VIN)</span>
              </h3>
              <button onClick={() => setVehicleModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddVehicle} className="p-7 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Vehicle Model</label>
                  <select
                    value={vehicleForm.product_id}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, product_id: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-bold cursor-pointer"
                  >
                    {vehicleProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Assigned Showroom Branch</label>
                  <select
                    value={vehicleForm.branch_id}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, branch_id: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-bold cursor-pointer"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">VIN Number</label>
                  <input
                    type="text"
                    required
                    placeholder="JTDKN3DU..."
                    value={vehicleForm.vin}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, vin: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Engine Number</label>
                  <input
                    type="text"
                    placeholder="2ZR-FXE..."
                    value={vehicleForm.engine_no}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, engine_no: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Color</label>
                  <input
                    type="text"
                    value={vehicleForm.color}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, color: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-medium"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Mileage (km)</label>
                  <input
                    type="number"
                    value={vehicleForm.mileage_km}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, mileage_km: parseInt(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-mono font-medium"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Plate Number</label>
                  <input
                    type="text"
                    placeholder="2BK-8899"
                    value={vehicleForm.plate_number}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, plate_number: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Cost Price ($)</label>
                  <input
                    type="number"
                    value={vehicleForm.cost_price}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, cost_price: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Selling Price ($)</label>
                  <input
                    type="number"
                    value={vehicleForm.selling_price}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, selling_price: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 outline-none font-mono font-black text-emerald-600"
                  />
                </div>
              </div>

              <div className="pt-5 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setVehicleModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer shadow-md shadow-emerald-600/25">
                  Save Vehicle Unit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD PARTS STOCK */}
      {stockModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2.5">
                <Package className="w-5 h-5 text-emerald-600" />
                <span>Replenish Spare Parts & Bike Stock</span>
              </h3>
              <button onClick={() => setStockModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddStock} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-slate-700 mb-1.5 font-bold">Select Part / Product</label>
                {stockableProducts.length === 0 ? (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                    មិនទាន់មាន Spare Part ឬ E-Bike នៅក្នុងប្រព័ន្ធទេ។ សូមបង្កើត Product ប្រភេទ Spare Part ឬ E-Bike ជាមុនសិន!
                  </div>
                ) : (
                  <select
                    value={stockProductID || stockableProducts[0]?.id || ""}
                    onChange={(e) => setStockProductID(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-bold cursor-pointer"
                  >
                    {stockableProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-slate-700 mb-1.5 font-bold">Showroom Branch</label>
                <select
                  value={stockBranchID}
                  onChange={(e) => setStockBranchID(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-bold cursor-pointer"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Quantity to Add</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={stockQuantity}
                    onChange={(e) => setStockQuantity(parseInt(e.target.value) || 1)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 outline-none font-black font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Low-Stock Alert Level</label>
                  <input
                    type="number"
                    min="1"
                    value={stockThreshold}
                    onChange={(e) => setStockThreshold(parseInt(e.target.value) || 1)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-mono font-medium"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setStockModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer shadow-md shadow-emerald-600/25">
                  Replenish Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: INTER-BRANCH TRANSFER */}
      {transferModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2.5">
                <ArrowRightLeft className="w-5 h-5 text-emerald-600" />
                <span>Request Inter-Branch Stock Transfer</span>
              </h3>
              <button onClick={() => setTransferModalOpen(false)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleExecuteTransfer} className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Origin Branch</label>
                  <select
                    value={fromBranchId}
                    onChange={(e) => setFromBranchId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-bold cursor-pointer"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">Destination Branch</label>
                  <select
                    value={toBranchId}
                    onChange={(e) => setToBranchId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-bold cursor-pointer"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1.5 font-bold">Product Item to Transfer</label>
                <select
                  value={transferProductId}
                  onChange={(e) => setTransferProductId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-bold cursor-pointer"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 mb-1.5 font-bold">Transfer Quantity</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={transferQty}
                  onChange={(e) => setTransferQty(parseInt(e.target.value) || 1)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-900 outline-none font-mono font-black"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1.5 font-bold">Notes / Transfer Reason</label>
                <input
                  type="text"
                  placeholder="Showroom display requirement..."
                  value={transferNotes}
                  onChange={(e) => setTransferNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-medium"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setTransferModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer shadow-md shadow-emerald-600/25">
                  Submit Transfer Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: APPRAISE TRADE-IN */}
      {appraiseModalItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2.5">
                <Repeat className="w-5 h-5 text-emerald-600" />
                <span>Appraise Trade-In Vehicle</span>
              </h3>
              <button onClick={() => setAppraiseModalItem(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAppraiseTradeIn} className="p-6 space-y-4 text-sm">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700 space-y-2">
                <p>
                  Customer: <strong className="text-slate-900 font-bold">{appraiseModalItem.customer_name}</strong>
                </p>
                <p>
                  Unit:{" "}
                  <strong className="text-slate-900 font-bold">
                    {appraiseModalItem.current_brand} {appraiseModalItem.current_model} ({appraiseModalItem.current_year})
                  </strong>
                </p>
                <p>
                  Customer Expected:{" "}
                  <strong className="text-emerald-700 font-mono font-black">${appraiseModalItem.customer_expected_price?.toLocaleString()}</strong>
                </p>
              </div>

              <div>
                <label className="block text-slate-700 mb-1.5 font-bold">Official Appraised Valuation ($ USD)</label>
                <input
                  type="number"
                  required
                  value={appraiseAmount}
                  onChange={(e) => setAppraiseAmount(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-emerald-700 font-mono text-lg font-black outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAppraiseModalItem(null)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button type="submit" className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer shadow-md shadow-emerald-600/25">
                  Confirm Valuation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD STAFF */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl border border-slate-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2.5">
                <Users className="w-5 h-5 text-emerald-600" />
                <span>បង្កើតគណនីបុគ្គលិកថ្មី (Create Showroom Staff Account)</span>
              </h3>
              <button
                onClick={() => setUserModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateUser} className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">
                    ឈ្មោះពេញ (Full Name) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Sok San"
                    value={userForm.full_name}
                    onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-medium focus:border-emerald-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">
                    លេខទូរស័ព្ទ (Phone Number)
                  </label>
                  <input
                    type="text"
                    placeholder="012 888 999"
                    value={userForm.phone}
                    onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-medium focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">
                    ឈ្មោះគណនី (Username) <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-slate-400 font-mono text-xs">@</span>
                    <input
                      type="text"
                      required
                      placeholder="soksan_staff"
                      value={userForm.username}
                      onChange={(e) => setUserForm({ ...userForm, username: e.target.value.toLowerCase().replace(/\s+/g, "_") })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-7 pr-3.5 py-2.5 text-slate-800 outline-none font-mono font-medium focus:border-emerald-500 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-slate-700 font-bold">
                      ពាក្យសម្ងាត់ (Password) <span className="text-rose-500">*</span>
                    </label>
                    <span className={`text-2xs font-bold ${userForm.password.length >= 8 ? "text-emerald-600" : "text-slate-400"}`}>
                      {userForm.password.length}/8 chars
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type={showCreatePassword ? "text" : "password"}
                      required
                      minLength={8}
                      placeholder="យ៉ាងតិច ៨ តួអក្សរ"
                      value={userForm.password}
                      onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 pr-10 py-2.5 text-slate-800 outline-none font-medium focus:border-emerald-500 focus:bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCreatePassword(!showCreatePassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showCreatePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1.5 font-bold">
                  អ៊ីមែល (Work Email) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  placeholder="sok.san@drivex-cambodia.com"
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-medium focus:border-emerald-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 mb-1.5 font-bold">
                  តួនាទី (System Role) <span className="text-rose-500">*</span>
                </label>
                <select
                  value={userForm.role}
                  onChange={(e) => {
                    const nextRole = e.target.value as AdminUser["role"];
                    setUserForm({
                      ...userForm,
                      role: nextRole,
                      branch_id: nextRole === "SUPER_ADMIN" ? "" : userForm.branch_id || branches[0]?.id || "",
                    });
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-bold cursor-pointer focus:border-emerald-500"
                >
                  <option value="STAFF">STAFF (ផ្នែកលក់ & ស្តុកឡាន)</option>
                  <option value="BRANCH_ADMIN">BRANCH_ADMIN (អ្នកគ្រប់គ្រង)</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN (អភិបាលជាន់ខ្ពស់)</option>
                </select>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  បោះបង់ (Cancel)
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer shadow-md shadow-emerald-600/25 flex items-center gap-2"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>បង្កើតគណនីបុគ្គលិក (Save Staff)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT STAFF DETAILS & RESET PASSWORD */}
      {editUserModalOpen && selectedUserForEdit && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl border border-slate-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2.5">
                <Pencil className="w-5 h-5 text-emerald-600" />
                <span>កែសម្រួលគណនីបុគ្គលិក (Edit Staff Account)</span>
              </h3>
              <button
                onClick={() => {
                  setEditUserModalOpen(false);
                  setSelectedUserForEdit(null);
                }}
                className="text-slate-400 hover:text-slate-700 cursor-pointer p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEditUser} className="p-6 space-y-4 text-sm">
              {/* Account Identifier Badge */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 flex items-center justify-between">
                <div>
                  <span className="text-2xs uppercase tracking-wider font-extrabold text-slate-400">Account Username & Email</span>
                  <p className="font-mono font-bold text-slate-900 text-sm">@{selectedUserForEdit.username}</p>
                </div>
                <span className="text-xs text-slate-500 font-medium">{selectedUserForEdit.email}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">
                    ឈ្មោះពេញ (Full Name) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editUserForm.full_name}
                    onChange={(e) => setEditUserForm({ ...editUserForm, full_name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-medium focus:border-emerald-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 mb-1.5 font-bold">
                    លេខទូរស័ព្ទ (Phone Number)
                  </label>
                  <input
                    type="text"
                    placeholder="012 888 999"
                    value={editUserForm.phone}
                    onChange={(e) => setEditUserForm({ ...editUserForm, phone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-medium focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 mb-1.5 font-bold">
                  តួនាទី (System Role) <span className="text-rose-500">*</span>
                </label>
                <select
                  disabled={selectedUserForEdit.id === currentUserID}
                  value={editUserForm.role}
                  onChange={(e) => {
                    const nextRole = e.target.value as AdminUser["role"];
                    setEditUserForm({
                      ...editUserForm,
                      role: nextRole,
                      branch_id: nextRole === "SUPER_ADMIN" ? "" : editUserForm.branch_id || branches[0]?.id || "",
                    });
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-bold cursor-pointer focus:border-emerald-500 disabled:opacity-50"
                >
                  <option value="STAFF">STAFF (ផ្នែកលក់ & ស្តុកឡាន)</option>
                  <option value="BRANCH_ADMIN">BRANCH_ADMIN (អ្នកគ្រប់គ្រង)</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN (អភិបាលជាន់ខ្ពស់)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 mb-1.5 font-bold">
                  ស្ថានភាពគណនី (Account Status)
                </label>
                <select
                  disabled={selectedUserForEdit.id === currentUserID}
                  value={editUserForm.status}
                  onChange={(e) => setEditUserForm({ ...editUserForm, status: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-slate-800 outline-none font-bold cursor-pointer focus:border-emerald-500 disabled:opacity-50"
                >
                  <option value="ACTIVE">🟢 ACTIVE (អនុញ្ញាតឱ្យ Login និងដំណើរការ)</option>
                  <option value="DISABLED">🔴 DISABLED (ផ្អាកដំណើរការជាបណ្តោះអាសន្ន)</option>
                </select>
              </div>

              {/* Password Reset Section */}
              <div className="pt-3 border-t border-slate-100">
                <div className="p-3.5 bg-amber-50/60 border border-amber-200/80 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                      <KeyRound className="w-4 h-4 text-amber-600" />
                      <span>ប្តូរពាក្យសម្ងាត់ថ្មី (Password Reset - Optional)</span>
                    </label>
                    <span className="text-2xs text-amber-700 italic">ទុកទំនេរ បើមិនប្តូរ</span>
                  </div>
                  <div className="relative">
                    <input
                      type={showEditPassword ? "text" : "password"}
                      minLength={8}
                      placeholder="បញ្ចូលពាក្យសម្ងាត់ថ្មី (យ៉ាងតិច ៨ តួ)"
                      value={editUserForm.new_password}
                      onChange={(e) => setEditUserForm({ ...editUserForm, new_password: e.target.value })}
                      className="w-full bg-white border border-amber-200 rounded-xl px-3.5 pr-10 py-2 text-slate-800 outline-none text-xs font-medium focus:border-amber-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowEditPassword(!showEditPassword)}
                      className="absolute right-3 top-2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showEditPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditUserModalOpen(false);
                    setSelectedUserForEdit(null);
                  }}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer"
                >
                  បោះបង់ (Cancel)
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer shadow-md shadow-emerald-600/25 flex items-center gap-2"
                >
                  <Check className="w-4 h-4" />
                  <span>រក្សាទុកការកែប្រែ (Save Changes)</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CONFIRM DELETE / ARCHIVE STAFF */}
      {deleteUserModalOpen && userToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-slate-200 p-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4 border border-rose-200">
              <Trash2 className="w-7 h-7" />
            </div>

            <h3 className="text-lg font-bold text-slate-900 mb-2">
              លុប ឬផ្អាកគណនីបុគ្គលិក?
            </h3>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-6">
              តើអ្នកពិតជាចង់ដកគណនីរបស់ <strong className="text-slate-900 font-bold">{userToDelete.full_name}</strong> (
              <span className="font-mono text-emerald-700 font-bold">@{userToDelete.username}</span>) ចេញពីប្រព័ន្ធមែនទេ?
              <br />
              <span className="text-2xs text-slate-400 mt-2 block">
                * ប្រសិនបើបុគ្គលិកនេះមានទិន្នន័យប្រតិបត្តិការរួចមកហើយ ប្រព័ន្ធនឹងប្តូរទៅជា <strong>DISABLED</strong> ដោយស្វ័យប្រវត្តិដើម្បីរក្សាកំណត់ត្រាប្រវត្តិ។
              </span>
            </p>

            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setDeleteUserModalOpen(false);
                  setUserToDelete(null);
                }}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 cursor-pointer text-xs sm:text-sm"
              >
                បោះបង់ (Cancel)
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteUser}
                className="px-6 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer shadow-md shadow-rose-600/25 flex items-center gap-2 text-xs sm:text-sm"
              >
                <Trash2 className="w-4 h-4" />
                <span>បញ្ជាក់ការលុប (Confirm Delete)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* ADMIN BACKGROUND SWITCHER MODAL                          */}
      {/* ======================================================== */}
      {bgModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setBgModalOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[#A78BFA]/30 bg-[#120B21]/92 backdrop-blur-xl text-white shadow-2xl p-5 sm:p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#7C3AED]/25 border border-[#A78BFA]/35 flex items-center justify-center">
                  <Palette className="w-4.5 h-4.5 text-[#DDD6FE]" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {t("ផ្លាស់ប្តូរ Background Admin", "Customize Admin Background")}
                  </h3>
                  <p className="text-[11px] text-[#C7BBE0]">
                    {t("រក្សាទុកដោយស្វ័យប្រវត្តិ (មិនប៉ះពាល់ទំព័រមុខហាង)", "Saved automatically • Admin only")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBgModalOpen(false)}
                className="p-1.5 rounded-lg text-[#C7BBE0] hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Preset Gallery */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#C7BBE0]">
                {t("ជ្រើសរើសផ្ទៃស្រាប់", "Presets")}
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  {
                    name: "Fluted Violet",
                    type: "image" as const,
                    value: "/admin-bg.jpg",
                    preview: "url('/admin-bg.jpg') center/cover",
                  },
                  {
                    name: "Warm Amber",
                    type: "gradient" as const,
                    value: "radial-gradient(ellipse 65% 50% at 55% 0%, rgba(224,98,34,0.55), transparent 65%), radial-gradient(ellipse 45% 50% at 95% 40%, rgba(196,78,22,0.35), transparent 65%), #0B0908",
                    preview: "radial-gradient(circle at 60% 20%, #e06222, #1b110c 70%)",
                  },
                  {
                    name: "Midnight Blue",
                    type: "gradient" as const,
                    value: "radial-gradient(ellipse 65% 50% at 45% 0%, rgba(37,99,235,0.50), transparent 65%), radial-gradient(ellipse 50% 50% at 90% 80%, rgba(56,189,248,0.28), transparent 60%), #070B14",
                    preview: "radial-gradient(circle at 50% 20%, #2563eb, #070b14 75%)",
                  },
                  {
                    name: "Emerald Glow",
                    type: "gradient" as const,
                    value: "radial-gradient(ellipse 65% 50% at 50% 0%, rgba(16,185,129,0.42), transparent 65%), radial-gradient(ellipse 50% 50% at 90% 75%, rgba(6,182,212,0.24), transparent 60%), #06110E",
                    preview: "radial-gradient(circle at 50% 20%, #10b981, #06110e 75%)",
                  },
                  {
                    name: "Matte Graphite",
                    type: "gradient" as const,
                    value: "linear-gradient(135deg, #1E1E22 0%, #131316 100%)",
                    preview: "linear-gradient(135deg, #27272c, #131316)",
                  },
                  {
                    name: "Pitch Black",
                    type: "gradient" as const,
                    value: "linear-gradient(135deg, #09090B 0%, #050507 100%)",
                    preview: "linear-gradient(135deg, #0e0e12, #050507)",
                  },
                ].map((preset) => {
                  const selected = adminBg.value === preset.value;
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => updateAdminBg({ type: preset.type, value: preset.value })}
                      className={`group relative h-16 rounded-xl overflow-hidden border transition-all cursor-pointer ${
                        selected
                          ? "border-[#C4B5FD] ring-2 ring-[#7C3AED]/60"
                          : "border-white/15 hover:border-white/40"
                      }`}
                      style={{ background: preset.preview }}
                    >
                      <span className="absolute inset-x-0 bottom-0 px-2 py-1 text-[10px] font-semibold text-white bg-black/55 backdrop-blur-xs text-left truncate">
                        {preset.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Upload Custom Image */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-[#C7BBE0]">
                {t("Upload រូបផ្ទាល់ខ្លួន ឬ ដាក់ Link", "Upload Custom Image or URL")}
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <label className="shrink-0 px-3.5 py-2 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{t("Upload រូបភាព", "Upload Image")}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadAdminBg}
                    className="hidden"
                  />
                </label>
                <div className="flex-1 flex gap-1.5">
                  <input
                    type="text"
                    value={bgUrlInput}
                    onChange={(e) => setBgUrlInput(e.target.value)}
                    placeholder="https://... (image URL)"
                    className="flex-1 px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white placeholder-[#8E80AB] outline-none focus:border-[#A78BFA]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = bgUrlInput.trim();
                      if (!trimmed) return;
                      updateAdminBg({ type: "image", value: trimmed });
                      setBgUrlInput("");
                      notifySuccess(t("បានដាក់ Background URL រួចរាល់!", "Background URL applied!"));
                    }}
                    className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold text-white cursor-pointer"
                  >
                    {t("ប្រើ", "Apply")}
                  </button>
                </div>
              </div>
            </div>

            {/* Fine-tune sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <label className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#D7CEEA]">
                  <span>{t("ភាពងងឹត", "Darkness")}</span>
                  <span className="font-mono">{adminBg.overlay}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={75}
                  value={adminBg.overlay}
                  onChange={(e) => updateAdminBg({ overlay: Number(e.target.value) })}
                  className="w-full accent-[#7C3AED] cursor-pointer"
                />
              </label>

              <label className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#D7CEEA]">
                  <span>{t("ភាពក្រាស់កញ្ចក់", "Card Opacity")}</span>
                  <span className="font-mono">{adminBg.glassAlpha}%</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={85}
                  value={adminBg.glassAlpha}
                  onChange={(e) => updateAdminBg({ glassAlpha: Number(e.target.value) })}
                  className="w-full accent-[#7C3AED] cursor-pointer"
                />
              </label>

              <label className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#D7CEEA]">
                  <span>{t("Blur កញ្ចក់", "Glass Blur")}</span>
                  <span className="font-mono">{adminBg.blur}px</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={20}
                  value={adminBg.blur}
                  onChange={(e) => updateAdminBg({ blur: Number(e.target.value) })}
                  className="w-full accent-[#7C3AED] cursor-pointer"
                />
              </label>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() =>
                  updateAdminBg({
                    type: "image",
                    value: "/admin-bg.jpg",
                    overlay: 18,
                    glassAlpha: 42,
                    blur: 8,
                  })
                }
                className="text-xs font-medium text-[#C7BBE0] hover:text-white cursor-pointer"
              >
                {t("ត្រឡប់ទៅដើម (Reset)", "Reset to Default")}
              </button>
              <button
                type="button"
                onClick={() => setBgModalOpen(false)}
                className="px-4 py-2 rounded-full bg-white text-[#120B21] hover:bg-[#EAE3F7] text-xs font-bold cursor-pointer"
              >
                {t("រួចរាល់", "Done")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
