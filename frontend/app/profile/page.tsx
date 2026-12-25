"use client";

import React, { useState, useEffect, useMemo, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  User,
  ShoppingBag,
  Heart,
  Shield,
  MapPin,
  Phone,
  Mail,
  CreditCard,
  Repeat,
  ArrowRight,
  Check,
  Loader2,
  Lock,
  Trash2,
  ShoppingCart,
  Building2,
  PackageCheck,
  Calendar,
  LogOut,
  ExternalLink,
  Camera,
} from "lucide-react";
import { useCustomerAuth } from "@/components/CustomerAuthContext";
import { useCart } from "@/components/CartContext";
import { MOCK_BRANCHES, MOCK_PRODUCTS } from "@/components/mockData";
import { readStorage, useSavedVehicles } from "@/components/persistedState";
import { Product } from "@/components/types";
import { useLanguage } from "@/components/LanguageContext";
import { API_BASE } from "@/lib/api";

type ProfileTab = "profile" | "orders" | "loans" | "saved" | "security";

interface OrderRecord {
  id?: string;
  order_no: string;
  branch_name?: string;
  total_amount: number;
  paid_amount?: number;
  status: string;
  payment_status?: string;
  payment_method?: string;
  created_at?: string;
  items?: Array<{ item_name: string; quantity: number; unit_price: number; subtotal: number }>;
  vehicle_name?: string;
  vehicle_image?: string;
}

interface InstallmentRecord {
  id: string;
  order_no?: string;
  branch_name?: string;
  vehicle_price: number;
  down_payment: number;
  down_payment_percentage?: number;
  loan_amount: number;
  term_months: number;
  monthly_installment: number;
  status: string;
  reviewer_notes?: string;
  created_at: string;
}

interface TradeInRecord {
  id: string;
  current_brand: string;
  current_model: string;
  current_year: number;
  current_mileage: number;
  customer_expected_price: number;
  appraised_value: number;
  target_product_name?: string;
  status: string;
  appraisal_notes?: string;
  created_at: string;
}

function formatStatusBadge(status: string) {
  const s = (status || "").toUpperCase();
  if (s === "COMPLETED" || s === "APPROVED" || s === "DISBURSED" || s === "APPRAISED" || s === "PAID") {
    return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20";
  }
  if (s === "CANCELLED" || s === "REJECTED") {
    return "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20";
  }
  if (s === "CONFIRMED" || s === "PROCESSING" || s === "READY_FOR_PICKUP" || s === "UNDER_REVIEW") {
    return "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20";
  }
  return "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20";
}

function ProfileContent() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const router = useRouter();
  const {
    customer,
    token,
    isLoggedIn,
    isLoading: authLoading,
    openAuthModal,
    updateProfile,
    updateAvatar,
    changePassword,
    logout,
  } = useCustomerAuth();
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert(t("សូមជ្រើសរើសឯកសាររូបភាព (JPG, PNG, WebP)", "Please select an image file."));
      return;
    }
    setUploadingAvatar(true);
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const size = 320;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setUploadingAvatar(false);
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        const res = await updateAvatar(dataUrl);
        if (!res.success) {
          alert(res.error || "Failed to update profile photo.");
        }
        setUploadingAvatar(false);
      };
      img.onerror = () => setUploadingAvatar(false);
      img.src = String(reader.result || "");
    };
    reader.onerror = () => setUploadingAvatar(false);
    reader.readAsDataURL(file);
    e.target.value = "";
  };
  const { addItem } = useCart();
  const { savedItems, removeSaved } = useSavedVehicles();

  const tabParam = searchParams.get("tab") as ProfileTab | null;
  const [activeTab, setActiveTab] = useState<ProfileTab>(
    tabParam && ["profile", "orders", "loans", "saved", "security"].includes(tabParam)
      ? tabParam
      : "profile"
  );

  useEffect(() => {
    if (tabParam && ["profile", "orders", "loans", "saved", "security"].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const handleSelectTab = (tab: ProfileTab) => {
    setActiveTab(tab);
    router.replace(`/profile?tab=${tab}`, { scroll: false });
  };

  // Profile Form State
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [address, setAddress] = useState("");
  const [preferredBranchId, setPreferredBranchId] = useState(MOCK_BRANCHES[0]?.id || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (customer) {
      setFullName(customer.full_name || "");
      setPhone(customer.phone || "");
      setEmail(customer.email || "");
      setNationalId(customer.national_id || "");
      setAddress(customer.address || "");
      if (customer.preferred_branch_id) {
        setPreferredBranchId(customer.preferred_branch_id);
      } else {
        const storedBranch = readStorage<string>("drivex_selected_branch_id", "");
        if (storedBranch) setPreferredBranchId(storedBranch);
      }
    }
  }, [customer]);

  // Customer Activity Data
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [installments, setInstallments] = useState<InstallmentRecord[]>([]);
  const [tradeIns, setTradeIns] = useState<TradeInRecord[]>([]);
  const [loadingActivity, setLoadingActivity] = useState(false);

  // Security Form State
  const [currentPass, setCurrentPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [savingPass, setSavingPass] = useState(false);
  const [passNotice, setPassNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (!isLoggedIn || !token) return;
    let mounted = true;

    async function loadCustomerActivity() {
      setLoadingActivity(true);
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [ordersRes, loanRes, tradeRes] = await Promise.all([
          fetch(`${API_BASE}/customer/orders`, { headers }).then((r) => (r.ok ? r.json() : null)),
          fetch(`${API_BASE}/customer/installments`, { headers }).then((r) => (r.ok ? r.json() : null)),
          fetch(`${API_BASE}/customer/trade-ins`, { headers }).then((r) => (r.ok ? r.json() : null)),
        ]);

        if (!mounted) return;

        // Show strictly orders belonging to the currently signed-in account (never mix browser localStorage orders from other users)
        const apiOrders: OrderRecord[] = Array.isArray(ordersRes?.data) ? ordersRes.data : [];
        setOrders(apiOrders);

        if (Array.isArray(loanRes?.data)) setInstallments(loanRes.data);
        if (Array.isArray(tradeRes?.data)) setTradeIns(tradeRes.data);
      } catch {
        if (mounted) setOrders([]);
      } finally {
        if (mounted) setLoadingActivity(false);
      }
    }

    loadCustomerActivity();
    return () => {
      mounted = false;
    };
  }, [isLoggedIn, token]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileNotice(null);
    if (!fullName.trim() || !phone.trim()) {
      setProfileNotice({ type: "err", text: "សូមបំពេញឈ្មោះពេញ និងលេខទូរស័ព្ទ" });
      return;
    }
    setSavingProfile(true);
    const res = await updateProfile({
      full_name: fullName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      national_id: nationalId.trim(),
      address: address.trim(),
      preferred_branch_id: preferredBranchId,
    });
    setSavingProfile(false);
    if (res.success) {
      setProfileNotice({
        type: "ok",
        text: "បានរក្សាទុកព័ត៌មានគណនីចូលក្នុងប្រព័ន្ធរួចរាល់ (Synced with Database)!",
      });
    } else {
      setProfileNotice({ type: "err", text: res.error || "មិនអាចរក្សាទុកបានទេ" });
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassNotice(null);
    if (newPass.length < 4) {
      setPassNotice({ type: "err", text: "លេខសម្ងាត់ថ្មីត្រូវមានយ៉ាងហោចណាស់ ៤ តួអក្សរ" });
      return;
    }
    if (newPass !== confirmPass) {
      setPassNotice({ type: "err", text: "លេខសម្ងាត់ថ្មី និងការបញ្ជាក់មិនដូចគ្នាទេ" });
      return;
    }
    setSavingPass(true);
    const res = await changePassword(currentPass, newPass);
    setSavingPass(false);
    if (res.success) {
      setPassNotice({ type: "ok", text: res.message || "ប្តូរលេខសម្ងាត់ជោគជ័យ!" });
      setCurrentPass("");
      setNewPass("");
      setConfirmPass("");
    } else {
      setPassNotice({ type: "err", text: res.error || "ប្តូរលេខសម្ងាត់មិនបានជោគជ័យ" });
    }
  };

  const handleAddSavedToCart = (item: (typeof savedItems)[0]) => {
    const matched = MOCK_PRODUCTS.find((p) => p.id === item.id);
    const fallbackProduct: Product = matched || {
      id: item.id,
      category_id: "",
      sku: item.id,
      name: item.name,
      brand: item.brand,
      model: item.name,
      year: item.year,
      base_price: item.base_price,
      condition: "NEW",
      description: "",
      images: [item.imageUrl],
      specs: {},
      is_active: true,
      body_type: item.body_type,
    };
    addItem(fallbackProduct, { color: "Standard", trim: "Standard Edition" }, 1);
  };

  const branches = useMemo(() => MOCK_BRANCHES, []);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] dark:bg-[#090d16] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
      </div>
    );
  }

  if (!isLoggedIn || !customer) {
    return (
      <div className="min-h-screen bg-[#f8fafc] dark:bg-[#090d16] flex items-center justify-center p-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 max-w-md w-full text-center space-y-5 shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-amber-400/15 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
            <User className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-black text-slate-900 dark:text-white">
              {t("គណនីអតិថិជន", "Customer Profile")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              {t(
                "សូមចូលគណនី ឬចុះឈ្មោះដើម្បីគ្រប់គ្រងព័ត៌មានផ្ទាល់ខ្លួន តាមដានការកុម្ម៉ង់ និងរថយន្តដែលអ្នកចូលចិត្ត។",
                "Please sign in or register to manage your profile, track orders, and view saved vehicles."
              )}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => openAuthModal()}
              className="flex-1 py-3 px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm cursor-pointer transition-colors"
            >
              {t("ចូលគណនី / ចុះឈ្មោះ", "Sign In / Register")}
            </button>
            <Link
              href="/shop"
              className="flex-1 py-3 px-5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs sm:text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {t("ទៅកាន់ Showroom", "Go to Showroom")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{ id: ProfileTab; label: string; icon: any; count?: number }> = [
    { id: "profile", label: t("ព័ត៌មានផ្ទាល់ខ្លួន និងអាសយដ្ឋាន", "Profile & Address"), icon: User },
    { id: "orders", label: t("ប្រវត្តិកុម្ម៉ង់ និងតាមដាន", "Orders & Tracking"), icon: ShoppingBag, count: orders.length },
    {
      id: "loans",
      label: t("បង់រំលស់ និងប្តូររថយន្ត", "Loans & Trade-In"),
      icon: CreditCard,
      count: installments.length + tradeIns.length,
    },
    { id: "saved", label: t("រថយន្តដែលចូលចិត្ត", "Saved Vehicles"), icon: Heart, count: savedItems.length },
    { id: "security", label: t("សុវត្ថិភាពគណនី", "Account Security"), icon: Shield },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#090d16] text-slate-900 dark:text-slate-100 pb-16 transition-colors">
      {/* Top Profile Banner */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <label
              className="relative group w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-black text-xl sm:text-2xl flex items-center justify-center shrink-0 overflow-hidden border border-black/10 cursor-pointer"
              title={t("ផ្លាស់ប្តូររូប Profile", "Change profile photo")}
            >
              {customer.avatar_url ? (
                <img
                  src={customer.avatar_url}
                  alt={customer.full_name || "Profile"}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                customer.full_name?.charAt(0)?.toUpperCase() || "U"
              )}
              <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                {uploadingAvatar ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Camera className="w-5 h-5" />
                )}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarFileChange}
                disabled={uploadingAvatar}
                className="hidden"
              />
            </label>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-2xl font-black text-slate-900 dark:text-white">
                  {customer.full_name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold border border-emerald-500/20">
                  {customer.status || "ACTIVE"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 mt-1">
                <span className="inline-flex items-center gap-1 font-mono">
                  <Phone className="w-3.5 h-3.5" />
                  {customer.phone}
                </span>
                {customer.email && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5" />
                    {customer.email}
                  </span>
                )}
                {customer.created_at && (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {t("សមាជិកតាំងពី", "Member since")} {new Date(customer.created_at).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/tracking"
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <PackageCheck className="w-4 h-4 text-amber-500" />
              <span>{t("តាមដានទំនិញ", "Track Orders")}</span>
            </Link>
            <button
              type="button"
              onClick={() => {
                logout();
                router.push("/");
              }}
              className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>{t("ចាកចេញ", "Sign Out")}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <main className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Navigation Sidebar */}
          <aside className="lg:col-span-3">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-2 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-left text-xs sm:text-[13px] font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      active
                        ? "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.count === "number" && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                          active
                            ? "bg-white/20 dark:bg-slate-950/15"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Panel Content */}
          <section className="lg:col-span-9 space-y-5">
            {/* TAB 1: PERSONAL INFO & ADDRESS */}
            {activeTab === "profile" && (
              <form
                onSubmit={handleSaveProfile}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 space-y-6"
              >
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                      ព័ត៌មានផ្ទាល់ខ្លួន និងអាសយដ្ឋានដឹកជញ្ជូន
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      ទិន្នន័យនេះនឹងជួយបំពេញដោយស្វ័យប្រវត្តិ (Auto-fill) នៅពេលអ្នកបញ្ជាទិញ ឬកក់រថយន្ត។
                    </p>
                  </div>
                </div>

                {profileNotice && (
                  <div
                    className={`p-3.5 rounded-xl text-xs font-bold flex items-center gap-2 border ${
                      profileNotice.type === "ok"
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                        : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800"
                    }`}
                  >
                    {profileNotice.type === "ok" && <Check className="w-4 h-4 shrink-0" />}
                    <span>{profileNotice.text}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      ឈ្មោះពេញ (Full Name) *
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 text-sm font-semibold focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      លេខទូរស័ព្ទ (Phone Number) *
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 text-sm font-mono font-semibold focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      អ៊ីមែល (Email Address)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 text-sm font-semibold focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      លេខអត្តសញ្ញាណប័ណ្ណ (National ID / Passport)
                    </label>
                    <input
                      type="text"
                      value={nationalId}
                      onChange={(e) => setNationalId(e.target.value)}
                      placeholder="សម្រាប់រៀបចំឯកសារកាត់ឈ្មោះឡាន"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 text-sm font-mono font-semibold focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-amber-500" />
                      <span>សាខា Showroom ប្រចាំខ្លួន (Preferred Branch)</span>
                    </label>
                    <select
                      value={preferredBranchId}
                      onChange={(e) => setPreferredBranchId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 text-sm font-semibold focus:outline-none focus:border-amber-400"
                    >
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.city}) — {b.phone}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-blue-500" />
                      <span>អាសយដ្ឋានដឹកជញ្ជូនប្រចាំ (Saved Delivery Address)</span>
                    </label>
                    <textarea
                      rows={3}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="ផ្ទះលេខ, ផ្លូវ, សង្កាត់/ឃុំ, ខណ្ឌ/ស្រុក, រាជធានី/ខេត្ត..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 text-sm font-medium focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>រក្សាទុកព័ត៌មានគណនី</span>
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: MY ORDERS */}
            {activeTab === "orders" && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 space-y-5">
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                      ប្រវត្តិការកុម្ម៉ង់ និងការកក់រថយន្ត ({orders.length})
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      តាមដានស្ថានភាពការបញ្ជាទិញទាំងអស់ដែលភ្ជាប់ជាមួយគណនីរបស់អ្នក។
                    </p>
                  </div>
                  <Link
                    href="/shop"
                    className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline"
                  >
                    + ទិញ / កក់បន្ថែម
                  </Link>
                </div>

                {loadingActivity ? (
                  <div className="py-12 flex justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
                  </div>
                ) : orders.length === 0 ? (
                  <div className="py-12 text-center space-y-3">
                    <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
                    <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                      អ្នកមិនទាន់មានប្រវត្តិកុម្ម៉ង់ ឬកក់រថយន្តនៅឡើយទេ
                    </p>
                    <Link
                      href="/shop"
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs"
                    >
                      <span>ស្វែងរករថយន្តក្នុង Showroom</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {orders.map((ord) => {
                      const title =
                        ord.items?.[0]?.item_name || ord.vehicle_name || "Vehicle Order";
                      const extraCount = (ord.items?.length || 1) - 1;
                      return (
                        <div
                          key={ord.order_no}
                          className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs font-black text-amber-600 dark:text-amber-400">
                                {ord.order_no}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${formatStatusBadge(
                                  ord.status
                                )}`}
                              >
                                {ord.status}
                              </span>
                              {ord.payment_status && (
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${formatStatusBadge(
                                    ord.payment_status
                                  )}`}
                                >
                                  {ord.payment_status}
                                </span>
                              )}
                            </div>
                            <div className="text-sm font-black text-slate-900 dark:text-white">
                              {title}
                              {extraCount > 0 ? ` (+${extraCount} ទៀត)` : ""}
                            </div>
                            <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-3">
                              {ord.branch_name && <span>{ord.branch_name}</span>}
                              {ord.created_at && (
                                <span>{new Date(ord.created_at).toLocaleDateString()}</span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                            <div className="text-right">
                              <div className="text-base font-black font-mono text-slate-900 dark:text-white">
                                ${Number(ord.total_amount || 0).toLocaleString()}
                              </div>
                              {typeof ord.paid_amount === "number" && ord.paid_amount > 0 && (
                                <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                                  បានបង់ ${ord.paid_amount.toLocaleString()}
                                </div>
                              )}
                            </div>

                            <Link
                              href={`/tracking?order=${encodeURIComponent(ord.order_no)}`}
                              className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-bold text-xs flex items-center gap-1.5 hover:opacity-90 transition-opacity"
                            >
                              <span>តាមដាន</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: INSTALLMENTS & TRADE-IN */}
            {activeTab === "loans" && (
              <div className="space-y-5">
                {/* Installment Loan Applications */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 space-y-4">
                  <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
                    <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-blue-500" />
                      <span>ពាក្យស្នើសុំបង់រំលស់ ({installments.length})</span>
                    </h2>
                  </div>

                  {installments.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4">
                      មិនទាន់មានពាក្យស្នើសុំបង់រំលស់នៅឡើយទេ។
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {installments.map((app) => (
                        <div
                          key={app.id}
                          className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              {app.order_no && (
                                <span className="text-xs font-mono font-bold text-slate-500">
                                  {app.order_no}
                                </span>
                              )}
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${formatStatusBadge(
                                  app.status
                                )}`}
                              >
                                {app.status}
                              </span>
                            </div>
                            <div className="text-sm font-bold text-slate-900 dark:text-white">
                              ប្រាក់កម្ចី ${app.loan_amount.toLocaleString()} • រយៈពេល{" "}
                              {app.term_months} ខែ
                            </div>
                            <div className="text-xs text-slate-500">
                              ប្រាក់កក់ ${app.down_payment.toLocaleString()} ({app.down_payment_percentage}%) •{" "}
                              {app.branch_name}
                            </div>
                            {app.reviewer_notes && (
                              <div className="text-xs text-amber-600 dark:text-amber-400">
                                កំណត់ចំណាំ: {app.reviewer_notes}
                              </div>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-xs text-slate-400">បង់ប្រចាំខែ</div>
                            <div className="text-lg font-black font-mono text-blue-600 dark:text-blue-400">
                              ${app.monthly_installment.toLocaleString()}/ខែ
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Trade-In Requests */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 space-y-4">
                  <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
                    <h2 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <Repeat className="w-4 h-4 text-emerald-500" />
                      <span>សំណើវាយតម្លៃប្តូររថយន្ត ({tradeIns.length})</span>
                    </h2>
                  </div>

                  {tradeIns.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4">
                      មិនទាន់មានសំណើប្តូររថយន្តចាស់នៅឡើយទេ។
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {tradeIns.map((tr) => (
                        <div
                          key={tr.id}
                          className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${formatStatusBadge(
                                tr.status
                              )}`}
                            >
                              {tr.status}
                            </span>
                            <div className="text-sm font-black text-slate-900 dark:text-white">
                              {tr.current_year} {tr.current_brand} {tr.current_model}
                            </div>
                            <div className="text-xs text-slate-500">
                              ចម្ងាយបើកបរ {tr.current_mileage.toLocaleString()} km
                              {tr.target_product_name ? ` → ប្តូរយក ${tr.target_product_name}` : ""}
                            </div>
                            {tr.appraisal_notes && (
                              <div className="text-xs text-amber-600 dark:text-amber-400">
                                យោបល់អ្នកវាយតម្លៃ: {tr.appraisal_notes}
                              </div>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <div className="text-[11px] text-slate-400">
                              {tr.appraised_value > 0 ? "តម្លៃវាយតម្លៃផ្លូវការ" : "តម្លៃរំពឹងទុក"}
                            </div>
                            <div className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
                              $
                              {(tr.appraised_value > 0
                                ? tr.appraised_value
                                : tr.customer_expected_price
                              ).toLocaleString()}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: SAVED / WISHLIST VEHICLES */}
            {activeTab === "saved" && (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 space-y-5">
                <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                      រថយន្តដែលអ្នកចូលចិត្ត ({savedItems.length})
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      រក្សាទុកម៉ូដែលដែលអ្នកពេញចិត្តដើម្បីប្រៀបធៀប ឬដាក់ចូលកន្ត្រកពេលក្រោយ។
                    </p>
                  </div>
                  <Link
                    href="/shop"
                    className="text-xs font-bold text-amber-600 dark:text-amber-400 hover:underline"
                  >
                    មើល Showroom →
                  </Link>
                </div>

                {savedItems.length === 0 ? (
                  <div className="py-12 text-center space-y-3">
                    <Heart className="w-10 h-10 text-slate-300 mx-auto" />
                    <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
                      មិនទាន់មានរថយន្តដែលបានរក្សាទុកនៅឡើយទេ
                    </p>
                    <p className="text-xs text-slate-400">
                      ចុចប៊ូតុងរូបបេះដូង (Save) លើរថយន្តណាមួយក្នុង Showroom ដើម្បីរក្សាទុកនៅទីនេះ។
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {savedItems.map((car) => (
                      <div
                        key={car.id}
                        className="rounded-xl border border-slate-200/80 dark:border-slate-800 overflow-hidden bg-slate-50/40 dark:bg-slate-800/30 flex flex-col justify-between"
                      >
                        <Link
                          href={`/product/${car.id}`}
                          className="h-36 bg-white dark:bg-slate-900 flex items-center justify-center p-3"
                        >
                          <img
                            src={car.imageUrl || "/angles/suv_34.jpg"}
                            alt={car.name}
                            className="max-h-full max-w-full object-contain"
                          />
                        </Link>
                        <div className="p-3.5 space-y-3">
                          <div>
                            <div className="text-[10px] font-bold text-slate-400 uppercase">
                              {car.brand} • {car.year}
                            </div>
                            <Link
                              href={`/product/${car.id}`}
                              className="text-sm font-black text-slate-900 dark:text-white hover:text-amber-500 line-clamp-1 block"
                            >
                              {car.name}
                            </Link>
                            <div className="text-base font-black font-mono text-amber-600 dark:text-amber-400 mt-0.5">
                              ${Number(car.base_price || 0).toLocaleString()}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleAddSavedToCart(car)}
                              className="flex-1 py-2 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <ShoppingCart className="w-3.5 h-3.5" />
                              <span>ដាក់កន្ត្រក</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSaved(car.id)}
                              title="ដកចេញ"
                              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500 hover:border-rose-300 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 5: SECURITY / CHANGE PASSWORD */}
            {activeTab === "security" && (
              <form
                onSubmit={handleUpdatePassword}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-7 space-y-5 max-w-xl"
              >
                <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
                  <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-500" />
                    <span>សុវត្ថិភាពគណនី & ប្តូរលេខសម្ងាត់</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    ផ្លាស់ប្តូរលេខសម្ងាត់ថ្មីដើម្បីការពារគណនីរបស់អ្នក។
                  </p>
                </div>

                {passNotice && (
                  <div
                    className={`p-3.5 rounded-xl text-xs font-bold border ${
                      passNotice.type === "ok"
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                        : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800"
                    }`}
                  >
                    {passNotice.text}
                  </div>
                )}

                <div className="space-y-3.5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      លេខសម្ងាត់បច្ចុប្បន្ន *
                    </label>
                    <input
                      type="password"
                      value={currentPass}
                      onChange={(e) => setCurrentPass(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 text-sm focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      លេខសម្ងាត់ថ្មី *
                    </label>
                    <input
                      type="password"
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      required
                      minLength={4}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 text-sm focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      បញ្ជាក់លេខសម្ងាត់ថ្មីម្តងទៀត *
                    </label>
                    <input
                      type="password"
                      value={confirmPass}
                      onChange={(e) => setConfirmPass(e.target.value)}
                      required
                      minLength={4}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 text-sm focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingPass}
                  className="px-6 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {savingPass && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>ប្តូរលេខសម្ងាត់</span>
                </button>
              </form>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8fafc] dark:bg-[#090d16] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
