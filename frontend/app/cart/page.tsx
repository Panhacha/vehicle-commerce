import React, { Suspense } from "react";
import type { Metadata } from "next";
import UnifiedCheckout from "@/components/UnifiedCheckout";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Shopping Cart & Checkout | VehicleHub Cambodia",
  description: "Unified Full-Screen Cart and Checkout for Vehicles. Complete your reservation or full purchase with Bakong KHQR.",
};

export default function CartPage() {
  return (
    <>
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#f8fafc] dark:bg-[#090d16] flex items-center justify-center">
            <div className="w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
          </div>
        }
      >
        <UnifiedCheckout />
      </Suspense>
      <SiteFooter />
    </>
  );
}
