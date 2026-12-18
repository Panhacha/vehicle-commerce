"use client";

import React, { useState, useEffect, useCallback } from "react";
import QRCode from "qrcode";
import {
  Check,
  Loader2,
  RefreshCw,
  AlertTriangle,
  Clock,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import { useLanguage } from "./LanguageContext";

const API_BASE =
  process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, "") ??
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ??
  "http://localhost:8080/api/v1";

export interface BakongVerifiedTransaction {
  hash?: string;
  fromAccountId?: string;
  toAccountId?: string;
  currency?: string;
  amount?: number;
  externalRef?: string;
}

interface BakongKHQRCardProps {
  orderId?: string;
  orderNo: string;
  amount: number;
  currency?: "USD" | "KHR";
  description: string;
  mobileNumber?: string;
  onPaid: (tx: BakongVerifiedTransaction) => void | Promise<void>;
  onBack?: () => void;
}

export const BakongKHQRCard: React.FC<BakongKHQRCardProps> = ({
  orderId,
  orderNo,
  amount,
  currency = "USD",
  description,
  mobileNumber,
  onPaid,
  onBack,
}) => {
  const { t } = useLanguage();
  const [loadingQR, setLoadingQR] = useState(true);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [md5Hash, setMd5Hash] = useState("");
  const [merchantName, setMerchantName] = useState("AUTOCAR DRIVEX");
  const [accountId, setAccountId] = useState("");
  const [expiresAt, setExpiresAt] = useState<number>(0);
  const [secondsLeft, setSecondsLeft] = useState<number>(300);

  const [notConfiguredMsg, setNotConfiguredMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [checking, setChecking] = useState(false);
  const [pollStatus, setPollStatus] = useState("");
  const [paidDone, setPaidDone] = useState(false);

  const generateKHQR = useCallback(async () => {
    if (!amount || amount <= 0) return;
    setLoadingQR(true);
    setErrorMsg("");
    setNotConfiguredMsg("");
    setPollStatus("");
    setPaidDone(false);

    try {
      const res = await fetch(`${API_BASE}/payments/bakong/khqr`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: orderId && orderId !== "offline-local" ? orderId : "",
          order_no: orderNo,
          amount,
          currency,
          mobile_number: mobileNumber || "",
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.status === 428 || json?.configured === false) {
        setNotConfiguredMsg(
          json?.error ||
            "Bakong Account ID is not configured yet. Set it in Admin Settings -> Bakong KHQR."
        );
        setLoadingQR(false);
        return;
      }
      if (!res.ok || !json?.data?.qr) {
        throw new Error(json?.error || "Failed to generate real Bakong KHQR");
      }

      const d = json.data;
      const imgUrl = await QRCode.toDataURL(d.qr, {
        width: 280,
        margin: 1,
        errorCorrectionLevel: "M",
        color: {
          dark: "#0f172a",
          light: "#ffffff",
        },
      });

      setQrDataUrl(imgUrl);
      setMd5Hash(d.md5);
      setMerchantName(d.merchant_name || "AUTOCAR DRIVEX");
      setAccountId(d.account_id || "");
      setExpiresAt(Number(d.expires_at) || Date.now() + 300000);
    } catch (err: any) {
      setErrorMsg(err?.message || "Unable to connect to Bakong KHQR service.");
    } finally {
      setLoadingQR(false);
    }
  }, [orderId, orderNo, amount, currency, mobileNumber]);

  useEffect(() => {
    generateKHQR();
  }, [generateKHQR]);

  // Countdown timer
  useEffect(() => {
    if (!expiresAt || paidDone) return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [expiresAt, paidDone]);

  const checkPayment = useCallback(
    async (silent = false) => {
      if (!md5Hash || paidDone) return;
      if (!silent) setChecking(true);
      try {
        const res = await fetch(`${API_BASE}/payments/bakong/check`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            order_id: orderId && orderId !== "offline-local" ? orderId : "",
            md5: md5Hash,
          }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) {
          if (!silent) {
            setPollStatus(json?.error || t("មិនអាចផ្ទៀងផ្ទាត់បានទេ", "Verification error"));
          }
          return;
        }
        const d = json?.data;
        if (d?.paid) {
          setPaidDone(true);
          setPollStatus(t("ការទូទាត់តាម Bakong ជោគជ័យ!", "Bakong payment verified!"));
          await onPaid(d.transaction || {});
        } else if (!silent) {
          setPollStatus(
            t(
              "មិនទាន់ឃើញការផ្ទេរប្រាក់នៅឡើយទេ។ សូមស្កេន KHQR រួចសាកល្បងម្ដងទៀត។",
              d?.message || "Payment not received yet. Please scan and complete transfer."
            )
          );
        }
      } catch (err: any) {
        if (!silent) {
          setPollStatus(err?.message || "Bakong API unreachable");
        }
      } finally {
        if (!silent) setChecking(false);
      }
    },
    [md5Hash, paidDone, orderId, onPaid, t]
  );

  // Auto-poll Bakong Open API every 3 seconds while QR is active
  useEffect(() => {
    if (!md5Hash || paidDone || secondsLeft <= 0 || Boolean(notConfiguredMsg)) return;
    const poller = setInterval(() => {
      checkPayment(true);
    }, 3000);
    return () => clearInterval(poller);
  }, [md5Hash, paidDone, secondsLeft, notConfiguredMsg, checkPayment]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-5 border-2 border-red-600 text-slate-900 shadow-md">
        <div className="bg-red-600 text-white py-2 px-4 rounded-xl font-black text-xs tracking-wider flex items-center justify-between mb-3">
          <span>KHQR</span>
          <span>BAKONG NBC OFFICIAL</span>
        </div>

        <div className="text-xs font-extrabold text-slate-900">{merchantName}</div>
        {accountId && (
          <div className="text-[11px] font-mono text-slate-500">{accountId}</div>
        )}
        <div className="text-[11px] text-slate-500 truncate mt-0.5 mb-2">{description}</div>

        <div className="text-3xl font-black text-red-600 font-mono mb-3">
          {currency === "KHR"
            ? `៛${Math.round(amount).toLocaleString()} KHR`
            : `$${amount.toLocaleString()} USD`}
        </div>

        {loadingQR ? (
          <div className="w-52 h-52 mx-auto bg-slate-50 rounded-xl border border-slate-200 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-7 h-7 animate-spin text-red-600" />
            <span>{t("កំពុងបង្កើត KHQR ពិត...", "Generating real KHQR...")}</span>
          </div>
        ) : notConfiguredMsg ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-left text-xs text-amber-900 space-y-2">
            <div className="flex items-center gap-1.5 font-black text-amber-700">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{t("ត្រូវការ Bakong Account ID ជាមុនសិន", "Bakong Account ID Required")}</span>
            </div>
            <p className="leading-relaxed">
              {t(
                "Bakong API Token ត្រូវបានភ្ជាប់រួចហើយ ប៉ុន្តែអ្នកមិនទាន់បានបញ្ចូល Bakong Account ID (ឧ. yourname@aba ឬ yourname@aclb) នៅឡើយទេ។ សូមចូលទៅកាន់ Admin -> ប្រព័ន្ធ -> Bakong KHQR Settings ដើម្បីបញ្ចូល Account ID។",
                notConfiguredMsg
              )}
            </p>
          </div>
        ) : errorMsg ? (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 space-y-2">
            <p className="font-bold">{errorMsg}</p>
            <button
              type="button"
              onClick={generateKHQR}
              className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{t("សាកល្បងម្ដងទៀត", "Retry")}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="relative w-52 h-52 mx-auto bg-white p-2 rounded-xl border border-slate-200 flex items-center justify-center shadow-2xs">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="Official Bakong KHQR"
                  className={`w-full h-full object-contain rounded-lg ${secondsLeft === 0 ? "opacity-30 blur-[2px]" : ""}`}
                />
              )}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center text-[10px] font-black border-2 border-white shadow-sm">
                  KH
                </div>
              </div>
              {secondsLeft === 0 && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/80 rounded-xl">
                  <span className="text-xs font-black text-rose-600">
                    {t("QR ផុតកំណត់ហើយ", "QR Expired")}
                  </span>
                  <button
                    type="button"
                    onClick={generateKHQR}
                    className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{t("បង្កើត QR ថ្មី", "New QR")}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-3 text-[11px] text-slate-500 font-semibold">
              <span className="inline-flex items-center gap-1 font-mono text-slate-700">
                <Clock className="w-3.5 h-3.5 text-red-500" />
                {mins}:{secs}
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <ShieldCheck className="w-3.5 h-3.5" />
                {t("ផ្ទៀងផ្ទាត់ស្វ័យប្រវត្តិ (NBC)", "Auto-verifying via NBC")}
              </span>
            </div>
          </div>
        )}
      </div>

      {pollStatus && (
        <div
          className={`px-3 py-2 rounded-xl text-xs font-bold ${
            paidDone
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
              : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
          }`}
        >
          {pollStatus}
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          disabled={checking || loadingQR || !md5Hash || Boolean(notConfiguredMsg)}
          onClick={() => checkPayment(false)}
          className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          {checking ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t("កំពុងផ្ទៀងផ្ទាត់ជាមួយ Bakong...", "Checking Bakong Open API...")}</span>
            </>
          ) : (
            <>
              <Check className="w-4 h-4" />
              <span>{t("ផ្ទៀងផ្ទាត់ការទូទាត់ឥឡូវនេះ", "Verify Bakong Payment")}</span>
            </>
          )}
        </button>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t("ត្រឡប់ក្រោយ", "Back")}</span>
          </button>
        )}
      </div>
    </div>
  );
};

