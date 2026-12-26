"use client";

import React, { useState, useMemo } from "react";
import {
  Users,
  Search,
  Eye,
  ShieldAlert,
  ShieldCheck,
  KeyRound,
  Trash2,
  X,
  Phone,
  Mail,
  MapPin,
  Building2,
  ShoppingBag,
  Clock,
  Activity,
  Loader2,
  CreditCard,
  Repeat,
  RefreshCw,
} from "lucide-react";
import { AdminCustomerSummary, Order, InstallmentApplication, TradeInRequest } from "./types";
import { adminApi } from "./adminApi";
import { useLanguage } from "./LanguageContext";

interface AuditEntry {
  id: string;
  action: string;
  entity_name: string;
  entity_id: string;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

interface ActivityPayload {
  profile: AdminCustomerSummary;
  orders: Array<Order & { items?: Array<{ id?: string; item_name: string; quantity: number }> }>;
  installments: InstallmentApplication[];
  trade_ins: TradeInRequest[];
  logs: AuditEntry[];
}

interface AdminCustomerMonitorProps {
  customers: AdminCustomerSummary[];
  token: string;
  currentRole: "SUPER_ADMIN" | "BRANCH_ADMIN" | "STAFF";
  onCustomersChange: (next: AdminCustomerSummary[]) => void;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
}

export const AdminCustomerMonitor: React.FC<AdminCustomerMonitorProps> = ({
  customers,
  token,
  currentRole,
  onCustomersChange,
  onSuccess,
  onError,
}) => {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "DISABLED">("ALL");
  const [activityFilter, setActivityFilter] = useState<"ALL" | "BUYERS" | "NO_ORDERS">("ALL");
  const [refreshing, setRefreshing] = useState(false);

  // Inspect 360 Modal State
  const [inspectOpen, setInspectOpen] = useState(false);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [activityData, setActivityData] = useState<ActivityPayload | null>(null);

  // Reset Password Modal State
  const [resetTarget, setResetTarget] = useState<AdminCustomerSummary | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState("");
  const [resetSaving, setResetSaving] = useState(false);

  const refreshCustomers = async () => {
    setRefreshing(true);
    try {
      const res = await adminApi<{ data: AdminCustomerSummary[] }>("/admin/customers", token);
      if (Array.isArray(res?.data)) {
        onCustomersChange(res.data);
      }
    } catch (err: any) {
      onError(err?.message || "Failed to load customer accounts.");
    } finally {
      setRefreshing(false);
    }
  };

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return customers.filter((c) => {
      const matchesQ =
        !q ||
        c.full_name?.toLowerCase().includes(q) ||
        c.phone?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.username?.toLowerCase().includes(q) ||
        c.address?.toLowerCase().includes(q) ||
        c.national_id?.toLowerCase().includes(q);

      const matchesStatus = statusFilter === "ALL" || c.status === statusFilter;
      const matchesActivity =
        activityFilter === "ALL" ||
        (activityFilter === "BUYERS" && c.total_orders > 0) ||
        (activityFilter === "NO_ORDERS" && c.total_orders === 0);

      return matchesQ && matchesStatus && matchesActivity;
    });
  }, [customers, searchQuery, statusFilter, activityFilter]);

  const stats = useMemo(() => {
    const active = customers.filter((c) => c.status === "ACTIVE").length;
    const disabled = customers.filter((c) => c.status === "DISABLED").length;
    const buyers = customers.filter((c) => c.total_orders > 0).length;
    const totalRevenue = customers.reduce((sum, c) => sum + (c.total_spent || 0), 0);
    return { active, disabled, buyers, totalRevenue };
  }, [customers]);

  const handleInspectCustomer = async (customer: AdminCustomerSummary) => {
    setInspectOpen(true);
    setInspectLoading(true);
    setActivityData(null);
    try {
      const res = await adminApi<{ data: ActivityPayload }>(
        `/admin/customers/${customer.id}/activity`,
        token
      );
      setActivityData(res.data);
    } catch (err: any) {
      onError(err?.message || "Could not load customer activity logs.");
      setInspectOpen(false);
    } finally {
      setInspectLoading(false);
    }
  };

  const handleToggleStatus = async (c: AdminCustomerSummary) => {
    const nextStatus = c.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
    try {
      await adminApi(`/admin/customers/${c.id}/status`, token, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      onCustomersChange(
        customers.map((item) => (item.id === c.id ? { ...item, status: nextStatus } : item))
      );
      onSuccess(`Customer "${c.full_name}" status updated to ${nextStatus}.`);
    } catch (err: any) {
      onError(err?.message || "Failed to update customer status.");
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (resetPasswordVal.trim().length < 6) {
      onError("New password must be at least 6 characters.");
      return;
    }
    setResetSaving(true);
    try {
      await adminApi(`/admin/customers/${resetTarget.id}/password`, token, {
        method: "PATCH",
        body: JSON.stringify({ password: resetPasswordVal.trim() }),
      });
      onSuccess(`Password reset for "${resetTarget.full_name}" completed.`);
      setResetTarget(null);
      setResetPasswordVal("");
    } catch (err: any) {
      onError(err?.message || "Failed to reset password.");
    } finally {
      setResetSaving(false);
    }
  };

  const handleDeleteCustomer = async (c: AdminCustomerSummary) => {
    try {
      await adminApi(`/admin/customers/${c.id}`, token, { method: "DELETE" });
      await refreshCustomers();
      onSuccess(`Customer "${c.full_name}" removed or suspended.`);
    } catch (err: any) {
      onError(err?.message || "Failed to remove customer.");
    }
  };

  return (
    <div className="space-y-4">
      {/* KPI & Controls Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {t("គ្រប់គ្រង និងតាមដានអតិថិជន ១០០%", "Customer Accounts & Activity Tracking")}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {t(
                  "តាមដានការចុះឈ្មោះ ប្រវត្តិចូលប្រើប្រាស់ ការបញ្ជាទិញ ចំណាយសរុប និងគ្រប់គ្រងសិទ្ធិអតិថិជន",
                  "Monitor registrations, login history, orders, total spending, and manage customer permissions."
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700">
              {t("សរុប", "Total")}: <span className="font-mono text-blue-600">{customers.length}</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700">
              {t("សកម្ម", "Active")}: <span className="font-mono">{stats.active}</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
              {t("បានបិទ", "Disabled")}: <span className="font-mono">{stats.disabled}</span>
            </div>
            <div className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800">
              {t(`អ្នកធ្លាប់ទិញ (${stats.buyers})`, `Buyers (${stats.buyers})`)}:{" "}
              <span className="font-mono">${stats.totalRevenue.toLocaleString()}</span>
            </div>
            <button
              type="button"
              onClick={refreshCustomers}
              disabled={refreshing}
              className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>{t("ទាញទិន្នន័យ", "Sync")}</span>
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6 relative">
            <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder={t(
                "ស្វែងរកឈ្មោះ, លេខទូរស័ព្ទ, អ៊ីមែល, អត្តសញ្ញាណប័ណ្ណ ឬអាសយដ្ឋាន...",
                "Search name, phone, email, national ID, or address..."
              )}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-slate-800 outline-none focus:border-blue-500 focus:bg-white"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 font-bold outline-none cursor-pointer"
            >
              <option value="ALL">{t("គ្រប់ស្ថានភាព", "All Status")}</option>
              <option value="ACTIVE">{t("🟢 គណនីសកម្ម", "🟢 ACTIVE Only")}</option>
              <option value="DISABLED">{t("🔴 បានបិទ / ផ្អាក", "🔴 DISABLED / Suspended")}</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={activityFilter}
              onChange={(e) => setActivityFilter(e.target.value as any)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-800 font-bold outline-none cursor-pointer"
            >
              <option value="ALL">{t("គ្រប់សកម្មភាពទិញ", "All Activity")}</option>
              <option value="BUYERS">{t("🛒 ធ្លាប់ទិញ / កក់រួច", "🛒 Buyers / Ordered")}</option>
              <option value="NO_ORDERS">{t("👀 មិនទាន់ទិញ", "👀 Registered Only")}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-600 font-extrabold uppercase tracking-wider text-xs border-b border-slate-200">
              <tr>
                <th className="py-4 px-5">{t("អតិថិជន", "Customer")}</th>
                <th className="py-4 px-4">{t("ទំនាក់ទំនង និងអាសយដ្ឋាន", "Contact & Address")}</th>
                <th className="py-4 px-4">{t("ការបញ្ជាទិញ និងចំណាយ", "Orders & Spend")}</th>
                <th className="py-4 px-4">{t("ការចូលប្រើប្រាស់", "Login & Tracking")}</th>
                <th className="py-4 px-4 text-center">{t("ស្ថានភាព", "Status")}</th>
                <th className="py-4 px-5 text-right">{t("គ្រប់គ្រង", "Manage")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    <Users className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="font-bold">{t("មិនមានគណនីអតិថិជនត្រូវនឹងលក្ខខណ្ឌស្វែងរកឡើយ", "No customer accounts match your search filters")}</p>
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-5">
                      <button
                        type="button"
                        onClick={() => handleInspectCustomer(c)}
                        className="flex items-center gap-3 text-left group cursor-pointer"
                        title={t("មើលប្រវត្តិ និងទិន្នន័យអតិថិជន", "View customer profile & history")}
                      >
                        {c.avatar_url ? (
                          <img
                            src={c.avatar_url}
                            alt={c.full_name}
                            className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0 bg-slate-100"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-slate-900 text-amber-400 font-black text-sm flex items-center justify-center shrink-0">
                            {c.full_name?.charAt(0)?.toUpperCase() || "C"}
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{c.full_name}</div>
                          <div className="text-[11px] font-mono text-slate-400">@{c.username}</div>
                          {c.national_id && (
                            <div className="text-[10px] font-mono text-blue-600 mt-0.5">
                              ID: {c.national_id}
                            </div>
                          )}
                        </div>
                      </button>
                    </td>

                    <td className="py-4 px-4 space-y-1 text-xs">
                      <div className="flex items-center gap-1.5 font-mono text-slate-700 font-bold">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{c.phone}</span>
                      </div>
                      {c.email && !c.email.endsWith("@customer.drivex.local") && (
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[180px]">{c.email}</span>
                        </div>
                      )}
                      {c.address && (
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[190px]">{c.address}</span>
                        </div>
                      )}
                      {c.preferred_branch_name && (
                        <div className="flex items-center gap-1.5 text-amber-600 font-semibold">
                          <Building2 className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate max-w-[180px]">{c.preferred_branch_name}</span>
                        </div>
                      )}
                    </td>

                    <td className="py-4 px-4">
                      <div className="font-mono font-black text-slate-900">
                        ${Number(c.total_spent || 0).toLocaleString()}
                      </div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                        <span>{c.total_orders} {t("ការបញ្ជាទិញ", "orders")}</span>
                        {c.installment_count > 0 && (
                          <span className="text-blue-600 font-bold">• {c.installment_count} {t("បង់រំលស់", "loans")}</span>
                        )}
                        {c.trade_in_count > 0 && (
                          <span className="text-emerald-600 font-bold">• {c.trade_in_count} {t("ប្តូររថយន្ត", "trade-in")}</span>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-4 text-xs text-slate-500 space-y-1">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          {t("ចុះឈ្មោះ", "Joined")}: {new Date(c.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px]">
                        <Activity className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <span>
                          {t("ចូលចុងក្រោយ", "Last Login")}:{" "}
                          {c.last_login_at
                            ? new Date(c.last_login_at).toLocaleString()
                            : t("មិនទាន់មាន", "No log yet")}
                        </span>
                      </div>
                    </td>

                    <td className="py-4 px-4 text-center">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${
                          c.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        }`}
                      >
                        {c.status === "ACTIVE" ? (
                          <ShieldCheck className="w-3.5 h-3.5" />
                        ) : (
                          <ShieldAlert className="w-3.5 h-3.5" />
                        )}
                        <span>{c.status}</span>
                      </span>
                    </td>

                    <td className="py-4 px-5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleInspectCustomer(c)}
                          title={t("មើលប្រវត្តិ និងតាមដានសកម្មភាព ១០០%", "Inspect 360° Activity")}
                          className="px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{t("តាមដាន", "Track")}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleToggleStatus(c)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                            c.status === "ACTIVE"
                              ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                          }`}
                        >
                          {c.status === "ACTIVE" ? t("ផ្អាក", "Suspend") : t("បើកវិញ", "Activate")}
                        </button>

                        {currentRole === "SUPER_ADMIN" && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setResetTarget(c);
                                setResetPasswordVal("");
                              }}
                              title={t("ប្តូរលេខសម្ងាត់ថ្មីជូនអតិថិជន", "Reset Customer Password")}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                            >
                              <KeyRound className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteCustomer(c)}
                              title={t("លុប ឬផ្អាកគណនី", "Delete or Suspend Account")}
                              className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 360 CUSTOMER TRACKING MODAL */}
      {inspectOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInspectOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[88vh] overflow-y-auto shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div className="flex items-center gap-3">
                {activityData?.profile.avatar_url ? (
                  <img
                    src={activityData.profile.avatar_url}
                    alt={activityData.profile.full_name}
                    className="w-11 h-11 rounded-full object-cover border border-slate-200 shrink-0 bg-slate-100"
                  />
                ) : activityData ? (
                  <div className="w-11 h-11 rounded-full bg-slate-900 text-amber-400 font-black text-sm flex items-center justify-center shrink-0">
                    {activityData.profile.full_name?.charAt(0)?.toUpperCase() || "C"}
                  </div>
                ) : null}
                <div>
                  <h3 className="text-lg font-black text-slate-900">
                    {t("តាមដានសកម្មភាពអតិថិជន ៣៦០°", "Customer 360° Activity Monitor")}
                  </h3>
                  {activityData && (
                    <p className="text-xs text-slate-500 mt-0.5">
                      {activityData.profile.full_name} • {activityData.profile.phone} • {t("ស្ថានភាព", "Status")}:{" "}
                      {activityData.profile.status}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              {inspectLoading || !activityData ? (
                <div className="py-12 flex justify-center">
                  <Loader2 className="w-7 h-7 animate-spin text-blue-600" />
                </div>
              ) : (() => {
                const activityOrders = activityData.orders || [];
                const activityInstallments = activityData.installments || [];
                const activityTradeIns = activityData.trade_ins || [];
                const activityLogs = activityData.logs || [];
                return (
                <>
                  {/* Full Profile & Account Data Summary */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="bg-white rounded-xl p-3 border border-slate-200/70">
                        <div className="text-[10px] font-bold uppercase text-slate-400">{t("សរុបការចំណាយ", "Total Spent")}</div>
                        <div className="mt-1 text-base font-black font-mono text-slate-900">
                          ${Number(activityData.profile.total_spent || 0).toLocaleString()}
                        </div>
                      </div>
                      <div className="bg-white rounded-xl p-3 border border-slate-200/70">
                        <div className="text-[10px] font-bold uppercase text-slate-400">{t("ការកុម្ម៉ង់", "Orders")}</div>
                        <div className="mt-1 text-base font-black font-mono text-slate-900">
                          {activityOrders.length}
                        </div>
                      </div>
                      <div className="bg-white rounded-xl p-3 border border-slate-200/70">
                        <div className="text-[10px] font-bold uppercase text-slate-400">{t("បង់រំលស់", "Loans")}</div>
                        <div className="mt-1 text-base font-black font-mono text-blue-600">
                          {activityInstallments.length}
                        </div>
                      </div>
                      <div className="bg-white rounded-xl p-3 border border-slate-200/70">
                        <div className="text-[10px] font-bold uppercase text-slate-400">{t("ប្តូររថយន្ត", "Trade-Ins")}</div>
                        <div className="mt-1 text-base font-black font-mono text-emerald-600">
                          {activityTradeIns.length}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs text-slate-700">
                      <div className="flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-slate-400">{t("គណនី", "Username")}:</span>
                        <span className="font-mono font-bold truncate">@{activityData.profile.username}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-slate-400">{t("អ៊ីមែល", "Email")}:</span>
                        <span className="font-medium truncate">{activityData.profile.email || "—"}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-slate-400">{t("ទូរស័ព្ទ", "Phone")}:</span>
                        <span className="font-mono font-bold truncate">{activityData.profile.phone || "—"}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-slate-400">{t("អាសយដ្ឋាន", "Address")}:</span>
                        <span className="truncate">{activityData.profile.address || "—"}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-slate-400">{t("សាខា", "Branch")}:</span>
                        <span className="truncate">{activityData.profile.preferred_branch_name || "—"}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="text-slate-400">{t("ចូលរួម", "Joined")}:</span>
                        <span className="font-mono">
                          {new Date(activityData.profile.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Orders */}
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <ShoppingBag className="w-4 h-4 text-amber-500" />
                      <span>{t(`ការកុម្ម៉ង់ និងកក់រថយន្ត (${activityOrders.length})`, `Orders & Bookings (${activityOrders.length})`)}</span>
                    </h4>
                    {activityOrders.length === 0 ? (
                      <p className="text-xs text-slate-400">{t("មិនទាន់មានការបញ្ជាទិញទេ", "No orders placed yet")}</p>
                    ) : (
                      <div className="space-y-2">
                        {activityOrders.map((ord) => (
                          <div
                            key={ord.id}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between text-xs"
                          >
                            <div>
                              <span className="font-mono font-bold text-amber-600">{ord.order_no}</span>{" "}
                              • <span className="font-bold">{ord.status}</span> ({ord.payment_status})
                              <div className="text-slate-500 mt-0.5">
                                {ord.items?.map((i) => `${i.item_name} x${i.quantity}`).join(", ")}
                              </div>
                            </div>
                            <div className="font-mono font-black text-slate-900">
                              ${Number(ord.total_amount || 0).toLocaleString()}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Loans & Trade-Ins */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <CreditCard className="w-4 h-4 text-blue-500" />
                        <span>{t(`បង់រំលស់ (${activityInstallments.length})`, `Installments (${activityInstallments.length})`)}</span>
                      </h4>
                      {activityInstallments.length === 0 ? (
                        <p className="text-xs text-slate-400">{t("គ្មានពាក្យស្នើសុំបង់រំលស់", "No installment applications")}</p>
                      ) : (
                        activityInstallments.map((l) => (
                          <div
                            key={l.id}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs"
                          >
                            <div className="font-bold">
                              ${l.loan_amount.toLocaleString()} ({l.term_months}m) — {l.status}
                            </div>
                            <div className="text-slate-500">${l.monthly_installment}/month</div>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <Repeat className="w-4 h-4 text-emerald-500" />
                        <span>{t(`ប្តូររថយន្ត (${activityTradeIns.length})`, `Trade-Ins (${activityTradeIns.length})`)}</span>
                      </h4>
                      {activityTradeIns.length === 0 ? (
                        <p className="text-xs text-slate-400">{t("គ្មានសំណើប្តូររថយន្ត", "No trade-in requests")}</p>
                      ) : (
                        activityTradeIns.map((tr) => (
                          <div
                            key={tr.id}
                            className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs"
                          >
                            <div className="font-bold">
                              {tr.current_year} {tr.current_brand} {tr.current_model} — {tr.status}
                            </div>
                            <div className="text-slate-500">
                              {t("វាយតម្លៃ", "Appraised")}: ${Number(tr.appraised_value || 0).toLocaleString()}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Audit & Login Trail */}
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Activity className="w-4 h-4 text-emerald-500" />
                      <span>{t(`កំណត់ត្រាការចូលប្រើ និងសកម្មភាពគណនី (${activityLogs.length})`, `Login & Activity Trail (${activityLogs.length})`)}</span>
                    </h4>
                    {activityLogs.length === 0 ? (
                      <p className="text-xs text-slate-400">{t("មិនទាន់មានកំណត់ត្រាសកម្មភាពថ្មីទេ", "No activity logs recorded yet")}</p>
                    ) : (
                      <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs max-h-56 overflow-y-auto">
                        {activityLogs.map((lg) => (
                          <div key={lg.id} className="p-3 flex items-start justify-between gap-3">
                            <div>
                              <span className="font-mono font-bold text-slate-800">{lg.action}</span>
                              {lg.ip_address && (
                                <span className="ml-2 text-[11px] font-mono text-slate-500">
                                  IP: {lg.ip_address}
                                </span>
                              )}
                              {lg.user_agent && (
                                <div className="text-[10px] text-slate-400 truncate max-w-md mt-0.5">
                                  {lg.user_agent}
                                </div>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400 shrink-0 font-mono">
                              {new Date(lg.created_at).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* RESET PASSWORD MODAL */}
      {resetTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setResetTarget(null)}
        >
          <form
            onSubmit={handleResetPasswordSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-md w-full p-6 border border-slate-200 shadow-2xl space-y-4"
          >
            <h3 className="text-base font-black text-slate-900">
              {t("ប្តូរលេខសម្ងាត់ថ្មី", "Reset Password")} — {resetTarget.full_name}
            </h3>
            <input
              type="text"
              required
              minLength={6}
              placeholder={t("បញ្ចូលលេខសម្ងាត់ថ្មី (យ៉ាងតិច ៦ តួ)", "Enter new password (min 6 chars)")}
              value={resetPasswordVal}
              onChange={(e) => setResetPasswordVal(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                {t("បោះបង់", "Cancel")}
              </button>
              <button
                type="submit"
                disabled={resetSaving}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {resetSaving ? t("កំពុងរក្សាទុក...", "Saving...") : t("កំណត់លេខសម្ងាត់ថ្មី", "Save New Password")}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
