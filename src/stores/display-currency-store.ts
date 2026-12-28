import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { create } from "zustand";
import { api } from "@/src/lib/axios";
import { useUserStore } from "@/src/stores/user-store";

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

function readUserCurrency(userId: string | undefined | null): DisplayCurrency {
  if (!userId || typeof window === "undefined") return "USD";
  try {
    const saved = window.localStorage.getItem(`limiance_display_currency:${userId}`);
    if (DISPLAY_CURRENCIES.includes(saved as DisplayCurrency)) {
      return saved as DisplayCurrency;
    }
  } catch {
    // Ignore storage access errors
  }
  return "USD";
}

export const useDisplayCurrencyStore = create<DisplayCurrencyState>()((set) => ({
  currency: readUserCurrency(useUserStore.getState().user?.id),
  setCurrency: (currency) => {
    const uid = useUserStore.getState().user?.id;
    if (uid && typeof window !== "undefined") {
      try {
        window.localStorage.setItem(`limiance_display_currency:${uid}`, currency);
      } catch {
        // Ignore storage access errors
      }
    }
    set({ currency });
  },
}));

if (typeof window !== "undefined") {
  let prevUserId = useUserStore.getState().user?.id ?? null;
  useUserStore.subscribe((state) => {
    const nextUserId = state.user?.id ?? null;
    if (nextUserId === prevUserId) return;
    prevUserId = nextUserId;
    useDisplayCurrencyStore.setState({ currency: readUserCurrency(nextUserId) });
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
