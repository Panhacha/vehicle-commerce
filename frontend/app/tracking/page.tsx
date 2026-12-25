"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Search,
  PackageSearch,
  Printer,
  ArrowLeft,
  ShoppingBag,
  Calendar,
  MapPin,
  LogIn,
} from "lucide-react";
import { OrderTrackingTimeline } from "@/components/OrderTrackingTimeline";
import { useLanguage } from "@/components/LanguageContext";
import { useCustomerAuth } from "@/components/CustomerAuthContext";
import { API_BASE } from "@/lib/api";

function TrackingContent() {
  const { t } = useLanguage();
  const { isLoggedIn, isLoading: authLoading, token, openAuthModal } = useCustomerAuth();
  const searchParams = useSearchParams();
  const urlOrderNo = searchParams.get("order");

  const [orders, setOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState<boolean>(false);
  const [selectedOrderNo, setSelectedOrderNo] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searching, setSearching] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string>("");

  // Strictly load only the logged-in customer's orders from the backend.
  // Never read shared localStorage("drivex_user_bookings") so accounts stay isolated.
  const loadMyOrders = useCallback(async () => {
    if (!token) {
      setOrders([]);
      setSelectedOrderNo("");
      return;
    }
    setLoadingOrders(true);
    try {
      const res = await fetch(`${API_BASE}/customer/orders`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!res.ok) {
        setOrders([]);
        setSelectedOrderNo("");
        return;
      }
      const json = await res.json().catch(() => ({}));
      const list = Array.isArray(json?.data) ? json.data : [];
      setOrders(list);
      if (urlOrderNo && list.some((o: any) => o.order_no === urlOrderNo)) {
        setSelectedOrderNo(urlOrderNo);
      } else if (list.length > 0) {
        setSelectedOrderNo((prev) =>
          prev && list.some((o: any) => o.order_no === prev) ? prev : list[0].order_no
        );
      } else {
        setSelectedOrderNo("");
      }
    } catch {
      setOrders([]);
      setSelectedOrderNo("");
    } finally {
      setLoadingOrders(false);
    }
  }, [token, urlOrderNo]);

  useEffect(() => {
    if (authLoading) return;
    if (isLoggedIn && token) {
      loadMyOrders();
    } else {
      setOrders([]);
      setSelectedOrderNo("");
    }
  }, [authLoading, isLoggedIn, token, loadMyOrders]);

  // If a specific ?order=VH-... link is opened directly, fetch that single order
  useEffect(() => {
    const ref = urlOrderNo?.trim();
    if (!ref || authLoading) return;
    if (orders.some((o) => o.order_no === ref)) {
      setSelectedOrderNo(ref);
      return;
    }
    // Avoid double-fetching when logged-in orders are still loading
    if (loadingOrders) return;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/orders/track?reference=${encodeURIComponent(ref)}`);
        if (!res.ok) return;
        const json = await res.json().catch(() => ({}));
        if (json?.data) {
          setOrders((prev) => [json.data, ...prev.filter((o) => o.order_no !== json.data.order_no)]);
          setSelectedOrderNo(json.data.order_no);
        }
      } catch {}
    })();
  }, [urlOrderNo, authLoading, loadingOrders, orders.length]);

  const handleLookupOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    setSearching(true);
    setSearchError("");

    // First check already-loaded user orders
    const localMatch = orders.find(
      (o) =>
        o.order_no?.toLowerCase() === q.toLowerCase() ||
        o.customer_phone?.replace(/\s+/g, "").includes(q.replace(/\s+/g, ""))
    );
    if (localMatch) {
      setSelectedOrderNo(localMatch.order_no);
      setSearching(false);
      return;
    }

    // Query backend by exact reference without leaking into shared localStorage
    try {
      const res = await fetch(`${API_BASE}/orders/track?reference=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error("Not found");
      const json = await res.json();
      if (json?.data) {
        const fetched = json.data;
        setOrders((prev) => [fetched, ...prev.filter((o) => o.order_no !== fetched.order_no)]);
        setSelectedOrderNo(fetched.order_no);
      } else {
        setSearchError("រកមិនឃើញលេខវិក្កយបត្រនេះទេ");
      }
    } catch {
      setSearchError("រកមិនឃើញលេខវិក្កយបត្រនេះក្នុងប្រព័ន្ធទេ");
    } finally {
      setSearching(false);
    }
  };

  const activeOrder = orders.find((o) => o.order_no === selectedOrderNo) || orders[0] || null;

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#090d16] text-slate-900 dark:text-slate-100 pb-20 transition-colors">
      {/* Top Toolbar */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 py-4">
        <div className="w-full px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-500 hover:text-amber-500 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Showroom</span>
            </Link>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <PackageSearch className="w-5 h-5 text-amber-500" />
              <span>{t("តាមដានផលិតផល និងការដឹកជញ្ជូន", "Product & Delivery Tracking")}</span>
            </h1>
          </div>

          {/* Search Order No / Phone */}
          <form onSubmit={handleLookupOrder} className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("ស្វែងរកលេខកូដ VH-... ឬទូរស័ព្ទ", "Search order VH-... or phone")}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium focus:ring-2 focus:ring-amber-400 focus:outline-hidden"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer transition-colors"
            >
              {searching ? "..." : "ស្វែងរក"}
            </button>
          </form>
        </div>
        {searchError && (
          <div className="w-full px-4 sm:px-6 lg:px-8 mt-2 text-xs font-bold text-rose-500">
            {searchError}
          </div>
        )}
      </div>

      <main className="w-full px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        {authLoading || loadingOrders ? (
          <div className="max-w-lg mx-auto bg-white dark:bg-slate-900 rounded-2xl p-12 border border-slate-200 dark:border-slate-800 text-center my-8">
            <div className="animate-spin rounded-full h-9 w-9 border-b-2 border-amber-400 mx-auto" />
          </div>
        ) : orders.length === 0 ? (
          <div className="max-w-lg mx-auto bg-white dark:bg-slate-900 rounded-2xl p-10 border border-slate-200 dark:border-slate-800 text-center space-y-4 my-8">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              {!isLoggedIn
                ? t("សូមចូលគណនីដើម្បីមើលការកុម្ម៉ង់របស់អ្នក", "Sign In to View Your Orders")
                : t("មិនទាន់មានផលិតផលកំពុងតាមដានទេ", "No Orders Being Tracked Yet")}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              {!isLoggedIn
                ? t(
                    "ដើម្បីរក្សាភាពឯកជននៃទិន្នន័យ សូមចូលគណនីដើម្បីមើលប្រវត្តិ និងស្ថានភាពកុម្ម៉ង់ផ្ទាល់ខ្លួនរបស់អ្នក ឬស្វែងរកតាមលេខវិក្កយបត្រ VH-... ខាងលើ។",
                    "For your privacy, please sign in to see your own order history and live status, or search by your VH-... order number above."
                  )
                : t(
                    "ក្រោយពេលអ្នកកក់ ឬបង់ប្រាក់ទំនិញរួចរាល់ ផលិតផលនឹងបង្ហាញនៅទីនេះដើម្បីតាមដានស្ថានភាព។",
                    "Once you place a booking or complete a purchase, your order will appear here for live tracking."
                  )}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              {!isLoggedIn && (
                <button
                  type="button"
                  onClick={() => openAuthModal()}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-black text-white font-black text-xs sm:text-sm cursor-pointer transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t("ចូលគណនី", "Sign In")}</span>
                </button>
              )}
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm"
              >
                <span>ទៅទិញទំនិញ (Shop)</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row items-start gap-6">
            {/* Left Sidebar: Order List */}
            <aside className="w-full lg:w-80 xl:w-96 shrink-0 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto sidebar-scroll space-y-2.5">
              <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-3 space-y-1.5 shadow-2xs">
                <div className="px-2 py-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  {t(`បញ្ជីការកុម្ម៉ង់របស់អ្នក (${orders.length})`, `Your Orders (${orders.length})`)}
                </div>

                {orders.map((ord) => {
                  const isActive = activeOrder?.order_no === ord.order_no;
                  return (
                    <button
                      key={ord.order_no}
                      type="button"
                      onClick={() => setSelectedOrderNo(ord.order_no)}
                      className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer flex items-center gap-3 ${
                        isActive
                          ? "bg-amber-50/80 dark:bg-slate-800 border-amber-400 shadow-2xs"
                          : "bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-slate-300"
                      }`}
                    >
                      <div className="w-12 h-12 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0 flex items-center justify-center p-1 overflow-hidden">
                        <img
                          src={ord.vehicle_image || ord.items?.[0]?.image_url || "/angles/suv_34.jpg"}
                          alt={ord.vehicle_name || ord.order_no}
                          className="w-full h-full object-contain"
                          onError={(e: any) => {
                            e.target.src = "/angles/suv_34.jpg";
                          }}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-mono font-bold text-amber-600 dark:text-amber-400 truncate">
                            {ord.order_no}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                            {ord.status || "CONFIRMED"}
                          </span>
                        </div>
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate mt-0.5">
                          {ord.vehicle_name || ord.items?.[0]?.product_name || "Vehicle Order"}
                        </div>
                        <div className="text-[11px] font-mono font-bold text-slate-500">
                          ${Number(ord.paid_amount || ord.total_amount || 0).toLocaleString()} USD
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </aside>

            {/* Right Main: Selected Order Tracking Timeline & Receipt */}
            {activeOrder && (
              <div className="flex-1 min-w-0 w-full space-y-5">
                <OrderTrackingTimeline
                  orderNo={activeOrder.order_no}
                  initialOrder={activeOrder}
                  checkoutMode={activeOrder.checkout_mode || "VEHICLE"}
                  vehicleName={activeOrder.vehicle_name || activeOrder.items?.[0]?.product_name}
                  vehicleImage={activeOrder.vehicle_image || activeOrder.items?.[0]?.image_url}
                  vehicleColor={activeOrder.vehicle_color}
                  branchName={activeOrder.branch_name}
                  customerName={activeOrder.customer_name}
                  customerPhone={activeOrder.customer_phone}
                  deliveryAddress={activeOrder.delivery_address}
                />

                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center gap-2 text-slate-500">
                      <Calendar className="w-3.5 h-3.5" />
                      <span>
                        {activeOrder.created_at
                          ? new Date(activeOrder.created_at).toLocaleDateString()
                          : "Today"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
                      <MapPin className="w-3.5 h-3.5 text-amber-500" />
                      <span>{activeOrder.delivery_address || activeOrder.branch_name || "Phnom Penh Showroom"}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" />
                    <span>{t("បោះពុម្ពបង្កាន់ដៃ", "Print Receipt")}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default function TrackingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-amber-400" />
        </div>
      }
    >
      <TrackingContent />
    </Suspense>
  );
}

