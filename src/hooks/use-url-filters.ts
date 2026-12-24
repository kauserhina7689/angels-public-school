"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function useUrlFilters<T extends Record<string, string>>(defaults: T) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Keep a stable string key for defaults keys
  const keys = useMemo(() => Object.keys(defaults) as (keyof T)[], [defaults]);

  const filters = useMemo(() => {
    const next = { ...defaults };
    for (const key of keys) {
      const paramVal = searchParams.get(key as string);
      if (paramVal !== null) {
        next[key] = paramVal as T[keyof T];
      }
    }
    return next;
  }, [defaults, keys, searchParams]);

  const setFilters = useCallback(
    (patch: Partial<T>) => {
      const currentQs = searchParams.toString();
      const params = new URLSearchParams(currentQs);

      for (const [k, v] of Object.entries(patch)) {
        const key = k as keyof T;
        const val = v as string | undefined;
        if (!val || val === defaults[key]) {
          params.delete(k);
        } else {
          params.set(k, val);
        }
      }

      const nextQs = params.toString();
      if (nextQs === currentQs) return;

      router.replace(nextQs ? `${pathname}?${nextQs}` : pathname, { scroll: false });
    },
    [defaults, pathname, router, searchParams]
  );

  const setFilter = useCallback(
    <K extends keyof T>(key: K, value: T[K]) => {
      setFilters({ [key]: value } as unknown as Partial<T>);
    },
    [setFilters]
  );

  const resetFilters = useCallback(() => {
    const currentQs = searchParams.toString();
    const params = new URLSearchParams(currentQs);
    for (const key of keys) {
      params.delete(key as string);
    }
    const nextQs = params.toString();
    if (nextQs === currentQs) return;
    router.replace(nextQs ? `${pathname}?${nextQs}` : pathname, { scroll: false });
  }, [keys, pathname, router, searchParams]);

  return { filters, setFilters, setFilter, resetFilters };
}
