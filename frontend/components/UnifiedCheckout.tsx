"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Car,
  Building2,
  User,
  Phone,
  Calendar,
  ArrowRight,
  ArrowLeft,
  MapPin,
  Check,
  CheckCircle2,
  Lock,
  ChevronDown,
  Loader2,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Truck,
  ShieldCheck,
  PackageSearch,
  Eye,
} from "lucide-react";
import { MOCK_PRODUCTS, MOCK_BRANCHES } from "@/components/mockData";
import { useCart } from "@/components/CartContext";
import { Product } from "@/components/types";
import { useCustomerAuth } from "@/components/CustomerAuthContext";
import { readStorage, writeStorage } from "@/components/persistedState";
import { ProductDetailModal } from "@/components/ProductDetailModal";
import { useLanguage } from "@/components/LanguageContext";
import { BakongKHQRCard, BakongVerifiedTransaction } from "@/components/BakongKHQRCard";
import { API_BASE } from "@/lib/api";

interface SwatchOption {
  id: string;
  name: string;
  imageUrl: string;
}

function UnifiedCheckoutContent() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { cart, removeItem, updateQuantity, clearCart, totalItemCount } = useCart();
  const { customer, isLoggedIn, openAuthModal } = useCustomerAuth();

  const productId = searchParams.get("id") || searchParams.get("model");
  const modeParam = searchParams.get("mode");
  const colorParam = searchParams.get("color");

  // Live products merged with MOCK_PRODUCTS
  const [productsCatalog, setProductsCatalog] = useState<Product[]>(MOCK_PRODUCTS);
  const [persistedVehicleId, setPersistedVehicleId] = useState<string>("");
  const [checkoutHydrated, setCheckoutHydrated] = useState<boolean>(false);

  useEffect(() => {
    const cached = readStorage<Product[]>("drivex_products_cache_v1", []);
    if (cached.length > 0) setProductsCatalog(cached);

    let active = true;
    fetch(`${API_BASE}/products`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.data && Array.isArray(json.data) && json.data.length > 0) {
          const merged = json.data.map((lp: any) => {
            const m = MOCK_PRODUCTS.find(
              (p) =>
                p.sku === lp.sku ||
                p.id === lp.id ||
                p.model?.toLowerCase() === lp.model?.toLowerCase()
            );
            const liveSpecs =
              lp.specs && typeof lp.specs === "object"
                ? lp.specs
                : m?.specs || {};
            const liveColors = Array.isArray((liveSpecs as any)?.colors) && (liveSpecs as any).colors.length > 0
              ? (liveSpecs as any).colors
              : Array.isArray(lp.colors) && lp.colors.length > 0
                ? lp.colors
                : m?.colors || [];
            return {
              ...m,
              ...lp,
              images:
                Array.isArray(lp.images) && lp.images.length > 0
                  ? lp.images
                  : m?.images || ["/angles/suv_34.jpg"],
              colors: liveColors,
              specs: liveSpecs,
              base_price: Number(lp.base_price) || m?.base_price || 35000,
            };
          });
          setProductsCatalog(merged);
          writeStorage("drivex_products_cache_v1", merged);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Checkout Mode: "VEHICLE" (direct vehicle booking) vs "CART" (items from Add to Cart)
  const [checkoutMode, setCheckoutMode] = useState<"VEHICLE" | "CART">(() => {
    if (modeParam === "cart") return "CART";
    if (productId) return "VEHICLE";
    return "CART";
  });

  // Active Vehicle Lookup — strictly null when nothing is selected or cart is empty
  const activeVehicle = useMemo<Product | null>(() => {
    const targetId = productId || persistedVehicleId;
    if (targetId) {
      const q = targetId.toLowerCase();
      const found = productsCatalog.find(
        (p) =>
          p.id.toLowerCase() === q ||
          p.sku?.toLowerCase() === q ||
          p.model?.toLowerCase() === q ||
          p.name?.toLowerCase().includes(q)
      );
      if (found) return found;
    }
    return null;
  }, [productId, persistedVehicleId, productsCatalog]);

  // Real car photo color variants (shows actual images instead of generic color dots)
  const availableColors = useMemo<SwatchOption[]>(() => {
    if (!activeVehicle) return [];
    if (activeVehicle.colors && activeVehicle.colors.length > 0) {
      return activeVehicle.colors
        .filter((c) => Boolean(c.imageUrl))
        .map((c) => ({
          id: c.id,
          name: c.name,
          imageUrl: c.imageUrl,
        }));
    }
    const imgs = (activeVehicle.images || []).filter(Boolean);
    if (imgs.length > 0) {
      return imgs.map((url, idx) => ({
        id: `img-${idx}`,
        name: imgs.length > 1 ? `ជម្រើសទី ${idx + 1}` : "ពណ៌ដើម (Standard)",
        imageUrl: url,
      }));
    }
    return [{ id: "standard", name: "Standard", imageUrl: "/angles/suv_34.jpg" }];
  }, [activeVehicle]);

  const [selectedColorId, setSelectedColorId] = useState<string>("");

  useEffect(() => {
    if (availableColors.length > 0) {
      const exists = availableColors.some((c) => c.id === selectedColorId);
      if (!exists) {
        setSelectedColorId(availableColors[0].id);
      }
    }
  }, [activeVehicle?.id, availableColors, selectedColorId]);

  const selectedColor = useMemo(() => {
    return availableColors.find((c) => c.id === selectedColorId) || availableColors[0];
  }, [availableColors, selectedColorId]);

  const activeVehicleImage = useMemo(() => {
    return selectedColor?.imageUrl || activeVehicle?.images?.[0] || "/angles/suv_34.jpg";
  }, [selectedColor, activeVehicle]);

  // Reservation & Delivery State
  const [bookingType, setBookingType] = useState<"DEPOSIT" | "FULL">("DEPOSIT");
  const [selectedBranchId, setSelectedBranchId] = useState<string>(
    MOCK_BRANCHES[0]?.id || "b1111111-1111-1111-1111-111111111111"
  );
  const [deliveryType, setDeliveryType] = useState<"PICKUP" | "DELIVERY">("PICKUP");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [cartSnapshot, setCartSnapshot] = useState<any[]>([]);

  // Customer Contact Fields
  const [customerName, setCustomerName] = useState(customer?.full_name || "");
  const [customerPhone, setCustomerPhone] = useState(customer?.phone || "");
  const [customerEmail, setCustomerEmail] = useState(customer?.email || "");
  const [specialNotes, setSpecialNotes] = useState("");
  const [showOptionalFields, setShowOptionalFields] = useState(false);

  const [pickupDate, setPickupDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split("T")[0];
  });

  useEffect(() => {
    if (customer) {
      if (customer.full_name) setCustomerName(customer.full_name);
      if (customer.phone) setCustomerPhone(customer.phone);
      if (customer.email) setCustomerEmail(customer.email);
      if (customer.address && !deliveryAddress) setDeliveryAddress(customer.address);
      if (customer.preferred_branch_id) setSelectedBranchId(customer.preferred_branch_id);
    }
  }, [customer, deliveryAddress]);

  // Checkout Flow State
  const [checkoutStep, setCheckoutStep] = useState<"FORM" | "PAYMENT" | "SUCCESS">("FORM");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPaying, setIsPaying] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [placedOrder, setPlacedOrder] = useState<any>(null);
  const [orderNumber, setOrderNumber] = useState("");
  const [paidAmountSnapshot, setPaidAmountSnapshot] = useState<number>(0);
  const [detailModalProduct, setDetailModalProduct] = useState<Product | null>(null);

  const openCartItemDetails = (item: any) => {
    const matched = productsCatalog.find(
      (p) => p.id === item.product_id || p.name?.toLowerCase() === item.product_name?.toLowerCase()
    );
    if (matched) {
      setDetailModalProduct(matched);
      return;
    }
    setDetailModalProduct({
      id: item.product_id,
      category_id: "",
      sku: item.product_id,
      name: item.product_name,
      brand: item.product_name?.split(" ")[0] || "Vehicle",
      model: item.product_name,
      year: 2026,
      base_price: item.unit_price,
      condition: "NEW",
      description: "Official Showroom Model",
      images: [item.image_url || "/angles/suv_34.jpg"],
      specs: {},
      is_active: true,
    });
  };

  // Hydrate persisted Checkout state on mount
  useEffect(() => {
    interface CheckoutDraft {
      checkoutMode?: "VEHICLE" | "CART";
      activeVehicleId?: string;
      selectedColorId?: string;
      bookingType?: "DEPOSIT" | "FULL";
      selectedBranchId?: string;
      deliveryType?: "PICKUP" | "DELIVERY";
      deliveryAddress?: string;
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string;
      specialNotes?: string;
      showOptionalFields?: boolean;
      pickupDate?: string;
      checkoutStep?: "FORM" | "PAYMENT";
      orderNumber?: string;
      placedOrder?: any;
      pendingPayAmount?: number;
      cartSnapshot?: any[];
    }

    const saved = readStorage<CheckoutDraft>("drivex_checkout_state_v1", {});
    const globalBranch = readStorage<string>("drivex_selected_branch_id", "");

    const nextMode: "VEHICLE" | "CART" =
      modeParam === "cart"
        ? "CART"
        : productId
        ? "VEHICLE"
        : saved.activeVehicleId
        ? saved.checkoutMode || "VEHICLE"
        : "CART";

    setCheckoutMode(nextMode);

    if (saved.activeVehicleId) setPersistedVehicleId(saved.activeVehicleId);
    if (colorParam) {
      setSelectedColorId(colorParam);
    } else if (saved.selectedColorId) {
      setSelectedColorId(saved.selectedColorId);
    }
    if (saved.bookingType) setBookingType(saved.bookingType);
    if (globalBranch || saved.selectedBranchId) {
      setSelectedBranchId(globalBranch || saved.selectedBranchId || MOCK_BRANCHES[0]?.id);
    }
    if (saved.deliveryType) setDeliveryType(saved.deliveryType);
    if (saved.deliveryAddress) setDeliveryAddress(saved.deliveryAddress);
    if (saved.customerName && !customer?.full_name) setCustomerName(saved.customerName);
    if (saved.customerPhone && !customer?.phone) setCustomerPhone(saved.customerPhone);
    if (saved.customerEmail && !customer?.email) setCustomerEmail(saved.customerEmail);
    if (saved.specialNotes) setSpecialNotes(saved.specialNotes);
    if (typeof saved.showOptionalFields === "boolean") setShowOptionalFields(saved.showOptionalFields);
    if (saved.pickupDate) setPickupDate(saved.pickupDate);
    if (Array.isArray(saved.cartSnapshot) && saved.cartSnapshot.length > 0) {
      setCartSnapshot(saved.cartSnapshot);
    }

    // When opening Cart (?mode=cart) or switching items/modes, always show Step 1 (FORM / Cart Review)
    const isDifferentVehicle =
      Boolean(productId) &&
      Boolean(saved.activeVehicleId) &&
      productId!.toLowerCase() !== saved.activeVehicleId!.toLowerCase();
    const isDifferentMode = (saved.checkoutMode || "VEHICLE") !== nextMode;

    if (
      modeParam !== "cart" &&
      !isDifferentVehicle &&
      !isDifferentMode &&
      saved.checkoutStep === "PAYMENT" &&
      saved.orderNumber &&
      (Number(saved.pendingPayAmount) > 0 || Number(saved.placedOrder?.total_amount) > 0)
    ) {
      setCheckoutStep("PAYMENT");
      setOrderNumber(saved.orderNumber);
      if (saved.placedOrder) setPlacedOrder(saved.placedOrder);
    } else {
      setCheckoutStep("FORM");
    }

    setCheckoutHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, modeParam]);

  // Persist pending checkout draft (never re-persists completed orders as active checkout items!)
  useEffect(() => {
    if (!checkoutHydrated || checkoutStep === "SUCCESS") return;
    writeStorage("drivex_checkout_state_v1", {
      checkoutMode,
      activeVehicleId: activeVehicle?.id || "",
      selectedColorId,
      bookingType,
      selectedBranchId,
      deliveryType,
      deliveryAddress,
      customerName,
      customerPhone,
      customerEmail,
      specialNotes,
      showOptionalFields,
      pickupDate,
      checkoutStep,
      orderNumber,
      placedOrder,
      pendingPayAmount: currentPayAmount,
      cartSnapshot,
    });
  }, [
    checkoutHydrated,
    checkoutStep,
    checkoutMode,
    activeVehicle?.id,
    selectedColorId,
    bookingType,
    selectedBranchId,
    deliveryType,
    deliveryAddress,
    customerName,
    customerPhone,
    customerEmail,
    specialNotes,
    showOptionalFields,
    pickupDate,
    orderNumber,
    placedOrder,
    cartSnapshot,
  ]);

  // Price Calculations (recompute cart subtotal defensively from items so it is never stale $0)
  const depositAmount = 1000;
  const activeCartItems = cart.items && cart.items.length > 0 ? cart.items : cartSnapshot;
  const cartItemsSubtotal = activeCartItems.reduce(
    (sum: number, item: any) =>
      sum + (Number(item.total_price) || Number(item.unit_price || 0) * Number(item.quantity || 1)),
    0
  );
  const cartSubtotal = cartItemsSubtotal > 0 ? cartItemsSubtotal : cart.summary?.subtotal || 0;
  const cartShippingFee = deliveryType === "DELIVERY" ? 15 : 0;
  const cartGrandTotal = cartSubtotal + cartShippingFee;
  const vehiclePrice = activeVehicle?.base_price || 0;
  const vehiclePayAmount = bookingType === "DEPOSIT" ? depositAmount : vehiclePrice;
  const currentPayAmount =
    checkoutMode === "CART"
      ? cartGrandTotal
      : vehiclePayAmount > 0
      ? vehiclePayAmount
      : Number(placedOrder?.total_amount) || 0;
  const remainingAmount =
    checkoutMode === "CART" ? 0 : Math.max(0, vehiclePrice - vehiclePayAmount);

  const selectedBranch = useMemo(() => {
    return MOCK_BRANCHES.find((b) => b.id === selectedBranchId) || MOCK_BRANCHES[0];
  }, [selectedBranchId]);

  const hasNothingToPay =
    checkoutStep === "FORM" &&
    ((checkoutMode === "CART" && cart.items.length === 0) ||
      (checkoutMode === "VEHICLE" && !activeVehicle));

  const submitOrder = async () => {
    setSubmitError("");

    if (!customerName.trim() || !customerPhone.trim()) {
      setSubmitError("សូមបញ្ចូលឈ្មោះ និងលេខទូរស័ព្ទរបស់លោកអ្នក!");
      return;
    }

    if (checkoutMode === "CART") {
      if (!cart.items || cart.items.length === 0) {
        setSubmitError("កន្ត្រកទំនិញរបស់អ្នកទទេស្អាត!");
        return;
      }
      if (deliveryType === "DELIVERY" && !deliveryAddress.trim()) {
        setSubmitError("សូមបញ្ចូលអាសយដ្ឋានដឹកជញ្ជូនដល់គេហដ្ឋាន!");
        return;
      }
    } else if (!activeVehicle) {
      setSubmitError("សូមជ្រើសរើសរថយន្តជាមុនសិន!");
      return;
    }

    setIsSubmitting(true);
    const email = customerEmail.trim() || `${customerPhone.replace(/\D/g, "")}@drivex.kh`;
    let notes = "";
    let itemsPayload: any[] = [];
    const currentCartItems = [...cart.items];

    if (checkoutMode === "CART") {
      setCartSnapshot(currentCartItems);
      const itemsListStr = currentCartItems.map((it) => `${it.product_name} (x${it.quantity})`).join(", ");
      notes = [
        `Cart Order (${currentCartItems.length} items): ${itemsListStr}`,
        deliveryType === "DELIVERY"
          ? `Home Delivery to: ${deliveryAddress}`
          : `Showroom Pickup: ${selectedBranch.name}`,
        `Subtotal: $${cart.summary.subtotal} | Shipping: $${cartShippingFee} | Total: $${cartGrandTotal}`,
        specialNotes ? `Special Notes: ${specialNotes}` : "",
      ]
        .filter(Boolean)
        .join(" | ");

      itemsPayload = currentCartItems.map((it) => ({
        product_id: it.product_id,
        quantity: it.quantity,
      }));
    } else if (activeVehicle) {
      notes = [
        `Vehicle: ${activeVehicle.name} (${activeVehicle.year})`,
        `Color: ${selectedColor?.name || "Standard"}`,
        `Booking: ${bookingType === "DEPOSIT" ? "Reservation Deposit ($1,000)" : "Full Vehicle Payment"}`,
        `Pickup Date: ${pickupDate}`,
        specialNotes ? `Special Notes: ${specialNotes}` : "",
      ]
        .filter(Boolean)
        .join(" | ");

      itemsPayload = [
        {
          product_id: activeVehicle.sku || activeVehicle.id,
          quantity: 1,
        },
      ];
    }

    try {
      const res = await fetch(`${API_BASE}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branch_id: selectedBranchId,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          customer_email: email,
          payment_method: "FULL_PAYMENT_KHQR",
          notes,
          items: itemsPayload,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || `Order creation failed (${res.status})`);
      }

      const orderData = data.data;
      setPlacedOrder(orderData);
      setOrderNumber(orderData.order_no);
      setCheckoutStep("PAYMENT");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      const fallbackOrderNo = `VH-${new Date().getFullYear()}${String(
        new Date().getMonth() + 1
      ).padStart(2, "0")}-${Math.floor(10000 + Math.random() * 90000)}`;
      setOrderNumber(fallbackOrderNo);
      setPlacedOrder({
        id: "offline-local",
        order_no: fallbackOrderNo,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        notes,
        total_amount: currentPayAmount,
        status: "PENDING",
        created_at: new Date().toISOString(),
      });
      setCheckoutStep("PAYMENT");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");

    if (!isLoggedIn) {
      openAuthModal(
        () => {},
        `សូមចូលគណនី ឬចុះឈ្មោះជាមុនសិន ដើម្បីបន្តការទូទាត់!`
      );
      return;
    }

    await submitOrder();
  };

  const handleCustomerPaid = async (tx?: BakongVerifiedTransaction) => {
    setIsPaying(true);
    const snapshotAmount = currentPayAmount;
    const paidTitle =
      checkoutMode === "CART"
        ? (cartSnapshot[0]?.product_name || cart.items[0]?.product_name || "Cart Order")
        : activeVehicle?.name || "Vehicle Order";
    const paidImage =
      checkoutMode === "CART"
        ? (cartSnapshot[0]?.image_url || cart.items[0]?.image_url || "/angles/suv_34.jpg")
        : activeVehicleImage;

    try {
      // Payment has already been verified via Bakong Open API (/payments/bakong/check) and recorded on the backend.
      const finalizedBooking = {
        ...placedOrder,
        order_no: orderNumber || placedOrder?.order_no,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        branch_name: selectedBranch?.name,
        delivery_address: checkoutMode === "CART" && deliveryType === "DELIVERY" ? deliveryAddress : "",
        checkout_mode: checkoutMode,
        vehicle_name: paidTitle,
        vehicle_image: paidImage,
        vehicle_color: checkoutMode === "VEHICLE" ? selectedColor?.name : "",
        total_amount: checkoutMode === "CART" ? snapshotAmount : activeVehicle?.base_price || snapshotAmount,
        paid_amount: snapshotAmount,
        bakong_hash: tx?.hash || "",
        bakong_ref: tx?.externalRef || "",
        status: "CONFIRMED",
        payment_status: "PAID",
        created_at: placedOrder?.created_at || new Date().toISOString(),
        items:
          checkoutMode === "CART"
            ? (cartSnapshot.length > 0 ? cartSnapshot : cart.items)
            : activeVehicle
            ? [
                {
                  product_id: activeVehicle.id,
                  product_name: activeVehicle.name,
                  unit_price: activeVehicle.base_price,
                  quantity: 1,
                  image_url: activeVehicleImage,
                },
              ]
            : [],
      };

      try {
        const existing = JSON.parse(localStorage.getItem("drivex_user_bookings") || "[]");
        const updated = [
          finalizedBooking,
          ...existing.filter((b: any) => b.order_no !== finalizedBooking.order_no),
        ];
        localStorage.setItem("drivex_user_bookings", JSON.stringify(updated.slice(0, 20)));
        localStorage.setItem("drivex_last_order_ts", Date.now().toString());
      } catch {}

      // 2. Clear the paid product completely from Cart & Checkout draft so it is NEVER shown to pay again!
      if (checkoutMode === "CART") {
        clearCart();
      } else if (activeVehicle) {
        cart.items
          .filter((it) => it.product_id === activeVehicle.id)
          .forEach((it) => removeItem(it.cart_item_id));
      }

      setPersistedVehicleId("");
      setPaidAmountSnapshot(snapshotAmount);
      writeStorage("drivex_checkout_state_v1", {
        checkoutMode: "CART",
        activeVehicleId: "",
        selectedColorId: "",
        bookingType: "DEPOSIT",
        selectedBranchId,
        deliveryType: "PICKUP",
        deliveryAddress: "",
        customerName,
        customerPhone,
        customerEmail,
        specialNotes: "",
        showOptionalFields: false,
        pickupDate,
        checkoutStep: "FORM",
        orderNumber: "",
        placedOrder: null,
        cartSnapshot: [],
      });

      // Strip ?id= from URL so refreshing /checkout won't reload the already-paid car
      router.replace("/checkout", { scroll: false });
    } finally {
      setIsPaying(false);
      setCheckoutStep("SUCCESS");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const currentStepIndex = checkoutStep === "FORM" ? 1 : checkoutStep === "PAYMENT" ? 2 : 3;

  return (
    <div className="min-h-screen bg-[#F9F9F9] dark:bg-[#000000] text-[#000000] dark:text-[#F9F9F9] pb-20 transition-colors">
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        {/* ══════════════════════════════════════════════════
            TOP NAVIGATION & 3-STEP PROGRESS BAR
        ══════════════════════════════════════════════════ */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 mb-6 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-4 flex-wrap">
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-amber-500 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>ត្រឡប់ទៅ Showroom</span>
            </Link>

            {checkoutStep === "FORM" && !hasNothingToPay && (
              <div className="inline-flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 text-xs font-bold">
                {activeVehicle && (
                  <button
                    type="button"
                    onClick={() => setCheckoutMode("VEHICLE")}
                    className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                      checkoutMode === "VEHICLE"
                        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs"
                        : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <Car className="w-3.5 h-3.5 text-amber-500" />
                    <span>កក់រថយន្ត</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCheckoutMode("CART")}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                    checkoutMode === "CART"
                      ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs"
                      : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  <ShoppingCart className="w-3.5 h-3.5 text-blue-500" />
                  <span>កន្ត្រក ({totalItemCount})</span>
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 text-xs font-bold">
            {[
              { step: 1, label: "1. ព័ត៌មានកក់" },
              { step: 2, label: "2. ទូទាត់ KHQR" },
              { step: 3, label: "3. បញ្ចប់" },
            ].map((item, idx) => {
              const isDone = currentStepIndex > item.step;
              const isActive = currentStepIndex === item.step;
              return (
                <React.Fragment key={item.step}>
                  <span
                    className={`px-3 py-1.5 rounded-full transition-colors ${
                      isActive
                        ? "bg-[#0071E3] text-[#F9F9F9] font-black"
                        : isDone
                        ? "bg-[#E5E5EA]/30 text-[#333333] dark:text-[#E5E5EA]"
                        : "bg-slate-200/70 dark:bg-slate-800 text-slate-400"
                    }`}
                  >
                    {item.label}
                  </span>
                  {idx < 2 && <span className="text-slate-300 dark:text-slate-700">—</span>}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* ══════════════════════════════════════════════════
            EMPTY CHECKOUT / CART STATE (When paid or nothing added)
        ══════════════════════════════════════════════════ */}
        {hasNothingToPay && (
          <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 rounded-2xl p-8 sm:p-12 border border-slate-200 dark:border-slate-800 shadow-sm text-center space-y-5 my-8">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
              <ShoppingCart className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl font-black text-slate-900 dark:text-white">
                មិនមានផលិតផលសម្រាប់ទូទាត់ទេ
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                សូមជ្រើសរើសរថយន្ត ឬចុច Add to Cart នៅក្នុង Showroom ជាមុនសិន ដើម្បីធ្វើការបង់ប្រាក់។
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                href="/shop"
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#0071E3] hover:bg-[#0058B0] text-[#F9F9F9] font-black text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>ទៅជ្រើសរើសរថយន្ត (Shop)</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/tracking"
                className="w-full sm:w-auto px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <PackageSearch className="w-4 h-4 text-amber-500" />
                <span>តាមដានផលិតផល</span>
              </Link>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════
            STEP 1: CLEAN 2-COLUMN EXPRESS CHECKOUT
        ══════════════════════════════════════════════════ */}
        {checkoutStep === "FORM" && !hasNothingToPay && (
          <form onSubmit={handleConfirmReservation}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
              {/* LEFT COLUMN: EXPRESS FORM (7 COLS) */}
              <div className="lg:col-span-7 space-y-5">
                {checkoutMode === "CART" && (
                  <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                      <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                        កន្ត្រកទំនិញ ({totalItemCount})
                      </h2>
                      <Link
                        href="/shop"
                        className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline"
                      >
                        + ទិញបន្ថែម
                      </Link>
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      {cart.items.map((item) => (
                        <div key={item.cart_item_id} className="py-3.5 first:pt-0 last:pb-0 flex items-center gap-3.5">
                          <button
                            type="button"
                            onClick={() => openCartItemDetails(item)}
                            className="w-16 h-16 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 hover:border-amber-400 p-1 shrink-0 flex items-center justify-center cursor-pointer transition-colors"
                            title="មើលព័ត៌មានលម្អិត"
                          >
                            <img
                              src={item.image_url}
                              alt={item.product_name}
                              className="w-full h-full object-contain"
                              onError={(e: any) => {
                                e.target.src = "/angles/suv_34.jpg";
                              }}
                            />
                          </button>
                          <div className="flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => openCartItemDetails(item)}
                              className="text-sm font-bold text-slate-900 dark:text-white hover:text-amber-500 truncate block text-left cursor-pointer transition-colors"
                            >
                              {item.product_name}
                            </button>
                            <div className="text-xs text-slate-400 flex items-center gap-2 flex-wrap">
                              <span>
                                ${item.unit_price.toLocaleString()} USD
                                {item.selected_variant?.color ? ` • ${item.selected_variant.color}` : ""}
                              </span>
                              <button
                                type="button"
                                onClick={() => openCartItemDetails(item)}
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>មើលលម្អិត</span>
                              </button>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg p-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.cart_item_id, -1)}
                              className="w-6 h-6 rounded-md bg-white dark:bg-slate-700 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-5 text-center text-xs font-bold">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.cart_item_id, 1)}
                              className="w-6 h-6 rounded-md bg-white dark:bg-slate-700 flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-sm font-black font-mono">
                              ${(item.unit_price * item.quantity).toLocaleString()}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.cart_item_id)}
                              className="text-[11px] text-rose-500 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>លុប</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-5">
                  {checkoutMode === "VEHICLE" && activeVehicle ? (
                    <div className="space-y-3">
                      <h2 className="text-sm font-black text-slate-900 dark:text-white">
                        {t("1. ជម្រើសការទូទាត់", "1. Payment Preference")}
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setBookingType("DEPOSIT")}
                          className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                            bookingType === "DEPOSIT"
                              ? "border-amber-400 bg-amber-50/70 dark:bg-amber-950/30 ring-2 ring-amber-400/25"
                              : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                              {t("កក់ប្រាក់រក្សាសិទ្ធិ", "Reserve Deposit")}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                              {t("ពេញនិយម", "Popular")}
                            </span>
                          </div>
                          <div className="text-xl font-black font-mono text-amber-600 dark:text-amber-400 mt-1">
                            $1,000 USD
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1">{t("ធានាដកប្រាក់កក់វិញបាន ១០០%", "100% Refundable Deposit")}</p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setBookingType("FULL")}
                          className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                            bookingType === "FULL"
                              ? "border-amber-400 bg-amber-50/70 dark:bg-amber-950/30 ring-2 ring-amber-400/25"
                              : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                              {t("ទូទាត់ពេញលេញ", "Full Payment")}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                              {t("ទិញផ្ដាច់", "Outright")}
                            </span>
                          </div>
                          <div className="text-xl font-black font-mono text-slate-900 dark:text-white mt-1">
                            ${activeVehicle.base_price.toLocaleString()}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1">{t("ទទួលសិទ្ធិកាន់កាប់រថយន្តភ្លាមៗ", "Immediate Full Ownership")}</p>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <h2 className="text-sm font-black text-slate-900 dark:text-white">
                        {t("1. វិធីសាស្ត្រទទួលទំនិញ", "1. Delivery Method")}
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setDeliveryType("PICKUP")}
                          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                            deliveryType === "PICKUP"
                              ? "border-amber-400 bg-amber-50/70 dark:bg-amber-950/30 ring-2 ring-amber-400/25"
                              : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center gap-2 text-xs font-extrabold">
                            <Building2 className="w-4 h-4 text-amber-500" />
                            <span>{t("មកទទួលនៅ Showroom", "Showroom Pickup")}</span>
                          </div>
                          <div className="text-xs font-bold text-emerald-600 mt-1">{t("ឥតគិតថ្លៃ ($0)", "Free ($0)")}</div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeliveryType("DELIVERY")}
                          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                            deliveryType === "DELIVERY"
                              ? "border-amber-400 bg-amber-50/70 dark:bg-amber-950/30 ring-2 ring-amber-400/25"
                              : "border-slate-200 dark:border-slate-800 hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center gap-2 text-xs font-extrabold">
                            <Truck className="w-4 h-4 text-amber-500" />
                            <span>ដឹកជញ្ជូនដល់ផ្ទះ</span>
                          </div>
                          <div className="text-xs font-bold text-slate-700 dark:text-slate-300 mt-1">
                            +$15 USD (២៤-៤៨ ម៉ោង)
                          </div>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Branch or Delivery Address */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                    <h2 className="text-sm font-black text-slate-900 dark:text-white">
                      {checkoutMode === "CART" && deliveryType === "DELIVERY"
                        ? "2. អាសយដ្ឋានដឹកជញ្ជូន *"
                        : "2. សាខា Showroom មកទទួល"}
                    </h2>

                    {checkoutMode === "CART" && deliveryType === "DELIVERY" ? (
                      <textarea
                        required
                        rows={2}
                        placeholder="ផ្ទះលេខ, ផ្លូវ, សង្កាត់, ខណ្ឌ, រាជធានី/ខេត្ត..."
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
                      />
                    ) : (
                      <>
                        <div className="relative">
                          <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <select
                            value={selectedBranchId}
                            onChange={(e) => {
                              setSelectedBranchId(e.target.value);
                              writeStorage("drivex_selected_branch_id", e.target.value);
                              window.dispatchEvent(
                                new CustomEvent("drivex-branch-change", { detail: e.target.value })
                              );
                            }}
                            className="w-full appearance-none pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-bold cursor-pointer focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
                          >
                            {MOCK_BRANCHES.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.name} ({b.city})
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <MapPin className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span className="truncate">
                            {selectedBranch.address} • {selectedBranch.phone}
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Customer Info */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-sm font-black text-slate-900 dark:text-white">
                        3. ព័ត៌មានទំនាក់ទំនង
                      </h2>
                      {isLoggedIn ? (
                        <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                          ✓ {customer?.full_name}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openAuthModal()}
                          className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                        >
                          ចូលគណនីរហ័ស →
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 mb-1">ឈ្មោះពេញ *</label>
                        <div className="relative">
                          <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            placeholder="ឧ. សុខ វិបុល"
                            value={customerName}
                            onChange={(e) => setCustomerName(e.target.value)}
                            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-500 mb-1">លេខទូរស័ព្ទ *</label>
                        <div className="relative">
                          <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            required
                            placeholder="012 888 999"
                            value={customerPhone}
                            onChange={(e) => setCustomerPhone(e.target.value)}
                            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
                          />
                        </div>
                      </div>

                      {checkoutMode === "VEHICLE" && (
                        <div>
                          <label className="block text-xs font-bold text-slate-500 mb-1">
                            ថ្ងៃមកទទួលរថយន្ត
                          </label>
                          <div className="relative">
                            <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="date"
                              value={pickupDate}
                              onChange={(e) => setPickupDate(e.target.value)}
                              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={() => setShowOptionalFields((v) => !v)}
                        className="text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        {showOptionalFields ? "− បិទព័ត៌មានបន្ថែម" : "+ បន្ថែមអ៊ីមែល និងចំណាំ (Optional)"}
                      </button>

                      {showOptionalFields && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2.5">
                          <input
                            type="email"
                            placeholder="អ៊ីមែល (Email)"
                            value={customerEmail}
                            onChange={(e) => setCustomerEmail(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
                          />
                          <input
                            type="text"
                            placeholder="ចំណាំបន្ថែម..."
                            value={specialNotes}
                            onChange={(e) => setSpecialNotes(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN: STICKY ORDER SUMMARY CARD (5 COLS) */}
              <div className="lg:col-span-5 lg:sticky lg:top-24">
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-5">
                  {checkoutMode === "VEHICLE" && activeVehicle ? (
                    <>
                      <div className="h-48 sm:h-52 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 flex items-center justify-center p-4 overflow-hidden">
                        <img
                          src={activeVehicleImage}
                          alt={activeVehicle.name}
                          className="max-h-full max-w-full object-contain drop-shadow-md transition-all duration-300"
                          onError={(e: any) => {
                            e.target.src = "/angles/suv_34.jpg";
                          }}
                        />
                      </div>

                      <div>
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                          {activeVehicle.brand} • {activeVehicle.year} • {activeVehicle.body_type || "SUV"}
                        </div>
                        <h1 className="text-xl font-black text-slate-900 dark:text-white mt-0.5">
                          {activeVehicle.name}
                        </h1>
                      </div>

                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-500">ពណ៌រថយន្ត ({availableColors.length})៖</span>
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            {selectedColor?.name}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {availableColors.map((c) => {
                            const active = c.id === selectedColor?.id;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => setSelectedColorId(c.id)}
                                className={`rounded-xl p-1.5 border flex flex-col items-center gap-1 transition-all cursor-pointer ${
                                  active
                                    ? "border-amber-400 bg-amber-50/70 dark:bg-amber-950/30 ring-2 ring-amber-400/25"
                                    : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 hover:border-slate-300"
                                }`}
                              >
                                <div className="w-full h-11 rounded-lg bg-white dark:bg-slate-900 flex items-center justify-center p-0.5 overflow-hidden">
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
                    </>
                  ) : (
                    <div className="pb-2 border-b border-slate-100 dark:border-slate-800">
                      <h3 className="text-lg font-black text-slate-900 dark:text-white">
                        សង្ខេបការបញ្ជាទិញ
                      </h3>
                      <p className="text-xs text-slate-500">{totalItemCount} មុខទំនិញក្នុងកន្ត្រក</p>
                    </div>
                  )}

                  {/* Pricing Summary */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-2 text-xs sm:text-sm">
                    {checkoutMode === "VEHICLE" && activeVehicle ? (
                      <>
                        <div className="flex justify-between text-slate-500">
                          <span>តម្លៃរថយន្ត (MSRP)</span>
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            ${activeVehicle.base_price.toLocaleString()} USD
                          </span>
                        </div>
                        {bookingType === "DEPOSIT" && (
                          <div className="flex justify-between text-slate-500">
                            <span>នៅសល់បង់ពេលទទួល</span>
                            <span className="font-mono font-semibold">
                              ${remainingAmount.toLocaleString()} USD
                            </span>
                          </div>
                        )}
                      </>
                    ) : (
                      <>
                        <div className="flex justify-between text-slate-500">
                          <span>តម្លៃទំនិញ</span>
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            ${cartSubtotal.toLocaleString()} USD
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-500">
                          <span>សេវាដឹកជញ្ជូន</span>
                          <span className="font-bold text-emerald-600">
                            {cartShippingFee === 0 ? "ឥតគិតថ្លៃ" : `$${cartShippingFee} USD`}
                          </span>
                        </div>
                      </>
                    )}

                    <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 flex items-baseline justify-between">
                      <span className="font-black text-slate-900 dark:text-white">ត្រូវបង់ថ្ងៃនេះ</span>
                      <span className="text-2xl font-black font-mono text-amber-500">
                        ${currentPayAmount.toLocaleString()}{" "}
                        <span className="text-xs text-slate-400">USD</span>
                      </span>
                    </div>
                  </div>

                  {submitError && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-600 dark:text-rose-400">
                      {submitError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3.5 px-5 rounded-xl bg-[#0071E3] hover:bg-[#0058B0] disabled:opacity-50 text-[#F9F9F9] font-black text-sm flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>កំពុងដំណើរការ...</span>
                      </>
                    ) : !isLoggedIn ? (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>ចូលគណនី &amp; ទូទាត់ (${currentPayAmount.toLocaleString()})</span>
                      </>
                    ) : (
                      <>
                        <span>បន្តទៅទូទាត់ KHQR (${currentPayAmount.toLocaleString()})</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>

                  <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    <span>ធានាប្រាក់កក់ ១០០% • ទូទាត់តាម NBC Bakong KHQR</span>
                  </div>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* ══════════════════════════════════════════════════
            STEP 2: REAL BAKONG KHQR PAYMENT SCREEN
        ══════════════════════════════════════════════════ */}
        {checkoutStep === "PAYMENT" && currentPayAmount > 0 && (
          <div className="max-w-md mx-auto bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-lg text-center space-y-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                {t("ស្កេនទូទាត់តាម Bakong KHQR", "Scan to Pay via Bakong KHQR")}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {t("លេខវិក្កយបត្រ៖", "Order No:")}{" "}
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {orderNumber}
                </span>
              </p>
            </div>

            <BakongKHQRCard
              orderId={placedOrder?.id}
              orderNo={orderNumber}
              amount={currentPayAmount}
              currency="USD"
              mobileNumber={customerPhone}
              description={
                checkoutMode === "CART"
                  ? `Cart Order (${cartSnapshot.length || cart.items.length} items)`
                  : `${activeVehicle?.name || "Vehicle"} (${selectedColor?.name || "Standard"})`
              }
              onPaid={handleCustomerPaid}
              onBack={() => setCheckoutStep("FORM")}
            />
          </div>
        )}

        {/* ══════════════════════════════════════════════════
            STEP 3: PAYMENT COMPLETED (Product Cleared & Link to /tracking)
        ══════════════════════════════════════════════════ */}
        {checkoutStep === "SUCCESS" && (
          <div className="max-w-lg mx-auto bg-white dark:bg-slate-900 rounded-2xl p-6 sm:p-10 border border-slate-200 dark:border-slate-800 shadow-lg text-center space-y-6 my-6">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-black text-slate-900 dark:text-white">
                ការទូទាត់ជោគជ័យ!
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                លេខវិក្កយបត្រ៖{" "}
                <strong className="font-mono text-amber-500">{orderNumber}</strong> •{" "}
                <strong className="font-mono text-emerald-600">
                  ${paidAmountSnapshot.toLocaleString()} USD
                </strong>
              </p>
              <p className="text-xs text-slate-400">
                ទំនិញត្រូវបានសម្អាតចេញពីកន្ត្រកបង់ប្រាក់រួចរាល់។ អ្នកអាចតាមដានស្ថានភាពនៅទំព័រ Tracking បានគ្រប់ពេល។
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                href={`/tracking?order=${encodeURIComponent(orderNumber)}`}
                className="flex-1 py-3 px-5 rounded-xl bg-[#0071E3] hover:bg-[#0058B0] text-[#F9F9F9] font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <PackageSearch className="w-4 h-4" />
                <span>តាមដានផលិតផល (Tracking)</span>
              </Link>
              <Link
                href="/shop"
                className="py-3 px-5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs sm:text-sm font-bold flex items-center justify-center"
              >
                ទិញផលិតផលផ្សេង
              </Link>
            </div>
          </div>
        )}
      </main>

      {/* Product Details Preview Modal for Cart Items */}
      <ProductDetailModal
        isOpen={Boolean(detailModalProduct)}
        onClose={() => setDetailModalProduct(null)}
        product={detailModalProduct}
        hideAddToCart={true}
        onBookNow={(prod) => {
          setCheckoutMode("VEHICLE");
          router.push(`/checkout?id=${prod.id}`);
        }}
      />
    </div>
  );
}

export default function UnifiedCheckout() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-amber-400" />
        </div>
      }
    >
      <UnifiedCheckoutContent />
    </Suspense>
  );
}
