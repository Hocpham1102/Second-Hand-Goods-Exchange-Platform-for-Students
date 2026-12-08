"use client";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { api, errorMessage } from "@/lib/api";

export function useApi<T>(path: string | null) {
  const { user, loading: authLoading } = useAuth();
  const identity = user?.id ?? 0;
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    data?: T;
    error?: string;
  }>();
  const key = `${identity}:${revision}:${path}`;

  useEffect(() => {
    if (!path || authLoading) return;
    let active = true;
    api<T>(path).then(
      (data) => {
        if (active) setResult({ key, data });
      },
      (error) => {
        if (active) setResult({ key, error: errorMessage(error) });
      },
    );
    return () => {
      active = false;
    };
  }, [path, key, authLoading]);

  const reload = useCallback(() => setRevision((value) => value + 1), []);
  return {
    data: result?.key === key ? result.data : undefined,
    error: result?.key === key ? result.error : undefined,
    loading: !!path && (authLoading || result?.key !== key),
    reload,
  };
}
