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

  const inputClass =
    "w-full pl-11 pr-4 py-3 rounded-2xl border border-[#E5E5EA] bg-[#F5F5F7] text-[14px] font-medium text-[#1D1D1F] placeholder-[#86868B] focus:bg-white focus:border-[#1D1D1F] focus:outline-none transition-all";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-md animate-in fade-in duration-150"
      onClick={closeAuthModal}
    >
      <div
        className="relative w-full max-w-[440px] bg-[#FFFFFF] rounded-[28px] border border-[#E5E5EA] shadow-[0_24px_64px_rgba(0,0,0,0.16)] overflow-hidden flex flex-col max-h-[92vh] text-[#1D1D1F]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Centered Apple-Style Header */}
        <div className="relative px-7 pt-8 pb-5 text-center">
          <button
            type="button"
            onClick={closeAuthModal}
            aria-label="Close"
            className="w-8 h-8 rounded-full bg-[#F5F5F7] hover:bg-[#E8E8ED] flex items-center justify-center text-[#1D1D1F] cursor-pointer transition-colors absolute top-5 right-5"
          >
            <X className="w-4 h-4" />
          </button>

          <svg
            viewBox="0 0 264 32"
            width="136"
            height="17"
            fill="#1D1D1F"
            className="block mx-auto select-none"
            style={{ width: 136, height: 17 }}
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

          <h3 className="mt-4 text-[21px] font-semibold text-[#1D1D1F] tracking-[-0.015em] leading-[1.45]">
            {activeTab === "LOGIN"
              ? t("ចូលប្រើប្រាស់គណនី", "Sign in to AutoCar")
              : activeTab === "FORGOT"
              ? t("កំណត់លេខសម្ងាត់ឡើងវិញ", "Reset your password")
              : t("បង្កើតគណនីថ្មី", "Create your account")}
          </h3>
          <p className="mt-1 text-[13.5px] text-[#6E6E73] leading-relaxed max-w-[320px] mx-auto">
            {activeTab === "LOGIN"
              ? t("គ្រប់គ្រងការកក់ និងតាមដានរថយន្តរបស់អ្នក", "Manage bookings and track your orders")
              : activeTab === "FORGOT"
              ? t("ផ្ទៀងផ្ទាត់តាមលេខកូដ OTP ក្នុងអ៊ីមែល", "Verify using a 6-digit email OTP code")
              : t("ចំណាយពេលត្រឹមតែ ៣០ វិនាទីប៉ុណ្ណោះ", "Quick setup in under 30 seconds")}
          </p>
        </div>

        {/* Apple Segmented Control */}
        <div className="px-7 space-y-3">
          {activeTab !== "FORGOT" && (
            <div className="grid grid-cols-2 p-1 rounded-full bg-[#F5F5F7] border border-[#E5E5EA]">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("LOGIN");
                  setErrorMsg("");
                  setSuccessMsg("");
                }}
                className={`py-2.5 rounded-full text-[13.5px] transition-all cursor-pointer ${
                  activeTab === "LOGIN"
                    ? "bg-white text-[#1D1D1F] font-semibold shadow-sm"
                    : "text-[#6E6E73] hover:text-[#1D1D1F] font-medium"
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
                className={`py-2.5 rounded-full text-[13.5px] transition-all cursor-pointer ${
                  activeTab === "REGISTER"
                    ? "bg-white text-[#1D1D1F] font-semibold shadow-sm"
                    : "text-[#6E6E73] hover:text-[#1D1D1F] font-medium"
                }`}
              >
                {t("បង្កើតគណនី", "Create Account")}
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Body Form */}
        <div className="px-7 pt-5 pb-7 overflow-y-auto space-y-4">
          {errorMsg && (
            <div className="px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-[13px] font-medium leading-relaxed flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-[13px] font-medium leading-relaxed flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* TAB 1: LOGIN */}
          {activeTab === "LOGIN" && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-[13.5px] font-medium text-[#1D1D1F] mb-1.5">
                  {t("លេខទូរស័ព្ទ ឬ អ៊ីមែល", "Phone or Email")}
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#6E6E73] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    placeholder={t("ឧ. 012 888 999 ឬ name@email.com", "e.g. 012 888 999 or name@email.com")}
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[13.5px] font-medium text-[#1D1D1F]">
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
                    className="text-[12.5px] font-medium text-[#0071E3] hover:underline cursor-pointer"
                  >
                    {t("ភ្លេចលេខសម្ងាត់?", "Forgot password?")}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6E6E73] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showLoginPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    placeholder={t("បញ្ចូលលេខសម្ងាត់", "Enter your password")}
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6E6E73] hover:text-[#1D1D1F] cursor-pointer"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-full bg-[#1D1D1F] hover:bg-black disabled:opacity-60 text-white font-semibold text-[14.5px] transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2"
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
              <p className="text-[13.5px] text-[#6E6E73] leading-relaxed">
                {t(
                  "បញ្ចូលអ៊ីមែលដែលអ្នកបានចុះឈ្មោះ ប្រព័ន្ធនឹងផ្ញើលេខកូដ OTP ៦ ខ្ទង់ទៅអ៊ីមែលរបស់អ្នក។",
                  "Enter your registered email address and we will send you a 6-digit OTP code."
                )}
              </p>

              <div>
                <label className="block text-[13.5px] font-medium text-[#1D1D1F] mb-1.5">
                  {t("អ៊ីមែល", "Email Address")}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6E6E73] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="name@email.com"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-full bg-[#1D1D1F] hover:bg-black disabled:opacity-60 text-white font-semibold text-[14.5px] transition-colors flex items-center justify-center gap-2 cursor-pointer"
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
                className="w-full text-center text-[13px] font-medium text-[#6E6E73] hover:text-[#1D1D1F] cursor-pointer py-1"
              >
                ← {t("ត្រឡប់ទៅការចូលគណនី", "Back to Sign In")}
              </button>
            </form>
          )}

          {activeTab === "FORGOT" && forgotStep === "OTP" && (
            <form onSubmit={handleConfirmResetOtp} className="space-y-4">
              <div>
                <label className="block text-[13.5px] font-medium text-[#1D1D1F] mb-1.5">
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
                  className="w-full px-4 py-3 rounded-2xl border border-[#E5E5EA] bg-[#F5F5F7] text-center text-xl font-mono font-semibold tracking-[0.4em] focus:bg-white focus:border-[#1D1D1F] focus:outline-none text-[#1D1D1F]"
                />
              </div>

              <div>
                <label className="block text-[13.5px] font-medium text-[#1D1D1F] mb-1.5">
                  {t("លេខសម្ងាត់ថ្មី", "New Password")}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6E6E73] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showForgotPassword ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder={t("យ៉ាងតិច ៦ តួអក្សរ", "At least 6 characters")}
                    value={forgotNewPassword}
                    onChange={(e) => setForgotNewPassword(e.target.value)}
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(!showForgotPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6E6E73] hover:text-[#1D1D1F] cursor-pointer"
                  >
                    {showForgotPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[13.5px] font-medium text-[#1D1D1F] mb-1.5">
                  {t("បញ្ជាក់លេខសម្ងាត់ថ្មី", "Confirm New Password")}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6E6E73] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showForgotPassword ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder={t("បញ្ចូលលេខសម្ងាត់ថ្មីម្តងទៀត", "Re-enter new password")}
                    value={forgotConfirmPassword}
                    onChange={(e) => setForgotConfirmPassword(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-full bg-[#1D1D1F] hover:bg-black disabled:opacity-60 text-white font-semibold text-[14.5px] transition-colors flex items-center justify-center gap-2 cursor-pointer"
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

              <div className="flex items-center justify-between text-[13px] font-medium pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setForgotStep("EMAIL");
                    setErrorMsg("");
                    setSuccessMsg("");
                  }}
                  className="text-[#6E6E73] hover:text-[#1D1D1F] cursor-pointer"
                >
                  ← {t("ប្តូរអ៊ីមែល", "Change email")}
                </button>
                <button
                  type="button"
                  onClick={handleSendResetOtp}
                  disabled={isSubmitting}
                  className="text-[#0071E3] hover:underline cursor-pointer disabled:opacity-50"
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
                <label className="block text-[13.5px] font-medium text-[#1D1D1F] mb-1.5">
                  {t("ឈ្មោះពេញ *", "Full Name *")}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#6E6E73] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    placeholder={t("ឧ. សុខ វិបុល", "e.g. Sok Vibol")}
                    value={regFullName}
                    onChange={(e) => setRegFullName(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[13.5px] font-medium text-[#1D1D1F]">
                    {t("លេខទូរស័ព្ទ *", "Phone Number *")}
                  </label>
                  {regPhone.length > 0 && (
                    <span
                      className={`text-[12px] font-medium ${
                        isPhoneValid ? "text-emerald-600" : "text-amber-600"
                      }`}
                    >
                      {isPhoneValid ? t("✓ ត្រឹមត្រូវ", "✓ Valid") : t("យ៉ាងតិច ៨ ខ្ទង់", "Min 8 digits")}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#6E6E73] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    required
                    autoComplete="tel"
                    placeholder={t("ឧ. 012 888 999", "e.g. 012 888 999")}
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    className={`${inputClass} font-mono`}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[13.5px] font-medium text-[#1D1D1F]">
                    {t("អ៊ីមែល", "Email Address")}
                  </label>
                  <span className="text-[12px] text-[#86868B]">{t("ស្រេចចិត្ត", "Optional")}</span>
                </div>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#6E6E73] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    autoComplete="email"
                    placeholder="name@example.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    className={`${inputClass} ${
                      regEmail && !isEmailValid ? "border-rose-400 focus:border-rose-500" : ""
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[13.5px] font-medium text-[#1D1D1F] mb-1.5">
                  {t("លេខសម្ងាត់ *", "Password *")}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6E6E73] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showRegPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder={t("យ៉ាងតិច ៦ តួអក្សរ", "At least 6 characters")}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6E6E73] hover:text-[#1D1D1F] cursor-pointer"
                  >
                    {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {regPassword.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    <div className="grid grid-cols-3 gap-1.5">
                      {[1, 2, 3].map((lvl) => (
                        <div
                          key={lvl}
                          className={`h-1 rounded-full transition-colors ${
                            passwordStrength.score >= lvl
                              ? passwordStrength.score === 1
                                ? "bg-amber-400"
                                : passwordStrength.score === 2
                                  ? "bg-[#0071E3]"
                                  : "bg-emerald-500"
                              : "bg-[#E5E5EA]"
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-3 text-[12px]">
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          passwordStrength.hasMinLen ? "text-emerald-600" : "text-[#86868B]"
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" /> {t("៦+ តួអក្សរ", "6+ characters")}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          passwordStrength.hasNumOrSymbol ? "text-emerald-600" : "text-[#86868B]"
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" /> {t("មានលេខ ឬនិមិត្តសញ្ញា", "Number or symbol")}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[13.5px] font-medium text-[#1D1D1F]">
                    {t("បញ្ជាក់លេខសម្ងាត់ *", "Confirm Password *")}
                  </label>
                  {regConfirmPassword.length > 0 && (
                    <span
                      className={`text-[12px] font-medium ${
                        passwordsMatch ? "text-emerald-600" : "text-rose-500"
                      }`}
                    >
                      {passwordsMatch ? t("✓ ត្រូវគ្នា", "✓ Matched") : t("មិនទាន់ត្រូវគ្នា", "Does not match")}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#6E6E73] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    autoComplete="new-password"
                    placeholder={t("បញ្ចូលលេខសម្ងាត់ម្តងទៀត", "Re-enter password")}
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6E6E73] hover:text-[#1D1D1F] cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 rounded-full bg-[#1D1D1F] hover:bg-black disabled:opacity-60 text-white font-semibold text-[14.5px] transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2"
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
          <div className="pt-3 border-t border-[#E5E5EA]">
            <button
              type="button"
              onClick={handleDemoAccount}
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-full bg-[#F5F5F7] hover:bg-[#E8E8ED] text-[#1D1D1F] text-[13.5px] font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{t("ចូលគណនីតេស្តសាកល្បង", "Quick Demo Login")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerAuthModal;
