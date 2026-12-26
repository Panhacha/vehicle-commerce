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
import { InstallmentReceiptModal } from "@/components/InstallmentReceiptModal";
import { InstallmentPaymentSchedule } from "@/components/types";
import { useLanguage } from "@/components/LanguageContext";
import { useCustomerAuth } from "@/components/CustomerAuthContext";
import { API_BASE } from "@/lib/api";

function TrackingContent() {
  const { t } = useLanguage();
  const { isLoggedIn, isLoading: authLoading, token, openAuthModal } = useCustomerAuth();
  const searchParams = useSearchParams();
  const urlOrderNo = searchParams.get("order");

  const [orders, setOrders] = useState<any[]>([]);
  const [loans, setLoans] = useState<any[]>([]);
  const [loanSchedules, setLoanSchedules] = useState<InstallmentPaymentSchedule[]>([]);
  const [receiptLoanOrderNo, setReceiptLoanOrderNo] = useState<string | null>(null);
  const [sidebarTab, setSidebarTab] = useState<"orders" | "loans">("orders");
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
      const [ordersRes, loansRes, schedRes] = await Promise.all([
        fetch(`${API_BASE}/customer/orders`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        }),
        fetch(`${API_BASE}/customer/installments`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        }),
        fetch(`${API_BASE}/customer/installment-schedules`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        }),
      ]);
      const ordersJson = ordersRes.ok ? await ordersRes.json().catch(() => ({})) : {};
      const loansJson = loansRes.ok ? await loansRes.json().catch(() => ({})) : {};
      const schedJson = schedRes.ok ? await schedRes.json().catch(() => ({})) : {};
      const list = Array.isArray(ordersJson?.data) ? ordersJson.data : [];
      const loanList = Array.isArray(loansJson?.data) ? loansJson.data : [];
      const schedList = Array.isArray(schedJson?.data) ? schedJson.data : [];
      setOrders(list);
      setLoans(loanList);
      setLoanSchedules(schedList);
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
      setLoans([]);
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
    <div className="min-h-screen print:min-h-0 bg-[#FFFFFF] text-[#1D1D1F] pb-20 print:pb-0">
      {/* Top Toolbar */}
      <div className="print:hidden bg-white/95 backdrop-blur-md border-b border-[#E5E5EA] py-4">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#F5F5F7] hover:bg-[#E8E8ED] border border-[#E5E5EA] text-[13px] font-semibold text-[#1D1D1F] transition-colors"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.2]" />
              <span>{t("រថយន្តទាំងអស់", "Showroom")}</span>
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl btn-blue-gradient flex items-center justify-center shrink-0">
                <PackageSearch className="w-4.5 h-4.5 text-white" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold tracking-[-0.02em] text-[#1D1D1F] leading-tight">
                  {t("តាមដានការកុម្ម៉ង់", "Order Tracking")}
                </h1>
              </div>
            </div>
          </div>

          {/* Search Order No / Phone */}
          <form onSubmit={handleLookupOrder} className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="w-4 h-4 text-[#86868B] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("ស្វែងរកលេខកូដ VH-... ឬទូរស័ព្ទ", "Search order VH-... or phone")}
                className="w-full pl-10 pr-4 py-2.5 rounded-full border border-[#E5E5EA] bg-[#F5F5F7] text-[13px] text-[#1D1D1F] placeholder-[#86868B] outline-none focus:border-[#0071E3] focus:bg-white transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="px-5 py-2.5 rounded-full btn-blue-gradient font-semibold text-[13px] cursor-pointer shrink-0"
            >
              {searching ? "..." : t("ស្វែងរក", "Search")}
            </button>
          </form>
        </div>
        {searchError && (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 mt-2 text-xs font-semibold text-rose-600">
            {searchError}
          </div>
        )}
      </div>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-8 print:p-0 print:m-0 print:max-w-none">
        {authLoading || loadingOrders ? (
          <div className="max-w-lg mx-auto bg-[#F5F5F7] rounded-3xl p-12 border border-[#E5E5EA] text-center my-8">
            <div className="animate-spin rounded-full h-9 w-9 border-2 border-[#0071E3] border-t-transparent mx-auto" />
          </div>
        ) : orders.length === 0 ? (
          <div className="max-w-lg mx-auto bg-[#F5F5F7] rounded-3xl p-10 border border-[#E5E5EA] text-center space-y-4 my-8">
            <div className="w-16 h-16 rounded-2xl bg-white border border-[#E5E5EA] flex items-center justify-center mx-auto text-[#0071E3]">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-[#1D1D1F]">
              {!isLoggedIn
                ? t("សូមចូលគណនីដើម្បីមើលការកុម្ម៉ង់របស់អ្នក", "Sign In to View Your Orders")
                : t("មិនទាន់មានផលិតផលកំពុងតាមដានទេ", "No Orders Being Tracked Yet")}
            </h2>
            <p className="text-xs sm:text-sm text-[#6E6E73] leading-relaxed">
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
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full btn-blue-gradient font-semibold text-xs sm:text-sm cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t("ចូលគណនី", "Sign In")}</span>
                </button>
              )}
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white border border-[#E5E5EA] hover:bg-[#E8E8ED] text-[#1D1D1F] font-semibold text-xs sm:text-sm transition-colors"
              >
                <span>{t("ទៅមើលរថយន្ត (Shop)", "Browse Vehicles")}</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row items-start gap-6">
            {/* Left Sidebar: Order & Loan List */}
            <aside className="print:hidden w-full lg:w-80 xl:w-96 shrink-0 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto sidebar-scroll space-y-2.5">
              <div className="bg-[#F5F5F7] border border-[#E5E5EA] rounded-3xl p-3 space-y-2">
                {/* Clean Orders / Loans Tab Switcher */}
                <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-white border border-[#E5E5EA]">
                  <button
                    type="button"
                    onClick={() => setSidebarTab("orders")}
                    className={`py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      sidebarTab === "orders"
                        ? "btn-blue-gradient"
                        : "text-[#6E6E73] hover:text-[#1D1D1F]"
                    }`}
                  >
                    {t(`កុម្ម៉ង់ (${orders.length})`, `Orders (${orders.length})`)}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSidebarTab("loans")}
                    className={`py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      sidebarTab === "loans"
                        ? "btn-blue-gradient"
                        : "text-[#6E6E73] hover:text-[#1D1D1F]"
                    }`}
                  >
                    {t(`បង់រំលស់ (${loans.length})`, `Loans (${loans.length})`)}
                  </button>
                </div>

                {sidebarTab === "loans" ? (
                  loans.length === 0 ? (
                    <div className="p-5 rounded-2xl bg-white border border-[#E5E5EA] text-center space-y-2">
                      <p className="text-xs text-[#6E6E73]">
                        {t("មិនទាន់មានសំណើបង់រំលស់ទេ", "No financing applications yet")}
                      </p>
                      <Link
                        href="/financing"
                        className="inline-flex px-4 py-1.5 rounded-full btn-blue-gradient text-[11px] font-bold"
                      >
                        {t("ដាក់ពាក្យបង់រំលស់", "Apply Now")}
                      </Link>
                    </div>
                  ) : (
                    loans.map((ln) => {
                      const lst = String(ln.status || "SUBMITTED").toUpperCase();
                      const lClass =
                        lst === "APPROVED"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : lst === "REJECTED"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-blue-50 text-[#0071E3] border-blue-200";
                      const isActive = ln.order_no && activeOrder?.order_no === ln.order_no;
                      return (
                        <button
                          key={ln.id}
                          type="button"
                          onClick={() => {
                            if (ln.order_no && orders.some((o) => o.order_no === ln.order_no)) {
                              setSelectedOrderNo(ln.order_no);
                            }
                          }}
                          className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer space-y-1.5 ${
                            isActive
                              ? "bg-white border-[#0071E3] ring-2 ring-[#0071E3]/15"
                              : "bg-white/80 border-[#E5E5EA] hover:bg-white"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono font-bold text-[#0071E3] truncate">
                              {ln.order_no || `#${String(ln.id).slice(0, 8)}`}
                            </span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${lClass}`}>
                              {lst}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-[#6E6E73]">
                              {ln.term_months} {t("ខែ", "mo")} • ${Number(ln.loan_amount || 0).toLocaleString()}
                            </span>
                            <span className="font-mono font-black text-blue-gradient">
                              ${Number(ln.monthly_installment || 0).toLocaleString()}/{t("ខែ", "mo")}
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )
                ) : (
                orders.map((ord) => {
                  const isActive = activeOrder?.order_no === ord.order_no;
                  const st = String(ord.status || "CONFIRMED").toUpperCase();
                  const statusClass =
                    st === "COMPLETED" || st === "CONFIRMED"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : st === "CANCELLED"
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : "bg-blue-50 text-[#0071E3] border-blue-200";
                  return (
                    <button
                      key={ord.order_no}
                      type="button"
                      onClick={() => setSelectedOrderNo(ord.order_no)}
                      className={`w-full text-left p-3 rounded-2xl border transition-all cursor-pointer flex items-center gap-3 ${
                        isActive
                          ? "bg-white border-[#0071E3] ring-2 ring-[#0071E3]/15 shadow-xs"
                          : "bg-white/80 border-[#E5E5EA] hover:bg-white hover:border-[#D2D2D7]"
                      }`}
                    >
                      <div className="w-14 h-12 rounded-xl bg-[#F5F5F7] shrink-0 flex items-center justify-center p-1 overflow-hidden">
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
                          <span className={`text-[11px] font-mono font-bold truncate ${isActive ? "text-[#0071E3]" : "text-[#515154]"}`}>
                            {ord.order_no}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ${statusClass}`}>
                            {st}
                          </span>
                        </div>
                        <div className="text-[13px] font-bold text-[#1D1D1F] truncate mt-0.5">
                          {ord.vehicle_name || ord.items?.[0]?.product_name || ord.items?.[0]?.item_name || "Vehicle Order"}
                        </div>
                        <div className="text-[12px] font-mono font-bold text-blue-gradient inline-block">
                          ${Number(ord.paid_amount || ord.total_amount || 0).toLocaleString()} USD
                        </div>
                      </div>
                    </button>
                  );
                })
                )}
              </div>
            </aside>

            {/* Right Main: Selected Order Tracking Timeline & Receipt */}
            {activeOrder && (
              <div className="flex-1 min-w-0 w-full space-y-5">
                <div className="print:hidden space-y-5">
                  {/* Linked Financing / Loan Status Card (shown automatically for LN-... orders) */}
                  {(() => {
                    const matchedLoan = loans.find(
                      (ln) => ln.order_no && ln.order_no === activeOrder.order_no
                    );
                    if (!matchedLoan) return null;
                    const lst = String(matchedLoan.status || "SUBMITTED").toUpperCase();
                    const lBadge =
                      lst === "APPROVED"
                        ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                        : lst === "REJECTED"
                          ? "bg-rose-100 text-rose-700 border-rose-200"
                          : "bg-blue-100 text-[#0071E3] border-blue-200";
                    const lLabel =
                      lst === "APPROVED"
                        ? t("បានអនុម័ត (Approved)", "Approved")
                        : lst === "REJECTED"
                          ? t("បានបដិសេធ (Rejected)", "Rejected")
                          : t("កំពុងពិនិត្យ (Under Review)", "Under Review");
                    return (
                      <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5E5EA]">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span className="text-xs font-bold text-[#0071E3] uppercase tracking-wider">
                              {t("ស្ថានភាពប្រាក់កម្ចីបង់រំលស់", "Financing Application Status")}
                            </span>
                            <span
                              className={`text-xs font-bold ${
                                lst === "APPROVED"
                                  ? "text-emerald-700"
                                  : lst === "REJECTED"
                                    ? "text-rose-600"
                                    : "text-[#0071E3]"
                              }`}
                            >
                              {lLabel}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-4 shrink-0">
                          <div className="grid grid-cols-3 gap-4 text-right">
                            <div>
                              <div className="text-[10px] font-semibold text-[#6E6E73] uppercase">{t("ប្រាក់កម្ចី", "Loan")}</div>
                              <div className="text-sm font-mono font-bold text-[#1D1D1F]">
                                ${Number(matchedLoan.loan_amount || 0).toLocaleString()}
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] font-semibold text-[#6E6E73] uppercase">{t("រយៈពេល", "Term")}</div>
                              <div className="text-sm font-mono font-bold text-[#1D1D1F]">
                                {matchedLoan.term_months} {t("ខែ", "mo")}
                              </div>
                            </div>
                            <div>
                              <div className="text-[10px] font-semibold text-[#6E6E73] uppercase">{t("ប្រចាំខែ", "Monthly")}</div>
                              <div className="text-sm font-mono font-black text-blue-gradient">
                                ${Number(matchedLoan.monthly_installment || 0).toLocaleString()}
                              </div>
                            </div>
                          </div>
                          {loanSchedules.some((s) => s.order_no === activeOrder.order_no) && (
                            <button
                              type="button"
                              onClick={() => setReceiptLoanOrderNo(activeOrder.order_no)}
                              className="px-4 py-2.5 rounded-full bg-[#0071E3] hover:bg-[#0058B0] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer shrink-0"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>{t("មើល & ព្រីនបង្កាន់ដៃបង់រំលស់", "View & Print Payment Card")}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  {receiptLoanOrderNo && (() => {
                    const matchedSchedules = loanSchedules.filter((s) => s.order_no === receiptLoanOrderNo);
                    const matchedLoan = loans.find((ln) => ln.order_no === receiptLoanOrderNo);
                    if (matchedSchedules.length === 0) return null;
                    return (
                      <InstallmentReceiptModal
                        open={true}
                        onClose={() => setReceiptLoanOrderNo(null)}
                        customerName={matchedSchedules[0].customer_name || matchedLoan?.customer_name || ""}
                        customerPhone={matchedSchedules[0].customer_phone}
                        orderNo={receiptLoanOrderNo}
                        branchName={matchedSchedules[0].branch_name || matchedLoan?.branch_name || ""}
                        termMonths={matchedSchedules[0].term_months || matchedLoan?.term_months || matchedSchedules.length}
                        loanAmount={matchedSchedules[0].loan_amount || matchedLoan?.loan_amount}
                        schedules={matchedSchedules}
                      />
                    );
                  })()}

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

                  <div className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center gap-2 text-[#6E6E73]">
                        <Calendar className="w-4 h-4 text-[#0071E3]" />
                        <span>
                          {activeOrder.created_at
                            ? new Date(activeOrder.created_at).toLocaleDateString()
                            : "Today"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-semibold text-[#1D1D1F]">
                        <MapPin className="w-4 h-4 text-[#0071E3]" />
                        <span>{activeOrder.delivery_address || activeOrder.branch_name || "Phnom Penh Showroom"}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-5 py-2.5 rounded-full btn-blue-gradient text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>{t("បោះពុម្ពវិក្កយបត្រ", "Print Receipt")}</span>
                    </button>
                  </div>
                </div>

                {/* DEDICATED CLEAN A4 PRINTABLE OFFICIAL RECEIPT */}
                {(() => {
                  const totalAmt = Number(activeOrder.total_amount || activeOrder.paid_amount || 0);
                  const rawStatus = String(activeOrder.status || "").toUpperCase();
                  const paidRaw = Number(activeOrder.paid_amount || 0);
                  const paidAmt =
                    paidRaw > 0
                      ? paidRaw
                      : rawStatus === "CONFIRMED" || rawStatus === "COMPLETED"
                        ? totalAmt
                        : 0;
                  const balanceAmt = Math.max(0, totalAmt - paidAmt);
                  const paymentMethodLabel = String(activeOrder.payment_method || "Bakong KHQR").replaceAll("_", " ");
                  const items =
                    Array.isArray(activeOrder.items) && activeOrder.items.length > 0
                      ? activeOrder.items
                      : [
                          {
                            item_name: activeOrder.vehicle_name || "Vehicle Order",
                            quantity: 1,
                            unit_price: totalAmt,
                            subtotal: totalAmt,
                          },
                        ];
                  const orderDate = activeOrder.created_at
                    ? new Date(activeOrder.created_at).toLocaleString("en-GB", {
                        year: "numeric",
                        month: "short",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : new Date().toLocaleDateString("en-GB");

                  return (
                    <div className="hidden print:block print:break-inside-avoid w-full bg-white text-[#1D1D1F] px-6 py-4 space-y-4">
                      {/* Header */}
                      <div className="flex items-start justify-between border-b-2 border-[#1D1D1F] pb-3.5">
                        <div className="space-y-1.5">
                          <svg
                            viewBox="0 0 264 32"
                            width="200"
                            height="24"
                            fill="#1D1D1F"
                            className="block"
                            style={{ width: 200, height: 24 }}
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
                          <div className="text-sm text-[#515154]">
                            {activeOrder.branch_name || "Phnom Penh Main Showroom (HQ)"}
                          </div>
                          <div className="text-sm text-[#515154]">
                            Hotline: +855 23 888 999 • support@autocardrivex.com
                          </div>
                        </div>

                        <div className="text-right space-y-1">
                          <div className="text-2xl font-black tracking-tight text-[#1D1D1F]">
                            វិក្កយបត្រផ្លូវការ
                          </div>
                          <div className="text-xs font-bold uppercase tracking-widest text-[#6E6E73]">
                            Official Receipt
                          </div>
                          <div className="text-base font-mono font-bold text-[#1D1D1F] pt-1">
                            #{activeOrder.order_no}
                          </div>
                          <div className="text-sm text-[#515154]">{orderDate}</div>
                        </div>
                      </div>

                      {/* Customer & Order Meta */}
                      <div className="grid grid-cols-12 gap-4 text-sm">
                        <div className="col-span-5 rounded-xl border border-[#D2D2D7] p-3.5 space-y-1">
                          <div className="text-xs font-bold uppercase tracking-wider text-[#6E6E73]">
                            អតិថិជន / Customer
                          </div>
                          <div className="text-base font-bold text-[#1D1D1F]">
                            {activeOrder.customer_name || "-"}
                          </div>
                          <div className="text-[#515154]">
                            Phone: {activeOrder.customer_phone || "-"}
                          </div>
                          {activeOrder.delivery_address && (
                            <div className="text-[#515154]">
                              Address: {activeOrder.delivery_address}
                            </div>
                          )}
                        </div>

                        <div className="col-span-7 rounded-xl border border-[#D2D2D7] p-3.5 space-y-1">
                          <div className="text-xs font-bold uppercase tracking-wider text-[#6E6E73]">
                            ព័ត៌មានការទូទាត់ / Payment Info
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-[#6E6E73] shrink-0">Status</span>
                            <span className="font-bold text-[#1D1D1F] text-right">
                              {rawStatus || "PENDING"}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-[#6E6E73] shrink-0">Method</span>
                            <span className="font-bold text-[#1D1D1F] text-right">
                              {paymentMethodLabel}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-[#6E6E73] shrink-0">Showroom</span>
                            <span className="font-bold text-[#1D1D1F] text-right whitespace-nowrap text-xs">
                              {activeOrder.branch_name || "HQ"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Itemized Table */}
                      <div className="rounded-xl border border-[#D2D2D7] overflow-hidden">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="bg-[#F5F5F7] border-b border-[#D2D2D7] text-[#1D1D1F]">
                              <th className="text-left px-5 py-3.5 font-bold">#</th>
                              <th className="text-left px-5 py-3.5 font-bold">បរិយាយ / Description</th>
                              <th className="text-center px-5 py-3.5 font-bold">ចំនួន / Qty</th>
                              <th className="text-right px-5 py-3.5 font-bold">តម្លៃ / Price</th>
                              <th className="text-right px-5 py-3.5 font-bold">សរុប / Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {items.map((it: any, idx: number) => {
                              const qty = Number(it.quantity) || 1;
                              const unit = Number(it.unit_price || it.price || it.subtotal || totalAmt) / (it.unit_price || it.price ? 1 : qty);
                              const sub = Number(it.subtotal || unit * qty);
                              return (
                                <tr key={idx} className="border-b last:border-b-0 border-[#E5E5EA]">
                                  <td className="px-5 py-4 font-mono text-[#6E6E73]">{idx + 1}</td>
                                  <td className="px-5 py-4">
                                    <div className="font-bold text-[#1D1D1F]">
                                      {it.item_name || it.product_name || activeOrder.vehicle_name || "Vehicle Order"}
                                    </div>
                                    {activeOrder.vehicle_color && (
                                      <div className="text-xs text-[#6E6E73]">
                                        Color: {activeOrder.vehicle_color}
                                      </div>
                                    )}
                                  </td>
                                  <td className="px-5 py-4 text-center font-mono">{qty}</td>
                                  <td className="px-5 py-4 text-right font-mono">${unit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                  <td className="px-5 py-4 text-right font-mono font-bold">${sub.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* Totals */}
                      <div className="flex justify-end">
                        <div className="w-80 rounded-xl border border-[#D2D2D7] p-4 space-y-1.5 text-sm">
                          <div className="flex justify-between">
                            <span className="text-[#6E6E73]">សរុប / Total</span>
                            <span className="font-mono font-bold text-[#1D1D1F]">
                              ${totalAmt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#6E6E73]">បានបង់ / Paid</span>
                            <span className="font-mono font-bold text-[#1D1D1F]">
                              ${paidAmt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                            </span>
                          </div>
                          <div className="pt-2 border-t border-[#D2D2D7] flex justify-between text-base font-black">
                            <span>នៅខ្វះ / Balance Due</span>
                            <span className="font-mono">
                              ${balanceAmt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Terms & Signatures (Strictly 1 Page) */}
                      <div className="space-y-4 pt-2">
                        <div className="rounded-xl bg-[#F5F5F7] border border-[#E5E5EA] p-4 space-y-1 text-xs text-[#515154]">
                          <div className="font-bold text-[#1D1D1F] text-sm">
                            លក្ខខណ្ឌ & ការធានា / Terms & Warranty
                          </div>
                          <ul className="list-disc pl-5 space-y-0.5 leading-relaxed">
                            <li>ប្រាក់កក់ និងការទូទាត់ត្រូវបានធានាសុវត្ថិភាព ១០០% ដោយ AUTOCAR។</li>
                            <li>រថយន្តនីមួយៗទទួលបានការធានាបច្ចេកទេសផ្លូវការតាមកិច្ចសន្យាលក់។</li>
                            <li>សូមរក្សាវិក្កយបត្រនេះទុកសម្រាប់ការពិនិត្យ និងទទួលប្រគល់រថយន្តនៅសាខា។</li>
                          </ul>
                        </div>

                        {/* Signatures */}
                        <div className="grid grid-cols-2 gap-12 pt-2 text-center text-sm">
                          <div className="space-y-9">
                            <div className="font-bold text-[#1D1D1F]">ហត្ថលេខាអតិថិជន / Customer</div>
                            <div className="border-t border-[#86868B] pt-2 text-[#6E6E73]">
                              {activeOrder.customer_name || "______________________"}
                            </div>
                          </div>
                          <div className="space-y-9">
                            <div className="font-bold text-[#1D1D1F]">អ្នកចេញវិក្កយបត្រ / Authorized By</div>
                            <div className="border-t border-[#86868B] pt-2 text-[#6E6E73]">
                              AUTOCAR
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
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

