"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  CheckCircle2,
  Clock,
  Truck,
  ShieldCheck,
  FileCheck,
  KeyRound,
  RotateCw,
  Copy,
  Check,
  Phone,
  MapPin,
  Sparkles,
  AlertCircle,
  ChevronRight,
  Car,
  Package,
  ExternalLink,
  Printer,
} from "lucide-react";
import { API_BASE } from "@/lib/api";
import { useLanguage } from "@/components/LanguageContext";
import { PaymentReceiptModal, PaymentReceiptData } from "@/components/PaymentReceiptModal";

export interface OrderTrackingTimelineProps {
  orderNo: string;
  initialOrder?: any;
  checkoutMode?: "VEHICLE" | "CART";
  vehicleName?: string;
  vehicleImage?: string;
  vehicleColor?: string;
  branchName?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  compact?: boolean;
}

interface MilestoneStage {
  id: number;
  key: string;
  titleKh: string;
  titleEn: string;
  descriptionKh: string;
  descriptionEn: string;
  actorKh: string;
  icon: React.ElementType;
  estimatedTime?: string;
}

const MILESTONE_STAGES: MilestoneStage[] = [
  {
    id: 1,
    key: "RECEIVED",
    titleKh: "បានកក់រួចរាល់",
    titleEn: "Order Placed",
    descriptionKh: "ទទួលបានការកក់ក្នុងប្រព័ន្ធ",
    descriptionEn: "Booking recorded",
    actorKh: "",
    icon: CheckCircle2,
  },
  {
    id: 2,
    key: "SALES_APPROVAL",
    titleKh: "បញ្ជាក់ការលក់",
    titleEn: "Sales Confirmed",
    descriptionKh: "ផ្ទៀងផ្ទាត់ការទូទាត់ & កិច្ចសន្យា",
    descriptionEn: "Payment verified",
    actorKh: "",
    icon: FileCheck,
  },
  {
    id: 3,
    key: "PDI_INSPECTION",
    titleKh: "ត្រួតពិនិត្យបច្ចេកទេស",
    titleEn: "Inspection",
    descriptionKh: "ពិនិត្យគុណភាព និងសម្អាតរថយន្ត",
    descriptionEn: "Quality & safety check",
    actorKh: "",
    icon: ShieldCheck,
  },
  {
    id: 4,
    key: "TRANSPORT",
    titleKh: "កំពុងដឹកជញ្ជូន",
    titleEn: "In Transit",
    descriptionKh: "ដឹកជញ្ជូនទៅកាន់ Showroom ឬគេហដ្ឋាន",
    descriptionEn: "Delivering to showroom",
    actorKh: "",
    icon: Truck,
  },
  {
    id: 5,
    key: "HANDOVER",
    titleKh: "រួចរាល់ប្រគល់រថយន្ត",
    titleEn: "Ready for Pickup",
    descriptionKh: "អញ្ជើញទទួលសោររថយន្តនៅសាខា",
    descriptionEn: "Ready for handover",
    actorKh: "",
    icon: KeyRound,
  }
];

export const OrderTrackingTimeline: React.FC<OrderTrackingTimelineProps> = ({
  orderNo,
  initialOrder,
  checkoutMode = "VEHICLE",
  vehicleName,
  vehicleImage,
  vehicleColor,
  branchName,
  customerName,
  customerPhone,
  deliveryAddress,
  compact = false
}) => {
  const { t } = useLanguage();
  const [order, setOrder] = useState<any>(initialOrder || null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [copied, setCopied] = useState(false);
  const [receiptData, setReceiptData] = useState<PaymentReceiptData | null>(null);
  const [activeTab, setActiveTab] = useState<"TIMELINE" | "DETAILS">("TIMELINE");

  // Fetch / Sync order from API
  const fetchOrder = useCallback(async (quiet = true) => {
    if (!orderNo) return;
    if (!quiet) setIsRefreshing(true);
    try {
      const res = await fetch(`${API_BASE}/orders/track?reference=${encodeURIComponent(orderNo)}`);
      if (res.ok) {
        const json = await res.json();
        if (json?.data) {
          setOrder(json.data);
          setLastUpdated(new Date());
        }
      }
    } catch (err) {
      // Quiet fail if network hiccups
    } finally {
      if (!quiet) setIsRefreshing(false);
    }
  }, [orderNo]);

  // Polling every 15 seconds for live status updates (reduced from 5s to cut Supabase round-trips)
  useEffect(() => {
    if (!orderNo) return;
    fetchOrder(true);
    const interval = setInterval(() => {
      fetchOrder(true);
    }, 15000);
    return () => clearInterval(interval);
  }, [orderNo, fetchOrder]);

  const handleCopyOrderNo = () => {
    if (!orderNo) return;
    navigator.clipboard?.writeText(orderNo);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Determine current active milestone index (1 to 5)
  // Mapping order.status:
  // PENDING -> Stage 1 Done, Stage 2 Active (waiting for dealer approval)
  // CONFIRMED -> Stage 2 Done, Stage 3 Active (PDI Inspection)
  // PROCESSING / PREPARING / READY_FOR_DELIVERY -> Stage 3 Done, Stage 4 Active (Transport)
  // READY_FOR_PICKUP -> Stage 4 Done, Stage 5 Active (Ready at Showroom)
  // COMPLETED -> Stage 5 Done (All 5 Done)
  // CANCELLED -> -1
  const rawStatus = (order?.status || initialOrder?.status || "CONFIRMED").toUpperCase();

  const getActiveStageIndex = (status: string): number => {
    switch (status) {
      case "PENDING":
        return 2; // Step 2 is in-progress (Awaiting sales approval)
      case "CONFIRMED":
        return 3; // Step 3 is in-progress (PDI Inspection)
      case "PROCESSING":
      case "PREPARING":
      case "READY_FOR_DELIVERY":
        return 4; // Step 4 is in-progress (Transport / Delivery)
      case "READY_FOR_PICKUP":
        return 5; // Step 5 is in-progress (Ready at Showroom for pickup)
      case "COMPLETED":
        return 6; // All 5 completed!
      case "CANCELLED":
        return -1;
      default:
        return 2;
    }
  };

  const currentStageIndex = getActiveStageIndex(rawStatus);

  // Status badge styling and label
  const getStatusDisplay = (status: string) => {
    switch (status) {
      case "PENDING":
        return {
          labelKh: t("រង់ចាំការយល់ព្រម", "Awaiting Approval"),
          badgeBg: "bg-blue-50 text-[#0071E3] border-blue-200",
          dotColor: "bg-[#0071E3]",
          headline: t(
            "ការកក់ត្រូវបានកត់ត្រា — រង់ចាំការផ្ទៀងផ្ទាត់ពីសាខា",
            "Order placed — awaiting showroom confirmation."
          )
        };
      case "CONFIRMED":
        return {
          labelKh: t("បានបញ្ជាក់", "Confirmed"),
          badgeBg: "bg-emerald-100 text-emerald-800 border-emerald-300",
          dotColor: "bg-emerald-500",
          headline: t(
            "បានបញ្ជាក់ការលក់ — កំពុងត្រួតពិនិត្យបច្ចេកទេស",
            "Order confirmed — vehicle inspection in progress."
          )
        };
      case "PROCESSING":
      case "PREPARING":
      case "READY_FOR_DELIVERY":
        return {
          labelKh: t("កំពុងដឹកជញ្ជូន", "In Transit"),
          badgeBg: "bg-blue-100 text-blue-800 border-blue-300",
          dotColor: "bg-blue-500",
          headline: t(
            "រថយន្តកំពុងដឹកជញ្ជូនទៅកាន់ Showroom",
            "Your vehicle is on its way to the showroom."
          )
        };
      case "READY_FOR_PICKUP":
        return {
          labelKh: t("រួចរាល់ទទួលរថយន្ត", "Ready for Pickup"),
          badgeBg: "bg-purple-100 text-purple-800 border-purple-300",
          dotColor: "bg-purple-500",
          headline: t(
            "រថយន្តបានមកដល់ Showroom — អញ្ជើញមកទទួលសោរ",
            "Vehicle arrived at the showroom — ready for pickup."
          )
        };
      case "COMPLETED":
        return {
          labelKh: t("បានប្រគល់ជោគជ័យ", "Completed"),
          badgeBg: "bg-emerald-100 text-emerald-800 border-emerald-400",
          dotColor: "bg-emerald-500",
          headline: t(
            "ការប្រគល់រថយន្តត្រូវបានបញ្ចប់ដោយជោគជ័យ!",
            "Vehicle handover completed successfully."
          )
        };
      case "CANCELLED":
        return {
          labelKh: t("បានបោះបង់", "Cancelled"),
          badgeBg: "bg-rose-100 text-rose-800 border-rose-300",
          dotColor: "bg-rose-500",
          headline: t(
            "ការកក់នេះត្រូវបានបោះបង់។",
            "This order has been cancelled."
          )
        };
      default:
        return {
          labelKh: t("កំពុងដំណើរការ", "Processing"),
          badgeBg: "bg-blue-50 text-[#0071E3] border-blue-200",
          dotColor: "bg-[#0071E3]",
          headline: t(
            "ការកក់កំពុងស្ថិតក្នុងដំណើរការ",
            "Your order is being processed."
          )
        };
    }
  };

  const statusDisplay = getStatusDisplay(rawStatus);

  const displayVehicleName =
    order?.items?.[0]?.item_name ||
    vehicleName ||
    (checkoutMode === "CART" ? "ទំនិញគ្រឿងបន្លាស់ & E-Bikes" : "យានយន្ត DriveX");

  const displayBranchName =
    order?.branch_name ||
    branchName ||
    "Phnom Penh Main Showroom (HQ)";

  const displayCustomerName = order?.customer_name || customerName || "អតិថិជនកិត្តិយស";
  const displayCustomerPhone = order?.customer_phone || customerPhone || "012 888 999";

  return (
    <div className="w-full bg-white rounded-3xl border border-[#E5E5EA] overflow-hidden mb-6 transition-all">
      
      {/* 1. Clean Minimal Header & Progress */}
      <div className="p-5 sm:p-6 bg-linear-to-br from-[#F0F7FF] via-white to-[#F5F5F7] border-b border-[#E5E5EA]">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h3 className="text-2xl sm:text-3xl font-black font-mono tracking-tight text-blue-gradient">
                {orderNo || "VH-PENDING"}
              </h3>
              <button
                type="button"
                onClick={handleCopyOrderNo}
                title={t("ចម្លងលេខកូដកក់", "Copy order number")}
                className="print:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#E5E5EA] hover:border-[#0071E3] text-[#515154] hover:text-[#0071E3] text-[11px] font-semibold transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? t("បានចម្លង", "Copied") : t("ចម្លង", "Copy")}</span>
              </button>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${statusDisplay.badgeBg}`}>
                <span className={`w-2 h-2 rounded-full ${statusDisplay.dotColor} animate-pulse`} />
                <span>{statusDisplay.labelKh}</span>
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#515154] font-medium">
              {statusDisplay.headline}
            </p>
          </div>

          {/* Clean Refresh & Official Receipt Actions */}
          <div className="print:hidden flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              {order && (order.payment_status === "PAID" || order.payment_status === "PARTIAL" || Number(order.paid_amount || 0) > 0) && (
                <button
                  type="button"
                  onClick={() =>
                    setReceiptData({
                      receiptNo: `REC-${orderNo}`,
                      orderNo: orderNo || order.order_no,
                      customerName: order.customer_name || "Customer",
                      customerPhone: order.customer_phone,
                      branchName: order.branch_name,
                      itemLabel:
                        vehicleName ||
                        order.vehicle_name ||
                        order.items?.[0]?.product_name ||
                        order.items?.[0]?.item_name ||
                        "Vehicle Payment",
                      amount: Number(order.paid_amount || order.total_amount || 0),
                      paymentMethod: order.payment_method,
                      paymentStatus: order.payment_status || "PAID",
                      paidAt: order.created_at,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{t("វិក្កយបត្របង់ប្រាក់", "Payment Receipt")}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => fetchOrder(false)}
                disabled={isRefreshing}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full btn-blue-gradient text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
            <RotateCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>{isRefreshing ? "Syncing..." : "Refresh"}</span>
          </button>
          </div>
          <div className="text-[11px] text-[#86868B] font-mono">
            {lastUpdated.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
          </div>
        </div>

        </div>

        {/* Clean Visual 5-Step Progress Bar */}
        <div className="mt-4 pt-3.5 border-t border-[#E5E5EA]/80 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-bold text-[#6E6E73]">
            <span>{t("ដំណើរការ", "Progress")}</span>
            <span className="text-blue-gradient font-mono">
              {currentStageIndex === -1 ? "0%" : `${Math.round((Math.min(5, Math.max(1, currentStageIndex - 1)) / 5) * 100)}% (${Math.min(5, Math.max(1, currentStageIndex - 1))}/5)`}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#E5E5EA] overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${currentStageIndex === -1 ? 0 : Math.round((Math.min(5, Math.max(1, currentStageIndex - 1)) / 5) * 100)}%`,
                background: "linear-gradient(90deg, #0071E3 0%, #2563EB 55%, #06B6D4 100%)",
              }}
            />
          </div>
        </div>
      </div>

      {/* 2. Real-time Activity Feed & In-Transit Live Simulation */}
      <div className="p-6 sm:p-8 space-y-6">
        
        {/* Dynamic Highlight Card for Current Active Milestone */}
        {currentStageIndex === 2 && (
          <div className="py-2 flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl btn-blue-gradient flex items-center justify-center shrink-0">
              <FileCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-[#0071E3] uppercase tracking-wide">
                {t("ជំហានបច្ចុប្បន្ន • ២", "Current Step • 2")}
              </div>
              <h4 className="text-sm sm:text-base font-bold text-[#1D1D1F] mt-0.5">
                {t("បញ្ជាក់ការលក់ & កិច្ចសន្យា", "Sales Confirmation & Agreement")}
              </h4>
              <p className="text-xs text-[#515154] mt-1 leading-relaxed">
                {t(
                  "កំពុងផ្ទៀងផ្ទាត់ការទូទាត់ និងរៀបចំឯកសារ។",
                  "Verifying your payment and preparing documents."
                )}
              </p>
            </div>
          </div>
        )}

        {currentStageIndex === 3 && (
          <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/80 flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-xs">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="text-xs font-black text-emerald-800 dark:text-emerald-300 uppercase tracking-wide">
                សកម្មភាពកំពុងដំណើរការ • ជំហានទី ៣
              </div>
              <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white mt-0.5">
                ការត្រួតពិនិត្យគុណភាពបច្ចេកទេស (Pre-Delivery Inspection - 150 Points)
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 text-[11px] font-bold">
                <div className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>ហ្វ្រាំង & សំបកកង់</span>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>ម៉ាស៊ីន & អាគុយ EV</span>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>ប្រព័ន្ធ ECU & Sensors</span>
                </div>
                <div className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Detailing សម្អាត ១០០%</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {currentStageIndex === 4 && (
          <div className="p-4 sm:p-5 rounded-2xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/80 space-y-3">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <Truck className="w-5 h-5 animate-bounce" />
              </div>
              <div className="flex-1">
                <div className="text-xs font-black text-blue-800 dark:text-blue-300 uppercase tracking-wide">
                  សកម្មភាពកំពុងដំណើរការ • ជំហានទី ៤ (In-Transit)
                </div>
                <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white mt-0.5">
                  រថយន្តកំពុងដឹកជញ្ជូនលើរថយន្តដឹកជញ្ជូនពិសេស (Enclosed Car Carrier)
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  រថយន្តកំពុងធ្វើដំណើរចេញពីឃ្លាំងកណ្តាល (Central Hub) ឆ្ពោះទៅកាន់ {displayBranchName}។
                </p>
              </div>
            </div>

            {/* Simulated Live Route Progress */}
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-800 border border-blue-200 dark:border-slate-700 text-xs">
              <div className="flex items-center justify-between text-slate-500 font-bold mb-2">
                <span className="flex items-center gap-1 text-slate-700 dark:text-slate-200">
                  <MapPin className="w-3.5 h-3.5 text-blue-500" />
                  <span>ឃ្លាំងកណ្តាល (Central Hub)</span>
                </span>
                <span className="text-[11px] font-mono text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/50 px-2 py-0.5 rounded-full">
                  GPS Live: កំពុងធ្វើដំណើរ
                </span>
                <span className="flex items-center gap-1 text-slate-700 dark:text-slate-200">
                  <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                  <span>{displayBranchName}</span>
                </span>
              </div>

              <div className="relative w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                <div className="absolute top-0 bottom-0 left-0 w-3/5 bg-linear-to-r from-blue-500 to-indigo-500 rounded-full" />
                <div className="absolute top-0 bottom-0 left-0 right-0 bg-white/20 animate-pulse" />
              </div>
            </div>
          </div>
        )}

        {currentStageIndex >= 5 && (
          <div className="p-4 sm:p-5 rounded-2xl bg-purple-50/80 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/80 flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black text-purple-800 dark:text-purple-300 uppercase tracking-wide">
                {t("រួចរាល់សម្រាប់ប្រគល់រថយន្ត", "Ready for Handover")}
              </div>
              <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-white mt-0.5">
                {t("រថយន្តបានមកដល់ Showroom រួចរាល់", "Vehicle Ready at Showroom")}
              </h4>
            </div>
          </div>
        )}

        {/* Minimal Activity Timeline */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold text-[#1D1D1F] flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-[#0071E3]" />
            <span>{t("ដំណើរការកុម្ម៉ង់", "Order Timeline")}</span>
          </div>

          <div className="relative pl-7 space-y-2.5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#E5E5EA]">
            {MILESTONE_STAGES.map((stg) => {
              const isPast = currentStageIndex > stg.id;
              const isCurrent = currentStageIndex === stg.id;

              return (
                <div key={stg.id} className="relative">
                  <div
                    className={`absolute -left-7 top-3 w-5 h-5 rounded-full flex items-center justify-center ${
                      isPast
                        ? "bg-emerald-500 text-white"
                        : isCurrent
                        ? "btn-blue-gradient ring-4 ring-[#0071E3]/20"
                        : "bg-[#E5E5EA] text-[#86868B]"
                    }`}
                  >
                    {isPast ? (
                      <Check className="w-3 h-3 stroke-[3]" />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    )}
                  </div>

                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className={`font-bold text-xs sm:text-sm ${isCurrent ? "text-[#0071E3]" : "text-[#1D1D1F]"}`}>
                        {t(stg.titleKh, stg.titleEn)}
                      </div>
                    </div>
                    {isPast && (
                      <span className="text-[11px] text-emerald-700 font-bold shrink-0">
                        {t("រួចរាល់", "Done")}
                      </span>
                    )}
                    {isCurrent && (
                      <span className="text-[11px] text-[#0071E3] font-bold shrink-0">
                        {t("កំពុងដំណើរការ", "In Progress")}
                      </span>
                    )}
                    {!isPast && !isCurrent && (
                      <span className="text-[11px] text-[#86868B] font-medium shrink-0">
                        {t("រង់ចាំ", "Pending")}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4. Minimal Support Strip */}
        <div className="pt-4 border-t border-[#E5E5EA] flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2 text-xs text-[#515154]">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{t("ធានាប្រាក់កក់ ១០០%", "100% Deposit Protected")}</span>
          </div>

          <a
            href="tel:+85523888999"
            className="text-[#1D1D1F] hover:text-[#0071E3] text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
          >
            <Phone className="w-3.5 h-3.5 text-[#0071E3]" />
            <span>+855 23 888 999</span>
          </a>
        </div>

      </div>

      <PaymentReceiptModal
        receipt={receiptData}
        onClose={() => setReceiptData(null)}
      />
    </div>
  );
};

export default OrderTrackingTimeline;

