"use client";

import React, { useState, useMemo, useEffect } from "react";
import {
  X,
  Lock,
  User,
  Phone,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Car,
  Check,
} from "lucide-react";
import { useCustomerAuth } from "./CustomerAuthContext";
import { useLanguage } from "./LanguageContext";
import { API_BASE } from "@/lib/api";

export const CustomerAuthModal: React.FC = () => {
  const { t } = useLanguage();
  const {
    isAuthModalOpen,
    closeAuthModal,
    authModalPrompt,
    login,
    register,
  } = useCustomerAuth();

  const [activeTab, setActiveTab] = useState<"LOGIN" | "REGISTER" | "FORGOT">("LOGIN");

  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Forgot password OTP state
  const [forgotStep, setForgotStep] = useState<"EMAIL" | "OTP">("EMAIL");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  // Register form state
  const [regFullName, setRegFullName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Status & Feedback
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (!isAuthModalOpen) {
      setErrorMsg("");
      setSuccessMsg("");
    }
  }, [isAuthModalOpen]);

  const handleSendResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = forgotEmail.trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorMsg(t("សូមបញ្ចូលអ៊ីមែលឲ្យបានត្រឹមត្រូវ។", "Please enter a valid email address."));
      return;
    }
    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await fetch(`${API_BASE}/auth/customer/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(json?.error || t("មិនអាចផ្ញើលេខកូដ OTP បានទេ។", "Failed to send OTP code."));
        return;
      }
      setForgotStep("OTP");
      setSuccessMsg(
        t(
          "បានផ្ញើលេខកូដ OTP ៦ ខ្ទង់ទៅកាន់អ៊ីមែលរបស់អ្នកហើយ (សុពលភាព ១០ នាទី)។",
          "A 6-digit OTP code has been sent to your email (valid for 10 minutes)."
        )
      );
    } catch {
      setErrorMsg(t("មិនអាចភ្ជាប់ទៅម៉ាស៊ីនបម្រើបានទេ។", "Could not connect to server."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmResetOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (forgotOtp.trim().length !== 6) {
      setErrorMsg(t("សូមបញ្ចូលលេខកូដ OTP ៦ ខ្ទង់។", "Please enter the 6-digit OTP code."));
      return;
    }
    if (forgotNewPassword.trim().length < 6) {
      setErrorMsg(
        t("លេខសម្ងាត់ថ្មីត្រូវមានយ៉ាងតិច ៦ តួអក្សរ។", "New password must be at least 6 characters.")
      );
      return;
    }
    if (forgotNewPassword !== forgotConfirmPassword) {
      setErrorMsg(t("លេខសម្ងាត់ទាំងពីរមិនត្រូវគ្នាទេ។", "Passwords do not match."));
      return;
    }

    setIsSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await fetch(`${API_BASE}/auth/customer/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: forgotEmail.trim(),
          otp: forgotOtp.trim(),
          new_password: forgotNewPassword,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(json?.error || t("លេខកូដ OTP មិនត្រឹមត្រូវ ឬផុតកំណត់។", "Invalid or expired OTP code."));
        return;
      }
      setLoginIdentifier(forgotEmail.trim());
      setLoginPassword("");
      setForgotOtp("");
      setForgotNewPassword("");
      setForgotConfirmPassword("");
      setForgotStep("EMAIL");
      setActiveTab("LOGIN");
      setSuccessMsg(
        t(
          "បានប្តូរលេខសម្ងាត់ជោគជ័យ! សូមចូលគណនីដោយប្រើលេខសម្ងាត់ថ្មី។",
          "Password reset successfully! Please sign in with your new password."
        )
      );
    } catch {
      setErrorMsg(t("មិនអាចភ្ជាប់ទៅម៉ាស៊ីនបម្រើបានទេ។", "Could not connect to server."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const phoneDigits = useMemo(() => regPhone.replace(/[\s-]/g, ""), [regPhone]);
  const isPhoneValid = phoneDigits.length >= 8 && /^[+0-9]+$/.test(phoneDigits);
  const isEmailValid =
    !regEmail.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim());

  const passwordStrength = useMemo(() => {
    const p = regPassword;
    const hasMinLen = p.length >= 6;
    const hasNumOrSymbol = /[0-9!@#$%^&*]/.test(p);
    const hasUpper = /[A-Z]/.test(p);
    let score = 0;
    if (hasMinLen) score++;
    if (hasNumOrSymbol) score++;
    if (hasUpper || p.length >= 10) score++;
    return { hasMinLen, hasNumOrSymbol, score };
  }, [regPassword]);

  const passwordsMatch =
    regConfirmPassword.length > 0 && regPassword === regConfirmPassword;

  if (!isAuthModalOpen) return null;

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!loginIdentifier.trim()) {
      setErrorMsg(t("សូមបញ្ចូលលេខទូរស័ព្ទ ឬអ៊ីមែលរបស់អ្នក!", "Please enter your phone number or email!"));
      return;
    }
    if (!loginPassword) {
      setErrorMsg(t("សូមបញ្ចូលលេខសម្ងាត់!", "Please enter your password!"));
      return;
    }

    setIsSubmitting(true);
    const res = await login(loginIdentifier, loginPassword);
    setIsSubmitting(false);

    if (!res.success) {
      setErrorMsg(res.error || t("ការចូលប្រើមិនត្រឹមត្រូវ សូមពិនិត្យឡើងវិញ", "Invalid login credentials. Please try again."));
    } else {
      setSuccessMsg(t("ចូលប្រើប្រាស់បានជោគជ័យ!", "Signed in successfully!"));
      setTimeout(() => {
        closeAuthModal();
      }, 350);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!regFullName.trim() || regFullName.trim().length < 2) {
      setErrorMsg(t("សូមបញ្ចូលឈ្មោះពេញរបស់អ្នក (យ៉ាងតិច ២ តួអក្សរ)!", "Please enter your full name (at least 2 characters)!"));
      return;
    }
    if (!isPhoneValid) {
      setErrorMsg(t("សូមបញ្ចូលលេខទូរស័ព្ទឲ្យបានត្រឹមត្រូវ (យ៉ាងតិច ៨ ខ្ទង់)!", "Please enter a valid phone number (at least 8 digits)!"));
      return;
    }
    if (!isEmailValid) {
      setErrorMsg(t("ទម្រង់អ៊ីមែលមិនត្រឹមត្រូវទេ (ឧ. name@email.com)!", "Invalid email format (e.g. name@email.com)!"));
      return;
    }
    if (!passwordStrength.hasMinLen) {
      setErrorMsg(t("លេខសម្ងាត់ត្រូវមានយ៉ាងហោចណាស់ ៦ តួអក្សរ!", "Password must be at least 6 characters!"));
      return;
    }
    if (!passwordsMatch) {
      setErrorMsg(t("លេខសម្ងាត់ផ្ទៀងផ្ទាត់មិនត្រូវគ្នាទេ!", "Passwords do not match!"));
      return;
    }

    setIsSubmitting(true);
    const res = await register(regFullName, regPhone, regEmail, regPassword);
    setIsSubmitting(false);

    if (!res.success) {
      setErrorMsg(res.error || t("ការចុះឈ្មោះមិនបានជោគជ័យ សូមព្យាយាមម្តងទៀត", "Registration failed. Please try again."));
    } else {
      setSuccessMsg(t("បង្កើតគណនីបានជោគជ័យ!", "Account created successfully!"));
      setTimeout(() => {
        closeAuthModal();
      }, 350);
    }
  };

  // Quick 1-click Demo Account login/register
  const handleDemoAccount = async () => {
    setIsSubmitting(true);
    setErrorMsg("");
    const res = await login("012888999", "password123");
    if (!res.success) {
      const regRes = await register(
        "សុខ វិបុល (Sok Vibol)",
        "012888999",
        "vibol@drivex.com",
        "password123"
      );
      setIsSubmitting(false);
      if (!regRes.success) {
        const retryLogin = await login("012 888 999", "password123");
        if (retryLogin.success) {
          closeAuthModal();
        } else {
          setErrorMsg(regRes.error || t("មិនអាចចូលគណនីតេស្តបានទេ សូមសាកល្បងចុះឈ្មោះថ្មី។", "Unable to sign in to demo account. Try registering a new account."));
        }
      } else {
        closeAuthModal();
      }
    } else {
      setIsSubmitting(false);
      closeAuthModal();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-150"
      onClick={closeAuthModal}
    >
      <div
        className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Minimal Header */}
        <div className="px-6 pt-6 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
                {activeTab === "LOGIN"
                  ? t("ចូលប្រើប្រាស់គណនី", "Sign In to Account")
                  : activeTab === "FORGOT"
                  ? t("កំណត់លេខសម្ងាត់ឡើងវិញ", "Reset Your Password")
                  : t("បង្កើតគណនីថ្មី", "Create New Account")}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center text-slate-500 cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Context Prompt + Clean Segmented Tab Switcher */}
        <div className="px-6 pt-4 space-y-3">
          {authModalPrompt && (
            <div className="px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 text-[11px] text-amber-800 dark:text-amber-300 font-medium leading-relaxed">
              {authModalPrompt}
            </div>
          )}

          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                setActiveTab("LOGIN");
                setErrorMsg("");
                setSuccessMsg("");
              }}
              className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === "LOGIN"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              {t("ចូលគណនី", "Sign In")}
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("REGISTER");
                setErrorMsg("");
                setSuccessMsg("");
              }}
              className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === "REGISTER"
                  ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              }`}
            >
              {t("បង្កើតគណនី", "Sign Up")}
            </button>
          </div>
        </div>

        {/* Scrollable Body Form */}
        <div className="p-6 pt-4 overflow-y-auto space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* TAB 1: LOGIN */}
          {activeTab === "LOGIN" && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t("លេខទូរស័ព្ទ ឬ អ៊ីមែល", "Phone / Email")}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    placeholder={t("ឧ. 012 888 999 ឬ name@email.com", "e.g. 012 888 999 or name@email.com")}
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-sm font-semibold focus:border-amber-400 focus:outline-none text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {t("លេខសម្ងាត់", "Password")}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (loginIdentifier.includes("@")) setForgotEmail(loginIdentifier.trim());
                      setForgotStep("EMAIL");
                      setErrorMsg("");
                      setSuccessMsg("");
                      setActiveTab("FORGOT");
                    }}
                    className="text-[11px] font-bold text-amber-600 hover:text-amber-500 dark:text-amber-400 cursor-pointer hover:underline"
                  >
                    {t("ភ្លេចលេខសម្ងាត់?", "Forgot password?")}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showLoginPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    placeholder={t("បញ្ចូលលេខសម្ងាត់", "Enter your password")}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-sm font-semibold focus:border-amber-400 focus:outline-none text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-black text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t("កំពុងចូលគណនី...", "Signing in...")}</span>
                  </>
                ) : (
                  <>
                    <span>{t("ចូលគណនី", "Sign In")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* TAB 3: FORGOT PASSWORD (EMAIL 6-DIGIT OTP) */}
          {activeTab === "FORGOT" && forgotStep === "EMAIL" && (
            <form onSubmit={handleSendResetOtp} className="space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {t(
                  "បញ្ចូលអ៊ីមែលដែលអ្នកបានចុះឈ្មោះ ប្រព័ន្ធនឹងផ្ញើលេខកូដ OTP ៦ ខ្ទង់ទៅអ៊ីមែលរបស់អ្នក។",
                  "Enter your registered email address and we will send you a 6-digit OTP code."
                )}
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t("អ៊ីមែល", "Email Address")}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="name@email.com"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-sm font-semibold focus:border-amber-400 focus:outline-none text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-black text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t("កំពុងផ្ញើ OTP...", "Sending OTP...")}</span>
                  </>
                ) : (
                  <>
                    <span>{t("ផ្ញើលេខកូដ OTP", "Send OTP Code")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab("LOGIN");
                  setErrorMsg("");
                  setSuccessMsg("");
                }}
                className="w-full text-center text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
              >
                ← {t("ត្រឡប់ទៅការចូលគណនី", "Back to Sign In")}
              </button>
            </form>
          )}

          {activeTab === "FORGOT" && forgotStep === "OTP" && (
            <form onSubmit={handleConfirmResetOtp} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t("លេខកូដ OTP (៦ ខ្ទង់)", "6-Digit OTP Code")}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  placeholder="123456"
                  value={forgotOtp}
                  onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-center text-lg font-mono font-black tracking-[0.4em] focus:border-amber-400 focus:outline-none text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t("លេខសម្ងាត់ថ្មី", "New Password")}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showForgotPassword ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder={t("យ៉ាងតិច ៦ តួអក្សរ", "At least 6 characters")}
                    value={forgotNewPassword}
                    onChange={(e) => setForgotNewPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-sm font-semibold focus:border-amber-400 focus:outline-none text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(!showForgotPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showForgotPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t("បញ្ជាក់លេខសម្ងាត់ថ្មី", "Confirm New Password")}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showForgotPassword ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder={t("បញ្ចូលលេខសម្ងាត់ថ្មីម្តងទៀត", "Re-enter new password")}
                    value={forgotConfirmPassword}
                    onChange={(e) => setForgotConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-sm font-semibold focus:border-amber-400 focus:outline-none text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-black text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t("កំពុងប្តូរលេខសម្ងាត់...", "Resetting password...")}</span>
                  </>
                ) : (
                  <span>{t("ប្តូរលេខសម្ងាត់", "Reset Password")}</span>
                )}
              </button>

              <div className="flex items-center justify-between text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setForgotStep("EMAIL");
                    setErrorMsg("");
                    setSuccessMsg("");
                  }}
                  className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  ← {t("ប្តូរអ៊ីមែល", "Change email")}
                </button>
                <button
                  type="button"
                  onClick={handleSendResetOtp}
                  disabled={isSubmitting}
                  className="text-amber-600 hover:text-amber-500 cursor-pointer disabled:opacity-50"
                >
                  {t("ផ្ញើកូដម្តងទៀត", "Resend OTP")}
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: STANDARD CREATE ACCOUNT */}
          {activeTab === "REGISTER" && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t("ឈ្មោះពេញ *", "Full Name *")}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    placeholder={t("ឧ. សុខ វិបុល", "e.g. Sok Vibol")}
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-sm font-semibold focus:border-amber-400 focus:outline-none text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {t("លេខទូរស័ព្ទ *", "Phone Number *")}
                  </label>
                  {regPhone.length > 0 && (
                    <span
                      className={`text-[10px] font-bold ${
                        isPhoneValid ? "text-emerald-600" : "text-amber-600"
                      }`}
                    >
                      {isPhoneValid ? t("✓ ទម្រង់ត្រឹមត្រូវ", "✓ Valid format") : t("យ៉ាងតិច ៨ ខ្ទង់", "Min 8 digits")}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    autoComplete="tel"
                    placeholder={t("ឧ. 012 888 999", "e.g. 012 888 999")}
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-sm font-mono font-semibold focus:border-amber-400 focus:outline-none text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {t("អ៊ីមែល", "Email Address")}
                  </label>
                  <span className="text-[10px] text-slate-400 font-medium">{t("ស្រេចចិត្ត", "Optional")}</span>
                </div>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border bg-slate-50/70 dark:bg-slate-800/70 text-sm font-semibold focus:outline-none text-slate-900 dark:text-white ${
                      regEmail && !isEmailValid
                        ? "border-rose-400 focus:border-rose-500"
                        : "border-slate-200 dark:border-slate-700 focus:border-amber-400"
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {t("លេខសម្ងាត់ *", "Password *")}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showRegPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder={t("យ៉ាងហោចណាស់ ៦ តួអក្សរ", "At least 6 characters")}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-sm font-semibold focus:border-amber-400 focus:outline-none text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Live Password Strength Indicator */}
                {regPassword.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    <div className="grid grid-cols-3 gap-1">
                      {[1, 2, 3].map((lvl) => (
                        <div
                          key={lvl}
                          className={`h-1 rounded-full transition-colors ${
                            passwordStrength.score >= lvl
                              ? passwordStrength.score === 1
                                ? "bg-amber-400"
                                : passwordStrength.score === 2
                                  ? "bg-blue-500"
                                  : "bg-emerald-500"
                              : "bg-slate-200 dark:bg-slate-700"
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-3 text-[11px]">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          passwordStrength.hasMinLen ? "text-emerald-600" : "text-slate-400"
                        }`}
                      >
                        <Check className="w-3 h-3" /> {t("៦+ តួអក្សរ", "6+ characters")}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          passwordStrength.hasNumOrSymbol ? "text-emerald-600" : "text-slate-400"
                        }`}
                      >
                        <Check className="w-3 h-3" /> {t("មានលេខ ឬនិមិត្តសញ្ញា", "Number or symbol")}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    {t("បញ្ជាក់លេខសម្ងាត់ *", "Confirm Password *")}
                  </label>
                  {regConfirmPassword.length > 0 && (
                    <span
                      className={`text-[10px] font-bold ${
                        passwordsMatch ? "text-emerald-600" : "text-rose-500"
                      }`}
                    >
                      {passwordsMatch ? t("✓ ត្រូវគ្នា", "✓ Matched") : t("មិនទាន់ត្រូវគ្នា", "Does not match")}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    placeholder={t("បញ្ចូលលេខសម្ងាត់ម្តងទៀត", "Re-enter password")}
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/70 text-sm font-semibold focus:border-amber-400 focus:outline-none text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-60 text-slate-950 font-black text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer mt-1"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t("កំពុងបង្កើតគណនី...", "Creating account...")}</span>
                  </>
                ) : (
                  <>
                    <span>{t("បង្កើតគណនីថ្មី", "Create Account")}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* Quick Demo Account */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={handleDemoAccount}
              disabled={isSubmitting}
              className="w-full py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>{t("ចូលគណនីតេស្តសាកល្បង", "Quick Demo Login")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerAuthModal;
