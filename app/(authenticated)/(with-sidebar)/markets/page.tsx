"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import { IoSearchOutline, IoChevronBackOutline, IoChevronForwardOutline, IoRocketOutline } from "react-icons/io5";
import { MdStar, MdStarBorder } from "react-icons/md";
import { getCryptoIcon } from "@/src/utils/crypto-icons";
import { useMarketFeed } from "@/src/hooks/use-market-feed";
import { Skeleton } from "@/src/components/shared/skeleton";
import { PageSuspense } from "@/src/components/shared/page-suspense";
import { MarketsPageSkeleton } from "@/src/components/skeletons/with-sidebar";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { successNotification } from "@/src/lib/notification-handler";
import { FundingRateCountdown } from "@/src/components/trades/funding-rate-countdown";
import {
  FAVORITES_QUERY_KEY,
  getFavoriteSymbols,
  isFavoriteSymbol,
} from "@/src/lib/trading-favorites";
import { useTranslations } from "next-intl";

type TokenRow = {
  symbol: string;
  pair: string;
  price: number;
  change: number;
  priceChange?: number;
  volume: number;
  high24h: number;
  low24h: number;
  image?: string;
  category?: string;
  leverage?: string;
  fundingRate?: number;
  markPrice?: number;
  indexPrice?: number;
  nextFundingTime?: string | null;
  sparkline?: number[];
};

// Category classification from the market feed's `category` field.
const matchesCategory = (tab: "derivatives" | "tradfi" | "newly-listed", category?: string): boolean => {
  const c = String(category ?? "").toLowerCase().trim();
  if (!c) return false;
  if (tab === "derivatives") return /(derivativ|futures|perp|perpetual)/.test(c);
  if (tab === "tradfi") return /(tradfi|trad.?fi|stock|stocks|etf|forex|^fx$)/.test(c);
  return /(newly[\s-]?listed|new listed|newcoin|^new$)/.test(c);
};

function formatVolume(val: number) {
  if (val >= 1e9) return `${(val / 1e9).toFixed(2)}B`;
  if (val >= 1e6) return `${(val / 1e6).toFixed(2)}M`;
  if (val >= 1e3) return `${(val / 1e3).toFixed(2)}K`;
  return val.toFixed(2);
}

function MarketTokenIcon({
  symbol,
  image,
  className,
}: {
  symbol: string;
  image?: string;
  className: string;
}) {
  const fallbackImage = getCryptoIcon(symbol);
  const [useFallback, setUseFallback] = useState(!image);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setUseFallback(!image);
    setImageFailed(false);
  }, [image, symbol]);

  const src = useFallback ? fallbackImage : image;

  return (
    <span className={clsx("relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/5 font-bold text-white/80", className)}>
      <span aria-hidden="true">{symbol.charAt(0) || "?"}</span>
      {src && !imageFailed && (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => {
            if (!useFallback && fallbackImage && fallbackImage !== image) {
              setUseFallback(true);
            } else {
              setImageFailed(true);
            }
          }}
          className="absolute inset-0 h-full w-full rounded-full object-cover"
        />
      )}
    </span>
  );
}

// Real SVG sparkline rendered from the market feed's `sparkline` price series.
function Sparkline({ pair, values }: { pair: string; values: number[] }) {
  const points = useMemo(() => {
    const width = 100;
    const height = 30;
    if (!values || values.length < 2) return "";
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    const xStep = width / (values.length - 1);
    return values
      .map((v, i) => `${(i * xStep).toFixed(2)},${(height - ((v - min) / span) * height).toFixed(2)}`)
      .join(" ");
  }, [values]);

  if (!points) return null;

  const up = values[values.length - 1] >= values[0];
  const strokeColor = up ? "#10b981" : "#ef4444";
  const areaPoints = `0,30 ${points} 100,30`;

  return (
    <svg width="60" height="20" viewBox="0 0 100 30" className="overflow-visible inline-block">
      <defs>
        <linearGradient id={`grad-${pair}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.15" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <polygon points={areaPoints} fill={`url(#grad-${pair})`} />
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.5"
        points={points}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Creative placeholder for market sections that aren't live yet.
function ComingSoonEmpty({ tab }: { tab: string }) {
  const t = useTranslations("Markets");
  const headline =
    tab === "derivatives"
      ? t("derivativesSoon")
      : tab === "tradfi"
        ? t("tradfiSoon")
        : t("newlyListedSoon");
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-4 text-center">
      <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20 text-primary">
        <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-2xs font-bold text-white">
          ✦
        </span>
        <IoRocketOutline size={26} />
      </span>
      <span className="text-2xs font-bold uppercase tracking-[0.2em] text-primary bg-primary/10 border border-primary/20 rounded-full px-3 py-1">
        {t("comingSoon")}
      </span>
      <p className="text-sm font-semibold text-white/85">{headline}</p>
      <p className="text-xs text-white/40 max-w-[280px] leading-relaxed">
        {t("comingSoonDesc")}
      </p>
    </div>
  );
}

function getPageNumbers(current: number, total: number) {
  const pages: (number | string)[] = [];
  if (total <= 7) {
    for (let i = 1; i <= total; i++) pages.push(i);
  } else {
    pages.push(1);
    if (current > 3) pages.push("...");
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (current < total - 2) pages.push("...");
    pages.push(total);
  }
  return pages;
}

function MarketsPageInner() {
  const t = useTranslations("Markets");
  const router = useRouter();
  const [search, setSearch] = useState("");
  const feed = useMarketFeed("BTC/USDT", "spot");
  const futuresFeed = useMarketFeed("BTC/USDT", "futures");
  const queryClient = useQueryClient();
  const [mainTab, setMainTab] = useState<"favorites" | "spot" | "margin" | "futures" | "derivatives" | "tradfi" | "newly-listed">("spot");
  const [spotQuoteTab, setSpotQuoteTab] = useState<string>("All");
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  // Search Placeholder transitions
  const [trendingIdx, setTrendingIdx] = useState(0);
  const [fadeState, setFadeState] = useState("in");

  // Fetch token logos from listed_tokens API
  const { data: listedTokensData } = useQuery({
    queryKey: tradingKeys.listedTokens({ limit: 1000 }),
    queryFn: () => tradingService.listedTokens({ limit: 1000 }),
    staleTime: 10 * 60_000, // Cache for 10 minutes
  });

  const { data: newListingsData } = useQuery({
    queryKey: tradingKeys.newListings(),
    queryFn: () => tradingService.newListings(),
    staleTime: 60_000,
    retry: false,
    throwOnError: false,
  });

  const { data: gainersLosersData } = useQuery({
    queryKey: tradingKeys.gainersLosers,
    queryFn: () => tradingService.gainersLosers(),
    staleTime: 60_000,
    retry: false,
    throwOnError: false,
  });

  const listedTokens = useMemo(() => listedTokensData?.data ?? [], [listedTokensData?.data]);

  const tokenLogos = useMemo(() => {
    const logos: Record<string, string> = {};
    listedTokens.forEach((token: any) => {
      if (token.symbol && token.logo) logos[String(token.symbol).toUpperCase()] = token.logo;
    });
    return logos;
  }, [listedTokens]);

  // The quote/base filters are driven by the same listed-token registry as token logos.
  const spotBaseFilters = useMemo(() => {
    const symbols = listedTokens
      .map((token: any) => String(token.symbol ?? token.base ?? "").trim().toUpperCase())
      .filter(Boolean);
    return ["All", ...Array.from(new Set(symbols)).sort()];
  }, [listedTokens]);

  const favoritesQuery = useQuery({
    queryKey: FAVORITES_QUERY_KEY,
    queryFn: () => tradingService.getFavorites(),
    staleTime: 30_000,
  });

  const favorites = useMemo(() => getFavoriteSymbols(favoritesQuery.data), [favoritesQuery.data]);

  const isFavoritePair = useCallback(
    (pair: string) => isFavoriteSymbol(favorites, pair),
    [favorites]
  );

  const [pendingFavoritePair, setPendingFavoritePair] = useState<string | null>(null);

  const favoriteMutation = useMutation({
    mutationFn: ({ pair, isFavorite }: { pair: string; isFavorite: boolean }) =>
      isFavorite ? tradingService.removeFavorite(pair) : tradingService.addFavorite(pair),
    onSuccess: (_data, variables) => {
      successNotification(
        variables.isFavorite ? t("favoriteRemoved") : t("favoriteAdded")
      );
      queryClient.invalidateQueries({ queryKey: FAVORITES_QUERY_KEY });
    },
    onMutate: ({ pair }) => setPendingFavoritePair(pair),
    onSettled: () => setPendingFavoritePair(null),
    onError: (error) => errorMessageHandler(error),
  });

  // Reset page on tab or search change
  useEffect(() => {
    setCurrentPage(1);
  }, [mainTab, spotQuoteTab, search]);

  const toggleFav = (pair: string, e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    const isFavorite = isFavoritePair(pair);
    favoriteMutation.mutate({ pair, isFavorite });
  };

  const handleRowClick = (pair: string, e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest("button, a, input, [data-row-ignore]")) return;
    goTrade(pair);
  };

  const normaliseRow = useCallback((m: any): TokenRow => {
    const baseField = String(m.base ?? m.baseAsset ?? "").trim().toUpperCase();
    const quoteField = String(m.quote ?? m.quoteAsset ?? "").trim().toUpperCase();
    let rawPair = String(
      baseField && quoteField
        ? `${baseField}/${quoteField}`
        : m.pair || m.tradingPair || m.symbol || `${baseField}/${quoteField || "USDT"}`
    )
      .trim()
      .toUpperCase()
      .replace(/[\s_-]+/g, "/");
    if (!rawPair.includes("/")) {
      const quoteSuffix = ["USDT", "USDC", "BUSD", "USD"].find((q) => rawPair.endsWith(q));
      if (quoteSuffix) {
        rawPair = `${rawPair.slice(0, -quoteSuffix.length)}/${quoteSuffix}`;
      }
    }
    const parts = rawPair.split("/");
    const base = baseField || parts[0] || "";
    const price = Number(m.mark_price ?? m.markPrice ?? m.last_price ?? m.lastPrice ?? m.price ?? m.latest_price ?? 0);
    const markPrice = Number(m.mark_price ?? m.markPrice);
    const parsedFunding = Number(m.funding_rate ?? m.fundingRate);
    return {
      symbol: base,
      pair: rawPair,
      price,
      change: Number(m.percent_change ?? m.percent_change_24h ?? m.priceChangePercent ?? m.changePercent24h ?? 0),
      priceChange: Number(m.price_change ?? m.priceChange ?? 0),
      volume: Number(m.volume ?? m.volume_24h ?? m.volume24h ?? m.quoteVolume ?? 0),
      high24h: Number(m.high_24h ?? m.highPrice ?? m.high24h ?? 0),
      low24h: Number(m.low_24h ?? m.lowPrice ?? m.low24h ?? 0),
      category: String(m.category ?? ""),
      leverage: String(m.max_leverage ?? m.maxLeverage ?? m.leverage ?? ""),
      fundingRate: Number.isFinite(parsedFunding) ? parsedFunding : undefined,
      markPrice: Number.isFinite(markPrice) && markPrice > 0 ? markPrice : undefined,
      indexPrice: (() => {
        const value = Number(m.index_price ?? m.indexPrice);
        return Number.isFinite(value) && value > 0 ? value : undefined;
      })(),
      nextFundingTime: m.next_funding_time ?? m.nextFundingTime ?? null,
      sparkline: Array.isArray(m.sparkline) ? m.sparkline.map((v: any) => Number(v)).filter(Number.isFinite) : [],
      image: tokenLogos[base] ?? m.image ?? m.logo ?? m.icon ?? getCryptoIcon(base),
    };
  }, [tokenLogos]);

  const isValidPair = (pair: string): boolean => {
    const [base, quote] = pair.split("/");
    return !!base && !!quote;
  };

  // Only pairs returned by the spot_margin_markets WS stream.
  const spotTokens = useMemo((): TokenRow[] => {
    const list: TokenRow[] = [];
    (feed.markets || []).forEach((m: any) => {
      const row = normaliseRow(m);
      if (row.pair && isValidPair(row.pair)) list.push(row);
    });
    return list;
  }, [feed.markets, normaliseRow]);

  const futuresTokens = useMemo((): TokenRow[] => {
    const list: TokenRow[] = [];
    (futuresFeed.markets || []).forEach((m: any) => {
      const row = normaliseRow(m);
      if (row.pair && isValidPair(row.pair)) list.push(row);
    });
    return list;
  }, [futuresFeed.markets, normaliseRow]);

  const newListingTokens = useMemo((): TokenRow[] => {
    const raw = (newListingsData as any)?.data ?? newListingsData;
    const arr = Array.isArray(raw) ? raw : [];
    const list: TokenRow[] = [];
    arr.forEach((m: any) => {
      const row = normaliseRow(m);
      if (row.pair && isValidPair(row.pair)) list.push(row);
    });
    return list;
  }, [newListingsData, normaliseRow]);

  const topMovers = useMemo((): TokenRow[] => {
    // The table renders `spotTokens`, which come from the live market feed.
    // The gainers/losers endpoint is only used to pick *which* pairs to feature;
    // their price/change are always taken from the live feed so the strip stays
    // in unison with the table.
    const liveByPair = new Map(spotTokens.map((t) => [t.pair, t]));
    const raw = (gainersLosersData as any)?.data ?? gainersLosersData;
    const items = Array.isArray(raw)
      ? raw
      : [
          ...(Array.isArray(raw?.gainers) ? raw.gainers : []),
          ...(Array.isArray(raw?.losers) ? raw.losers : []),
        ];

    const seeded = items
      .map(normaliseRow)
      .filter((r: TokenRow) => r.pair && isValidPair(r.pair))
      .map((r: TokenRow) => liveByPair.get(r.pair))
      .filter((r): r is TokenRow => Boolean(r) && (r as TokenRow).price > 0);

    if (seeded.length > 0) return seeded.slice(0, 4);

    // Fallback: derive live top movers directly from the table's feed.
    return [...spotTokens]
      .filter((r) => r.pair && isValidPair(r.pair) && r.price > 0)
      .sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
      .slice(0, 4);
  }, [gainersLosersData, spotTokens, normaliseRow]);

  // Search placeholder cycles through the live spot_margin_markets pairs.
  const trendingPairs = useMemo(
    () => Array.from(new Set(spotTokens.map((t) => t.pair).filter(Boolean))).slice(0, 6),
    [spotTokens]
  );

  useEffect(() => {
    if (trendingPairs.length <= 1) return;
    const interval = setInterval(() => {
      setFadeState("out");
      setTimeout(() => {
        setTrendingIdx((prev) => (prev + 1) % trendingPairs.length);
        setFadeState("in");
      }, 300);
    }, 3000);
    return () => clearInterval(interval);
  }, [trendingPairs.length]);

  useEffect(() => {
    setTrendingIdx((prev) => (trendingPairs.length ? prev % trendingPairs.length : 0));
  }, [trendingPairs.length]);

  // Main navigation tab filtering
  const activeRows = useMemo(() => {
    let list: TokenRow[] = [];
    if (mainTab === "favorites") {
      list = spotTokens.filter(t => isFavoritePair(t.pair));
    } else if (mainTab === "spot") {
      if (spotQuoteTab === "All") {
        list = spotTokens;
      } else {
        list = spotTokens.filter(t => t.symbol === spotQuoteTab);
      }
    } else if (mainTab === "margin") {
      list = spotTokens;
    } else if (mainTab === "futures") {
      list = futuresTokens.length > 0 ? futuresTokens : spotTokens;
    } else if (mainTab === "newly-listed") {
      list = newListingTokens.length > 0 ? newListingTokens : spotTokens.filter(t => matchesCategory(mainTab, t.category));
    } else {
      list = spotTokens.filter(t => matchesCategory(mainTab, t.category));
    }

    // Apply Search Filter
    if (search.trim()) {
      const q = search.trim().toUpperCase();
      list = list.filter(t => t.symbol.includes(q) || t.pair.includes(q));
    }

    return list;
  }, [mainTab, spotQuoteTab, spotTokens, futuresTokens, newListingTokens, isFavoritePair, search]);

  const totalPages = Math.ceil(activeRows.length / ITEMS_PER_PAGE) || 1;
  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return activeRows.slice(start, start + ITEMS_PER_PAGE);
  }, [activeRows, currentPage]);

  const isLoading = mainTab === "futures" ? futuresFeed.marketsLoading : feed.marketsLoading;

  // Row clicks land on the trade screen matching the active tab: Spot rows go
  // to spot trade, Margin rows to margin trade, Futures rows to futures trade.
  // Every other tab keeps the previous spot destination.
  const goTrade = (pair: string) => {
    const route = mainTab === "margin" ? "margin" : mainTab === "futures" ? "futures" : "spot";
    router.push(`/trades/${route}?pair=${pair}`);
  };

  return (
    <main className="flex flex-col gap-6 w-full animate-fade-in pb-8 page-enter">
      {/* ─── Header Section ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-2">
        <div>
          <h1 className="text-2xl font-bold text-white">{t("title")}</h1>
          <p className="text-sm text-white/40 mt-1">
            {isLoading ? "Loading listed pairs…" : `${spotTokens.length} active pairs`}
            {feed.isConnected && (
              <span className="ml-2 inline-flex items-center gap-1 text-success-2 text-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-success-2 animate-pulse" />
                Live
              </span>
            )}
            {mainTab === "futures" && (
              <span className="ml-3 inline-flex items-center align-middle">
                <FundingRateCountdown
                  fundingRate={futuresFeed.fundingRate}
                  nextFundingTime={futuresFeed.nextFundingTime}
                  compact
                />
              </span>
            )}
          </p>
        </div>

        {/* Animated Transitioning Search Input Wrapper */}
        <div className="relative w-full sm:w-72 flex items-center bg-[#1c1e27] border border-white/[0.08] hover:border-white/[0.15] focus-within:!border-primary/60 rounded-full px-4 h-10 transition-all">
          <IoSearchOutline size={16} className="text-white/40 mr-2 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent text-sm text-white outline-none w-full"
            id="markets-search-input"
            autoComplete="off"
          />
          {!search && (
            <div
              className={clsx(
                "absolute left-10 pointer-events-none text-sm text-white/35 flex items-center gap-1 transition-opacity duration-300",
                fadeState === "in" ? "opacity-100" : "opacity-0"
              )}
            >
              {trendingPairs.length > 0 && (
                <span>{`🔥 ${trendingPairs[trendingIdx % trendingPairs.length]}`}</span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 24h Top Movers Strip */}
      {topMovers.length > 0 && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {topMovers.map((mover) => {
            const isUp = mover.change >= 0;
            return (
              <button
                key={mover.pair}
                type="button"
                onClick={() => goTrade(mover.pair)}
                className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-1 rounded-xl border border-white/[0.06] bg-[#13151c] px-3 py-3 text-left transition-colors hover:border-white/15 sm:flex sm:justify-between sm:gap-3 sm:px-4"
              >
                <div className="col-span-2 flex min-w-0 items-center gap-2.5 sm:col-span-1">
                  <MarketTokenIcon symbol={mover.symbol} image={mover.image} className="h-7 w-7 text-xs" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{mover.pair}</div>
                    <div className="hidden text-[11px] font-mono text-white/60 tabular-nums sm:block">
                      ${mover.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: mover.price > 100 ? 2 : 6 })}
                    </div>
                  </div>
                </div>
                <div className="col-start-1 row-start-2 min-w-0 truncate text-[11px] font-mono text-white/60 tabular-nums sm:hidden">
                  ${mover.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: mover.price > 100 ? 2 : 6 })}
                </div>
                <span className={clsx("col-start-2 row-start-2 justify-self-end whitespace-nowrap text-xs font-bold tabular-nums", isUp ? "text-success-2" : "text-error-1")}>
                  {isUp ? "+" : ""}{mover.change.toFixed(2)}%
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* ─── Premium Redesigned Tabs Navigation ─── */}
      <div className="flex flex-col gap-4 bg-[#13151c] border border-white/[0.05] rounded-2xl p-4 min-[1150px]:p-6">
        
        {/* Tier 1 Categories */}
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-1.5 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-8">
            {[
              { id: "favorites", name: "favorites", icon: true },
              { id: "spot", name: "spot" },
              { id: "margin", name: "margin" },
              { id: "futures", name: "futures" },
              { id: "derivatives", name: "derivatives" },
              { id: "tradfi", name: "tradfi" },
              { id: "newly-listed", name: "newlyListed" }
            ].map((cat) => {
              const active = mainTab === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setMainTab(cat.id as any)}
                  className={clsx(
                    "relative pb-3 text-sm font-semibold transition-all flex items-center gap-1.5",
                    active ? "text-white font-bold" : "text-white/45 hover:text-white/70"
                  )}
                >
                  {cat.icon && <MdStar size={16} className={clsx(active ? "text-yellow-500" : "text-white/30")} />}
                  <span>{t(cat.name as "spot")}</span>
                  {active && (
                    <span className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-primary" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tier 2 Spot Sub-tabs */}
        {mainTab === "spot" && (
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-1 border-b border-transparent">
            {spotBaseFilters.map((base) => {
              const active = spotQuoteTab === base;
              return (
                <button
                  key={base}
                  onClick={() => setSpotQuoteTab(base)}
                  className={clsx(
                    "px-3 py-1 rounded-md text-xs font-semibold tracking-wide transition-all shrink-0",
                    active
                      ? "bg-white/10 text-white border border-white/20"
                      : "bg-transparent text-white/40 hover:text-white/75 border border-transparent"
                  )}
                >
                  {base}
                </button>
              );
            })}
          </div>
        )}

        {/* ─── Desktop Table Layout ─── */}
        <div className="hidden min-[1150px]:block overflow-x-auto mt-2">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.06]">
                <th className="pb-3 text-white/35 font-semibold text-2xs uppercase tracking-wider pl-4 w-10"></th>
                <th className="pb-3 text-white/35 font-semibold text-2xs uppercase tracking-wider">{t("coin")}</th>
                <th className="pb-3 text-white/35 font-semibold text-2xs uppercase tracking-wider">
                  {mainTab === "futures" ? t("markPrice") : t("lastPrice")}
                </th>
                <th className="pb-3 text-white/35 font-semibold text-2xs uppercase tracking-wider">{t("change24h")}</th>
                <th className="pb-3 text-white/35 font-semibold text-2xs uppercase tracking-wider">{t("high24h")}</th>
                <th className="pb-3 text-white/35 font-semibold text-2xs uppercase tracking-wider">{t("low24h")}</th>
                <th className="pb-3 text-white/35 font-semibold text-2xs uppercase tracking-wider">{t("volume24h")}</th>
                <th className="pb-3 text-white/35 font-semibold text-2xs uppercase tracking-wider">{t("marketTrend")}</th>
                <th className="pb-3 text-white/35 font-semibold text-2xs uppercase tracking-wider text-right pr-4">{t("action")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center">
                    <Skeleton variant="table-row" count={8} columns={9} className="py-2" />
                  </td>
                </tr>
              ) : paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-white/35">
                    {mainTab === "derivatives" || mainTab === "tradfi" || mainTab === "newly-listed" ? (
                      <ComingSoonEmpty tab={mainTab} />
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-2">
                        <IoSearchOutline size={32} className="text-white/10" />
                        <span className="text-sm">{t("noAssets")}</span>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedRows.map((token) => {
                  const isFav = isFavoritePair(token.pair);
                  const hasData = token.price > 0;
                  const isUp = token.change >= 0;
                  const [, quote] = token.pair.split("/");
                  const priceText = (v: number) => v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: v > 100 ? 2 : 6 });
                  
                  return (
                    <tr
                      key={token.pair}
                      onClick={(e) => handleRowClick(token.pair, e)}
                      className="hover:bg-white/[0.02] cursor-pointer transition-colors"
                    >
                      {/* Favorite */}
                      <td className="py-3 pl-4 w-10">
                        <button
                          type="button"
                          aria-label={isFav ? t("removeFavorite", { pair: token.pair }) : t("addFavorite", { pair: token.pair })}
                          disabled={pendingFavoritePair === token.pair}
                          onClick={(e) => toggleFav(token.pair, e)}
                          className="p-1 disabled:opacity-50"
                        >
                          {isFav ? <MdStar size={16} className="text-yellow-500 hover:scale-115 transition-transform" /> : <MdStarBorder size={16} className="text-white/20 hover:text-white/60 transition-colors" />}
                        </button>
                      </td>

                      {/* Coin */}
                      <td className="py-3">
                        <div className="flex items-center gap-3">
                          <MarketTokenIcon symbol={token.symbol} image={token.image} className="h-6 w-6 text-2xs" />
                          <div className="flex items-center gap-1.5">
                            <span className="text-caption font-bold text-white">{token.symbol}</span>
                            <span className="text-2xs font-medium text-white/30">/{quote || "USDT"}</span>
                            {hasData && token.leverage && (
                              <span className="text-2xs font-bold px-1.5 py-0.5 bg-primary/15 text-primary rounded-md uppercase shrink-0 border border-primary/30">
                                {token.leverage}
                              </span>
                            )}
                            {mainTab === "futures" && token.fundingRate !== undefined && (
                              <span className="text-[10px] font-mono text-primary/90 bg-primary/10 px-1.5 py-0.5 rounded shrink-0">
                                FR {(token.fundingRate * 100).toFixed(4)}%
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Last Price */}
                      <td className="py-3 font-semibold text-sm text-white tabular-nums">
                        {mainTab === "futures" ? (
                          <div className="flex flex-col">
                            <span>
                              {hasData ? `$${priceText(token.markPrice ?? token.price)}` : "-"}
                            </span>
                            <span className="text-[10px] font-normal text-white/40">
                              Index {token.indexPrice != null ? `$${priceText(token.indexPrice)}` : "-"}
                            </span>
                          </div>
                        ) : hasData ? (
                          `$${priceText(token.price)}`
                        ) : (
                          "-"
                        )}
                      </td>

                      {/* 24h Change */}
                      <td className="py-3">
                        {hasData ? (
                          <span className={clsx("text-sm font-semibold tabular-nums", isUp ? "text-success-2" : "text-error-1")}>
                            {isUp ? "+" : ""}{token.change.toFixed(2)}%
                          </span>
                        ) : (
                          <span className="text-sm text-white/40">-</span>
                        )}
                      </td>

                      {/* 24h High */}
                      <td className="py-3 text-white/60 text-sm tabular-nums">
                        {hasData && token.high24h > 0 ? priceText(token.high24h) : "-"}
                      </td>

                      {/* 24h Low */}
                      <td className="py-3 text-white/60 text-sm tabular-nums">
                        {hasData && token.low24h > 0 ? priceText(token.low24h) : "-"}
                      </td>

                      {/* 24h Volume */}
                      <td className="py-3 text-white/95 text-sm tabular-nums">
                        {hasData && token.volume > 0 ? (
                          <span>
                            {formatVolume(token.volume)}
                            <span className="text-white/30 text-micro ml-0.5">({quote || "USDT"})</span>
                          </span>
                        ) : "-"}
                      </td>

                      {/* Sparkline chart */}
                      <td className="py-3">
                        {hasData && token.sparkline && token.sparkline.length > 1 ? <Sparkline values={token.sparkline} pair={token.pair} /> : <span className="text-white/40">-</span>}
                      </td>

                      {/* Action */}
                      <td className="py-3 text-right pr-4">
                        <div className="flex items-center justify-end gap-3" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => goTrade(token.pair)}
                            className="text-primary hover:underline text-xs font-semibold transition-all"
                          >
                            Details
                          </button>
                          <button
                            onClick={() => goTrade(token.pair)}
                            className="bg-primary hover:bg-primary/90 active:scale-95 text-white text-xs font-bold px-4 py-1.5 rounded-lg transition-all"
                          >
                            Trade
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ─── Mobile List Layout ─── */}
        <div className="min-[1150px]:hidden flex flex-col divide-y divide-white/[0.04] mt-2">
          {isLoading ? (
            <div className="py-8">
              <Skeleton variant="table-row" count={6} columns={3} className="py-3" />
            </div>
          ) : paginatedRows.length === 0 ? (
            <div className="py-12 text-center text-white/35 text-sm">
              {mainTab === "derivatives" || mainTab === "tradfi" || mainTab === "newly-listed" ? (
                <ComingSoonEmpty tab={mainTab} />
              ) : (
                t("noAssetsMatching")
              )}
            </div>
          ) : (
            paginatedRows.map((token) => {
              const hasData = token.price > 0;
              const isUp = token.change >= 0;
              const [, quote] = token.pair.split("/");
              const isFav = isFavoritePair(token.pair);
              return (
                <div
                  key={token.pair}
                  onClick={(e) => handleRowClick(token.pair, e)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") goTrade(token.pair); }}
                  className="flex items-center justify-between w-full py-4 text-left active:bg-white/[0.02] cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <MarketTokenIcon symbol={token.symbol} image={token.image} className="h-9 w-9 text-sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 min-w-0">
                        <span className="text-sm font-bold text-white truncate">{token.symbol}</span>
                        <span className="text-micro text-white/30 shrink-0">/{quote || "USDT"}</span>
                        {hasData && token.leverage && (
                          <span className="text-2xs font-bold px-1.5 py-0.5 bg-primary/15 text-primary rounded-md uppercase shrink-0 border border-primary/30">
                            {token.leverage}
                          </span>
                        )}
                      </div>
                      <p className="text-micro text-white/40 mt-0.5 truncate">
                        {t("volLabel")} {hasData && token.volume > 0 ? formatVolume(token.volume) : "-"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      aria-label={isFav ? `Remove ${token.pair} from favorites` : `Add ${token.pair} to favorites`}
                      disabled={pendingFavoritePair === token.pair}
                      onClick={(event) => toggleFav(token.pair, event)}
                      className="p-2 disabled:opacity-50"
                    >
                      {isFav ? <MdStar size={18} className="text-yellow-500" /> : <MdStarBorder size={18} className="text-white/30" />}
                    </button>
                    <div className="text-right">
                    <p className="text-sm font-bold text-white tabular-nums">
                      {hasData ? `$${token.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: token.price > 100 ? 2 : 4 })}` : "-"}
                    </p>
                    {hasData ? (
                      <span className={clsx(
                        "inline-block text-micro font-bold px-1.5 py-0.5 rounded mt-1",
                        isUp ? "bg-success-2/10 text-success-2" : "bg-error-1/10 text-error-1"
                      )}>
                        {isUp ? "+" : ""}{token.change.toFixed(2)}%
                      </span>
                    ) : (
                      <span className="inline-block text-micro font-bold px-1.5 py-0.5 rounded mt-1 text-white/40">-</span>
                    )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* ─── Pagination Controls ─── */}
        {totalPages > 1 && (
          <div className="flex items-center justify-end gap-1 mt-4">
            {/* Prev */}
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="w-8 h-8 rounded border border-white/[0.06] hover:bg-white/[0.05] flex items-center justify-center text-white/50 disabled:text-white/15 disabled:cursor-not-allowed transition-all"
            >
              <IoChevronBackOutline size={14} />
            </button>

            {/* Pages */}
            {getPageNumbers(currentPage, totalPages).map((p, idx) => {
              if (p === "...") {
                return (
                  <span key={`dots-${idx}`} className="w-8 h-8 flex items-center justify-center text-white/30 text-xs">
                    ...
                  </span>
                );
              }
              const active = currentPage === p;
              return (
                <button
                  key={`page-${p}`}
                  onClick={() => setCurrentPage(p as number)}
                  className={clsx(
                    "w-8 h-8 rounded text-xs font-semibold transition-all border border-transparent",
                    active
                      ? "bg-primary text-white font-bold"
                      : "text-white/60 hover:bg-white/[0.05]"
                  )}
                >
                  {p}
                </button>
              );
            })}

            {/* Next */}
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="w-8 h-8 rounded border border-white/[0.06] hover:bg-white/[0.05] flex items-center justify-center text-white/50 disabled:text-white/15 disabled:cursor-not-allowed transition-all"
            >
              <IoChevronForwardOutline size={14} />
            </button>
          </div>
        )}

      </div>
    </main>
  );
}

export default function MarketsPage() {
  return (
    <PageSuspense fallback={<MarketsPageSkeleton />}>
      <MarketsPageInner />
    </PageSuspense>
  );
}
