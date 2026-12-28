"use client";

import clsx from "clsx";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Popover, PopoverDropdown, PopoverTarget, TextInput } from "@mantine/core";
import { useTranslations } from "next-intl";
import { MdKeyboardArrowDown, MdStar, MdStarBorder } from "react-icons/md";
import { IoArrowDown, IoArrowUp } from "react-icons/io5";
import { Search } from "@/src/components/icons/search";
import { Skeleton } from "@/src/components/shared/skeleton";
import { SidebarMenuButton } from "@/src/components/shared/sidebar-menu";
import { useTokenIconMap, useTokenNameMap } from "@/src/hooks/use-token-icons";
import type { useMarketFeed } from "@/src/hooks/use-market-feed";
import { splitPair } from "@/src/utils/pair";
import { tradingService } from "@/src/services/trading";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { successNotification } from "@/src/lib/notification-handler";
import {
  FAVORITES_QUERY_KEY,
  getFavoriteSymbols,
  isFavoriteSymbol,
} from "@/src/lib/trading-favorites";

type Feed = ReturnType<typeof useMarketFeed>;

interface SpotPairHeaderProps {
  selectedPair: string;
  feed: Feed;
  flashClass: string;
  menuOpen: boolean;
  onMenuOpenChange: (open: boolean) => void;
  pairSearch: string;
  onPairSearchChange: (value: string) => void;
  markets: Feed["markets"];
  onSelectPair: (base: string, quote: string) => void;
  className?: string;
  currentPrice?: number | null;
  // Futures: keep the arrow + red/green from the last real (6-decimal) price move.
  showPriceArrow?: boolean;
  // Decimal places for the main price and other price stats (default 2).
  priceDecimals?: number;
}

// Quote assets that trade ~1:1 with USD, so "≈ price USD" is accurate for them.
const USD_PEGGED = new Set(["USDT", "USDC", "USD", "BUSD", "DAI", "FDUSD", "TUSD"]);

const toNum = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const fmt = (value: number | null, maxDigits = 2) =>
  value === null
    ? "—"
    : value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: maxDigits });

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-micro text-white/40">{label}</span>
      <span className="text-xs font-semibold tabular-nums text-white/90">{children}</span>
    </div>
  );
}

/**
 * Desktop (>=1150px) pair bar for the spot trade page: coin icon + pair + coin
 * name, big last price with its USD value underneath, then 24H stats. Purely
 * presentational — all state lives in the page and arrives through props.
 */
export function SpotPairHeader({
  selectedPair,
  feed,
  flashClass,
  menuOpen,
  onMenuOpenChange,
  pairSearch,
  onPairSearchChange,
  markets,
  onSelectPair,
  className,
  currentPrice,
  showPriceArrow = false,
  priceDecimals = 2,
}: SpotPairHeaderProps) {
  const t = useTranslations("Trading");
  const marketsT = useTranslations("Markets");
  const queryClient = useQueryClient();
  const icons = useTokenIconMap();
  const names = useTokenNameMap();

  const favoritesQuery = useQuery({
    queryKey: FAVORITES_QUERY_KEY,
    queryFn: () => tradingService.getFavorites(),
    staleTime: 30_000,
    retry: false,
  });
  const favorites = useMemo(() => getFavoriteSymbols(favoritesQuery.data), [favoritesQuery.data]);
  const favoriteMutation = useMutation({
    mutationFn: ({ pair, isFavorite }: { pair: string; isFavorite: boolean }) =>
      isFavorite ? tradingService.removeFavorite(pair) : tradingService.addFavorite(pair),
    onSuccess: (_data, variables) => {
      successNotification(
        variables.isFavorite ? marketsT("favoriteRemoved") : marketsT("favoriteAdded")
      );
      void queryClient.invalidateQueries({ queryKey: FAVORITES_QUERY_KEY });
    },
    onError: (error) => errorMessageHandler(error),
  });
  const toggleFavorite = (pair: string) => {
    if (favoriteMutation.isPending || favoritesQuery.isError || !pair) return;
    favoriteMutation.mutate({ pair, isFavorite: isFavoriteSymbol(favorites, pair) });
  };
  const selectedIsFavorite = isFavoriteSymbol(favorites, selectedPair);

  const [priceFlash, setPriceFlash] = useState<"up" | "down" | null>(null);
  const [priceDir, setPriceDir] = useState<"up" | "down" | null>(null);
  const prevPriceRef = useRef<number | null>(null);

  // Switching pairs must not compare the new price against the old pair's last
  // price (that produced a bogus flash/arrow on every pair change).
  useEffect(() => {
    prevPriceRef.current = null;
    setPriceFlash(null);
    setPriceDir(null);
  }, [selectedPair]);

  useEffect(() => {
    const next = toNum(currentPrice ?? feed.price);
    if (next === null) return;
    const prev = prevPriceRef.current;
    prevPriceRef.current = next;
    if (prev === null) return;
    if (next === prev) return;
    setPriceFlash(next > prev ? "up" : "down");
    setPriceDir(next > prev ? "up" : "down");
    const t = setTimeout(() => setPriceFlash(null), 600);
    return () => clearTimeout(t);
  }, [currentPrice, feed.price]);

  const [base, quote] = splitPair(selectedPair);
  const iconUrl = icons[base.toUpperCase()];
  const coinName = names[base.toUpperCase()];

  const price = toNum(currentPrice ?? feed.price);
  const pct = toNum(feed.changePercent24h);
  const high = toNum(feed.high24h);
  const low = toNum(feed.low24h);
  const volBase = toNum(feed.volume24h);
  const volQuote = volBase !== null && price !== null ? volBase * price : null;

  const fmtPrice = (value: number | null) =>
    value === null
      ? "—"
      : value.toLocaleString("en-US", {
          minimumFractionDigits: priceDecimals,
          maximumFractionDigits: priceDecimals,
        });

  const isUp = (pct ?? 0) >= 0;
  const tone = isUp ? "text-success-6" : "text-error-1";
  const shownDir = showPriceArrow ? (priceFlash ?? priceDir) : priceFlash;
  const showUsd = price !== null && USD_PEGGED.has(quote.toUpperCase());

  return (
    <div className={clsx("hidden h-16 shrink-0 items-center justify-between bg-[#181a20] px-4 min-[1150px]:flex", className)}>
      <div className="flex items-center gap-6">
        <SidebarMenuButton />

        {/* Pair selector */}
        <Popover
          width={360}
          position="bottom-start"
          shadow="md"
          opened={menuOpen}
          onChange={onMenuOpenChange}
        >
          <PopoverTarget>
            <button
              aria-label={t("changeTradingPair")}
              onClick={() => onMenuOpenChange(!menuOpen)}
              className="-ml-2 flex items-center gap-2.5 rounded px-2 py-1 transition-colors hover:bg-white/5"
            >
              {iconUrl ? (
                <img src={iconUrl} alt="" className="h-7 w-7 shrink-0 rounded-full object-cover" />
              ) : (
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-white/70">
                  {base.charAt(0)}
                </span>
              )}
              <span className="flex flex-col items-start leading-tight">
                <span className="flex items-center gap-1">
                  <span className="text-lg font-bold text-white">{selectedPair}</span>
                  <MdKeyboardArrowDown className="text-white/50" size={20} />
                </span>
                {coinName && <span className="text-micro text-white/40">{coinName}</span>}
              </span>
            </button>
          </PopoverTarget>
          <PopoverDropdown className="!bg-[#181a20] !border-white/[0.06] !p-0">
            <div className="flex flex-col">
              <div className="border-b border-white/[0.06] p-3">
                <TextInput
                  classNames={{
                    input:
                      "!h-8 !bg-white/5 placeholder:!text-white/30 !border-0 focus:!border focus:!border-primary !rounded text-xs",
                  }}
                  placeholder={t("searchPairsPlaceholder")}
                  leftSection={<Search className="h-4 w-4" />}
                  value={pairSearch}
                  onChange={(e) => onPairSearchChange(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="max-h-[360px] overflow-auto py-1">
                {feed.marketsLoading ? (
                  <Skeleton variant="table-row" count={5} columns={2} className="px-2" />
                ) : markets.length === 0 ? (
                  <div className="py-8 text-center text-xs text-white/30">{t("noPairsFound")}</div>
                ) : (
                  markets.slice(0, 30).map((m) => {
                    const marketPair = `${String(m.base ?? "").toUpperCase()}/${String(m.quote ?? "").toUpperCase()}`;
                    const rowIsFavorite = isFavoriteSymbol(favorites, marketPair);
                    return (
                      <div
                        key={m.symbol || `${m.base}-${m.quote}`}
                        className={clsx(
                          "flex w-full items-center gap-2 px-4 py-2.5 transition-colors hover:bg-white/[0.04]",
                          selectedPair.toUpperCase() === marketPair && "bg-white/[0.03]"
                        )}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectPair(m.base, m.quote)}
                          className="flex min-w-0 flex-1 items-center justify-between text-left"
                        >
                          <div className="flex flex-col gap-0">
                            <span className="text-xs font-bold text-white/90">
                              {m.base}
                              <span className="text-white/40">/{m.quote}</span>
                            </span>
                            <span className="text-2xs text-white/30">{m.symbol}</span>
                          </div>
                          <span
                            className={clsx(
                              "text-xs font-semibold",
                              m.percent_change >= 0 ? "text-success-2" : "text-error-1"
                            )}
                          >
                            {m.percent_change >= 0 ? "+" : ""}
                            {m.percent_change}%
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(marketPair)}
                          disabled={favoriteMutation.isPending || favoritesQuery.isError}
                          aria-pressed={rowIsFavorite}
                          aria-label={marketsT(rowIsFavorite ? "removeFavorite" : "addFavorite", {
                            pair: marketPair,
                          })}
                          className="shrink-0 rounded p-1 text-white/40 transition-colors hover:bg-white/5 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {rowIsFavorite ? (
                            <MdStar size={16} className="text-primary" />
                          ) : (
                            <MdStarBorder size={16} />
                          )}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </PopoverDropdown>
        </Popover>

        <button
          type="button"
          onClick={() => toggleFavorite(selectedPair)}
          disabled={favoriteMutation.isPending || favoritesQuery.isError}
          aria-pressed={selectedIsFavorite}
          aria-label={marketsT(selectedIsFavorite ? "removeFavorite" : "addFavorite", {
            pair: selectedPair,
          })}
          title={marketsT(selectedIsFavorite ? "removeFavorite" : "addFavorite", {
            pair: selectedPair,
          })}
          className="-ml-4 shrink-0 rounded p-1 text-white/50 transition-colors hover:bg-white/5 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
        >
          {selectedIsFavorite ? (
            <MdStar size={18} className="text-primary" />
          ) : (
            <MdStarBorder size={18} />
          )}
        </button>

        {/* Last price + USD value */}
        <div className={clsx("flex flex-col gap-0.5 rounded px-2 transition-colors", flashClass)}>
          {price !== null ? (
            <span
              className={clsx(
                "text-xl font-bold leading-tight tabular-nums transition-colors duration-300",
                "flex items-center gap-1",
                shownDir === "up" && "text-[#25AB42]",
                shownDir === "down" && "text-[#F6465D]",
                shownDir === null && tone
              )}
            >
              {showPriceArrow && shownDir === "up" && <IoArrowUp size={16} />}
              {showPriceArrow && shownDir === "down" && <IoArrowDown size={16} />}
              {fmtPrice(price)}
            </span>
          ) : (
            <Skeleton variant="text" width="80px" height="24px" />
          )}
          <span className="text-micro tabular-nums text-white/50">
            {showUsd ? `≈${fmtPrice(price)} USD` : "\u00A0"}
          </span>
        </div>

        {/* 24H stats */}
        <div className="flex items-center gap-6">
          <Stat label={t("change24h")}>
            <span className={tone}>
              {pct === null ? "—" : `${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%`}
            </span>
          </Stat>
          <Stat label={t("high24h")}>{fmtPrice(high)}</Stat>
          <Stat label={t("low24h")}>{fmtPrice(low)}</Stat>

          <Stat label={t("volume24hOf", { base })}>{fmt(volBase)}</Stat>
          <Stat label={t("turnover24hOf", { quote })}>{fmt(volQuote)}</Stat>
        </div>
      </div>

      <span
        className={clsx(
          "flex items-center gap-1.5 text-xs font-semibold",
          feed.isConnected ? "text-success-6" : "text-white/40"
        )}
      >
        <span
          className={clsx(
            "h-2 w-2 rounded-full",
            feed.isConnected ? "animate-pulse-glow bg-success-6" : "bg-white/20"
          )}
        />
        {feed.isConnected ? t("live") : t("connecting")}
      </span>
    </div>
  );
}