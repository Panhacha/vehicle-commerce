"use client";

import React from "react";
import { Download, X } from "lucide-react";
import { useLanguage } from "./LanguageContext";

export interface PaymentReceiptData {
  receiptNo: string;
  orderNo: string;
  customerName: string;
  customerPhone?: string;
  branchName?: string;
  itemLabel: string;
  amount: number;
  paymentMethod?: string;
  paymentStatus?: string;
  paidAt?: string;
}

interface PaymentReceiptModalProps {
  receipt: PaymentReceiptData | null;
  onClose: () => void;
}

export const PaymentReceiptModal: React.FC<PaymentReceiptModalProps> = ({
  receipt,
  onClose,
}) => {
  const { t } = useLanguage();
  if (!receipt) return null;

  const rawStatus = (receipt.paymentStatus || "PAID").toUpperCase();
  const isPaid = rawStatus === "PAID" || rawStatus === "CONFIRMED" || rawStatus === "COMPLETED";
  const isPartial = rawStatus === "PARTIAL";

  const isQr =
    receipt.paymentMethod === "QR_CODE" ||
    (receipt.paymentMethod || "").toUpperCase().includes("KHQR") ||
    (receipt.paymentMethod || "").toUpperCase().includes("QR");
  const methodLabel = isQr
    ? "Bakong KHQR"
    : receipt.paymentMethod === "IN_PERSON"
    ? t("បង់នៅកន្លែងផ្ទាល់", "In-Person Showroom")
    : receipt.paymentMethod || t("បង់នៅកន្លែងផ្ទាល់", "Showroom");

  const paidDateClean = receipt.paidAt
    ? String(receipt.paidAt).slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  const statusText = isPaid
    ? t("Successful", "Successful")
    : isPartial
    ? t("Partial", "Partial")
    : t("Pending", "Pending");

  const handleDownloadPdf = () => {
    const win = window.open("", "_blank", "width=760,height=920");
    if (!win) {
      window.print();
      return;
    }
    const statusBg = isPaid ? "#10B981" : isPartial ? "#0284C7" : "#F59E0B";
    win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt - ${receipt.receiptNo}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    body { font-family: 'Kantumruy Pro', 'Plus Jakarta Sans', Arial, sans-serif; color: #111827; margin: 0; padding: 28px; background: #fff; }
    .ticket { max-width: 460px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px 24px; }
    .top { text-align: center; padding-bottom: 18px; border-bottom: 1.5px dashed #cbd5e1; margin-bottom: 18px; }
    .title { font-size: 20px; font-weight: 800; color: #0f172a; margin-top: 10px; }
    .sec { font-size: 13px; font-weight: 800; color: #0f172a; margin: 14px 0 8px; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    td { padding: 6px 0; vertical-align: top; }
    td.lbl { color: #64748b; width: 42%; }
    td.col { color: #94a3b8; width: 6%; text-align: center; }
    td.val { color: #0f172a; font-weight: 600; text-align: left; }
    .badge { display: inline-block; padding: 2px 10px; border-radius: 6px; background: ${statusBg}; color: #fff; font-size: 11px; font-weight: 700; }
    .divider { border-top: 1.5px dashed #cbd5e1; margin: 14px 0; }
    .total { font-size: 14px; font-weight: 800; color: #0f172a; }
    .sigs { display: flex; justify-content: space-between; margin-top: 30px; font-size: 11px; color: #64748b; text-align: center; }
    .sig-line { width: 42%; border-top: 1px solid #94a3b8; padding-top: 4px; margin-top: 34px; }
  </style>
</head>
<body>
  <div class="ticket">
    <div class="top">
      <div style="font-size:12px;font-weight:900;letter-spacing:0.12em;color:#64748b;">AUTOCAR DRIVEX</div>
      <div class="title">${isPaid ? "Payment Successful" : "Payment Receipt"}</div>
    </div>

    <div class="sec">Payment Details</div>
    <table>
      <tr><td class="lbl">Invoice Number</td><td class="col">:</td><td class="val" style="font-family:monospace;">${receipt.receiptNo}</td></tr>
      <tr><td class="lbl">Order / Contract</td><td class="col">:</td><td class="val" style="font-family:monospace;">#${receipt.orderNo}</td></tr>
      <tr><td class="lbl">Customer</td><td class="col">:</td><td class="val">${receipt.customerName}${receipt.customerPhone ? ` (${receipt.customerPhone})` : ""}</td></tr>
      <tr><td class="lbl">Order Date</td><td class="col">:</td><td class="val" style="font-family:monospace;">${paidDateClean}</td></tr>
      <tr><td class="lbl">Payment Method</td><td class="col">:</td><td class="val">${methodLabel}</td></tr>
      <tr><td class="lbl">Payment Status</td><td class="col">:</td><td class="val"><span class="badge">${statusText}</span></td></tr>
      <tr><td class="lbl">Amount</td><td class="col">:</td><td class="val" style="font-family:monospace;">$${Number(receipt.amount || 0).toLocaleString()}</td></tr>
    </table>

    <div class="divider"></div>

    <div class="sec">Product Details</div>
    <table>
      <tr><td class="lbl">${receipt.itemLabel}</td><td class="col">:</td><td class="val" style="font-family:monospace;">$${Number(receipt.amount || 0).toLocaleString()}</td></tr>
      <tr><td class="lbl">Branch</td><td class="col">:</td><td class="val">${receipt.branchName || "Phnom Penh Main Showroom (HQ)"}</td></tr>
      <tr><td class="lbl total">Total Amount</td><td class="col">:</td><td class="val total" style="font-family:monospace;">$${Number(receipt.amount || 0).toLocaleString()} USD</td></tr>
    </table>

    <div class="sigs">
      <div class="sig-line">${receipt.customerName}</div>
      <div class="sig-line">Showroom Cashier</div>
    </div>
  </div>
</body>
</html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      {/* Ticket Receipt Card */}
      <div
        className="relative w-full max-w-[400px] drop-shadow-[0_24px_48px_rgba(0,0,0,0.28)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{ backgroundColor: "#FFFFFF", color: "#0F172A" }}
          className="rounded-t-[20px] overflow-hidden"
        >
          {/* Top Header + Close Button */}
          <div className="relative pt-7 pb-5 px-6 text-center">
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              style={{ color: "#475569" }}
              className="absolute top-4 right-4 w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Website Logo (AUTOCAR) */}
            <div className="mx-auto flex items-center justify-center py-1">
              <svg
                viewBox="0 0 262 32"
                className="h-5 w-auto fill-[#0F172A]"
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
            </div>

            <h3 style={{ color: "#0F172A" }} className="mt-2.5 text-lg font-extrabold tracking-tight">
              {isPaid
                ? t("ការទូទាត់ជោគជ័យ", "Payment Successful")
                : t("វិក្កយបត្របង់ប្រាក់", "Payment Receipt")}
            </h3>
          </div>

          {/* Ticket Tear Notch Divider */}
          <div className="relative flex items-center">
            <span
              className="w-5 h-5 rounded-full bg-black/55 -ml-2.5 shrink-0"
              aria-hidden="true"
            />
            <div className="flex-1 border-b border-dashed border-[#CBD5E1] mx-1" />
            <span
              className="w-5 h-5 rounded-full bg-black/55 -mr-2.5 shrink-0"
              aria-hidden="true"
            />
          </div>

          {/* Payment Details */}
          <div className="px-6 pt-4 pb-3 space-y-2.5 text-[12.5px]">
            <div style={{ color: "#0F172A" }} className="text-[13px] font-extrabold">
              {t("ព័ត៌មានការទូទាត់", "Payment Details")}
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-[120px_12px_1fr] items-center">
                <span style={{ color: "#64748B" }}>{t("លេខវិក្កយបត្រ", "Invoice Number")}</span>
                <span style={{ color: "#94A3B8" }}>:</span>
                <span style={{ color: "#0F172A" }} className="font-mono font-semibold truncate">
                  {receipt.receiptNo}
                </span>
              </div>

              <div className="grid grid-cols-[120px_12px_1fr] items-center">
                <span style={{ color: "#64748B" }}>{t("កាលបរិច្ឆេទ", "Order Time")}</span>
                <span style={{ color: "#94A3B8" }}>:</span>
                <span style={{ color: "#0F172A" }} className="font-mono font-medium">
                  {paidDateClean}
                </span>
              </div>

              <div className="grid grid-cols-[120px_12px_1fr] items-center">
                <span style={{ color: "#64748B" }}>{t("វិធីបង់ប្រាក់", "Payment Method")}</span>
                <span style={{ color: "#94A3B8" }}>:</span>
                <span style={{ color: "#0F172A" }} className="font-semibold">
                  {methodLabel}
                </span>
              </div>

              <div className="grid grid-cols-[120px_12px_1fr] items-center">
                <span style={{ color: "#64748B" }}>{t("ស្ថានភាព", "Payment Status")}</span>
                <span style={{ color: "#94A3B8" }}>:</span>
                <span>
                  <span
                    style={{
                      backgroundColor: isPaid ? "#10B981" : isPartial ? "#0284C7" : "#F59E0B",
                      color: "#FFFFFF",
                    }}
                    className="inline-block px-2.5 py-0.5 rounded-md text-[11px] font-bold"
                  >
                    {statusText}
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-[120px_12px_1fr] items-center">
                <span style={{ color: "#64748B" }}>{t("ទឹកប្រាក់", "Amount")}</span>
                <span style={{ color: "#94A3B8" }}>:</span>
                <span style={{ color: "#0F172A" }} className="font-mono font-bold">
                  ${Number(receipt.amount || 0).toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          <div className="mx-6 border-b border-dashed border-[#CBD5E1]" />

          {/* Product Details */}
          <div className="px-6 pt-3.5 pb-5 space-y-2.5 text-[12.5px]">
            <div style={{ color: "#0F172A" }} className="text-[13px] font-extrabold">
              {t("ព័ត៌មានផលិតផល", "Product Details")}
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-[120px_12px_1fr] items-start">
                <span style={{ color: "#64748B" }} className="truncate" title={receipt.itemLabel}>
                  {receipt.itemLabel}
                </span>
                <span style={{ color: "#94A3B8" }}>:</span>
                <span style={{ color: "#0F172A" }} className="font-mono font-bold">
                  ${Number(receipt.amount || 0).toLocaleString()}
                </span>
              </div>

              <div className="grid grid-cols-[120px_12px_1fr] items-center">
                <span style={{ color: "#64748B" }}>{t("អតិថិជន", "Customer")}</span>
                <span style={{ color: "#94A3B8" }}>:</span>
                <span style={{ color: "#0F172A" }} className="font-semibold truncate">
                  {receipt.customerName}
                </span>
              </div>

              <div className="grid grid-cols-[120px_12px_1fr] items-center pt-1">
                <span style={{ color: "#64748B" }} className="font-bold">
                  {t("សរុបទឹកប្រាក់", "Total Amount")}
                </span>
                <span style={{ color: "#94A3B8" }}>:</span>
                <span style={{ color: "#0F172A" }} className="font-mono font-black text-sm">
                  ${Number(receipt.amount || 0).toLocaleString()} USD
                </span>
              </div>
            </div>

            {/* Download PDF Receipt Button */}
            <div className="pt-3">
              <button
                type="button"
                onClick={handleDownloadPdf}
                style={{ backgroundColor: "#F1F5F9", color: "#0F172A" }}
                className="w-full py-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-2 hover:opacity-85 transition-opacity cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{t("ទាញយក / ព្រីនវិក្កយបត្រ PDF", "Download PDF Receipt")}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Sawtooth Receipt Bottom Edge */}
        <div
          aria-hidden="true"
          className="w-full h-3"
          style={{
            backgroundImage:
              "radial-gradient(circle at 8px 12px, transparent 6px, #FFFFFF 6.5px)",
            backgroundSize: "16px 12px",
            backgroundRepeat: "repeat-x",
          }}
        />
      </div>
    </div>
  );
};

export default PaymentReceiptModal;
