"use client";

import { useMemo } from "react";
import { Loader } from "@mantine/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { userKeys, userService } from "@/src/services/user";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { buildSettingsPayload } from "@/src/lib/user-settings";
import { useLimWallet } from "@/src/hooks/use-lim-wallet";
import { useRiskLimits } from "@/src/hooks/use-risk-limits";
import { successNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler } from "@/src/lib/error-handler";
import type { LimDiscountMarket } from "@/src/types/settings";

const MASTER_TOGGLE_KEY: Record<LimDiscountMarket, string> = {
  spot: "useLIMToPayFees",
  margin: "useLIMToPayMarginFees",
  futures: "useLIMToPayFuturesFees",
};

const MARKET_LABEL: Record<LimDiscountMarket, string> = {
  spot: "Spot",
  margin: "Margin",
  futures: "Futures",
};

const normalizeSymbol = (value: string) =>
  value.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();

const formatPctRate = (raw: unknown): string => {
  const n = Number(raw);
  if (!Number.isFinite(n)) return "—";
  return `${(n * 100).toFixed(4).replace(/\.?0+$/, "")}%`;
};

const formatDiscount = (raw: unknown): string | null => {
  const value = String(raw ?? "").trim();
  if (!value) return null;
  return value.endsWith("%") ? value : `${value}%`;
};

const formatBalance = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: 4 });

function MiniToggle({
  checked,
  disabled,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${
        checked ? "bg-primary-strong" : "bg-white/[0.12]"
      } ${disabled ? "cursor-not-allowed opacity-40" : ""}`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
  );
}

/**
 * Trading-screen banner that surfaces the LIM fee discount and lets the user
 * opt the pair they are about to trade in or out of it, Bybit-style: a master
 * per-market toggle plus a per-pair override for the active symbol.
 */
export function LimDiscountBanner({
  market,
  pair,
}: {
  market: LimDiscountMarket;
  pair: string;
}) {
  const queryClient = useQueryClient();
  const marketLabel = MARKET_LABEL[market];
  const masterKey = MASTER_TOGGLE_KEY[market];

  const { data: pairSettings, isLoading: pairsLoading, isError: pairsError } =
    useQuery({
      queryKey: userKeys.limDiscountPairs,
      queryFn: () => userService.getLimDiscountPairs(),
      select: (res: any) => res.data ?? res,
      retry: false,
    });

  const { data: settingsData } = useQuery({
    queryKey: userKeys.settings,
    queryFn: () => userService.getSettings(),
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

  const lim = useLimWallet();
  const limits = useRiskLimits(true);

  const tier = feeTier?.tier ?? 0;
  const maker = formatPctRate(
    feeTier?.maker_rate_effective ?? feeTier?.makerRateEffective
  );
  const taker = formatPctRate(
    feeTier?.taker_rate_effective ?? feeTier?.takerRateEffective
  );

  const collarText =
    market === "spot" && limits.spot
      ? `Max $${Number(limits.spot.max_notional || 0).toLocaleString()} · Collar ${(Number(limits.spot.fat_finger_pct || 0) * 100).toFixed(0)}%`
      : market === "margin" && limits.margin
        ? `Liq ${limits.margin.liquidation_threshold}x · Call ${limits.margin.call_threshold}x`
        : market === "futures" && limits.exposure
          ? `Max Exp $${Number(limits.exposure.max_total_exposure_usd || 0).toLocaleString()} · Max Lev ${limits.exposure.max_leverage}x`
          : null;

  const available = useMemo(() => {
    const list = pairSettings?.availablePairs?.[market];
    return Array.isArray(list) ? list : [];
  }, [pairSettings, market]);

  const pairConfig = useMemo(() => {
    const target = normalizeSymbol(pair);
    return (
      available.find((item: any) => {
        const symbol = normalizeSymbol(String(item?.symbol ?? ""));
        const composed = normalizeSymbol(
          `${item?.base ?? ""}${item?.quote ?? ""}`
        );
        return symbol === target || composed === target;
      }) ?? null
    );
  }, [available, pair]);

  const selection: string[] = pairSettings?.limDiscountPairs?.[market] ?? [];
  const masterOn = Boolean(pairSettings?.[masterKey]);
  const eligible = pairConfig ? pairConfig.lim_discount_enabled !== false : false;
  const selected = pairConfig
    ? selection.some(
        (s) => normalizeSymbol(String(s)) === normalizeSymbol(String(pairConfig.symbol))
      )
    : false;
  const discount = pairConfig ? formatDiscount(pairConfig.lim_discount_pct) : null;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: userKeys.limDiscountPairs });
    queryClient.invalidateQueries({ queryKey: userKeys.settings });
    queryClient.invalidateQueries({ queryKey: tradingKeys.userFeeTier });
  };

  // Keep the pair selection in sync on both settings documents (app_settings
  // stores tradeFeeDeductions including limDiscountPairs).
  const selectionPatch = pairSettings
    ? { limDiscountPairs: pairSettings.limDiscountPairs }
    : {};

  const { mutate: toggleMaster, isPending: masterPending } = useMutation({
    mutationFn: (next: boolean) =>
      userService.updateSettings(
        buildSettingsPayload(settingsData, {
          tradeFeeDeductions: {
            ...selectionPatch,
            [masterKey]: next,
          },
        })
      ),
    onSuccess: (_res, next) => {
      successNotification(`LIM fee discount ${next ? "enabled" : "disabled"} for ${marketLabel}`);
      invalidate();
    },
    onError: (e) => errorMessageHandler(e),
  });

  const { mutate: togglePair, isPending: pairPending } = useMutation({
    mutationFn: async (next: boolean) => {
      if (!pairConfig) return;
      const requests: Promise<unknown>[] = [
        userService.updateLimDiscountPairs({
          marketType: market,
          pair: String(pairConfig.symbol),
          enabled: next,
        }),
      ];
      // Applying a pair implies the master toggle, so switch it on too.
      if (next && !masterOn) {
        requests.push(
          userService.updateSettings(
            buildSettingsPayload(settingsData, {
              tradeFeeDeductions: {
                ...selectionPatch,
                [masterKey]: true,
              },
            })
          )
        );
      }
      await Promise.all(requests);
    },
    onSuccess: (_res, next) => {
      successNotification(
        next
          ? `LIM discount applied to ${pairConfig?.symbol ?? pair}`
          : `LIM discount removed from ${pairConfig?.symbol ?? pair}`
      );
      invalidate();
    },
    onError: (e) => errorMessageHandler(e),
  });

  const lowBalance = masterOn && eligible && selected && lim.available <= 0;

  return (
    <div className="mt-2 flex flex-col gap-1.5 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-2 text-[11px] text-white/60">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wide text-white/70">
            LIM Fee Discount
          </span>
          {eligible && discount && (
            <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
              {discount} off
            </span>
          )}
        </span>
        <MiniToggle
          checked={masterOn}
          disabled={masterPending}
          onChange={(next) => toggleMaster(next)}
          ariaLabel={`Use LIM to pay ${marketLabel} fees`}
        />
      </div>

      <div className="flex items-center justify-between font-mono tabular-nums text-white/60">
        <span>
          VIP {tier} · M {maker} / T {taker}
        </span>
        <span className="flex items-center gap-1">
          {lim.isLoading ? (
            <Loader size={10} color="gray" />
          ) : (
            <>
              <span className="text-white/35">LIM</span>
              {formatBalance(lim.available)}
            </>
          )}
        </span>
      </div>

      {pairsLoading ? (
        <div className="flex justify-center py-1">
          <Loader size={12} color="gray" />
        </div>
      ) : pairsError || !pairSettings ? (
        <div className="border-t border-white/[0.05] pt-1.5 text-white/40">
          LIM discount settings are unavailable right now.
        </div>
      ) : pairConfig ? (
        <div className="flex items-center justify-between gap-2 border-t border-white/[0.05] pt-1.5">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="truncate font-semibold text-white/80">
              {String(pairConfig.symbol)}
            </span>
            {!eligible ? (
              <span className="shrink-0 rounded bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-white/40">
                Not eligible
              </span>
            ) : selected ? (
              <span className="shrink-0 text-[10px] text-primary">
                {masterOn ? "Discount applied" : "Turn on to apply"}
              </span>
            ) : (
              <span className="shrink-0 text-[10px] text-white/40">
                Not applied
              </span>
            )}
          </span>
          <MiniToggle
            checked={selected}
            disabled={!eligible || pairPending}
            onChange={(next) => togglePair(next)}
            ariaLabel={`Apply LIM discount to ${pairConfig.symbol}`}
          />
        </div>
      ) : (
        <div className="border-t border-white/[0.05] pt-1.5 text-white/40">
          LIM discount isn&apos;t available on {pair}.
        </div>
      )}

      {lowBalance && (
        <div className="text-[10px] text-amber-300/80">
          Add LIM to your account to receive this discount.
        </div>
      )}

      {collarText && (
        <div className="flex items-center justify-between border-t border-white/[0.05] pt-1.5 text-[10px] text-white/40">
          <span>Risk Limits</span>
          <span className="font-mono tabular-nums">{collarText}</span>
        </div>
      )}
    </div>
  );
}
