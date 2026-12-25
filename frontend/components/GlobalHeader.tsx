"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";

/**
 * GlobalHeader renders the signature DriveX Topbar & Navigation Bar
 * across all customer pages (/ , /shop , /checkout , /cart , etc.)
 * and automatically hides itself on admin routes.
 */
export function GlobalHeader() {
  const pathname = usePathname();

  // Hide customer web navbar completely on admin management portal
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  return <Navbar />;
}

export default GlobalHeader;

