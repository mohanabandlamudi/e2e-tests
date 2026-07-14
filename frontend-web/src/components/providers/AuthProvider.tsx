"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/resources/auth/auth.hooks";
import { storageService } from "@/services/storageService/storageService";

import { PageLoader } from "@/components/shared/PageLoader/PageLoader";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { isLoading, hydrateFromStorage, setLoading } = useAuthStore();

  const initializeAuth = async () => {
    try {
      const [userInfo, cookieAuth] = await Promise.all([
        storageService.getUserInfo(),
        storageService.getCookieAuthSession(),
      ]);

      if (userInfo && cookieAuth) {
        hydrateFromStorage(userInfo);
      } else {
        setLoading(false);
      }
    } catch (error) {
      console.error("Failed to initialize auth:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    initializeAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isLoading) {
    return <PageLoader />;
  }

  return <>{children}</>;
}
