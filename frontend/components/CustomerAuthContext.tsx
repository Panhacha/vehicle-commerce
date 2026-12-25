"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { API_BASE } from "@/lib/api";

export interface CustomerUser {
  id: string;
  username: string;
  email: string;
  full_name: string;
  phone: string;
  avatar_url?: string;
  role: string;
  status: string;
  address?: string;
  national_id?: string;
  preferred_branch_id?: string;
  created_at?: string;
}

export interface UpdateProfilePayload {
  full_name: string;
  phone: string;
  email?: string;
  address?: string;
  national_id?: string;
  preferred_branch_id?: string;
}

interface CustomerAuthContextType {
  customer: CustomerUser | null;
  token: string | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  authModalPrompt: string;
  login: (identifier: string, pass: string) => Promise<{ success: boolean; error?: string; needsPhone?: boolean }>;
  loginWithGoogle: (credential: string) => Promise<{ success: boolean; error?: string; needsPhone?: boolean }>;
  register: (fullName: string, phone: string, email: string, pass: string) => Promise<{ success: boolean; error?: string; needsPhone?: boolean }>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<{ success: boolean; error?: string }>;
  updateAvatar: (avatarUrl: string) => Promise<{ success: boolean; error?: string }>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string; message?: string }>;
  openAuthModal: (callback?: () => void, promptMessage?: string) => void;
  closeAuthModal: () => void;
  executePendingAction: () => void;
}

const CustomerAuthContext = createContext<CustomerAuthContextType | undefined>(undefined);

const STORAGE_USER_KEY = "drivex_customer_user";
const STORAGE_TOKEN_KEY = "drivex_customer_token";

export const CustomerAuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [customer, setCustomer] = useState<CustomerUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalPrompt, setAuthModalPrompt] = useState("");
  const [pendingCallback, setPendingCallback] = useState<(() => void) | null>(null);

  // Restore session from localStorage on mount
  useEffect(() => {
    try {
      const storedUser = localStorage.getItem(STORAGE_USER_KEY);
      const storedToken = localStorage.getItem(STORAGE_TOKEN_KEY);
      if (storedUser && storedToken) {
        setCustomer(JSON.parse(storedUser));
        setToken(storedToken);
      }
    } catch (err) {
      // Storage error
    } finally {
      setIsLoading(false);
    }
  }, []);

  const openAuthModal = useCallback((callback?: () => void, promptMessage?: string) => {
    setAuthModalPrompt(
      promptMessage || "ដើម្បីធ្វើការកក់ ឬកុម្ម៉ង់រថយន្ត សូមចូលគណនី ឬចុះឈ្មោះបង្កើតគណនីជាមុនសិន!"
    );
    if (callback) {
      setPendingCallback(() => callback);
    } else {
      setPendingCallback(null);
    }
    setIsAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
    setPendingCallback(null);
  }, []);

  const executePendingAction = useCallback(() => {
    if (pendingCallback) {
      const cb = pendingCallback;
      setPendingCallback(null);
      cb();
    }
  }, [pendingCallback]);

  const login = async (identifier: string, pass: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/auth/customer/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password: pass
        })
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json.error || "លេខទូរស័ព្ទ អ៊ីមែល ឬលេខសម្ងាត់មិនត្រឹមត្រូវ" };
      }

      const userObj = json.user as CustomerUser;
      const userToken = json.token as string;

      setCustomer(userObj);
      setToken(userToken);

      try {
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(userObj));
        localStorage.setItem(STORAGE_TOKEN_KEY, userToken);
      } catch (e) {
        // storage fallback
      }

      setIsAuthModalOpen(false);
      executePendingAction();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || "មិនអាចភ្ជាប់ទៅកាន់ប្រព័ន្ធបានទេ" };
    }
  };

  const register = async (
    fullName: string,
    phone: string,
    email: string,
    pass: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch(`${API_BASE}/auth/customer/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          password: pass
        })
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { success: false, error: json.error || "ការចុះឈ្មោះមិនបានជោគជ័យ សូមពិនិត្យព័ត៌មានឡើងវិញ" };
      }

      const userObj = json.user as CustomerUser;
      const userToken = json.token as string;

      setCustomer(userObj);
      setToken(userToken);

      try {
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(userObj));
        localStorage.setItem(STORAGE_TOKEN_KEY, userToken);
      } catch (e) {
        // storage fallback
      }

      setIsAuthModalOpen(false);
      executePendingAction();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || "មិនអាចភ្ជាប់ទៅកាន់ប្រព័ន្ធបានទេ" };
    }
  };

  const loginWithGoogle = async (credential: string) => {
    try {
      const res = await fetch(`${API_BASE}/auth/customer/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential }),
      });
      const json = await res.json();
      if (!res.ok) {
        return { success: false, error: json.error || "មិនអាចចូលជាមួយ Google បានទេ" };
      }

      const userObj = json.user as CustomerUser;
      const userToken = json.token as string;
      setCustomer(userObj);
      setToken(userToken);

      try {
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(userObj));
        localStorage.setItem(STORAGE_TOKEN_KEY, userToken);
      } catch {
        // storage fallback
      }

      const needsPhone = !userObj.phone || !userObj.phone.trim();
      if (!needsPhone) {
        setIsAuthModalOpen(false);
        executePendingAction();
      }
      return { success: true, needsPhone };
    } catch (err: any) {
      return { success: false, error: err.message || "មិនអាចភ្ជាប់ទៅកាន់ប្រព័ន្ធបានទេ" };
    }
  };

  const logout = useCallback(() => {
    setCustomer(null);
    setToken(null);
    try {
      localStorage.removeItem(STORAGE_USER_KEY);
      localStorage.removeItem(STORAGE_TOKEN_KEY);
    } catch (e) {
      // storage fallback
    }
  }, []);

  const persistUser = useCallback((userObj: CustomerUser) => {
    setCustomer(userObj);
    try {
      localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(userObj));
    } catch {
      // storage fallback
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const activeToken = token || (typeof window !== "undefined" ? localStorage.getItem(STORAGE_TOKEN_KEY) : null);
    if (!activeToken) return;
    try {
      const res = await fetch(`${API_BASE}/customer/profile`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (res.status === 401) {
        logout();
        return;
      }
      if (!res.ok) return;
      const json = await res.json();
      if (json?.data) {
        setCustomer((prev) => {
          const merged: CustomerUser = {
            ...(json.data as CustomerUser),
            avatar_url: (json.data as CustomerUser).avatar_url || prev?.avatar_url || "",
          };
          try {
            localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(merged));
          } catch {}
          return merged;
        });
      }
    } catch {
      // keep existing local state if network temporarily unavailable
    }
  }, [token, logout, persistUser]);

  useEffect(() => {
    if (token) {
      refreshProfile();
    }
  }, [token, refreshProfile]);

  const updateProfile = useCallback(
    async (payload: UpdateProfilePayload): Promise<{ success: boolean; error?: string }> => {
      const activeToken = token || (typeof window !== "undefined" ? localStorage.getItem(STORAGE_TOKEN_KEY) : null);
      if (!activeToken) {
        return { success: false, error: "សូមចូលគណនីជាមុនសិន" };
      }
      try {
        const res = await fetch(`${API_BASE}/customer/profile`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${activeToken}`,
          },
          body: JSON.stringify(payload),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { success: false, error: json.error || "មិនអាចរក្សាទុកព័ត៌មានបានទេ" };
        }
        if (json?.data) {
          persistUser(json.data as CustomerUser);
          if (json.data.preferred_branch_id) {
            try {
              localStorage.setItem("drivex_selected_branch_id", JSON.stringify(json.data.preferred_branch_id));
              window.dispatchEvent(
                new CustomEvent("drivex-branch-change", { detail: json.data.preferred_branch_id })
              );
            } catch {}
          }
        }
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message || "មិនអាចភ្ជាប់ទៅកាន់ប្រព័ន្ធបានទេ" };
      }
    },
    [token, persistUser]
  );

  const updateAvatar = useCallback(
    async (avatarUrl: string) => {
      if (!token) return { success: false, error: "សូមចូលគណនីជាមុនសិន" };
      try {
        const res = await fetch(`${API_BASE}/customer/avatar`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ avatar_url: avatarUrl }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          return {
            success: false,
            error:
              json.error ||
              (res.status === 404
                ? "សូម Restart backend (api.exe) ជាមុនសិន"
                : "មិនអាចរក្សាទុករូបភាពបានទេ"),
          };
        }
        setCustomer((prev) => {
          if (!prev) return prev;
          const updated = { ...prev, avatar_url: avatarUrl };
          try {
            localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(updated));
          } catch {}
          return updated;
        });
        return { success: true };
      } catch (err: any) {
        return { success: false, error: err.message || "មិនអាចភ្ជាប់ទៅម៉ាស៊ីនបម្រើបានទេ" };
      }
    },
    [token]
  );

  const changePassword = useCallback(
    async (
      currentPassword: string,
      newPassword: string
    ): Promise<{ success: boolean; error?: string; message?: string }> => {
      const activeToken = token || (typeof window !== "undefined" ? localStorage.getItem(STORAGE_TOKEN_KEY) : null);
      if (!activeToken) {
        return { success: false, error: "សូមចូលគណនីជាមុនសិន" };
      }
      try {
        const res = await fetch(`${API_BASE}/customer/password`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${activeToken}`,
          },
          body: JSON.stringify({
            current_password: currentPassword,
            new_password: newPassword,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { success: false, error: json.error || "ប្តូរលេខសម្ងាត់មិនបានជោគជ័យ" };
        }
        return { success: true, message: json.message || "ប្តូរលេខសម្ងាត់ជោគជ័យ!" };
      } catch (err: any) {
        return { success: false, error: err.message || "មិនអាចភ្ជាប់ទៅកាន់ប្រព័ន្ធបានទេ" };
      }
    },
    [token]
  );

  return (
    <CustomerAuthContext.Provider
      value={{
        customer,
        token,
        isLoggedIn: !!customer,
        isLoading,
        isAuthModalOpen,
        authModalPrompt,
        login,
        loginWithGoogle,
        register,
        logout,
        refreshProfile,
        updateProfile,
        updateAvatar,
        changePassword,
        openAuthModal,
        closeAuthModal,
        executePendingAction
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
};

export const useCustomerAuth = () => {
  const context = useContext(CustomerAuthContext);
  if (!context) {
    throw new Error("useCustomerAuth must be used within a CustomerAuthProvider");
  }
  return context;
};

