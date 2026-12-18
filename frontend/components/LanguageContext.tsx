"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { Globe } from "lucide-react";

export type AppLanguage = "km" | "en";

interface LanguageContextType {
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  toggleLang: () => void;
  t: (km: string, en: string) => string;
}

const STORAGE_LANG_KEY = "drivex_language_v1";

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLanguage>("km");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_LANG_KEY);
      if (saved === "km" || saved === "en") {
        setLangState(saved);
        document.documentElement.lang = saved;
      }
    } catch {}
  }, []);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, next);
      document.documentElement.lang = next;
    } catch {}
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => {
      const next: AppLanguage = prev === "km" ? "en" : "km";
      try {
        window.localStorage.setItem(STORAGE_LANG_KEY, next);
        document.documentElement.lang = next;
      } catch {}
      return next;
    });
  }, []);

  const t = useCallback(
    (km: string, en: string) => (lang === "km" ? km : en),
    [lang]
  );

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
};

interface LanguageToggleProps {
  variant?: "dark" | "light";
  compact?: boolean;
}

export const LanguageToggle: React.FC<LanguageToggleProps> = ({
  variant = "dark",
  compact = false,
}) => {
  const { lang, setLang } = useLanguage();

  const wrapperClass =
    variant === "dark"
      ? "inline-flex items-center bg-white/10 border border-white/15 rounded-lg p-0.5 text-[11px] font-bold"
      : "inline-flex items-center bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-0.5 text-[11px] font-bold";

  const activeClass =
    variant === "dark"
      ? "bg-amber-400 text-slate-950 font-black shadow-2xs"
      : "bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 font-black shadow-2xs";

  const inactiveClass =
    variant === "dark"
      ? "text-slate-300 hover:text-white"
      : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white";

  return (
    <div className={wrapperClass} role="group" aria-label="Language switcher">
      {!compact && (
        <Globe
          className={`w-3.5 h-3.5 mx-1.5 shrink-0 ${
            variant === "dark" ? "text-slate-300" : "text-slate-500"
          }`}
        />
      )}
      <button
        type="button"
        onClick={() => setLang("km")}
        className={`px-2 py-1 rounded-md transition-all cursor-pointer ${
          lang === "km" ? activeClass : inactiveClass
        }`}
      >
        ខ្មែរ
      </button>
      <button
        type="button"
        onClick={() => setLang("en")}
        className={`px-2 py-1 rounded-md transition-all cursor-pointer ${
          lang === "en" ? activeClass : inactiveClass
        }`}
      >
        EN
      </button>
    </div>
  );
};
