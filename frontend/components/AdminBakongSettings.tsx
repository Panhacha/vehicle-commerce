"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  QrCode,
  ShieldCheck,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  Save,
  SearchCheck,
  KeyRound,
  Building2,
  Upload,
} from "lucide-react";
import { adminApi } from "./adminApi";
import { useLanguage } from "./LanguageContext";
import { BakongKHQRCard } from "./BakongKHQRCard";
import { decodeKHQRImage } from "@/lib/khqrParser";

interface BakongSettingsData {
  configured: boolean;
  token_configured: boolean;
  token_preview: string;
  token_expires_at?: string;
  api_base_url: string;
  account_id: string;
  account_information: string;
  currency: string;
  merchant_name: string;
  merchant_city: string;
  acquiring_bank: string;
}

interface AdminBakongSettingsProps {
  token: string;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export const AdminBakongSettings: React.FC<AdminBakongSettingsProps> = ({
  token,
  onSuccess,
  onError,
}) => {
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [showTestQR, setShowTestQR] = useState(false);

  const [summary, setSummary] = useState<BakongSettingsData | null>(null);
  const [accountId, setAccountId] = useState("");
  const [accountInfo, setAccountInfo] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [merchantName, setMerchantName] = useState("AUTOCAR DRIVEX");
  const [merchantCity, setMerchantCity] = useState("Phnom Penh");
  const [acquiringBank, setAcquiringBank] = useState("");
  const [apiTokenInput, setApiTokenInput] = useState("");
  const [readingQr, setReadingQr] = useState(false);

  const handleUploadKhqrImage = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      onError(t("សូមជ្រើសរើសឯកសាររូបភាព (JPG, PNG, WebP)!", "Please choose an image file (JPG, PNG, WebP)."));
      return;
    }

    setReadingQr(true);
    try {
      const parsed = await decodeKHQRImage(file);
      if (!parsed.accountId) {
        onError(
          t(
            "រកមិនឃើញ Bakong Account ID ក្នុងរូប QR នេះទេ!",
            "No Bakong Account ID found inside this QR code."
          )
        );
        return;
      }

      setAccountId(parsed.accountId);
      if (parsed.merchantName) setMerchantName(parsed.merchantName);
      if (parsed.merchantCity) setMerchantCity(parsed.merchantCity);
      if (parsed.currency) setCurrency(parsed.currency);
      if (parsed.acquiringBank) setAcquiringBank(parsed.acquiringBank);
      if (parsed.mobileNumber) setAccountInfo(parsed.mobileNumber);
      else if (parsed.accountInfo) setAccountInfo(parsed.accountInfo);

      setVerifyResult({
        ok: true,
        text: t(
          `អានបានជោគជ័យពីរូប QR៖ ${parsed.accountId}${parsed.merchantName ? ` • ${parsed.merchantName}` : ""}`,
          `Extracted from QR image: ${parsed.accountId}${parsed.merchantName ? ` • ${parsed.merchantName}` : ""}`
        ),
      });
      onSuccess(
        t(
          `ទាញយក Bakong ID "${parsed.accountId}" បានជោគជ័យ! សូមចុច Save Bakong Settings។`,
          `Extracted "${parsed.accountId}"! Click Save Bakong Settings to apply.`
        )
      );
    } catch (err: any) {
      onError(
        err?.message ||
          t(
            "មិនអាចអានរូប QR Code នេះបានទេ — សូម upload រូប screenshot ច្បាស់ជាងនេះ!",
            "Could not read QR code from this image. Try a clearer KHQR screenshot."
          )
      );
    } finally {
      setReadingQr(false);
    }
  };

  const loadSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi<{ data: BakongSettingsData }>("/admin/bakong/settings", token);
      if (res?.data) {
        setSummary(res.data);
        setAccountId(res.data.account_id || "");
        setAccountInfo(res.data.account_information || "");
        setCurrency(res.data.currency || "USD");
        setMerchantName(res.data.merchant_name || "AUTOCAR DRIVEX");
        setMerchantCity(res.data.merchant_city || "Phnom Penh");
        setAcquiringBank(res.data.acquiring_bank || "");
      }
    } catch (err: any) {
      onError(err?.message || "Failed to load Bakong settings.");
    } finally {
      setLoading(false);
    }
  }, [token, onError]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleVerifyAccount = async () => {
    if (!accountId.trim()) {
      onError(t("សូមបញ្ចូល Bakong Account ID ជាមុនសិន", "Please enter a Bakong Account ID first."));
      return;
    }
    setVerifying(true);
    setVerifyResult(null);
    try {
      const res = await adminApi<{ data: { responseCode: number; responseMessage: string } }>(
        "/admin/bakong/verify-account",
        token,
        {
          method: "POST",
          body: JSON.stringify({ account_id: accountId.trim() }),
        }
      );
      if (res?.data?.responseCode === 0) {
        setVerifyResult({
          ok: true,
          text: t(
            `គណនី ${accountId.trim()} ត្រឹមត្រូវ និងមានសុពលភាពលើប្រព័ន្ធ Bakong NBC!`,
            `Account ${accountId.trim()} is active and verified on Bakong NBC!`
          ),
        });
      } else {
        setVerifyResult({
          ok: false,
          text: res?.data?.responseMessage || t("រកមិនឃើញគណនី Bakong នេះទេ", "Bakong account not found."),
        });
      }
    } catch (err: any) {
      setVerifyResult({
        ok: false,
        text: err?.message || "Verification failed",
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId.trim()) {
      onError(t("សូមបញ្ចូល Bakong Account ID (ឧ. shop@aba)", "Bakong Account ID is required."));
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, string> = {
        account_id: accountId.trim(),
        account_information: accountInfo.trim(),
        currency: currency.trim() || "USD",
        merchant_name: merchantName.trim() || "AUTOCAR DRIVEX",
        merchant_city: merchantCity.trim() || "Phnom Penh",
        acquiring_bank: acquiringBank.trim(),
      };
      if (apiTokenInput.trim()) {
        payload.api_token = apiTokenInput.trim();
      }
      const res = await adminApi<{ data: BakongSettingsData }>("/admin/bakong/settings", token, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (res?.data) {
        setSummary(res.data);
        setApiTokenInput("");
      }
      onSuccess(t("បានរក្សាទុកការកំណត់ Bakong KHQR រួចរាល់!", "Bakong KHQR settings saved!"));
    } catch (err: any) {
      onError(err?.message || "Failed to save Bakong settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-12 flex justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-red-600" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Status Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <QrCode className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">
                {t("ការតភ្ជាប់ Bakong KHQR ពិតប្រាកដ (NBC Open API)", "Official Bakong KHQR Integration (NBC Open API)")}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500">
                {t(
                  "បង្កើត EMVCo KHQR ពិត និងផ្ទៀងផ្ទាត់ការផ្ទេរប្រាក់ដោយស្វ័យប្រវត្តិតាម Bakong Open API",
                  "Generate official EMVCo KHQR codes and verify incoming bank transfers automatically."
                )}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold border shrink-0 ${
              summary?.configured
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-amber-50 text-amber-800 border-amber-200"
            }`}
          >
            {summary?.configured ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>
              {summary?.configured
                ? t("រួចរាល់សម្រាប់ទទួលប្រាក់", "Live & Configured")
                : t("ត្រូវការ Bakong Account ID", "Account ID Needed")}
            </span>
          </span>
        </div>

        {/* Token Status Box */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-4 h-4 text-emerald-600 shrink-0" />
            <div>
              <div className="font-bold text-slate-900">
                {t("ស្ថានភាព Bakong Open API Token", "Bakong Open API Token Status")}
              </div>
              <div className="text-slate-500 font-mono mt-0.5">
                {summary?.token_configured ? (
                  <>
                    {summary.token_preview}
                    {summary.token_expires_at && ` • Exp: ${summary.token_expires_at}`}
                  </>
                ) : (
                  t("មិនទាន់មាន Token", "No token set")
                )}
              </div>
            </div>
          </div>

          <div className="text-[11px] font-mono text-slate-500">
            Endpoint: {summary?.api_base_url || "https://api-bakong.nbc.gov.kh"}
          </div>
        </div>

        {/* Quick Extract from KHQR Image Banner */}
        <div className="p-4 rounded-2xl bg-[#F8FAFC] border border-[#E4E4E7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-full bg-[#2563EB] text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
              <QrCode className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-[#111113]">
                {t(
                  "ចង់ប្តូរអ្នកទទួលប្រាក់រហ័ស? Upload រូប KHQR",
                  "Switch recipient fast? Upload a KHQR Screenshot"
                )}
              </div>
              <div className="text-[11px] text-[#52525B]">
                {t(
                  "Upload រូប QR របស់ ABA, ACLEDA, Canadia, Wing ឬ Bakong — ប្រព័ន្ធនឹងអានយក Bakong ID & ឈ្មោះដោយស្វ័យប្រវត្តិ!",
                  "Upload any ABA, ACLEDA, Canadia, Wing, or Bakong QR image to auto-fill Account ID, Name & City."
                )}
              </div>
            </div>
          </div>

          <label
            style={{ backgroundColor: "#09090B", color: "#FFFFFF" }}
            className={`shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full hover:opacity-90 text-xs font-semibold cursor-pointer transition-all whitespace-nowrap shadow-sm ${
              readingQr ? "opacity-60 pointer-events-none" : ""
            }`}
          >
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void handleUploadKhqrImage(e.target.files?.[0]);
                e.currentTarget.value = "";
              }}
            />
            {readingQr ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            <span>
              {readingQr
                ? t("កំពុងអាន QR...", "Reading QR...")
                : t("Upload KHQR Image", "Upload KHQR Image")}
            </span>
          </label>
        </div>

        {/* Settings Form */}
        <form onSubmit={handleSave} className="space-y-4 text-xs sm:text-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t("Bakong Account ID (គណនីទទួលប្រាក់) *", "Bakong Account ID *")}
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  placeholder="ឧ. sok_dara@aba ឬ myshop@aclb"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-slate-900 font-bold focus:outline-none focus:border-red-500 focus:bg-white"
                />
                <button
                  type="button"
                  onClick={handleVerifyAccount}
                  disabled={verifying || !accountId.trim()}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {verifying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <SearchCheck className="w-3.5 h-3.5 text-blue-600" />}
                  <span>{t("ពិនិត្យគណនី", "Verify")}</span>
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {t(
                  "ឧទាហរណ៍៖ yourname@aba, yourname@aclb, yourname@wing, yourname@bkrt",
                  "Examples: yourname@aba, yourname@aclb, yourname@wing, yourname@bkrt"
                )}
              </p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t("ឈ្មោះហាង / ម្ចាស់គណនី (Merchant Name) *", "Merchant Name *")}
              </label>
              <input
                type="text"
                required
                maxLength={25}
                value={merchantName}
                onChange={(e) => setMerchantName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 font-semibold focus:outline-none focus:border-red-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t("ទីក្រុង (Merchant City)", "Merchant City")}
              </label>
              <input
                type="text"
                maxLength={15}
                value={merchantCity}
                onChange={(e) => setMerchantCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 font-semibold focus:outline-none focus:border-red-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t("លេខគណនី / លេខទូរស័ព្ទ Bakong (Account Info)", "Bakong Account Info / Phone")}
              </label>
              <input
                type="text"
                maxLength={32}
                value={accountInfo}
                onChange={(e) => setAccountInfo(e.target.value)}
                placeholder="0973145375"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-slate-900 font-semibold focus:outline-none focus:border-red-500 focus:bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t("រូបិយប័ណ្ណ KHQR (Currency)", "KHQR Currency")}
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 font-bold focus:outline-none focus:border-red-500 focus:bg-white cursor-pointer"
              >
                <option value="USD">USD ($)</option>
                <option value="KHR">KHR (៛)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                {t("ធនាគារទទួល (Acquiring Bank - ស្រេចចិត្ត)", "Acquiring Bank (Optional)")}
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  maxLength={25}
                  value={acquiringBank}
                  onChange={(e) => setAcquiringBank(e.target.value)}
                  placeholder="ឧ. ABA Bank / ACLEDA Bank"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-900 font-semibold focus:outline-none focus:border-red-500 focus:bg-white"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">
                {t("ប្ដូរ Bakong API Token ថ្មី (ទុកទទេដើម្បីប្រើ Token បច្ចុប្បន្ន)", "Update Bakong API Token (leave blank to keep current)")}
              </label>
              <input
                type="password"
                value={apiTokenInput}
                onChange={(e) => setApiTokenInput(e.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIs..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs text-slate-900 focus:outline-none focus:border-red-500 focus:bg-white"
              />
            </div>
          </div>

          {verifyResult && (
            <div
              className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                verifyResult.ok
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-rose-50 text-rose-700 border-rose-200"
              }`}
            >
              {verifyResult.ok ? <ShieldCheck className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
              <span>{verifyResult.text}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={!summary?.configured}
              onClick={() => setShowTestQR((v) => !v)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-40"
            >
              <QrCode className="w-4 h-4 text-red-600" />
              <span>{showTestQR ? t("បិទ Test QR", "Hide Test QR") : t("សាកល្បងបង្កើត KHQR ($0.01)", "Test Live KHQR ($0.01)")}</span>
            </button>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black inline-flex items-center gap-2 shadow-xs cursor-pointer disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{t("រក្សាទុកការកំណត់ Bakong", "Save Bakong Settings")}</span>
            </button>
          </div>
        </form>
      </div>

      {showTestQR && summary?.configured && (
        <div className="max-w-md mx-auto">
          <BakongKHQRCard
            orderNo={`TEST-${Date.now().toString().slice(-6)}`}
            amount={0.01}
            currency="USD"
            description="Admin Live Bakong KHQR Verification Test"
            onPaid={(tx) => {
              onSuccess(
                t(
                  `តេស្តទូទាត់ $0.01 ជោគជ័យ! Ref: ${tx?.externalRef || tx?.hash || "Verified"}`,
                  `Live $0.01 test payment verified! Ref: ${tx?.externalRef || tx?.hash || "Verified"}`
                )
              );
              setShowTestQR(false);
            }}
          />
        </div>
      )}
    </div>
  );
};

