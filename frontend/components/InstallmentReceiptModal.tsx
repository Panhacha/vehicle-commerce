"use client";

import React, { useState } from "react";
import { Printer, X, QrCode, Banknote, CheckCircle2, Clock } from "lucide-react";
import { InstallmentPaymentSchedule } from "./types";
import { useLanguage } from "./LanguageContext";
import { PaymentReceiptModal, PaymentReceiptData } from "./PaymentReceiptModal";

interface InstallmentReceiptModalProps {
  open: boolean;
  onClose: () => void;
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  orderNo: string;
  branchName: string;
  termMonths: number;
  loanAmount?: number;
  schedules: InstallmentPaymentSchedule[];
}

export const InstallmentReceiptModal: React.FC<InstallmentReceiptModalProps> = ({
  open,
  onClose,
  customerId,
  customerName,
  customerPhone,
  orderNo,
  branchName,
  termMonths,
  loanAmount,
  schedules,
}) => {
  const { t } = useLanguage();
  const [selectedMonthReceipt, setSelectedMonthReceipt] = useState<PaymentReceiptData | null>(null);

  if (!open) return null;

  const shortCustomerId = (customerId || schedules[0]?.customer_id || "").slice(0, 8).toUpperCase();
  const totalMonths = termMonths || schedules.length;
  const paidCount = schedules.filter((s) => s.payment_status === "PAID").length;
  const monthlyDue = schedules[0]?.monthly_amount || 0;
  const totalPayable = schedules.reduce((acc, s) => acc + Number(s.monthly_amount || 0), 0);
  const totalPaid = schedules
    .filter((s) => s.payment_status === "PAID")
    .reduce((acc, s) => acc + Number(s.monthly_amount || 0), 0);
  const remainingAmount = Math.max(0, totalPayable - totalPaid);

  const yrs = Math.floor(totalMonths / 12);
  const remMonths = totalMonths % 12;
  const termText =
    yrs > 0 && remMonths === 0
      ? `${totalMonths} ${t("ខែ", "months")} (${yrs} ${t("ឆ្នាំ", "yrs")})`
      : yrs > 0
      ? `${totalMonths} ${t("ខែ", "months")} (${yrs} ${t("ឆ្នាំ", "yr")} ${remMonths} ${t("ខែ", "mo")})`
      : `${totalMonths} ${t("ខែ", "months")}`;

  const handlePrint = () => {
    const win = window.open("", "_blank", "width=900,height=1050");
    if (!win) {
      window.print();
      return;
    }
    const formatWindow = (dueStr: string) => {
      const clean = String(dueStr || "").slice(0, 10);
      const d = new Date(`${clean}T00:00:00Z`);
      if (Number.isNaN(d.getTime())) return clean;
      const end = new Date(d.getTime() + 4 * 24 * 60 * 60 * 1000);
      return `${clean} ~ ${end.toISOString().slice(0, 10)}`;
    };

    const rowsHtml = schedules
      .map((s, idx) => {
        const dueWin = formatWindow(s.due_date);
        const isPaid = s.payment_status === "PAID";
        const methodText = !isPaid
          ? "QR Code / ផ្ទាល់ (សាខា)"
          : s.payment_method === "QR_CODE"
          ? "QR Code"
          : "បង់នៅកន្លែងផ្ទាល់";
        const paidAt = s.paid_at ? String(s.paid_at).slice(0, 10) : "—";
        const statusColor = isPaid ? "#047857" : s.overdue_days > 4 ? "#be123c" : "#b45309";
        return `
          <tr>
            <td style="text-align:center;font-weight:700;">ខែទី ${idx + 1}</td>
            <td style="font-family:monospace;">${dueWin}</td>
            <td style="text-align:right;font-family:monospace;font-weight:700;">$${Number(s.monthly_amount || 0).toLocaleString()}</td>
            <td style="text-align:center;font-weight:700;color:${statusColor};">${s.payment_status}</td>
            <td style="text-align:center;">${methodText}</td>
            <td style="text-align:center;font-family:monospace;">${paidAt}</td>
            <td style="text-align:center;">${isPaid ? "✓ រួចរាល់" : "[   ]"}</td>
          </tr>
        `;
      })
      .join("");

    win.document.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Installment Payment Receipt - #${orderNo}</title>
  <style>
    @page { size: A4; margin: 12mm; }
    body { font-family: 'Kantumruy Pro', 'Plus Jakarta Sans', Arial, sans-serif; color: #111827; margin: 0; padding: 16px; background: #fff; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #111827; padding-bottom: 12px; margin-bottom: 16px; }
    .brand { font-size: 22px; font-weight: 900; letter-spacing: 0.04em; }
    .sub { font-size: 12px; color: #4b5563; margin-top: 2px; }
    .meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-bottom: 14px; font-size: 12px; }
    .meta label { display: block; font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .meta strong { font-size: 13px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; }
    th { background: #f1f5f9; text-transform: uppercase; font-size: 10px; letter-spacing: 0.04em; }
    .note { margin-top: 12px; padding: 10px; border: 1px dashed #94a3b8; border-radius: 6px; font-size: 11.5px; color: #334155; }
    .sigs { display: flex; justify-content: space-between; margin-top: 28px; font-size: 12px; }
    .sig-box { width: 42%; text-align: center; }
    .sig-line { margin-top: 42px; border-top: 1px solid #64748b; padding-top: 4px; color: #475569; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">AUTOCAR DRIVEX</div>
      <div class="sub">បង្កាន់ដៃកាលវិភាគបង់រំលស់ប្រចាំខែ · Official Installment Payment Card</div>
    </div>
    <div style="text-align:right;font-size:12px;">
      <div><strong>លេខកិច្ចសន្យា៖</strong> #${orderNo}</div>
      <div><strong>សាខា៖</strong> ${branchName}</div>
    </div>
  </div>

  <div class="meta">
    <div><label>លេខសម្គាល់អតិថិជន (Customer ID)</label><strong style="font-family:monospace;">${shortCustomerId || "—"}</strong></div>
    <div><label>ឈ្មោះអតិថិជន (Customer)</label><strong>${customerName}</strong></div>
    <div><label>លេខទូរស័ព្ទ (Phone)</label><strong>${customerPhone || "—"}</strong></div>
    <div><label>រយៈពេលបង់ផ្តាច់ (Term)</label><strong>${termText}</strong></div>
    <div><label>ប្រាក់បង់ប្រចាំខែ (Monthly)</label><strong>$${monthlyDue.toLocaleString()}</strong></div>
    <div><label>បានបង់រួច / នៅសល់</label><strong>${paidCount}/${totalMonths} ខែ · នៅសល់ $${remainingAmount.toLocaleString()}</strong></div>
  </div>

  <table>
    <thead>
      <tr>
        <th>ខែទី</th>
        <th>ថ្ងៃត្រូវបង់</th>
        <th>ប្រាក់ប្រចាំខែ</th>
        <th>ស្ថានភាព</th>
        <th>វិធីសាស្ត្របង់ប្រាក់</th>
        <th>ថ្ងៃបង់ប្រាក់</th>
        <th>ផ្ទៀងផ្ទាត់</th>
      </tr>
    </thead>
    <tbody>
      ${rowsHtml}
    </tbody>
  </table>

  <div class="note">
    <strong>កំណត់សម្គាល់៖</strong> សូមអតិថិជនយកបង្កាន់ដៃនេះមកជាមួយពេលអញ្ជើញមកបង់ប្រាក់ប្រចាំខែនៅសាខា <strong>${branchName}</strong> ឬបង់តាម <strong>Bakong QR Code</strong> រួចបង្ហាញវិក្កយបត្រជូនបុគ្គលិកដើម្បីបោះត្រាបញ្ជាក់។
  </div>

  <div class="sigs">
    <div class="sig-box"><div class="sig-line">ហត្ថលេខាអតិថិជន (${customerName})</div></div>
    <div class="sig-box"><div class="sig-line">ហត្ថលេខា និងត្រាសាខា (${branchName})</div></div>
  </div>
</body>
</html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white text-slate-900 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
          <div>
            <h3 className="text-lg font-black text-slate-900">
              {t("បង្កាន់ដៃកាលវិភាគបង់រំលស់ប្រចាំខែ", "Official Installment Payment Card")}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {shortCustomerId ? `ID: ${shortCustomerId} · ` : ""}
              {customerName} {customerPhone ? `· ${customerPhone}` : ""} · #{orderNo} · {branchName}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0058B0] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{t("ព្រីនបង្កាន់ដៃ", "Print Receipt")}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-200/70 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {/* Summary Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                {t("រយៈពេលបង់ផ្តាច់", "Payoff Term")}
              </span>
              <span className="text-sm font-black text-slate-900 mt-0.5 block">{termText}</span>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                {t("ប្រាក់ប្រចាំខែ", "Monthly Due")}
              </span>
              <span className="text-sm font-black font-mono text-slate-900 mt-0.5 block">
                ${monthlyDue.toLocaleString()}
              </span>
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3">
              <span className="text-[10px] font-bold uppercase text-emerald-700 block">
                {t("បានបង់រួច", "Paid")}
              </span>
              <span className="text-sm font-black font-mono text-emerald-800 mt-0.5 block">
                {paidCount} / {totalMonths} {t("ខែ", "mo")} (${totalPaid.toLocaleString()})
              </span>
            </div>
            <div className="rounded-xl bg-blue-50 border border-blue-200 p-3">
              <span className="text-[10px] font-bold uppercase text-blue-700 block">
                {t("នៅសល់ត្រូវបង់", "Remaining")}
              </span>
              <span className="text-sm font-black font-mono text-blue-900 mt-0.5 block">
                ${remainingAmount.toLocaleString()}
              </span>
            </div>
          </div>

          {loanAmount ? (
            <div className="text-xs text-slate-500">
              {t("ទំហំប្រាក់កម្ចីដើម", "Original Loan Amount")}:{" "}
              <strong className="font-mono text-slate-800">${loanAmount.toLocaleString()}</strong>
            </div>
          ) : null}

          {/* Schedule Table */}
          <div className="rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-600 font-extrabold uppercase">
                <tr>
                  <th className="py-2.5 px-3">{t("ខែទី", "Month")}</th>
                  <th className="py-2.5 px-3">{t("ថ្ងៃត្រូវបង់", "Due Date")}</th>
                  <th className="py-2.5 px-3 text-right">{t("ទឹកប្រាក់", "Amount")}</th>
                  <th className="py-2.5 px-3 text-center">{t("ស្ថានភាព", "Status")}</th>
                  <th className="py-2.5 px-3 text-center">{t("វិធីបង់ប្រាក់", "Method")}</th>
                  <th className="py-2.5 px-3 text-center">{t("ថ្ងៃបង់", "Paid Date")}</th>
                  <th className="py-2.5 px-3 text-right">{t("វិក្កយបត្រ", "Receipt")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schedules.map((s, idx) => {
                  const isPaid = s.payment_status === "PAID";
                  return (
                    <tr key={s.id} className={isPaid ? "bg-emerald-50/30" : ""}>
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-800">
                        {t("ខែទី", "Month")} {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">
                        {(() => {
                          const clean = String(s.due_date || "").slice(0, 10);
                          const d = new Date(`${clean}T00:00:00Z`);
                          if (Number.isNaN(d.getTime())) return clean;
                          const end = new Date(d.getTime() + 4 * 24 * 60 * 60 * 1000);
                          return `${clean} → ${end.toISOString().slice(0, 10)}`;
                        })()}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                        ${Number(s.monthly_amount || 0).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {isPaid ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            PAID
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold">
                            <Clock className="w-3 h-3" />
                            {s.payment_status}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {isPaid ? (
                          s.payment_method === "QR_CODE" ? (
                            <span className="inline-flex items-center gap-1 text-blue-700 font-bold">
                              <QrCode className="w-3.5 h-3.5" />
                              QR Code
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                              <Banknote className="w-3.5 h-3.5" />
                              {t("បង់ផ្ទាល់", "In-Person")}
                            </span>
                          )
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center font-mono text-slate-500">
                        {s.paid_at ? String(s.paid_at).slice(0, 10) : "—"}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {isPaid ? (
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedMonthReceipt({
                                receiptNo: `REC-${orderNo}-M${idx + 1}`,
                                orderNo,
                                customerName,
                                customerPhone,
                                branchName,
                                itemLabel: `ការបង់រំលស់ប្រចាំខែ (ខែទី ${idx + 1} / ${totalMonths})`,
                                amount: Number(s.monthly_amount || 0),
                                paymentMethod: s.payment_method,
                                paymentStatus: "PAID",
                                paidAt: s.paid_at,
                              })
                            }
                            className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Printer className="w-3 h-3" />
                            <span>{t("វិក្កយបត្រ", "Receipt")}</span>
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3.5 text-xs text-slate-600">
            {t(
              "អតិថិជនអាចព្រីនបង្កាន់ដៃនេះទុកមើល ហើយយកមកបង្ហាញនៅសាខា ឬបង់តាម Bakong QR Code រៀងរាល់ខែ។",
              "Customers can print this payment card and bring it to the showroom or pay via Bakong QR Code each month."
            )}
          </div>
        </div>
      </div>
      <PaymentReceiptModal
        receipt={selectedMonthReceipt}
        onClose={() => setSelectedMonthReceipt(null)}
      />
    </div>
  );
};

export default InstallmentReceiptModal;

