"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  Calculator,
  CheckCircle2,
  ArrowRight,
  Car,
  ShieldCheck,
  Clock,
  Percent,
  Building2,
  RotateCw,
  LogIn,
} from "lucide-react";
import { MOCK_BRANCHES, MOCK_PRODUCTS } from "@/components/mockData";
import { useLanguage } from "@/components/LanguageContext";
import { useCustomerAuth } from "@/components/CustomerAuthContext";
import { SiteFooter } from "@/components/SiteFooter";
import { API_BASE } from "@/lib/api";

interface SimpleProduct {
  id: string;
  name: string;
  brand: string;
  year?: number;
  base_price: number;
  images?: string[];
}

interface SimpleBranch {
  id: string;
  name: string;
}

interface MyLoanApp {
  id: string;
  order_no?: string;
  branch_name?: string;
  vehicle_price: number;
  down_payment: number;
  loan_amount: number;
  interest_rate_annual: number;
  term_months: number;
  monthly_installment: number;
  status: string;
  reviewer_notes?: string;
  created_at?: string;
}

export default function FinancingPage() {
  const { t } = useLanguage();
  const { customer, token, isLoggedIn, openAuthModal } = useCustomerAuth();

  const [products, setProducts] = useState<SimpleProduct[]>(MOCK_PRODUCTS as SimpleProduct[]);
  const [branches, setBranches] = useState<SimpleBranch[]>(MOCK_BRANCHES);
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [vehiclePrice, setVehiclePrice] = useState<number>(35000);
  const downPct = 0;
  const [termMonths, setTermMonths] = useState<number>(48);
  const [annualRate, setAnnualRate] = useState<number>(8.5);
  const [branchId, setBranchId] = useState<string>(MOCK_BRANCHES[0]?.id || "");
  const [fullName, setFullName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [myLoans, setMyLoans] = useState<MyLoanApp[]>([]);
  const [loadingLoans, setLoadingLoans] = useState(false);

  const loadMyLoans = useCallback(async () => {
    if (!token) {
      setMyLoans([]);
      return;
    }
    setLoadingLoans(true);
    try {
      const res = await fetch(`${API_BASE}/customer/installments`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (!res.ok) {
        setMyLoans([]);
        return;
      }
      const json = await res.json().catch(() => ({}));
      setMyLoans(Array.isArray(json?.data) ? json.data : []);
    } catch {
      setMyLoans([]);
    } finally {
      setLoadingLoans(false);
    }
  }, [token]);

  useEffect(() => {
    if (isLoggedIn && token) {
      loadMyLoans();
    } else {
      setMyLoans([]);
    }
  }, [isLoggedIn, token, loadMyLoans]);

  useEffect(() => {
    if (customer) {
      setFullName((prev) => prev || customer.full_name || "");
      setPhone((prev) => prev || customer.phone || "");
    }
  }, [customer]);

  useEffect(() => {
    fetch(`${API_BASE}/products`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (Array.isArray(json?.data) && json.data.length > 0) {
          setProducts(json.data);
          setSelectedProductId(json.data[0].id);
          setVehiclePrice(Number(json.data[0].base_price) || 35000);
        }
      })
      .catch(() => {});

    fetch(`${API_BASE}/branches`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (Array.isArray(json?.data) && json.data.length > 0) {
          setBranches(json.data);
          setBranchId(json.data[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const calc = useMemo(() => {
    const price = Math.max(0, Number(vehiclePrice) || 0);
    const downPayment = Math.round(price * (downPct / 100) * 100) / 100;
    const loanAmount = Math.max(0, price - downPayment);
    const r = (Number(annualRate) || 0) / 100 / 12;
    const n = Math.max(1, Number(termMonths) || 12);
    let monthly = 0;
    if (r > 0) {
      const factor = Math.pow(1 + r, n);
      monthly = (loanAmount * (r * factor)) / (factor - 1);
    } else {
      monthly = loanAmount / n;
    }
    const totalRepayment = monthly * n;
    const totalInterest = Math.max(0, totalRepayment - loanAmount);
    return {
      downPayment,
      loanAmount,
      monthly: Math.round(monthly * 100) / 100,
      totalInterest: Math.round(totalInterest * 100) / 100,
      totalRepayment: Math.round(totalRepayment * 100) / 100,
    };
  }, [vehiclePrice, downPct, termMonths, annualRate]);

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      setError(t("សូមបំពេញឈ្មោះ និងលេខទូរស័ព្ទរបស់អ្នក។", "Please enter your name and phone number."));
      return;
    }
    if (vehiclePrice <= 0) {
      setError(t("សូមបញ្ចូលតម្លៃរថយន្តត្រឹមត្រូវ។", "Please enter a valid vehicle price."));
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/installments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: fullName.trim(),
          customer_phone: phone.trim(),
          branch_id: branchId || branches[0]?.id || "",
          vehicle_product_id: selectedProductId || "",
          vehicle_price: Number(vehiclePrice),
          down_payment: calc.downPayment,
          down_payment_percentage: downPct,
          loan_amount: calc.loanAmount,
          interest_rate_annual: Number(annualRate),
          term_months: Number(termMonths),
          monthly_installment: calc.monthly,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error || "Failed to submit application");
      }
      setSubmittedRef(json?.data?.id || "SUBMITTED");
      if (isLoggedIn && token) {
        loadMyLoans();
      }
    } catch (err: any) {
      setError(err?.message || t("មិនអាចផ្ញើពាក្យស្នើសុំបានទេ សូមព្យាយាមម្តងទៀត។", "Unable to submit application. Please try again."));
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
              <Calculator className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#1D1D1F]">
              {t("គម្រោងបង់រំលស់", "Flexible Vehicle")}{" "}
              <span className="text-blue-gradient">{t("ងាយស្រួល & តម្លាភាព", "Financing")}</span>
            </h1>
            <p className="text-[14px] sm:text-[15px] text-[#6E6E73] max-w-md mx-auto leading-relaxed">
              {t(
                "គណនាប្រាក់បង់ប្រចាំខែភ្លាមៗ និងដាក់ពាក្យផ្ទាល់។",
                "Calculate monthly payments and apply online in minutes."
              )}
            </p>
          </div>
        </section>

        {/* Main Calculator + Application Grid */}
        <section className="w-full px-4 sm:px-8 pb-16">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Interactive Calculator Controls */}
            <div className="lg:col-span-7 rounded-3xl bg-[#F5F5F7] border border-[#E5E5EA] p-6 sm:p-7 space-y-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#1D1D1F]">
                  {t("គណនាប្រាក់បង់ប្រចាំខែ", "Loan Calculator")}
                </h2>
                <span className="text-xs font-semibold text-[#0071E3] bg-blue-50 border border-blue-200 px-3 py-1 rounded-full">
                  {annualRate}% / {t("ឆ្នាំ", "yr")}
                </span>
              </div>

              {/* Select Vehicle */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-[#1D1D1F] flex items-center gap-1.5">
                  <Car className="w-4 h-4 text-[#0071E3]" />
                  <span>{t("ជ្រើសរើសរថយន្ត", "Select Vehicle")}</span>
                </label>
                <select
                  value={selectedProductId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedProductId(id);
                    const found = products.find((p) => p.id === id);
                    if (found) setVehiclePrice(Number(found.base_price) || 35000);
                  }}
                  className="w-full px-4 py-3 rounded-xl bg-white border border-[#E5E5EA] text-sm font-medium text-[#1D1D1F] outline-none focus:border-[#0071E3]"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — ${Number(p.base_price || 0).toLocaleString()}
                    </option>
                  ))}
                  <option value="">{t("បញ្ចូលតម្លៃផ្ទាល់ខ្លួន...", "Custom vehicle price...")}</option>
                </select>
              </div>

              {/* Price + Interest Rate */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#1D1D1F]">
                    {t("តម្លៃរថយន្ត (USD)", "Vehicle Price (USD)")}
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={vehiclePrice}
                    onChange={(e) => setVehiclePrice(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E5EA] text-sm font-mono font-bold text-[#1D1D1F] outline-none focus:border-[#0071E3]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-[#1D1D1F] flex items-center gap-1">
                    <Percent className="w-3.5 h-3.5 text-[#0071E3]" />
                    <span>{t("អត្រាការប្រាក់ / ឆ្នាំ (%)", "Annual Rate (%)")}</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    step="0.1"
                    value={annualRate}
                    onChange={(e) => setAnnualRate(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-4 py-2.5 rounded-xl bg-white border border-[#E5E5EA] text-sm font-mono font-bold text-[#1D1D1F] outline-none focus:border-[#0071E3]"
                  />
                </div>
              </div>

              {/* Loan Term Pills */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#1D1D1F] flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#0071E3]" />
                  <span>{t("រយៈពេលបង់រំលស់ (ខែ)", "Loan Term (Months)")}</span>
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {[12, 24, 36, 48, 60, 72].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTermMonths(m)}
                      className={`py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                        termMonths === m
                          ? "btn-blue-gradient border-transparent"
                          : "bg-white border-[#E5E5EA] text-[#1D1D1F] hover:border-[#0071E3]"
                      }`}
                    >
                      {m} {t("ខែ", "mo")}
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Summary Strip */}
              <div className="grid grid-cols-3 gap-3 pt-2">
                <div className="rounded-2xl bg-white border border-[#E5E5EA] p-3.5 text-center">
                  <div className="text-[10.5px] font-semibold text-[#6E6E73]">{t("ប្រាក់កម្ចី", "Loan Amount")}</div>
                  <div className="text-sm sm:text-base font-mono font-bold text-[#1D1D1F] mt-0.5">
                    ${calc.loanAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </div>
                </div>
                <div className="rounded-2xl bg-white border border-[#E5E5EA] p-3.5 text-center">
                  <div className="text-[10.5px] font-semibold text-[#6E6E73]">{t("ការប្រាក់សរុប", "Total Interest")}</div>
                  <div className="text-sm sm:text-base font-mono font-bold text-[#1D1D1F] mt-0.5">
                    ${calc.totalInterest.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </div>
                </div>
                <div className="rounded-2xl bg-white border border-[#E5E5EA] p-3.5 text-center">
                  <div className="text-[10.5px] font-semibold text-[#6E6E73]">{t("សរុបត្រូវសង", "Total Repayment")}</div>
                  <div className="text-sm sm:text-base font-mono font-bold text-[#1D1D1F] mt-0.5">
                    ${calc.totalRepayment.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Monthly Payment Result & Real Application Form */}
            <div className="lg:col-span-5 rounded-3xl bg-white border border-[#E5E5EA] p-6 sm:p-7 space-y-5 lg:sticky lg:top-20">
              {selectedProduct?.images?.[0] && (
                <div className="h-32 rounded-2xl bg-[#F5F5F7] flex items-center justify-center p-3 overflow-hidden">
                  <img
                    src={selectedProduct.images[0]}
                    alt={selectedProduct.name}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              )}

              <div className="text-center pb-4 border-b border-[#E5E5EA]">
                <div className="text-xs font-semibold text-[#6E6E73]">
                  {t("ប្រាក់បង់ប្រចាំខែប៉ាន់ស្មាន", "Estimated Monthly Payment")}
                </div>
                <div className="text-4xl font-black font-mono text-blue-gradient mt-1">
                  ${calc.monthly.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-xs text-[#86868B] mt-0.5">
                  {termMonths} {t("ខែ", "months")} • {annualRate}% APR
                </div>
              </div>

              {submittedRef ? (
                <div className="py-6 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-[#1D1D1F]">
                    {t("បានទទួលពាក្យស្នើសុំរួចរាល់!", "Application Submitted!")}
                  </h3>
                  <p className="text-xs text-[#6E6E73] leading-relaxed">
                    {t(
                      "ក្រុមការងារហិរញ្ញវត្ថុរបស់យើងបានទទួលព័ត៌មាន និងនឹងទាក់ទងទៅអ្នកក្នុងពេលឆាប់ៗ។",
                      "Our financing team has received your application and will contact you shortly."
                    )}
                  </p>
                  <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSubmittedRef(null)}
                      className="px-4 py-2 rounded-full bg-[#F5F5F7] text-xs font-bold text-[#1D1D1F] cursor-pointer"
                    >
                      {t("គណនាថ្មី", "New Calculation")}
                    </button>
                    <Link
                      href="/shop"
                      className="px-4 py-2 rounded-full btn-blue-gradient text-xs font-bold inline-flex items-center gap-1"
                    >
                      <span>{t("មើលរថយន្ត", "Browse Vehicles")}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3.5">
                  <h3 className="text-sm font-bold text-[#1D1D1F]">
                    {t("ដាក់ពាក្យស្នើសុំបង់រំលស់", "Apply for Financing")}
                  </h3>

                  {error && (
                    <div className="px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                      {error}
                    </div>
                  )}

                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t("ឈ្មោះពេញ *", "Full Name *")}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#F5F5F7] border border-[#E5E5EA] text-sm text-[#1D1D1F] outline-none focus:border-[#0071E3] focus:bg-white"
                  />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t("លេខទូរស័ព្ទ / Telegram *", "Phone / Telegram *")}
                    className="w-full px-4 py-2.5 rounded-xl bg-[#F5F5F7] border border-[#E5E5EA] text-sm text-[#1D1D1F] outline-none focus:border-[#0071E3] focus:bg-white"
                  />
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-[#86868B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={branchId}
                      onChange={(e) => setBranchId(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F5F5F7] border border-[#E5E5EA] text-sm text-[#1D1D1F] outline-none focus:border-[#0071E3] focus:bg-white"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-full btn-blue-gradient text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <span>{submitting ? t("កំពុងផ្ញើ...", "Submitting...") : t("ផ្ញើពាក្យស្នើសុំបង់រំលស់", "Submit Application")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#6E6E73]">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{t("ទិន្នន័យត្រូវបានរក្សាសម្ងាត់ ១០០%", "No obligation • Reviewed by our showroom team")}</span>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* My Financing Applications Tracker */}
        <section className="w-full px-4 sm:px-8 pb-16">
          <div className="max-w-5xl mx-auto rounded-3xl bg-[#F5F5F7] border border-[#E5E5EA] p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#1D1D1F]">
                  {t("តាមដានសំណើបង់រំលស់របស់ខ្ញុំ", "My Financing Applications")}
                </h2>
                <p className="text-xs text-[#6E6E73] mt-0.5">
                  {t(
                    "ពិនិត្យស្ថានភាពការអនុម័ត និងព័ត៌មានបង់ប្រចាំខែផ្ទាល់",
                    "Track approval status and monthly payment details live."
                  )}
                </p>
              </div>
              {isLoggedIn && (
                <button
                  type="button"
                  onClick={loadMyLoans}
                  disabled={loadingLoans}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-[#E5E5EA] hover:border-[#0071E3] text-xs font-semibold text-[#1D1D1F] cursor-pointer transition-colors"
                >
                  <RotateCw className={`w-3.5 h-3.5 text-[#0071E3] ${loadingLoans ? "animate-spin" : ""}`} />
                  <span>{t("ផ្ទុកឡើងវិញ", "Refresh")}</span>
                </button>
              )}
            </div>

            {!isLoggedIn ? (
              <div className="rounded-2xl bg-white border border-[#E5E5EA] p-8 text-center space-y-3">
                <p className="text-sm text-[#6E6E73]">
                  {t(
                    "សូមចូលគណនីដើម្បីមើល និងតាមដានសំណើបង់រំលស់ផ្ទាល់ខ្លួនរបស់អ្នក។",
                    "Sign in to view and track your personal financing applications."
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => openAuthModal()}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full btn-blue-gradient text-xs font-bold cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t("ចូលគណនី", "Sign In")}</span>
                </button>
              </div>
            ) : loadingLoans && myLoans.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#E5E5EA] p-10 flex items-center justify-center">
                <div className="w-7 h-7 rounded-full border-2 border-[#0071E3] border-t-transparent animate-spin" />
              </div>
            ) : myLoans.length === 0 ? (
              <div className="rounded-2xl bg-white border border-[#E5E5EA] p-8 text-center text-sm text-[#6E6E73]">
                {t(
                  "មិនទាន់មានសំណើប្រាក់កម្ចីបង់រំលស់ទេ — អ្នកអាចដាក់ពាក្យនៅខាងលើបាន!",
                  "No financing applications yet. Submit one above to start tracking!"
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {myLoans.map((loan) => {
                  const st = String(loan.status || "SUBMITTED").toUpperCase();
                  const statusStyle =
                    st === "APPROVED"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : st === "REJECTED"
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : "bg-blue-50 text-[#0071E3] border-blue-200";
                  const statusText =
                    st === "APPROVED"
                      ? t("បានអនុម័ត", "Approved")
                      : st === "REJECTED"
                        ? t("បានបដិសេធ", "Rejected")
                        : t("កំពុងពិនិត្យ", "Under Review");
                  return (
                    <div
                      key={loan.id}
                      className="rounded-2xl bg-white border border-[#E5E5EA] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-[#1D1D1F]">
                            {loan.order_no || `#${loan.id.slice(0, 8)}`}
                          </span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusStyle}`}>
                            {statusText}
                          </span>
                        </div>
                        <div className="text-xs text-[#6E6E73] flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span>{loan.branch_name || "Showroom HQ"}</span>
                          {loan.created_at && (
                            <span>• {new Date(loan.created_at).toLocaleDateString()}</span>
                          )}
                        </div>
                        {loan.reviewer_notes && (
                          <div className="text-xs text-[#515154] pt-1">
                            {t("កំណត់ចំណាំ៖", "Note:")} {loan.reviewer_notes}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-4 text-right shrink-0">
                        <div>
                          <div className="text-[10px] font-semibold text-[#86868B] uppercase">
                            {t("ប្រាក់កម្ចី", "Loan")}
                          </div>
                          <div className="text-sm font-mono font-bold text-[#1D1D1F]">
                            ${Number(loan.loan_amount || 0).toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] font-semibold text-[#86868B] uppercase">
                            {t("រយៈពេល", "Term")}
                          </div>
                          <div className="text-sm font-mono font-bold text-[#1D1D1F]">
                            {loan.term_months} {t("ខែ", "mo")}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10px] font-semibold text-[#86868B] uppercase">
                            {t("ប្រចាំខែ", "Monthly")}
                          </div>
                          <div className="text-sm font-mono font-black text-blue-gradient">
                            ${Number(loan.monthly_installment || 0).toLocaleString()}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

