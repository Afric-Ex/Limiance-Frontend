"use client";

import { Loader } from "@mantine/core";
import { modals } from "@mantine/modals";
import {
  MdOutlineClose,
  MdOutlineAccountBalanceWallet,
  MdSearch,
  MdCheck,
} from "react-icons/md";
import { useState, useEffect, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { userKeys, userService } from "@/src/services/user";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { buildSettingsPayload } from "@/src/lib/user-settings";
import { successNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler } from "@/src/lib/error-handler";
import type {
  LimDiscountMarket,
  LimDiscountPairSelection,
} from "@/src/types/settings";

const feeToggles = [
  {
    key: "useLIMToPayFees",
    title: "Use LIM to pay fees",
    desc: "Enjoy 25% discount on trading fees",
  },
  {
    key: "useLIMToPayMarginFees",
    title: "Use LIM to pay Margin interests",
    desc: "Enjoy 5% discount on margin fees",
  },
  {
    key: "useLIMToPayFuturesFees",
    title: "Use LIM to pay USDⓈ-M Futures fees",
    desc: "Enjoy 10% discount on futures fees",
  },
] as const;

const marketTabs: { key: LimDiscountMarket; label: string }[] = [
  { key: "spot", label: "Spot" },
  { key: "margin", label: "Margin" },
  { key: "futures", label: "Futures" },
];

type FeeToggleKey = (typeof feeToggles)[number]["key"];
type FeeToggles = Record<FeeToggleKey, boolean>;

const EMPTY_SELECTION: LimDiscountPairSelection = {
  spot: [],
  margin: [],
  futures: [],
};

const toPairList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];

const normalizeSelection = (raw: unknown): LimDiscountPairSelection => {
  const source = (raw ?? {}) as Record<string, unknown>;
  return {
    spot: toPairList(source.spot),
    margin: toPairList(source.margin),
    futures: toPairList(source.futures),
  };
};

const samePair = (a: string, b: string) =>
  a.trim().toUpperCase() === b.trim().toUpperCase();

const formatDiscount = (raw: unknown): string | null => {
  const value = String(raw ?? "").trim();
  if (!value) return null;
  return value.endsWith("%") ? value : `${value}%`;
};

const formatFeeRate = (raw: unknown): string => {
  const n = Number(raw);
  if (!Number.isFinite(n)) return "—";
  return `${(n * 100).toFixed(4).replace(/\.?0+$/, "")}%`;
};

export const FeeDeduction = () => {
  const queryClient = useQueryClient();

  // Fee deduction toggles live on the full settings document.
  const { data: settingsData, isLoading: settingsLoading } = useQuery({
    queryKey: userKeys.settings,
    queryFn: () => userService.getSettings(),
    select: (res: any) => res.data ?? res,
  });

  // Selected pairs + admin-configured eligible pairs come from the dedicated
  // endpoint, which also carries each pair's LIM discount percentage.
  const {
    data: pairSettings,
    isLoading: pairsLoading,
    isError: pairsError,
  } = useQuery({
    queryKey: userKeys.limDiscountPairs,
    queryFn: () => userService.getLimDiscountPairs(),
    select: (res: any) => res.data ?? res,
    retry: false,
  });

  const { data: feeTier } = useQuery({
    queryKey: tradingKeys.userFeeTier,
    queryFn: () => tradingService.userFeeTier(),
    select: (res: any) => res?.data ?? res,
    staleTime: 60_000,
    retry: false,
    throwOnError: false,
  });

  const [tradeFeeDeductions, setTradeFeeDeductions] = useState<FeeToggles>({
    useLIMToPayFees: false,
    useLIMToPayFuturesFees: false,
    useLIMToPayMarginFees: false,
  });
  const [selectedPairs, setSelectedPairs] =
    useState<LimDiscountPairSelection>(EMPTY_SELECTION);
  const [activeMarket, setActiveMarket] = useState<LimDiscountMarket>("spot");
  const [pairSearch, setPairSearch] = useState("");

  useEffect(() => {
    const deductions = settingsData?.tradeFeeDeductions;
    if (!deductions) return;
    setTradeFeeDeductions({
      useLIMToPayFees: Boolean(deductions.useLIMToPayFees),
      useLIMToPayMarginFees: Boolean(deductions.useLIMToPayMarginFees),
      useLIMToPayFuturesFees: Boolean(deductions.useLIMToPayFuturesFees),
    });
  }, [settingsData]);

  useEffect(() => {
    if (!pairSettings) return;
    setSelectedPairs(normalizeSelection(pairSettings.limDiscountPairs));
  }, [pairSettings]);

  const pairsAvailable = Boolean(pairSettings) && !pairsError;

  const availableForMarket = useMemo(() => {
    const list = pairSettings?.availablePairs?.[activeMarket];
    return Array.isArray(list) ? list : [];
  }, [pairSettings, activeMarket]);

  const filteredPairs = useMemo(() => {
    const query = pairSearch.trim().toLowerCase();
    if (!query) return availableForMarket;
    return availableForMarket.filter(
      (pair) =>
        pair.symbol.toLowerCase().includes(query) ||
        String(pair.base ?? "").toLowerCase().includes(query) ||
        String(pair.quote ?? "").toLowerCase().includes(query)
    );
  }, [availableForMarket, pairSearch]);

  const toggle = (key: FeeToggleKey) => {
    setTradeFeeDeductions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const togglePair = (symbol: string) => {
    setSelectedPairs((prev) => {
      const current = prev[activeMarket];
      const isSelected = current.some((pair) => samePair(pair, symbol));
      return {
        ...prev,
        [activeMarket]: isSelected
          ? current.filter((pair) => !samePair(pair, symbol))
          : [...current, symbol],
      };
    });
  };

  const { mutate: saveFeeDeductions, isPending } = useMutation({
    mutationFn: async () => {
      const tradePatch = {
        ...tradeFeeDeductions,
        ...(pairsAvailable ? { limDiscountPairs: selectedPairs } : {}),
      };

      const requests: Promise<unknown>[] = [
        userService.updateSettings(
          buildSettingsPayload(settingsData, { tradeFeeDeductions: tradePatch })
        ),
      ];

      // Only sync the dedicated pair endpoint when we actually loaded the
      // current selection, otherwise we'd risk overwriting it with an empty one.
      if (pairsAvailable) {
        requests.push(
          userService.updateLimDiscountPairs({
            spot: selectedPairs.spot,
            margin: selectedPairs.margin,
            futures: selectedPairs.futures,
          })
        );
      }

      await Promise.all(requests);
    },
    onSuccess: () => {
      successNotification("Fee deduction settings updated");
      queryClient.invalidateQueries({ queryKey: userKeys.settings });
      queryClient.invalidateQueries({ queryKey: userKeys.limDiscountPairs });
      modals.closeAll();
    },
    onError: (e: any) => errorMessageHandler(e),
  });

  if (settingsLoading || pairsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <Loader color="blue" />
      </div>
    );
  }

  const activeSelection = selectedPairs[activeMarket] ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
            <MdOutlineAccountBalanceWallet size={22} />
          </div>
          <div className="flex flex-col gap-0.5">
            <h4 className="text-[var(--text-title)] font-bold text-[var(--color-text-primary)]">Fee Deduction</h4>
            <p className="text-[var(--text-caption)] text-[var(--color-text-secondary)]">Use LIM to reduce trading costs</p>
          </div>
        </div>
        <button
          onClick={() => modals.closeAll()}
          className="w-9 h-9 rounded-lg flex items-center justify-center bg-white/[0.04] hover:bg-white/[0.08] transition-all active:scale-95 text-white/60 hover:text-white shrink-0"
        >
          <MdOutlineClose size={18} />
        </button>
      </div>

      <div className="h-px bg-white/[0.06]" />

      {feeTier && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h5 className="text-[var(--text-body)] font-semibold text-[var(--color-text-primary)]">Trading fee rates</h5>
            <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-semibold text-white/60">
              VIP {feeTier.tier ?? feeTier.tier_level ?? 0}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
              <div className="text-[var(--text-caption)] text-[var(--color-text-secondary)]">Maker</div>
              <div className="font-mono text-[var(--text-body)] font-bold text-[var(--color-text-primary)]">
                {formatFeeRate(feeTier.maker_rate_effective ?? feeTier.makerRateEffective)}
              </div>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
              <div className="text-[var(--text-caption)] text-[var(--color-text-secondary)]">Taker</div>
              <div className="font-mono text-[var(--text-body)] font-bold text-[var(--color-text-primary)]">
                {formatFeeRate(feeTier.taker_rate_effective ?? feeTier.takerRateEffective)}
              </div>
            </div>
          </div>
          <p className="text-[var(--text-caption)] text-[var(--color-text-secondary)]">
            {feeTier.lim_discount_eligible ?? feeTier.limDiscountEligible
              ? "LIM fee discount is available for your account."
              : "LIM fee discount is not available for your account."}
          </p>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {feeToggles.map(({ key, title, desc }) => {
          const isOn = tradeFeeDeductions[key];
          return (
            <div
              key={key}
              className="px-4 py-3.5 flex justify-between items-start border-white/[0.06] border rounded-xl bg-white/[0.02] hover:border-white/[0.10] transition-all"
            >
              <div className="flex flex-col gap-1 flex-1">
                <span className="text-[var(--text-body)] font-semibold text-[var(--color-text-primary)]">{title}</span>
                <span className="text-[var(--text-caption)] text-[var(--color-text-secondary)] leading-tight">{desc}</span>
              </div>
              <button
                onClick={() => toggle(key)}
                aria-pressed={isOn}
                className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ml-4 ${
                  isOn ? "bg-primary-strong" : "bg-white/[0.12]"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform duration-200 ${
                    isOn ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h5 className="text-[var(--text-body)] font-semibold text-[var(--color-text-primary)]">LIM discount pairs</h5>
            <p className="text-[var(--text-caption)] text-[var(--color-text-secondary)]">
              Choose which eligible pairs use your LIM discount.
            </p>
          </div>
        </div>

        {pairsError ? (
          <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-3 text-[var(--text-caption)] text-amber-100/80">
            Discount pair settings are unavailable right now. Your fee toggles can
            still be saved.
          </div>
        ) : (
          <>
            <div className="flex items-center gap-1.5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-1">
              {marketTabs.map(({ key, label }) => {
                const isActive = activeMarket === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setActiveMarket(key);
                      setPairSearch("");
                    }}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-[var(--text-caption)] font-semibold transition-colors ${
                      isActive
                        ? "bg-primary-strong text-white"
                        : "text-white/55 hover:bg-white/[0.05] hover:text-white"
                    }`}
                  >
                    {label}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        isActive ? "bg-white/20 text-white" : "bg-white/[0.08] text-white/60"
                      }`}
                    >
                      {selectedPairs[key].length}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <MdSearch
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-white/35"
              />
              <input
                type="search"
                value={pairSearch}
                onChange={(event) => setPairSearch(event.target.value)}
                placeholder="Search pairs"
                aria-label="Search discount pairs"
                className="h-9 w-full rounded-lg border border-white/[0.08] bg-black/20 pl-9 pr-3 text-[var(--text-caption)] text-white outline-none placeholder:text-white/30 focus:border-primary/60"
              />
            </div>

            {filteredPairs.length === 0 ? (
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-6 text-center text-[var(--text-caption)] text-white/45">
                {availableForMarket.length === 0
                  ? `No ${activeMarket} pairs have LIM discounts enabled.`
                  : "No pairs match your search."}
              </div>
            ) : (
              <div className="flex max-h-[260px] flex-col gap-1.5 overflow-y-auto pr-1">
                {filteredPairs.map((pair) => {
                  const eligible = pair.lim_discount_enabled !== false;
                  const isSelected = activeSelection.some((item) =>
                    samePair(item, pair.symbol)
                  );
                  const discount = formatDiscount(pair.lim_discount_pct);
                  return (
                    <button
                      key={pair.symbol}
                      type="button"
                      disabled={!eligible}
                      aria-pressed={isSelected}
                      onClick={() => togglePair(pair.symbol)}
                      className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
                        !eligible
                          ? "cursor-not-allowed border-white/[0.04] bg-white/[0.01] opacity-50"
                          : isSelected
                            ? "border-primary/40 bg-primary/[0.08]"
                            : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.14]"
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          isSelected
                            ? "border-primary-strong bg-primary-strong text-white"
                            : "border-white/[0.18] bg-transparent text-transparent"
                        }`}
                      >
                        <MdCheck size={13} />
                      </span>
                      <span className="flex-1 truncate text-[var(--text-body)] font-semibold text-[var(--color-text-primary)]">
                        {pair.symbol}
                      </span>
                      {discount ? (
                        <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                          {discount} off
                        </span>
                      ) : !eligible ? (
                        <span className="shrink-0 text-[10px] font-medium text-white/35">
                          Not eligible
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      <div className="h-px bg-white/[0.06] mt-2" />

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => modals.closeAll()}
          className="h-[var(--size-input-standard)] rounded-xl bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.08] text-[var(--color-text-primary)] font-semibold text-[var(--text-body)] transition-all active:scale-[0.98]"
        >
          Cancel
        </button>
        <button
          onClick={() => saveFeeDeductions()}
          disabled={isPending}
          className="h-[var(--size-input-standard)] rounded-xl bg-primary-strong hover:bg-primary hover:shadow-[var(--shadow-glow-primary)] text-white font-semibold text-[var(--text-body)] transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {isPending && <Loader size="xs" color="white" />}
          Save Changes
        </button>
      </div>
    </div>
  );
};
