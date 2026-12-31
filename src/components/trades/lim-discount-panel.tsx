"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Loader } from "@mantine/core";
import { modals } from "@mantine/modals";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  MdLocalFireDepartment,
  MdCardGiftcard,
  MdCalculate,
  MdStar,
  MdStarBorder,
} from "react-icons/md";
import { userKeys, userService } from "@/src/services/user";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { buildSettingsPayload } from "@/src/lib/user-settings";
import { useLimWallet } from "@/src/hooks/use-lim-wallet";
import { successNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { DEFAULT_MODAL_SETTINGS } from "@/src/utils/constants";
import {
  FAVORITES_QUERY_KEY,
  getFavoriteSymbols,
  isFavoriteSymbol,
} from "@/src/lib/trading-favorites";
import type {
  LimDiscountMarket,
  LimDiscountPairsSettings,
  TradeFeeDeductions,
} from "@/src/types/settings";
import { openTradingCalculator } from "./trading-panel";
import { MarginCollateralView } from "@/src/components/trades/margin-collateral-view";
import { MarginToolsPanel } from "@/src/components/trades/margin-tools-panel";
import {
  DEFAULT_MARKET_PRECISION,
  type MarketPrecisionRules,
} from "@/src/utils/market-precision";

const MASTER_SETTING: Record<
  LimDiscountMarket,
  keyof Omit<TradeFeeDeductions, "limDiscountPairs">
> = {
  spot: "useLIMToPayFees",
  margin: "useLIMToPayMarginFees",
  futures: "useLIMToPayFuturesFees",
};

const normalizeSymbol = (symbol: string) =>
  symbol.replace(/[\/_-]/g, "").trim().toUpperCase();

const formatRate = (raw: unknown) => {
  const rate = Number(raw);
  return Number.isFinite(rate) ? `${(rate * 100).toFixed(4).replace(/\.?0+$/, "")}%` : "—";
};

const formatBalance = (value: number) =>
  value.toLocaleString("en-US", { maximumFractionDigits: 4 });

export interface LimDiscountMarginContext {
  marketPrice?: number | null;
  leverage?: number;
  tradeMode?: "cross" | "isolated";
  precision?: MarketPrecisionRules;
}

export interface LimDiscountPanelProps {
  market: LimDiscountMarket;
  pair: string;
  marginContext?: LimDiscountMarginContext;
}

export function LimDiscountPanel({
  market,
  pair,
  marginContext,
}: LimDiscountPanelProps) {
  const t = useTranslations("Trading");
  const marketsT = useTranslations("Markets");
  const queryClient = useQueryClient();
  const lim = useLimWallet();
  const normalizedPair = normalizeSymbol(pair);
  const [marginTab, setMarginTab] = useState<"collateral" | "tools">("collateral");
  const isMargin = market === "margin";
  const needsMarginSettings =
    isMargin &&
    (marginContext?.leverage === undefined ||
      marginContext?.tradeMode === undefined);

  const {
    data: pairSettings,
    isLoading: pairsLoading,
    isError: pairsError,
    refetch: refetchPairs,
  } = useQuery({
    queryKey: userKeys.limDiscountPairs,
    queryFn: () => userService.getLimDiscountPairs(),
    select: (response: any) => response.data ?? response,
    retry: false,
  });

  const {
    data: settingsData,
    isLoading: settingsLoading,
    isError: settingsError,
    refetch: refetchSettings,
  } = useQuery({
    queryKey: userKeys.settings,
    queryFn: () => userService.getSettings(),
    select: (response: any) => response.data ?? response,
    retry: false,
  });

  const {
    data: feeTier,
    isError: feeTierError,
    refetch: refetchFeeTier,
  } = useQuery({
    queryKey: tradingKeys.userFeeTier,
    queryFn: () => tradingService.userFeeTier(),
    select: (response: any) => response?.data ?? response,
    staleTime: 60_000,
    retry: false,
    throwOnError: false,
  });

  const {
    data: favoriteData,
    isLoading: favoritesLoading,
    isError: favoritesError,
    refetch: refetchFavorites,
  } = useQuery({
    queryKey: FAVORITES_QUERY_KEY,
    queryFn: () => tradingService.getFavorites(),
    staleTime: 30_000,
    retry: false,
  });

  const { data: marginSettings } = useQuery({
    queryKey: tradingKeys.marginSettings,
    queryFn: () => tradingService.fetchMarginSettings(),
    select: (res: any) => res?.data ?? res,
    retry: false,
    throwOnError: false,
    enabled: needsMarginSettings,
  });

  const fallbackMode = String(
    marginSettings?.mode ??
      marginSettings?.margin_mode ??
      marginSettings?.trade_mode ??
      marginSettings?.marginMode ??
      "cross"
  ).toLowerCase();
  const effectiveMarginMode: "cross" | "isolated" =
    marginContext?.tradeMode ?? (fallbackMode === "isolated" ? "isolated" : "cross");
  const serverLeverage = Number(
    marginSettings?.max_leverage ??
      marginSettings?.maxLeverage ??
      marginSettings?.leverage
  );
  const effectiveMarginLeverage =
    marginContext?.leverage ??
    (Number.isFinite(serverLeverage) && serverLeverage > 0 ? serverLeverage : 1);
  const effectiveMarginRules = marginContext?.precision ?? DEFAULT_MARKET_PRECISION;

  const favorites = useMemo(() => getFavoriteSymbols(favoriteData), [favoriteData]);
  const isFavorite = isFavoriteSymbol(favorites, pair);

  const pairConfig = (pairSettings as LimDiscountPairsSettings | undefined)?.availablePairs?.[market]
    ?.find((candidate) => normalizeSymbol(candidate.symbol) === normalizedPair);
  const pairSelected = (pairSettings as LimDiscountPairsSettings | undefined)?.limDiscountPairs?.[market]
    ?.some((selected) => normalizeSymbol(selected) === normalizedPair) ?? false;
  const marketEnabled = Boolean(
    (pairSettings as LimDiscountPairsSettings | undefined)?.[MASTER_SETTING[market]]
  );
  const discountEnabled = pairSelected && marketEnabled;
  const discount = Number(pairConfig?.lim_discount_pct);
  const discountLabel = Number.isFinite(discount) && discount > 0
    ? `${(discount <= 1 ? discount * 100 : discount).toFixed(2).replace(/\.?0+$/, "")}%`
    : null;

  const { mutate: togglePairDiscount, isPending: discountPending } = useMutation({
    mutationFn: async (next: boolean) => {
      const currentSettings = pairSettings as LimDiscountPairsSettings | undefined;
      if (!settingsData || !currentSettings || !pairConfig || pairConfig.lim_discount_enabled === false) {
        throw new Error("Pair-specific LIM discount settings are unavailable.");
      }

      const selectedPairs = currentSettings.limDiscountPairs[market] ?? [];
      const nextPairs = next
        ? [...new Set([...selectedPairs, pairConfig.symbol])]
        : selectedPairs.filter((selected) => normalizeSymbol(selected) !== normalizedPair);
      const shouldEnableMarket = next
        ? true
        : nextPairs.length > 0 && marketEnabled;
      const deductionsPatch: Partial<TradeFeeDeductions> = {
        [MASTER_SETTING[market]]: shouldEnableMarket,
      };

      await Promise.all([
        userService.updateLimDiscountPairs({
          marketType: market,
          pair: pairConfig.symbol,
          enabled: next,
        }),
        userService.updateSettings(
          buildSettingsPayload(settingsData, { tradeFeeDeductions: deductionsPatch })
        ),
      ]);
      return next;
    },
    onSuccess: (enabled) => {
      successNotification(
        enabled ? `LIM discount enabled for ${pair}` : `LIM discount disabled for ${pair}`
      );
    },
    onError: (error) => errorMessageHandler(error),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: userKeys.limDiscountPairs });
      void queryClient.invalidateQueries({ queryKey: userKeys.settings });
      void queryClient.invalidateQueries({ queryKey: tradingKeys.userFeeTier });
    },
  });

  const { mutate: toggleFavorite, isPending: favoritePending } = useMutation({
    mutationFn: (next: boolean) =>
      next ? tradingService.addFavorite(pair) : tradingService.removeFavorite(pair),
    onSuccess: (_data, added) => {
      successNotification(added ? marketsT("favoriteAdded") : marketsT("favoriteRemoved"));
      void queryClient.invalidateQueries({ queryKey: FAVORITES_QUERY_KEY });
    },
    onError: (error) => errorMessageHandler(error),
  });

  const marketLabel = market[0].toUpperCase() + market.slice(1);
  const maker = formatRate(feeTier?.maker_rate_effective ?? feeTier?.makerRateEffective);
  const taker = formatRate(feeTier?.taker_rate_effective ?? feeTier?.takerRateEffective);
  const discountUnavailable =
    pairsError || settingsError || !pairConfig || pairConfig.lim_discount_enabled === false;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/[0.08] bg-black/20 p-3">
        <div>
          <div className="text-[10px] uppercase tracking-wide text-white/40">Maker</div>
          <div className="mt-1 font-mono text-sm font-bold text-white">{maker}</div>
        </div>
        <div className="border-l border-white/[0.08] pl-3">
          <div className="text-[10px] uppercase tracking-wide text-white/40">Taker</div>
          <div className="mt-1 font-mono text-sm font-bold text-white">{taker}</div>
        </div>
      </div>
      {feeTierError && (
        <p className="text-[11px] text-error-1">
          Couldn’t load maker/taker rates.
          <button type="button" onClick={() => void refetchFeeTier()} className="ml-1 underline">
            Retry
          </button>
        </p>
      )}

      <div className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-bold text-white">LIM fee discount</div>
            <div className="mt-1 truncate text-[11px] text-white/45">
              {marketLabel} · {pair}
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-primary/10 px-2 py-1 text-[10px] font-semibold text-primary">
            {discountLabel ? `${discountLabel} off` : "Pair settings"}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white/85">Pay this pair’s fees in LIM</div>
            <div className="mt-1 text-[10px] text-white/40">
              LIM balance: {formatBalance(lim.available)}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={discountEnabled}
            aria-label={`Use LIM to pay ${marketLabel} fees for ${pair}`}
            disabled={discountPending || pairsLoading || settingsLoading || discountUnavailable}
            onClick={() => togglePairDiscount(!discountEnabled)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
              discountEnabled ? "bg-primary-strong" : "bg-white/[0.12]"
            } disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {discountPending ? (
              <Loader size={12} color="white" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />
            ) : (
              <span
                className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                  discountEnabled ? "translate-x-5" : "translate-x-0"
                }`}
              />
            )}
          </button>
        </div>

        {pairsLoading || settingsLoading ? (
          <div className="flex items-center gap-2 text-[11px] text-white/45">
            <Loader size={13} color="gray" />
            Loading pair settings…
          </div>
        ) : pairsError || settingsError ? (
          <p className="text-[11px] text-error-1">
            Couldn’t load LIM discount settings. Try again.
            <button
              type="button"
              onClick={() => void Promise.all([refetchPairs(), refetchSettings()])}
              className="ml-1 underline"
            >
              Retry
            </button>
          </p>
        ) : !pairConfig || pairConfig.lim_discount_enabled === false ? (
          <p className="text-[11px] text-white/45">
            Pair-specific LIM discount isn’t available for {pair} in {marketLabel}.
          </p>
        ) : (
          <p className="text-[11px] text-white/45">
            Only {pair} in {marketLabel} is affected by this setting.
          </p>
        )}
      </div>

      <div className="h-px bg-white/[0.12]" />

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => {
            modals.closeAll();
            openTradingCalculator(pair, t("tradingCalculator"));
          }}
          className="flex min-h-[72px] flex-col items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-2 text-[11px] font-semibold text-white/75 transition-colors hover:bg-white/[0.08]"
        >
          <MdCalculate size={20} className="text-white/70" />
          {t("calculator")}
        </button>
        <button
          type="button"
          disabled={favoritesLoading || favoritesError || favoritePending}
          aria-pressed={isFavorite}
          onClick={() => toggleFavorite(!isFavorite)}
          className="flex min-h-[72px] flex-col items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-2 text-[11px] font-semibold text-white/75 transition-colors hover:bg-white/[0.08] disabled:opacity-40"
        >
          {favoritePending ? (
            <Loader size={20} color="gray" />
          ) : isFavorite ? (
            <MdStar size={20} className="text-primary" />
          ) : (
            <MdStarBorder size={20} className="text-white/70" />
          )}
          {marketsT(isFavorite ? "removeFavorite" : "addFavorite", { pair })}
        </button>
        <Link
          href="/assets/earn"
          onClick={() => modals.closeAll()}
          className="flex min-h-[72px] flex-col items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-2 text-center text-[11px] font-semibold text-white/75 transition-colors hover:bg-white/[0.08]"
        >
          <MdCardGiftcard size={20} className="text-white/70" />
          Rewards Hub
        </Link>
      </div>

      {favoritesError && (
        <p className="text-center text-[11px] text-error-1">
          Couldn’t load favorite status.
          <button type="button" onClick={() => void refetchFavorites()} className="ml-1 underline">
            Retry
          </button>
        </p>
      )}

      {isMargin && (
        <>
          <div className="h-px bg-white/[0.12]" />
          <div className="flex flex-col gap-3">
            <div
              role="tablist"
              aria-label={t("marginTools")}
              className="flex items-center gap-1 rounded-lg border border-white/[0.07] bg-black/20 p-1"
            >
              {(["collateral", "tools"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={marginTab === tab}
                  onClick={() => setMarginTab(tab)}
                  className={`flex-1 rounded-md py-1.5 text-2xs font-bold transition-colors ${
                    marginTab === tab
                      ? "bg-primary/15 text-primary"
                      : "text-white/40 hover:text-white/70"
                  }`}
                >
                  {tab === "collateral" ? t("collateral") : t("marginTools")}
                </button>
              ))}
            </div>
            {marginTab === "collateral" ? (
              <MarginCollateralView compact pair={pair} />
            ) : (
              <MarginToolsPanel
                pair={pair}
                marketPrice={marginContext?.marketPrice ?? null}
                rules={effectiveMarginRules}
                leverage={effectiveMarginLeverage}
                tradeMode={effectiveMarginMode}
                compact
              />
            )}
          </div>
        </>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => modals.closeAll()}
          className="h-10 rounded-xl bg-white/[0.05] px-5 text-sm font-semibold text-white transition-all hover:bg-white/[0.08] active:scale-[0.98]"
        >
          Done
        </button>
      </div>
    </div>
  );
}

const MODAL_STYLES = {
  content: {
    backgroundColor: "#181a20",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "20px",
  },
  header: {
    backgroundColor: "#181a20",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
    padding: "14px 20px",
  },
  body: {
    backgroundColor: "#181a20",
    padding: "16px 20px 20px",
    maxHeight: "min(85vh, 720px)",
    overflowY: "auto" as const,
  },
};

export function openLimDiscountPanel({
  market = "spot",
  pair = "BTC/USDT",
  marginContext,
}: Partial<LimDiscountPanelProps> = {}) {
  modals.open({
    ...DEFAULT_MODAL_SETTINGS,
    size: "md",
    centered: true,
    styles: MODAL_STYLES,
    title: (
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <MdLocalFireDepartment size={16} />
        </span>
        <span className="text-sm font-bold text-white">LIM Fee Discount</span>
      </div>
    ),
    children: (
      <LimDiscountPanel market={market} pair={pair} marginContext={marginContext} />
    ),
  });
}
