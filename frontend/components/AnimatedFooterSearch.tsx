"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Search } from "lucide-react";
import { useLanguage } from "./LanguageContext";

interface AnimatedFooterSearchProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export const AnimatedFooterSearch: React.FC<AnimatedFooterSearchProps> = ({
  value,
  onChange,
  onSubmit,
}) => {
  const { t } = useLanguage();
  const [focused, setFocused] = useState(false);
  const [typedText, setTypedText] = useState("");

  const prompts = useMemo(
    () => [
      t("ស្វែងរក Toyota Camry...", "Search Toyota Camry..."),
      t("ស្វែងរក BMW M4...", "Search BMW M4..."),
      t("ស្វែងរករថយន្ត EV & Hybrid...", "Search EV & Hybrid..."),
      t("ស្វែងរក Porsche 911...", "Search Porsche 911..."),
    ],
    [t]
  );

  useEffect(() => {
    if (value || focused) return;
    let promptIdx = 0;
    let charIdx = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;

    const tick = () => {
      const current = prompts[promptIdx] || "";
      if (!deleting) {
        charIdx += 1;
        setTypedText(current.slice(0, charIdx));
        if (charIdx >= current.length) {
          deleting = true;
          timer = setTimeout(tick, 1700);
          return;
        }
        timer = setTimeout(tick, 65);
      } else {
        charIdx -= 1;
        setTypedText(current.slice(0, Math.max(0, charIdx)));
        if (charIdx <= 0) {
          deleting = false;
          promptIdx = (promptIdx + 1) % prompts.length;
          timer = setTimeout(tick, 350);
          return;
        }
        timer = setTimeout(tick, 35);
      }
    };

    timer = setTimeout(tick, 250);
    return () => clearTimeout(timer);
  }, [prompts, value, focused]);

  return (
    <form onSubmit={onSubmit} className="w-full max-w-xs relative pt-1">
      {!value && !focused && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-4 right-10 top-[calc(50%+2px)] -translate-y-1/2 text-[13px] text-[#86868B] truncate select-none"
        >
          {typedText}
          <span className="inline-block w-[1.5px] h-3.5 bg-[#0071E3]/70 ml-0.5 align-middle animate-pulse" />
        </span>
      )}
      <input
        type="text"
        aria-label={t("ស្វែងរកតាមម៉ាក ឬម៉ូដែល", "Search make or model")}
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value)}
        placeholder={focused ? t("ស្វែងរកតាមម៉ាក ឬម៉ូដែល...", "Search make or model...") : ""}
        className="w-full h-10 pl-4 pr-10 rounded-full bg-white text-[#1D1D1F] placeholder:text-[#86868B] text-[13px] border border-[#E5E5EA] focus:outline-none focus:border-[#0071E3] focus:ring-2 focus:ring-[#0071E3]/15 transition-all"
      />
      <button
        type="submit"
        aria-label="Search cars"
        className="absolute right-3 top-[calc(50%+2px)] -translate-y-1/2 text-[#6E6E73] hover:text-[#0071E3] cursor-pointer transition-colors"
      >
        <Search className="w-4 h-4" />
      </button>
    </form>
  );
};

export default AnimatedFooterSearch;

