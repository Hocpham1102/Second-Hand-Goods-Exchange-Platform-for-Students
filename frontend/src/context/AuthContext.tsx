"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { AuthUser, UserProfile, authApi, userApi } from "@/lib/api";

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  isLoading: boolean;
  isAdmin: boolean;
  login: (studentCode: string, password: string) => Promise<void>;
  register: (data: {
    studentCode: string;
    password: string;
    fullName: string;
    email?: string;
    phone?: string;
    universityName?: string;
    campus?: string;
  }) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUserProfile = async () => {
    try {
      const res = await userApi.getProfile();
      if (res.success && res.data) {
        setUser(res.data);
      }
    } catch {
      localStorage.removeItem("token");
      setToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const savedToken = localStorage.getItem("token");
    if (savedToken) {
      setToken(savedToken);
      fetchUserProfile();
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = async (studentCode: string, password: string) => {
    const res = await authApi.login({ studentCode, password });
    if (res.success && res.data) {
      const authToken = res.data.token || "";
      localStorage.setItem("token", authToken);
      setToken(authToken);
      await fetchUserProfile();
    }
  };

  const register = async (data: {
    studentCode: string;
    password: string;
    fullName: string;
    email?: string;
    phone?: string;
    universityName?: string;
    campus?: string;
  }) => {
    const res = await authApi.register(data);
    if (res.success && res.data) {
      const authToken = res.data.token || "";
      localStorage.setItem("token", authToken);
      setToken(authToken);
      await fetchUserProfile();
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  };

  const refreshUser = async () => {
    await fetchUserProfile();
  };

  const isAdmin = user?.role === "ROLE_ADMIN";

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isAdmin,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
