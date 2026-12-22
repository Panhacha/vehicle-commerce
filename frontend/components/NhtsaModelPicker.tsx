"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Car, ChevronDown, Search, X } from "lucide-react";
import { NhtsaModel, fetchVehicleThumbnail } from "@/lib/nhtsa";
import { MOCK_PRODUCTS } from "./mockData";
import { useLanguage } from "./LanguageContext";

interface NhtsaModelPickerProps {
  make: string;
  year: number;
  models: NhtsaModel[];
  onSelect: (modelName: string, previewImageUrl: string | null) => void;
}

const getMockImageForModel = (make: string, model: string): string | null => {
  const bLower = make.toLowerCase();
  const mLower = model.toLowerCase();
  const match = MOCK_PRODUCTS.find(
    (mp) =>
      mp.brand.toLowerCase() === bLower &&
      (mp.model.toLowerCase() === mLower || mp.name.toLowerCase().includes(mLower))
  );
  return match?.images?.[0] || null;
};

const ModelOptionRow: React.FC<{
  make: string;
  year: number;
  model: NhtsaModel;
  onPick: (name: string, imgUrl: string | null) => void;
}> = ({ make, year, model, onPick }) => {
  const mockImg = getMockImageForModel(make, model.name);
  const [thumb, setThumb] = useState<string | null>(mockImg);

  useEffect(() => {
    if (mockImg) {
      setThumb(mockImg);
      return;
    }
    let alive = true;
    fetchVehicleThumbnail(make, model.name).then((url) => {
      if (alive && url) setThumb(url);
    });
    return () => {
      alive = false;
    };
  }, [make, model.name, mockImg]);

  return (
    <button
      type="button"
      onClick={() => onPick(model.name, thumb)}
      className="w-full px-3 py-2 flex items-center gap-3 hover:bg-[#F5F5F7] text-left transition-colors cursor-pointer rounded-xl"
    >
      <div className="w-16 h-10 rounded-lg bg-[#F5F5F7] border border-[#E5E5EA] flex items-center justify-center overflow-hidden shrink-0">
        {thumb ? (
          <img
            src={thumb}
            alt={`${make} ${model.name}`}
            loading="lazy"
            className="w-full h-full object-contain"
          />
        ) : (
          <Car className="w-4 h-4 text-[#86868B]" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-bold text-[#1D1D1F] truncate">
          {make} {model.name}
        </div>
        <div className="text-[11px] text-[#6E6E73]">
          {year}
        </div>
      </div>
    </button>
  );
};

export const NhtsaModelPicker: React.FC<NhtsaModelPickerProps> = ({
  make,
  year,
  models,
  onSelect,
}) => {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [pickedName, setPickedName] = useState("");
  const [pickedImg, setPickedImg] = useState<string | null>(null);

  useEffect(() => {
    setPickedName("");
    setPickedImg(null);
    setQuery("");
  }, [make, year, models]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? models.filter((m) => m.name.toLowerCase().includes(q))
      : models;
    // Cap rendered thumbnail rows to keep Wikipedia lookups fast & clean
    return list.slice(0, 24);
  }, [models, query]);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-3 py-2 rounded-xl border border-[#0071E3]/40 bg-white flex items-center justify-between gap-2 text-left cursor-pointer hover:border-[#0071E3] transition-colors"
      >
        <span className="flex items-center gap-2.5 min-w-0">
          {pickedImg ? (
            <img
              src={pickedImg}
              alt={pickedName}
              className="w-10 h-6 rounded object-contain bg-[#F5F5F7] shrink-0"
            />
          ) : (
            <Car className="w-4 h-4 text-[#1D1D1F] shrink-0" />
          )}
          <span className="text-xs font-bold text-[#1D1D1F] truncate">
            {pickedName
              ? `${make} ${pickedName} (${year})`
              : t(
                  `ជ្រើសរើសម៉ូដែល (${models.length} ម៉ូដែល) — មានរូប & ឈ្មោះ`,
                  `Select a model (${models.length} found) with photo & name`
                )}
          </span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[#6E6E73] shrink-0 transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white border border-[#E5E5EA] rounded-2xl shadow-[0_18px_45px_rgba(0,0,0,0.14)] overflow-hidden">
          <div className="p-2 border-b border-[#E5E5EA] flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-[#86868B] shrink-0 ml-1" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("ស្វែងរកម៉ូដែល...", "Filter models...")}
              className="flex-1 bg-transparent text-xs font-medium text-[#1D1D1F] outline-none"
              autoFocus
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="p-1 text-[#86868B] hover:text-[#1D1D1F] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-64 overflow-y-auto p-1.5 space-y-0.5 sidebar-scroll">
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-xs text-[#6E6E73]">
                {t("រកមិនឃើញម៉ូដែលទេ", "No matching models")}
              </div>
            ) : (
              filtered.map((m) => (
                <ModelOptionRow
                  key={m.id}
                  make={make}
                  year={year}
                  model={m}
                  onPick={(name, imgUrl) => {
                    setPickedName(name);
                    setPickedImg(imgUrl);
                    setOpen(false);
                    onSelect(name, imgUrl);
                  }}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

