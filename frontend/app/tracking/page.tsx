"use client";

import React, { useState, useEffect, Suspense } from "react";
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
} from "lucide-react";
import { OrderTrackingTimeline } from "@/components/OrderTrackingTimeline";
import { readStorage } from "@/components/persistedState";
import { useLanguage } from "@/components/LanguageContext";

const API_BASE =
  process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, "") ??
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:8080/api/v1";

function TrackingContent() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const urlOrderNo = searchParams.get("order");

  const [orders, setOrders] = useState<any[]>([]);
  const [selectedOrderNo, setSelectedOrderNo] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [searching, setSearching] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string>("");

  // Restore user's paid bookings/orders from localStorage & sync latest status from backend
  useEffect(() => {
    const stored = readStorage<any[]>("drivex_user_bookings", []);
    setOrders(stored);

    if (urlOrderNo) {
      setSelectedOrderNo(urlOrderNo);
    } else if (stored.length > 0) {
      const savedSelected = readStorage<string>("drivex_tracking_selected_order", "");
      const found = stored.find((o) => o.order_no === savedSelected);
      setSelectedOrderNo(found ? found.order_no : stored[0].order_no);
    }
  }, [urlOrderNo]);

  // Remember selected order across refreshes on /tracking
  useEffect(() => {
    if (selectedOrderNo && typeof window !== "undefined") {
      try {
        localStorage.setItem("drivex_tracking_selected_order", JSON.stringify(selectedOrderNo));
      } catch {}
    }
  }, [selectedOrderNo]);

  const handleLookupOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    setSearching(true);
    setSearchError("");

    // First check local orders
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

    // Fallback: query backend by order number
    try {
      const res = await fetch(`${API_BASE}/orders/track/${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error("Not found");
      const json = await res.json();
      if (json?.data) {
        const fetched = json.data;
        setOrders((prev) => {
          const next = [fetched, ...prev.filter((o) => o.order_no !== fetched.order_no)];
          try {
            localStorage.setItem("drivex_user_bookings", JSON.stringify(next.slice(0, 20)));
          } catch {}
          return next;
        });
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
        {orders.length === 0 ? (
          <div className="max-w-lg mx-auto bg-white dark:bg-slate-900 rounded-2xl p-10 border border-slate-200 dark:border-slate-800 text-center space-y-4 my-8">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-black text-slate-900 dark:text-white">
              {t("មិនទាន់មានផលិតផលកំពុងតាមដានទេ", "No Orders Being Tracked Yet")}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              {t(
                "ក្រោយពេលអ្នកកក់ ឬបង់ប្រាក់ទំនិញរួចរាល់ ផលិតផលនឹងបង្ហាញនៅទីនេះដើម្បីតាមដានស្ថានភាព។",
                "Once you place a booking or complete a purchase, your order will appear here for live tracking."
              )}
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm"
            >
              <span>ទៅទិញទំនិញ (Shop)</span>
            </Link>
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

