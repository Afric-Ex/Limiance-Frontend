import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { api } from "@/src/lib/axios";

export type DisplayCurrency = "USD" | "EUR" | "GBP" | "NGN" | "USDT";

export const DISPLAY_CURRENCIES: readonly DisplayCurrency[] = [
  "USD",
  "EUR",
  "GBP",
  "NGN",
  "USDT",
];

const FALLBACK_RATES: Record<DisplayCurrency, number> = {
  USD: 1,
  USDT: 1,
  NGN: 1600,
  EUR: 0.92,
  GBP: 0.79,
};

const CURRENCY_SYMBOLS: Record<DisplayCurrency, string> = {
  USD: "$",
  USDT: "$",
  NGN: "₦",
  EUR: "€",
  GBP: "£",
};

interface DisplayCurrencyState {
  currency: DisplayCurrency;
  setCurrency: (currency: DisplayCurrency) => void;
}

import { useUserStore } from "@/src/stores/user-store";

function getScopedStorageKey(): string {
  const uid = useUserStore.getState().user?.id;
  return uid ? `limiance_display_currency:${uid}` : "limiance_display_currency:anon";
}

export const useDisplayCurrencyStore = create<DisplayCurrencyState>()(
  persist(
    (set) => ({
      currency: "USD",
      setCurrency: (currency) => {
        try {
          if (typeof window !== "undefined") {
            window.localStorage.setItem(getScopedStorageKey(), currency);
          }
        } catch {
          // Ignore storage access errors
        }
        set({ currency });
      },
    }),
    {
      name: "limiance-display-currency",
      storage: createJSONStorage(() => localStorage),
      merge: (_persisted, current) => {
        let scoped: string | null = null;
        try {
          scoped = typeof window !== "undefined" ? window.localStorage.getItem(getScopedStorageKey()) : null;
        } catch {
          // Storage may be unavailable.
        }
        return {
          ...current,
          currency: DISPLAY_CURRENCIES.includes(scoped as DisplayCurrency)
            ? (scoped as DisplayCurrency)
            : "USD",
        };
      },
    }
  )
);

if (typeof window !== "undefined") {
  let prevUserId = useUserStore.getState().user?.id ?? null;
  useUserStore.subscribe((state) => {
    const nextUserId = state.user?.id ?? null;
    if (nextUserId === prevUserId) return;
    prevUserId = nextUserId;
    let nextCurrency: DisplayCurrency = "USD";
    try {
      const key = nextUserId
        ? `limiance_display_currency:${nextUserId}`
        : "limiance_display_currency:anon";
      const saved = window.localStorage.getItem(key);
      if (DISPLAY_CURRENCIES.includes(saved as DisplayCurrency)) {
        nextCurrency = saved as DisplayCurrency;
      }
    } catch {
      // Ignore storage access errors
    }
    useDisplayCurrencyStore.setState({ currency: nextCurrency });
  });
}

async function fetchUsdFxRate(target: DisplayCurrency): Promise<number> {
  if (target === "USD" || target === "USDT") return 1;
  try {
    const res = await api.post("trading/conversion_rate", {
      baseCurrency: "USDT",
      quoteCurrency: target,
      amount: "1",
    });
    const raw =
      res?.data?.data?.rate ??
      res?.data?.data?.convertedAmount ??
      res?.data?.rate ??
      res?.data?.convertedAmount;
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  } catch {
    // Fall back to static reference rate
  }
  return FALLBACK_RATES[target] ?? 1;
}

export function useDisplayCurrency() {
  const currency = useDisplayCurrencyStore((s) => s.currency);
  const setCurrency = useDisplayCurrencyStore((s) => s.setCurrency);

  const { data: rateData } = useQuery({
    queryKey: ["display-currency-rate", currency],
    queryFn: () => fetchUsdFxRate(currency),
    enabled: currency !== "USD" && currency !== "USDT",
    staleTime: 60_000,
    retry: 1,
  });

  const rate =
    currency === "USD" || currency === "USDT"
      ? 1
      : rateData ?? FALLBACK_RATES[currency] ?? 1;

  const convertFromUsd = useCallback(
    (usdAmount: number | string | null | undefined): number => {
      const n = Number(usdAmount ?? 0);
      if (!Number.isFinite(n)) return 0;
      return n * rate;
    },
    [rate]
  );

  return useMemo(
    () => ({
      currency,
      setCurrency,
      rate,
      symbol: CURRENCY_SYMBOLS[currency] ?? "$",
      convertFromUsd,
    }),
    [currency, setCurrency, rate, convertFromUsd]
  );
}
