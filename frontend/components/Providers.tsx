"use client";

import React, { useEffect } from "react";
import { CartProvider } from "./CartContext";
import { CustomerAuthProvider } from "./CustomerAuthContext";
import { CustomerAuthModal } from "./CustomerAuthModal";
import { LanguageProvider } from "./LanguageContext";

export const Providers: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => {
          regs.forEach((reg) => reg.unregister());
        })
        .catch(() => {});
    }
  }, []);

  return (
    <LanguageProvider>
      <CustomerAuthProvider>
        <CartProvider>
          {children}
          <CustomerAuthModal />
        </CartProvider>
      </CustomerAuthProvider>
    </LanguageProvider>
  );
};

export default Providers;
