"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Repeat,
  CheckCircle2,
  ArrowRight,
  Car,
  ShieldCheck,
  Building2,
  Clock,
} from "lucide-react";
import { MOCK_BRANCHES, MOCK_PRODUCTS } from "@/components/mockData";
import { useLanguage } from "@/components/LanguageContext";
import { useCustomerAuth } from "@/components/CustomerAuthContext";
import { SiteFooter } from "@/components/SiteFooter";
import { API_BASE } from "@/lib/api";

interface SimpleProduct {
  id: string;
  name: string;
  base_price: number;
}

interface SimpleBranch {
  id: string;
  name: string;
}

export default function TradeInPage() {
  const { t } = useLanguage();
  const { customer } = useCustomerAuth();

  const [products, setProducts] = useState<SimpleProduct[]>(MOCK_PRODUCTS as SimpleProduct[]);
  const [branches, setBranches] = useState<SimpleBranch[]>(MOCK_BRANCHES);
  const [tradeInType, setTradeInType] = useState<"TRADE_IN" | "BUY_RESELL">("TRADE_IN");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [targetBranchId, setTargetBranchId] = useState(MOCK_BRANCHES[0]?.id || "");
  const [targetProductId, setTargetProductId] = useState("");
  const [currentBrand, setCurrentBrand] = useState("");
  const [currentModel, setCurrentModel] = useState("");
  const [currentYear, setCurrentYear] = useState<number>(2020);
  const [currentMileage, setCurrentMileage] = useState<number>(45000);
  const [expectedPrice, setExpectedPrice] = useState<number>(18000);
  const [conditionDesc, setConditionDesc] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (customer) {
      setCustomerName((prev) => prev || customer.full_name || "");
      setCustomerPhone((prev) => prev || customer.phone || "");
    }
  }, [customer]);

  useEffect(() => {
    fetch(`${API_BASE}/products`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (Array.isArray(json?.data) && json.data.length > 0) {
          setProducts(json.data);
        }
      })
      .catch(() => {});

    fetch(`${API_BASE}/branches`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (Array.isArray(json?.data) && json.data.length > 0) {
          setBranches(json.data);
          setTargetBranchId(json.data[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim() || !currentBrand.trim() || !currentModel.trim()) {
      setError(
        t(
          "សូមបំពេញឈ្មោះ លេខទូរស័ព្ទ ម៉ាក និងម៉ូដែលរថយន្តរបស់អ្នក។",
          "Please fill in your name, phone, current vehicle brand, and model."
        )
      );
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/trade-in`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_id: customer?.id || "",
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          target_vehicle_product_id: targetProductId ? targetProductId : null,
          target_branch_id: targetBranchId || branches[0]?.id || "",
          trade_in_type: tradeInType,
          current_brand: currentBrand.trim(),
          current_model: currentModel.trim(),
          current_year: Number(currentYear) || 2020,
          current_mileage: Number(currentMileage) || 0,
          customer_expected_price: Number(expectedPrice) || 0,
          condition_description: conditionDesc.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error || "Failed to submit trade-in request");
      }
      setSubmitted(true);
    } catch (err: any) {
      setError(err?.message || t("មិនអាចផ្ញើសំណើបានទេ សូមព្យាយាមម្តងទៀត។", "Unable to submit request. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#1D1D1F] flex flex-col">
      <main className="flex-1">
        {/* Hero */}
        <section className="w-full px-4 sm:px-8 pt-12 sm:pt-16 pb-8 text-center">
          <div className="max-w-3xl mx-auto space-y-3">
            <div className="w-12 h-12 rounded-2xl btn-blue-gradient flex items-center justify-center mx-auto">
              <Repeat className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#1D1D1F]">
              {t("វាយតម្លៃ", "Trade-In &")}{" "}
              <span className="text-blue-gradient">{t("ដោះដូររថយន្ត", "Appraisal")}</span>
            </h1>
            <p className="text-[14px] sm:text-[15.5px] text-[#6E6E73] max-w-xl mx-auto leading-relaxed">
              {t(
                "ផ្ញើព័ត៌មានរថយន្តចាស់របស់អ្នកមកក្រុមអ្នកវាយតម្លៃផ្លូវការ — ដោះដូរយករថយន្តថ្មី ឬលក់បន្តដោយតម្លាភាព។",
                "Submit your current vehicle details directly to our appraisal team for a fast, fair trade-in or buyout offer."
              )}
            </p>
          </div>
        </section>

        {/* Main Form + Guide */}
        <section className="w-full px-4 sm:px-8 pb-16">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Real Trade-In Form */}
            <div className="lg:col-span-8 rounded-3xl bg-[#F5F5F7] border border-[#E5E5EA] p-6 sm:p-8">
              {submitted ? (
                <div className="py-10 text-center space-y-4">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <h2 className="text-2xl font-bold text-[#1D1D1F]">
                    {t("បានទទួលសំណើវាយតម្លៃរួចរាល់!", "Appraisal Request Received!")}
                  </h2>
                  <p className="text-sm text-[#6E6E73] max-w-md mx-auto leading-relaxed">
                    {t(
                      `សូមអរគុណ ${customerName}។ ក្រុមការងាររបស់យើងនឹងពិនិត្យ ${currentBrand} ${currentModel} (${currentYear}) ហើយទាក់ទងទៅ ${customerPhone} ក្នុងពេលឆាប់ៗ។`,
                      `Thank you, ${customerName}. Our team will review your ${currentBrand} ${currentModel} (${currentYear}) and call ${customerPhone} shortly.`
                    )}
                  </p>
                  <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setCurrentBrand("");
                        setCurrentModel("");
                        setConditionDesc("");
                      }}
                      className="px-5 py-2.5 rounded-full bg-white border border-[#E5E5EA] text-xs font-bold text-[#1D1D1F] cursor-pointer"
                    >
                      {t("ផ្ញើសំណើថ្មី", "Submit Another")}
                    </button>
                    <Link
                      href="/shop"
                      className="px-5 py-2.5 rounded-full btn-blue-gradient text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <span>{t("មើលរថយន្តថ្មី", "Browse Vehicles")}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Type Toggle */}
                  <div className="grid grid-cols-2 gap-2.5 p-1 rounded-2xl bg-white border border-[#E5E5EA]">
                    <button
                      type="button"
                      onClick={() => setTradeInType("TRADE_IN")}
                      className={`py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        tradeInType === "TRADE_IN"
                          ? "btn-blue-gradient"
                          : "text-[#6E6E73] hover:text-[#1D1D1F]"
                      }`}
                    >
                      {t("ដោះដូរយករថយន្តថ្មី", "Trade-In for New Car")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTradeInType("BUY_RESELL")}
                      className={`py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        tradeInType === "BUY_RESELL"
                          ? "btn-blue-gradient"
                          : "text-[#6E6E73] hover:text-[#1D1D1F]"
                      }`}
                    >
                      {t("លក់រថយន្តចាស់ឲ្យ Showroom", "Sell Your Car")}
                    </button>
                  </div>

                  {error && (
                    <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                      {error}
                    </div>
                  )}

                  {/* Customer Info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[#1D1D1F]">{t("ឈ្មោះពេញ *", "Full Name *")}</label>
                      <input
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder={t("ឧ. សុខ វិបុល", "e.g. Sok Vibol")}
                        className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E5EA] text-sm outline-none focus:border-[#0071E3]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[#1D1D1F]">{t("លេខទូរស័ព្ទ *", "Phone Number *")}</label>
                      <input
                        type="tel"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="012 345 678"
                        className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E5EA] text-sm outline-none focus:border-[#0071E3]"
                      />
                    </div>
                  </div>

                  {/* Current Vehicle Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[#1D1D1F]">{t("ម៉ាករថយន្តបច្ចុប្បន្ន *", "Current Brand *")}</label>
                      <input
                        type="text"
                        value={currentBrand}
                        onChange={(e) => setCurrentBrand(e.target.value)}
                        placeholder="Toyota / Lexus / Honda..."
                        className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E5EA] text-sm outline-none focus:border-[#0071E3]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[#1D1D1F]">{t("ម៉ូដែលរថយន្ត *", "Current Model *")}</label>
                      <input
                        type="text"
                        value={currentModel}
                        onChange={(e) => setCurrentModel(e.target.value)}
                        placeholder="Camry / RX350 / CR-V..."
                        className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E5EA] text-sm outline-none focus:border-[#0071E3]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[#1D1D1F]">{t("ឆ្នាំផលិត", "Year")}</label>
                      <input
                        type="number"
                        min={1995}
                        max={2027}
                        value={currentYear}
                        onChange={(e) => setCurrentYear(Number(e.target.value) || 2020)}
                        className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E5EA] text-sm font-mono outline-none focus:border-[#0071E3]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[#1D1D1F]">{t("គីឡូម៉ែត្រ (km)", "Mileage (km)")}</label>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={currentMileage}
                        onChange={(e) => setCurrentMileage(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E5EA] text-sm font-mono outline-none focus:border-[#0071E3]"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[#1D1D1F]">{t("តម្លៃរំពឹងទុក ($)", "Expected Price ($)")}</label>
                      <input
                        type="number"
                        min={0}
                        step={500}
                        value={expectedPrice}
                        onChange={(e) => setExpectedPrice(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E5EA] text-sm font-mono font-bold outline-none focus:border-[#0071E3]"
                      />
                    </div>
                  </div>

                  {/* Showroom & Optional Target Car */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-[#1D1D1F] flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#0071E3]" />
                        <span>{t("សាខាណាត់ពិនិត្យ", "Inspection Branch")}</span>
                      </label>
                      <select
                        value={targetBranchId}
                        onChange={(e) => setTargetBranchId(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E5EA] text-sm outline-none focus:border-[#0071E3]"
                      >
                        {branches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    {tradeInType === "TRADE_IN" && (
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-[#1D1D1F] flex items-center gap-1.5">
                          <Car className="w-3.5 h-3.5 text-[#0071E3]" />
                          <span>{t("រថយន្តថ្មីដែលចង់ដូរយក", "Target New Vehicle")}</span>
                        </label>
                        <select
                          value={targetProductId}
                          onChange={(e) => setTargetProductId(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E5EA] text-sm outline-none focus:border-[#0071E3]"
                        >
                          <option value="">{t("ជ្រើសពេលក្រោយ...", "Choose later...")}</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} — ${Number(p.base_price || 0).toLocaleString()}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-[#1D1D1F]">
                      {t("ស្ថានភាពរថយន្ត / កំណត់ចំណាំ", "Condition & Notes")}
                    </label>
                    <textarea
                      rows={3}
                      value={conditionDesc}
                      onChange={(e) => setConditionDesc(e.target.value)}
                      placeholder={t(
                        "ឧ. រថយន្តស្អាត មិនធ្លាប់បុក ទឹកថ្នាំហ្ស៊ីន ឯកសារគ្រប់...",
                        "e.g. Clean history, original paint, full documents..."
                      )}
                      className="w-full px-4 py-3 rounded-xl bg-white border border-[#E5E5EA] text-sm outline-none focus:border-[#0071E3] resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto px-8 py-3 rounded-full btn-blue-gradient text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <span>{submitting ? t("កំពុងផ្ញើ...", "Submitting...") : t("ផ្ញើសំណើវាយតម្លៃ", "Request Appraisal")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>

            {/* Right: Simple 3-Step Guide */}
            <div className="lg:col-span-4 space-y-4">
              {[
                {
                  step: "01",
                  icon: Car,
                  title: t("ផ្ញើព័ត៌មានរថយន្ត", "Submit Car Details"),
                  desc: t("បំពេញម៉ាក ម៉ូដែល ឆ្នាំ និងតម្លៃរំពឹងទុករបស់អ្នក។", "Share brand, model, year, and expected price."),
                },
                {
                  step: "02",
                  icon: Clock,
                  title: t("វាយតម្លៃក្នុង ២០ នាទី", "Fast Appraisal"),
                  desc: t("អ្នកជំនាញពិនិត្យ និងផ្តល់តម្លៃសមរម្យនៅ Admin ផ្ទាល់។", "Our specialists review and respond quickly."),
                },
                {
                  step: "03",
                  icon: ShieldCheck,
                  title: t("ដោះដូរ ឬទទួលប្រាក់", "Trade In or Get Paid"),
                  desc: t("ប្តូរយករថយន្តថ្មីភ្លាមៗ ឬទទួលការទូទាត់ដោយសុវត្ថិភាព។", "Apply value to a new car or receive secure payment."),
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className="rounded-2xl bg-white border border-[#E5E5EA] p-5 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl btn-blue-gradient flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <div className="text-[10.5px] font-bold text-[#0071E3]">STEP {item.step}</div>
                      <h3 className="text-sm font-bold text-[#1D1D1F]">{item.title}</h3>
                      <p className="text-xs text-[#6E6E73] mt-0.5 leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

