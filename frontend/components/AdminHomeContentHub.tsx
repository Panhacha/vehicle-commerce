"use client";

import React, { useState } from "react";
import { Image as ImageIcon, Grid, Sparkles, Video } from "lucide-react";
import { useLanguage } from "./LanguageContext";
import { AdminBannersManager } from "./AdminBannersManager";
import { AdminFeaturedCardsManager } from "./AdminFeaturedCardsManager";
import { AdminTestimonialsManager } from "./AdminTestimonialsManager";
import { AdminAboutMediaManager } from "./AdminAboutMediaManager";

type HubTab = "banners" | "popular" | "reviews" | "about";

interface AdminHomeContentHubProps {
  token: string;
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
  initialTab?: HubTab;
}

export const AdminHomeContentHub: React.FC<AdminHomeContentHubProps> = ({
  token,
  onSuccess,
  onError,
  initialTab = "banners",
}) => {
  const { t } = useLanguage();
  const [tab, setTab] = useState<HubTab>(initialTab);
  const [visited, setVisited] = useState<Set<HubTab>>(() => new Set([initialTab]));

  const switchTab = (next: HubTab) => {
    setTab(next);
    setVisited((prev) => {
      if (prev.has(next)) return prev;
      const copy = new Set(prev);
      copy.add(next);
      return copy;
    });
  };

  const tabs: Array<{ id: HubTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "banners", label: t("Banner ស្លាយ (Hero)", "Hero Banners"), icon: ImageIcon },
    { id: "popular", label: t("រថយន្តពេញនិយម (4 កាត)", "Popular Vehicles"), icon: Grid },
    { id: "about", label: t("Banner អំពីយើង (រូប/វីដេអូ)", "About Banner"), icon: Video },
    { id: "reviews", label: t("មតិយោបល់អតិថិជន", "Customer Reviews"), icon: Sparkles },
  ];

  return (
    <div className="space-y-5">
      {/* Unified Sub-Tab Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2 flex flex-wrap items-center gap-2">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => switchTab(item.id)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                active
                  ? "bg-[#7C3AED] text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Keep visited tabs mounted so drafts/uploads never reset when switching */}
      {visited.has("banners") && (
        <div className={tab === "banners" ? "" : "hidden"}>
          <AdminBannersManager token={token} onSuccess={onSuccess} onError={onError} />
        </div>
      )}

      {visited.has("popular") && (
        <div className={tab === "popular" ? "" : "hidden"}>
          <AdminFeaturedCardsManager token={token} onSuccess={onSuccess} onError={onError} />
        </div>
      )}

      {visited.has("about") && (
        <div className={tab === "about" ? "" : "hidden"}>
          <AdminAboutMediaManager token={token} onSuccess={onSuccess} onError={onError} />
        </div>
      )}

      {visited.has("reviews") && (
        <div className={tab === "reviews" ? "" : "hidden"}>
          <AdminTestimonialsManager token={token} onSuccess={onSuccess} onError={onError} />
        </div>
      )}
    </div>
  );
};

