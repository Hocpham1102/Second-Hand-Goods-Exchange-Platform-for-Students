"use client";

import React from "react";
import {
  useAuth as useRootAuth,
  type RegisterInput,
} from "@/components/auth/AuthProvider";
import type { UserProfile } from "@/lib/api";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function useAuth() {
  const {
    user,
    token,
    loading,
    isAdmin,
    loginWithCredentials,
    register,
    logout,
    refresh,
  } = useRootAuth();

  return {
    user,
    token,
    isLoading: loading,
    isAdmin,
    login: (studentCode: string, password: string): Promise<UserProfile | null> =>
      loginWithCredentials(studentCode, password),
    register: (data: RegisterInput) => register(data),
    logout,
    refreshUser: refresh,
  };
}
