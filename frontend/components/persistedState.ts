"use client";

import { useState, useEffect, useRef, Dispatch, SetStateAction } from "react";

export function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or private mode storage errors
  }
}

export function removeStorage(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {}
}

/**
 * SSR-safe useState backed by localStorage.
 * Restores persisted value on mount without causing hydration mismatches
 * and avoids overwriting stored data before initial hydration completes.
 */
export function usePersistedState<T>(
  key: string,
  defaultValue: T
): [T, Dispatch<SetStateAction<T>>, boolean] {
  const [state, setState] = useState<T>(defaultValue);
  const [hydrated, setHydrated] = useState(false);
  const skipNextWrite = useRef(true);

  useEffect(() => {
    const stored = readStorage<T>(key, defaultValue);
    setState(stored);
    setHydrated(true);
    // Allow subsequent user updates to write to storage
    skipNextWrite.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!hydrated || skipNextWrite.current) return;
    writeStorage(key, state);
  }, [key, state, hydrated]);

  return [state, setState, hydrated];
}

export interface SavedVehicleItem {
  id: string;
  name: string;
  brand: string;
  year: number;
  base_price: number;
  body_type?: string;
  imageUrl: string;
  savedAt: string;
}

const WISHLIST_STORAGE_KEY = "drivex_saved_vehicles_v1";
const WISHLIST_EVENT = "drivex-wishlist-change";

export function useSavedVehicles() {
  const [savedItems, setSavedItems] = useState<SavedVehicleItem[]>([]);

  useEffect(() => {
    const sync = () => {
      setSavedItems(readStorage<SavedVehicleItem[]>(WISHLIST_STORAGE_KEY, []));
    };
    sync();
    window.addEventListener(WISHLIST_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(WISHLIST_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const isSaved = (id: string) => savedItems.some((it) => it.id === id);

  const toggleSave = (item: Omit<SavedVehicleItem, "savedAt">) => {
    const current = readStorage<SavedVehicleItem[]>(WISHLIST_STORAGE_KEY, []);
    const exists = current.some((it) => it.id === item.id);
    const next = exists
      ? current.filter((it) => it.id !== item.id)
      : [{ ...item, savedAt: new Date().toISOString() }, ...current];
    writeStorage(WISHLIST_STORAGE_KEY, next);
    setSavedItems(next);
    window.dispatchEvent(new CustomEvent(WISHLIST_EVENT));
    return !exists;
  };

  const removeSaved = (id: string) => {
    const current = readStorage<SavedVehicleItem[]>(WISHLIST_STORAGE_KEY, []);
    const next = current.filter((it) => it.id !== id);
    writeStorage(WISHLIST_STORAGE_KEY, next);
    setSavedItems(next);
    window.dispatchEvent(new CustomEvent(WISHLIST_EVENT));
  };

  return { savedItems, isSaved, toggleSave, removeSaved };
}

