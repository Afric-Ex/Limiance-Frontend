"use client";

import { Search } from "@/src/components/icons/search";
import { PlaceSpot, type TpslPreview } from "@/src/components/trades/place-spot";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { useMarketFeed } from "@/src/hooks/use-market-feed";
import { useOrderBook } from "@/src/hooks/use-order-book";
import { useRecentTrades } from "@/src/hooks/use-recent-trades";
import { OrderBookTabs } from "@/src/components/trades/order-book-tabs";
import { ChartViewTabs, type ChartView } from "@/src/components/trades/chart-view-tabs";
import { MobileMarketStats } from "@/src/components/trades/mobile-market-stats";
import { SpotPairHeader } from "@/src/components/trades/spot-pair-header";
import { countDecimalPlaces } from "@/src/utils/market-precision";
import { TradingPanel } from "@/src/components/trades/trading-panel";
import { Skeleton } from "@/src/components/shared/skeleton";
import { MarginTradePageSkeleton } from "@/src/components/skeletons/trades";
import { successNotification, errorNotification, loadingNotification, dismissNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { readList } from "@/src/lib/api-response";
import { getLatestTradePrice } from "@/src/lib/recent-trades";
import { mergeLiveOpenOrders } from "@/src/lib/trades/order-event-sync";
import {
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  TextInput,
  Popover,
  PopoverTarget,
  PopoverDropdown,
  Modal,
  Button
} from "@mantine/core";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { MdKeyboardArrowDown } from "react-icons/md";
import clsx from "clsx";
import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { matchesPairSearch, normalizePair } from "@/src/utils/pair";

import { MobileTopBar } from "@/src/components/shared/mobile-top-bar";
import { KycRequiredGate } from "@/src/components/shared/kyc-required-gate";
import { IoChevronDown, IoChevronUp, IoSwapHorizontal, IoBarChartOutline, IoListOutline } from "react-icons/io5";
import { MobileBottomSheet } from "@/src/components/shared/mobile-bottom-sheet";
import { MobileBottomNav } from "@/src/components/shared/mobile-bottom-nav";

const CandlestickChart = dynamic(
  () => import("@/src/components/trades/candlestick-chart"),
  { ssr: false, loading: () => <Skeleton variant="chart" height="100%" /> }
);

type TradeMode = "cross" | "isolated";
const MOBILE_MARGIN_LEVERAGE_PRESETS = [1, 2, 3, 5, 10, 15, 20, 25, 50];

function MarginTrades() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pairParam = searchParams.get("pair");
  const initialPair = pairParam ? normalizePair(pairParam) : "BTC/USDT";
  const [selectedPair, setSelectedPair] = useState(initialPair);

  useEffect(() => {
    setSelectedPair(pairParam ? normalizePair(pairParam) : "BTC/USDT");
  }, [pairParam]);
  const [hideOtherPairs] = useState(false);
  const [pairSearch, setPairSearch] = useState("");
  // Mobile and desktop headers are BOTH mounted (one is hidden by CSS), so they
  // need separate state — sharing it would open both dropdowns at once.
  const [pairMenuOpen, setPairMenuOpen] = useState(false);
  const [pairMenuDesktopOpen, setPairMenuDesktopOpen] = useState(false);
  const MARGIN_PREFS_KEY = "limiance.margin.prefs.v1";
  const [tradeMode, setTradeMode] = useState<TradeMode>(() => {
    if (typeof window === "undefined") return "cross";
    try {
      const saved = JSON.parse(localStorage.getItem(MARGIN_PREFS_KEY) || "{}");
      return saved.mode === "isolated" ? "isolated" : "cross";
    } catch {
      return "cross";
    }
  });
  const [leverage, setLeverage] = useState<number>(() => {
    if (typeof window === "undefined") return 3;
    try {
      const saved = JSON.parse(localStorage.getItem(MARGIN_PREFS_KEY) || "{}");
      const lev = Number(saved.leverage);
      return Number.isFinite(lev) && lev >= 1 ? lev : 3;
    } catch {
      return 3;
    }
  });
  const { data: marginSettings } = useQuery({
    queryKey: tradingKeys.marginSettings,
    queryFn: () => tradingService.fetchMarginSettings(),
    select: (res: any) => res?.data ?? res,
    retry: false,
    throwOnError: false,
  });

  // Hydrate mode and leverage from the server so they survive reloads and
  // match the backend account settings.
  useEffect(() => {
    if (!marginSettings) return;
    const serverMode = String(
      marginSettings.mode ??
        marginSettings.margin_mode ??
        marginSettings.trade_mode ??
        marginSettings.marginMode ??
        ""
    ).toLowerCase();
    if (serverMode === "cross" || serverMode === "isolated") {
      setTradeMode(serverMode);
    }
    const serverLeverage = Number(
      marginSettings.max_leverage ??
        marginSettings.maxLeverage ??
        marginSettings.leverage
    );
    if (Number.isFinite(serverLeverage) && serverLeverage >= 1) {
      setLeverage(serverLeverage);
    }
  }, [marginSettings]);

  const [clickedPrice, setClickedPrice] = useState<{ price: number; seq: number } | null>(null);
  const [chartLastPrice, setChartLastPrice] = useState<number | null>(null);
  
  // Mobile chart toggle
  const [chartExpanded, setChartExpanded] = useState(false);
  const [mobileMode, setMobileMode] = useState<"trade" | "chart">("trade");
  const [mobileChartView, setMobileChartView] = useState<ChartView>("chart");
  const [mobileFullscreenControl, setMobileFullscreenControl] = useState<{
    toggle: () => void;
    isFullscreen: boolean;
  } | null>(null);
  const [orderBookOpen, setOrderBookOpen] = useState(false);
  const [quickOrderOpen, setQuickOrderOpen] = useState(false);
  const [quickOrderSide, setQuickOrderSide] = useState<"buy" | "sell">("buy");
  const [tpslPreview, setTpslPreview] = useState<TpslPreview>({});
  // Last placed trade — shown as an orange FILL tag on the chart
  const [placedFill, setPlacedFill] = useState<{
    side: string;
    price: number;
    quantity: number;
    takeProfit?: number;
    stopLoss?: number;
  } | null>(null);
  useEffect(() => {
    setPlacedFill(null);
    setTpslPreview({});
    setClickedPrice(null);
    setChartLastPrice(null);
  }, [selectedPair]);

  const feed = useMarketFeed(selectedPair);
  const orderBook = useOrderBook(selectedPair, "margin");

  const { data: marginAccount, isPending: marginAccountPending, refetch: refetchMarginAccount, isError: marginAccountError } = useQuery({
    queryKey: ['margin-account'],
    queryFn: () => tradingService.getMarginAccount(),
    retry: 2,
    retryDelay: 1000,
    // If the server is unreachable or slow to answer, keep retrying in the
    // background instead of treating the failure as "no account".
    refetchInterval: (query) => (query.state.status === 'error' ? 3000 : false),
    throwOnError: false,
  });

  const { mutate: createMarginAccount, isPending: creatingMarginAccount } = useMutation({
    mutationFn: () => tradingService.createMarginAccount(),
    onSuccess: () => {
      successNotification("Margin account created successfully");
      refetchMarginAccount();
    },
    onError: (e: any) => errorMessageHandler(e),
  });

  const { data: openOrders } = useQuery({
    queryKey: tradingKeys.openOrders(hideOtherPairs ? selectedPair : undefined, "margin"),
    queryFn: () => tradingService.fetchMarginOpenOrders({ pair: hideOtherPairs ? selectedPair : undefined }),
    select: (res: any) =>
      mergeLiveOpenOrders(readList<Record<string, any>>(res), {
        pair: hideOtherPairs ? selectedPair : undefined,
        market: "margin",
      }),
    refetchInterval: 5000,
    retry: false,
    throwOnError: false,
  });

  const { data: marginPositions } = useQuery({
    queryKey: ["margin-positions"],
    queryFn: () => tradingService.marginPositions(),
    select: (res: unknown) => readList<Record<string, any>>(res),
    retry: false,
    throwOnError: false,
  });

  const { recentTrades, recentTradesLoading } = useRecentTrades(selectedPair, "margin");
  const latestTradePrice = getLatestTradePrice(recentTrades);
  const bestAsk = orderBook.sellOrders[0]?.price;
  const bestBid = orderBook.buyOrders[0]?.price;
  const orderBookMidPrice = bestAsk && bestBid ? (bestAsk + bestBid) / 2 : bestAsk ?? bestBid ?? null;

  const isFeedPriceConsistent =
    feed.price != null &&
    feed.price > 0 &&
    (bestBid == null || bestAsk == null || (feed.price >= bestBid * 0.98 && feed.price <= bestAsk * 1.02));

  const effectiveMarketPrice =
    (chartLastPrice != null && chartLastPrice > 0 ? chartLastPrice : null) ??
    (orderBook.lastPrice != null && orderBook.lastPrice > 0 ? orderBook.lastPrice : null) ??
    (latestTradePrice != null && latestTradePrice > 0 ? latestTradePrice : null) ??
    orderBookMidPrice ??
    (isFeedPriceConsistent ? feed.price : null) ??
    (feed.price != null && feed.price > 0 ? feed.price : null) ??
    null;
  const lastTradedPrice = orderBook.lastPrice ?? latestTradePrice ?? chartLastPrice ?? feed.price ?? null;

  const { mutate: handleSetLeverage } = useMutation({
    mutationFn: (newLeverage: number) => tradingService.setMarginLeverage(newLeverage),
    onSuccess: (_data, newLeverage) => {
      setLeverage(newLeverage);
      try {
        localStorage.setItem(MARGIN_PREFS_KEY, JSON.stringify({ mode: tradeMode, leverage: newLeverage }));
      } catch { /* ignore storage failure */ }
      queryClient.invalidateQueries({ queryKey: tradingKeys.marginSettings });
      queryClient.invalidateQueries({ queryKey: tradingKeys.marginLeverages });
      successNotification(`Margin leverage set to ${newLeverage}x`, MARGIN_MODE_TOAST_ID);
    },
    onError: (e) => errorMessageHandler(e),
  });

  const MARGIN_MODE_TOAST_ID = "margin-mode-switch";
  useEffect(() => () => dismissNotification(MARGIN_MODE_TOAST_ID), []);

  const { mutate: handleSetMarginMode, isPending: switchingMarginMode } = useMutation({
    mutationFn: (mode: TradeMode) => tradingService.setMarginMode(mode),
    onSuccess: (_data, mode) => {
      setTradeMode(mode);
      const cap = mode === "cross" ? 10 : 125;
      const nextLev = leverage > cap ? cap : leverage;
      try {
        localStorage.setItem(MARGIN_PREFS_KEY, JSON.stringify({ mode, leverage: nextLev }));
      } catch { /* ignore storage failure */ }
      queryClient.invalidateQueries({ queryKey: tradingKeys.marginSettings });
      queryClient.invalidateQueries({ queryKey: ["margin-account"] });
      successNotification(`Margin mode set to ${mode === "cross" ? "Cross" : "Isolated"}`, MARGIN_MODE_TOAST_ID);
      if (leverage > cap) {
        setLeverage(cap);
        handleSetLeverage(cap);
      }
    },
    onError: (e) => {
      // Single deduped error toast replacing the loading row (the
      // previous handler stacked repeated toasts for one refusal).
      const msg =
        (e as any)?.response?.data?.message ??
        (e as any)?.response?.data?.error ??
        (e as any)?.message ??
        "Failed to switch margin mode";
      errorNotification(String(msg), MARGIN_MODE_TOAST_ID);
    },
  });

  // Desktop mode tabs retain their existing leverage caps.
  const handleTradeModeChange = (v: string | null) => {
    const m = (v ?? "cross") as TradeMode;
    if (m === tradeMode || switchingMarginMode) return;
    const label = m === "cross" ? "Cross" : "Isolated";
    loadingNotification(`Switching to ${label}…`, MARGIN_MODE_TOAST_ID);
    handleSetMarginMode(m);
  };

  const handleMobileTradeModeChange = (v: string) => {
    const m = v as TradeMode;
    if (m === tradeMode || switchingMarginMode) return;
    const label = m === "cross" ? "Cross" : "Isolated";
    loadingNotification(`Switching to ${label}…`, MARGIN_MODE_TOAST_ID);
    handleSetMarginMode(m);
  };

  const maxMobileLeverage = tradeMode === "cross" ? 50 : 10;

  // Compact mode and leverage selectors for mobile (the desktop trade form has its own tabs).
  const mobileTradeModeSwitcher = (
    <div className="flex items-center gap-2">
      <div className="relative min-w-0 flex-1">
        <select
          aria-label="Margin mode"
          value={tradeMode}
          onChange={(event) => handleMobileTradeModeChange(event.currentTarget.value)}
          className="h-8 w-full appearance-none rounded-md border border-white/[0.06] bg-white/[0.05] px-2 pr-7 text-xs font-semibold text-white/85 outline-none"
        >
          <option value="cross" className="bg-[#181a20]">Cross</option>
          <option value="isolated" className="bg-[#181a20]">Isolated</option>
        </select>
        <MdKeyboardArrowDown aria-hidden="true" className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-white/50" size={16} />
      </div>
      <div className="relative w-[76px] shrink-0">
        <select
          aria-label="Leverage"
          value={leverage}
          onChange={(event) => {
            const nextLeverage = Number(event.currentTarget.value);
            setLeverage(nextLeverage);
            handleSetLeverage(nextLeverage);
          }}
          className="h-8 w-full appearance-none rounded-md border border-white/[0.06] bg-white/[0.05] px-2 pr-7 text-xs font-semibold text-white/85 outline-none"
        >
          {MOBILE_MARGIN_LEVERAGE_PRESETS.filter((value) => value <= maxMobileLeverage).map((value) => (
            <option key={value} value={value} className="bg-[#181a20]">{value}x</option>
          ))}
        </select>
        <MdKeyboardArrowDown aria-hidden="true" className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-white/50" size={16} />
      </div>
    </div>
  );

  // Price flash effect
  const [flashClass, setFlashClass] = useState("");
  const prevPriceRef = useRef<number | null>(null);
  useEffect(() => {
    setFlashClass("");
    prevPriceRef.current = null;
  }, [selectedPair]);
  useEffect(() => {
    if (feed.price === null) return;
    const prev = prevPriceRef.current;
    prevPriceRef.current = feed.price;
    if (prev === null || feed.price === prev) return;
    setFlashClass(feed.price > prev ? "animate-flash-green" : "animate-flash-red");
    const t = setTimeout(() => setFlashClass(""), 600);
    return () => clearTimeout(t);
  }, [feed.price]);

  const displayPriceDecimals =
    feed.precision.tickSize > 0
      ? countDecimalPlaces(feed.precision.tickSize)
      : feed.precision.pricePrecision;
  const normalizedSymbol = selectedPair.replace(/[/\\\-_\s]/g, "").toUpperCase();


  const filteredMarkets = pairSearch.trim()
    ? (feed.markets || []).filter((m: any) => matchesPairSearch(m, pairSearch))
    : (feed.markets || []);

  const handleSelectPair = (base: string, quote: string) => {
    const nextPair = normalizePair(`${base}/${quote}`);
    setSelectedPair(nextPair);
    router.replace(`/trades/margin?pair=${encodeURIComponent(nextPair)}`, { scroll: false });
    setPairSearch("");
    setPairMenuOpen(false);
    setPairMenuDesktopOpen(false);
  };

  // Open margin orders already filtered by selectedPair (query key) — draw Entry/TP/SL on the chart.
  // The backend may return TP/SL under different names (camelCase on orders,
  // snake_case on OCO/trigger orders), so read defensively.
  const chartOrderLevels: any[] =
    (openOrders ?? []).flatMap((order: any) => {
      const entry = Number(order.price ?? order.entryPrice);
      const takeProfit = Number(order.takeProfit ?? order.take_profit ?? order.take_profit_price ?? order.tp_trigger_price ?? order.tp_price ?? order.tp);
      const stopLoss = Number(order.stopLoss ?? order.stop_loss ?? order.stop_loss_price ?? order.sl_trigger_price ?? order.sl_price ?? order.sl);
      const side = String(order.side ?? "").toUpperCase();
      const amount = Number(order.amount ?? order.quantity);

      return [
        ...(entry
          ? [{
              id: `order-${order.id ?? entry}-entry`,
              label: "Entry",
              price: entry,
              color: "entry" as const,
              detail: `${side || "ORDER"}${amount ? ` ${amount}` : ""}`,
            }]
          : []),
        ...(takeProfit
          ? [{
              id: `order-${order.id ?? takeProfit}-tp`,
              label: "TP",
              price: takeProfit,
              color: "tp" as const,
            }]
          : []),
        ...(stopLoss
          ? [{
              id: `order-${order.id ?? stopLoss}-sl`,
              label: "SL",
              price: stopLoss,
              color: "sl" as const,
            }]
          : []),
      ];
    });

  // Margin positions carry TP/SL too — draw Entry/TP/SL lines for them as well.
  const positionLevels =
    (Array.isArray(marginPositions) ? marginPositions : [])
      .filter((p: any) => {
        const pPair = p.pair || p.symbol || `${p.base || ""}/${p.quote || "USDT"}`;
        return pPair.replace(/[/\\\-_\s]/g, "").toUpperCase() === normalizedSymbol;
      })
      .flatMap((p: any) => {
        const side = String(p?.side ?? "").toLowerCase();
        const sideLabel =
          side === "long" || side === "buy" ? "LONG" :
          side === "short" || side === "sell" ? "SHORT" :
          (p?.side || "").toUpperCase();
        const size = Number(p.quantity ?? p.size ?? 0);
        const entry = Number(p.price ?? p.entryPrice ?? p.entry_price ?? 0);
        const takeProfit = Number(p.takeProfit ?? p.take_profit_price ?? p.take_profit ?? p.tp_price ?? p.tp);
        const stopLoss = Number(p.stopLoss ?? p.stop_loss_price ?? p.stop_loss ?? p.sl_price ?? p.sl);
        const key = p.id ?? p._id ?? p.position_id ?? `${p.pair}-${size}-${entry}`;
        const detail = `${sideLabel}${size ? ` ${size}` : ""}${p.leverage ? ` ${p.leverage}X` : ""}`;
        return [
          ...(entry ? [{ id: `mpos-${key}-entry`, label: "Entry", price: entry, color: "entry" as const, detail }] : []),
          ...(takeProfit ? [{ id: `mpos-${key}-tp`, label: "TP", price: takeProfit, color: "tp" as const }] : []),
          ...(stopLoss ? [{ id: `mpos-${key}-sl`, label: "SL", price: stopLoss, color: "sl" as const }] : []),
        ];
      });
    positionLevels.forEach((level) => chartOrderLevels.push(level));

  // Live TP/SL preview from the order form, shown before the order is placed
  const previewTpslLevels = [];
  const isFinitePositive = (v: number | undefined): v is number => Number.isFinite(v) && (v ?? 0) > 0;
  if (isFinitePositive(tpslPreview.buyTp)) previewTpslLevels.push({ id: "preview-tp-buy", label: "TP", price: tpslPreview.buyTp, color: "tp", detail: "BUY" });
  if (isFinitePositive(tpslPreview.buySl)) previewTpslLevels.push({ id: "preview-sl-buy", label: "SL", price: tpslPreview.buySl, color: "sl", detail: "BUY" });
  if (isFinitePositive(tpslPreview.sellTp)) previewTpslLevels.push({ id: "preview-tp-sell", label: "TP", price: tpslPreview.sellTp, color: "tp", detail: "SELL" });
  if (isFinitePositive(tpslPreview.sellSl)) previewTpslLevels.push({ id: "preview-sl-sell", label: "SL", price: tpslPreview.sellSl, color: "sl", detail: "SELL" });
  previewTpslLevels.forEach((level) => chartOrderLevels.push(level));

  // Orange tag for the trade the user just placed
  if (placedFill && Number.isFinite(placedFill.price) && placedFill.price > 0) {
    chartOrderLevels.push({
      id: `fill-${placedFill.side}-${placedFill.price}-${placedFill.quantity}`,
      label: "FILL",
      price: placedFill.price,
      color: "fill",
      detail: `${placedFill.side.toUpperCase()}${placedFill.quantity ? ` ${placedFill.quantity}` : ""}`,
    });
  }
  if (placedFill?.takeProfit && Number.isFinite(placedFill.takeProfit) && placedFill.takeProfit > 0) {
    chartOrderLevels.push({
      id: `placed-${placedFill.side}-tp`,
      label: "TP",
      price: placedFill.takeProfit,
      color: "tp",
      detail: `${placedFill.side.toUpperCase()} · placed`,
    });
  }
  if (placedFill?.stopLoss && Number.isFinite(placedFill.stopLoss) && placedFill.stopLoss > 0) {
    chartOrderLevels.push({
      id: `placed-${placedFill.side}-sl`,
      label: "SL",
      price: placedFill.stopLoss,
      color: "sl",
      detail: `${placedFill.side.toUpperCase()} · placed`,
    });
  }

  const [base, quote] = selectedPair.split("/");
  const marginMenuContext = {
    marketPrice: effectiveMarketPrice,
    leverage,
    tradeMode,
    precision: feed.precision,
  };

  // Only treat the account as genuinely missing once the server has responded
  // successfully. While the request is in flight (possible slow/unresponsive
  // server) or has failed, keep the page in its loading state rather than
  // prompting the user to create a margin account.
  const marginAccountResolved = !marginAccountPending && !marginAccountError;
  const marginAccountMissing =
    marginAccountResolved &&
    (marginAccount?.success === false ||
      !marginAccount?.data ||
      marginAccount?.data?.margin_level === "" ||
      marginAccount?.data?.margin_level === null ||
      marginAccount?.data?.margin_level === undefined);

  if (!marginAccountResolved) {
    return <MarginTradePageSkeleton />;
  }

  return (
    <div className="flex gap-1 flex-col h-full bg-black min-h-screen page-enter">

      {/* ─── Mobile Sticky Top Bar ─── */}
      <MobileTopBar
        title=""
        leftElement={
          <div className="flex items-center gap-1">
            <Popover width={300} position="bottom-start" shadow="md" opened={pairMenuOpen} onChange={setPairMenuOpen}>
              <PopoverTarget>
                <button
                  aria-label="Change trading pair"
                  onClick={() => setPairMenuOpen((v) => !v)}
                  className="flex items-center gap-1 px-1 py-0.5 rounded tap-scale"
                >
                  <IoSwapHorizontal size={16} className="text-white/40 shrink-0" />
                  <span className="text-body font-bold text-white/90">{selectedPair}</span>
                  <MdKeyboardArrowDown className="text-white/40" size={16} />
                </button>
              </PopoverTarget>
              <PopoverDropdown className="!bg-[#181a20] !border-white/[0.06] !p-0">
                <div className="flex flex-col">
                  <div className="p-3 border-b border-white/[0.06]">
                    <TextInput
                      classNames={{
                        input: "!h-8 !bg-white/5 placeholder:!text-white/30 !border-0 focus:!border focus:!border-primary !rounded text-xs",
                      }}
                      placeholder="Search pairs (BTC, ETH…)"
                      leftSection={<Search className="w-4 h-4" />}
                      value={pairSearch}
                      onChange={(e) => setPairSearch(e.target.value)}
                    />
                  </div>
                  <div className="max-h-[50vh] overflow-auto py-1">
                    {filteredMarkets.length === 0 ? (
                      <div className="text-center py-8 text-xs text-white/30">No pairs found</div>
                    ) : (
                      filteredMarkets.slice(0, 30).map((m) => (
                        <button
                          key={m.symbol}
                          onClick={() => handleSelectPair(m.base, m.quote)}
                          className={clsx(
                            "w-full flex items-center justify-between px-4 py-2.5 hover:bg-white/[0.04] transition-colors text-left",
                            selectedPair === `${m.base}/${m.quote}` && "bg-white/[0.03]"
                          )}
                        >
                          <div className="flex flex-col gap-0">
                            <span className="text-xs font-bold text-white/90">
                              {m.base}<span className="text-white/40">/{m.quote}</span>
                            </span>
                            <span className="text-2xs text-white/30">{m.symbol}</span>
                          </div>
                          <span className={clsx("text-xs font-semibold", m.percent_change >= 0 ? "text-success-2" : "text-error-1")}>
                            {m.percent_change >= 0 ? "+" : ""}{m.percent_change}%
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </PopoverDropdown>
            </Popover>
          </div>
        }
        rightElement={
          <div className="flex items-center gap-2">
            <div className="flex items-center bg-white/[0.06] rounded-lg p-0.5 gap-0.5 min-[1150px]:hidden">
              <button onClick={() => setMobileMode("chart")} className={`p-1.5 rounded-md transition-all ${mobileMode === "chart" ? "bg-white/15 text-white" : "text-white/40"}`}><IoBarChartOutline size={15} /></button>
              <button onClick={() => setMobileMode("trade")} className={`p-1.5 rounded-md transition-all ${mobileMode === "trade" ? "bg-white/15 text-white" : "text-white/40"}`}><IoListOutline size={15} /></button>
            </div>
          </div>
        }
      />

      {/* 3-Column Layout */}
      <div className="hidden min-[1150px]:grid min-[1150px]:grid-cols-[minmax(0,1fr)_305px_305px] min-[1150px]:grid-rows-[auto_max(480px,calc(100vh-164px))_auto] content-start gap-1 px-1 pt-1 flex-1 pb-1 min-h-0 relative">

        {/* Desktop pair bar: sits above chart + order book, beside the trade form */}
        <SpotPairHeader
          className="min-[1150px]:col-span-2 min-[1150px]:col-start-1 min-[1150px]:row-start-1"
          selectedPair={selectedPair}
          feed={feed}
          flashClass={flashClass}
          menuOpen={pairMenuDesktopOpen}
          onMenuOpenChange={setPairMenuDesktopOpen}
          pairSearch={pairSearch}
          onPairSearchChange={setPairSearch}
          markets={filteredMarkets}
          onSelectPair={handleSelectPair}
          currentPrice={effectiveMarketPrice}
          priceDecimals={displayPriceDecimals}
        />

        {/* Chart Column (Responsive) */}
        <div className="flex flex-col gap-1 overflow-hidden min-w-0 min-[1150px]:col-start-1 min-[1150px]:row-start-2">
          <div className={clsx("bg-[#181a20] rounded relative flex flex-col transition-all duration-300", chartExpanded ? "h-[950px] shrink-0" : "flex-1 min-[1150px]:min-h-0")}>
            <CandlestickChart
              key={selectedPair}
              symbol={selectedPair}
              market="margin"
              orderBook={orderBook}
              orderLevels={chartOrderLevels}
              priceRange={{ min: feed.low24h, max: feed.high24h }}
              lastPrice={lastTradedPrice}
              onLastPriceChange={setChartLastPrice}
              pricePrecision={feed.precision.pricePrecision}
              tickSize={feed.precision.tickSize}
              insightTabs
              recentTrades={recentTrades}
            />

            {/* Mobile chart expand toggle */}
            <button
              onClick={() => setChartExpanded(!chartExpanded)}
              className="min-[1150px]:hidden absolute bottom-2 right-2 w-8 h-8 bg-black/50 backdrop-blur border border-white/10 rounded-lg flex items-center justify-center text-white/60 hover:text-white"
            >
              {chartExpanded ? <IoChevronUp /> : <IoChevronDown />}
            </button>
          </div>
        </div>

        {/* COL 2: Order Book and live market trades */}
        <OrderBookTabs
          className="hidden min-[1150px]:flex min-h-0 min-[1150px]:col-start-2 min-[1150px]:row-start-2"
          menuMarket="margin"
          menuPair={selectedPair}

          marginContext={marginMenuContext}
          buyOrders={orderBook.buyOrders}
          sellOrders={orderBook.sellOrders}
          recentTrades={recentTrades}
          recentTradesLoading={recentTradesLoading}
          base={base}
          quote={quote}
          currentPrice={effectiveMarketPrice}
          bookLastPrice={orderBook.lastPrice}
          dayChangePercent={feed.changePercent24h}
          buyPercentage={orderBook.buyPercentage}
          sellPercentage={orderBook.sellPercentage}
          isConnected={orderBook.isConnected}
          lastUpdated={orderBook.lastUpdated}
          onSelectPrice={(price) => setClickedPrice((prev) => ({ price, seq: (prev?.seq ?? 0) + 1 }))}
          pricePrecision={feed.precision.pricePrecision}
          tickSize={feed.precision.tickSize}
          quantityPrecision={feed.precision.quantityPrecision}
        />

        {/* Desktop trading panel: Open Orders / Positions / Borrowings / ... (spans under chart + order book) */}
        <div className="hidden min-[1150px]:flex flex-col min-w-0 min-h-[260px] max-h-[420px] col-span-2 col-start-1 row-start-3">
          <TradingPanel
            selectedPair={selectedPair}
            market="margin"
            className="flex-1 min-h-0"
            marketPrice={effectiveMarketPrice ?? feed.price}
            precision={feed.precision}
            leverage={leverage}
            marginMode={tradeMode}
          />
        </div>

        {/* COL 3: Trade Form (Responsive) */}
        <div className="bg-[#181a20] flex flex-col overflow-y-auto max-[1150px]:min-h-[400px] min-[1150px]:col-start-3 min-[1150px]:row-start-1 min-[1150px]:row-span-3">
          <div className="px-4 pt-3 text-base font-bold text-white">Trade</div>
          <Tabs
            classNames={{
              tab: "!py-2.5 !px-3 max-[1150px]:!py-4 max-[1150px]:flex-1 hover:!bg-transparent data-[active]:!text-white data-[active]:!border-b-2 data-[active]:!border-primary !border-b-2 !border-transparent !rounded-none font-bold text-xs max-[1150px]:text-sm text-white/50",
              list: "flex items-center gap-1 px-1 before:!border-0 w-full",
              panel: "!p-4",
            }}
            value={tradeMode}
            onChange={handleTradeModeChange}
          >
            <TabsList className="w-full">
              <TabsTab value="cross">Cross {tradeMode === "cross" ? `${leverage}x` : "3x"}</TabsTab>
              <TabsTab value="isolated">Isolated {tradeMode === "isolated" ? `${leverage}x` : "10x"}</TabsTab>
            </TabsList>
            <TabsPanel value="cross">
              <PlaceSpot
                key={`${selectedPair}-cross`}
                onFill={setPlacedFill}
                onTpslChange={setTpslPreview}
                pair={selectedPair}
                mode="cross"
                sideToggle
                leverage={leverage}
                onLeverageChange={setLeverage}
                onLeverageChangeEnd={(val) => handleSetLeverage(val)}
                marketPrice={effectiveMarketPrice}
                clickedPrice={clickedPrice}
                marketPrecision={feed.precision}
                orderBook={orderBook}
              />
            </TabsPanel>
            <TabsPanel value="isolated">
              <PlaceSpot
                key={`${selectedPair}-isolated`}
                onFill={setPlacedFill}
                onTpslChange={setTpslPreview}
                pair={selectedPair}
                mode="isolated"
                sideToggle
                leverage={leverage}
                onLeverageChange={setLeverage}
                onLeverageChangeEnd={(val) => handleSetLeverage(val)}
                marketPrice={effectiveMarketPrice}
                clickedPrice={clickedPrice}
                marketPrecision={feed.precision}
                orderBook={orderBook}
              />
            </TabsPanel>
          </Tabs>
        </div>

      </div>

      {/* MOBILE VIEW */}
      <div className="min-[1150px]:hidden flex flex-col flex-1 pb-[80px] min-h-0 relative">
        {mobileMode === "chart" && (
          <ChartViewTabs
            className="border-b border-white/[0.06] bg-[#181a20] px-2"
            value={mobileChartView}
            onChange={(view) => {
              setMobileChartView(view);
              setMobileMode("chart");
            }}
            onZoomClick={mobileFullscreenControl?.toggle}
            isFullscreen={mobileFullscreenControl?.isFullscreen}
          />
        )}
        {mobileMode === "chart" && (
          <MobileMarketStats
            price={effectiveMarketPrice}
            changePercent={feed.changePercent24h}
            high={feed.high24h}
            low={feed.low24h}
            change={feed.change24h}
            volume={feed.volume24h}
            volumePrice={feed.price}
            base={base}
            quote={quote}
            priceDecimals={displayPriceDecimals}
          />
        )}
        {mobileMode === "chart" ? (
          // --- CHART VIEW ---
          <div className="flex flex-col flex-1 overflow-auto custom-scrollbar pb-[65px]">
            <div className="h-[400px] shrink-0 bg-[#181a20]">
              <CandlestickChart
                key={selectedPair}
                symbol={selectedPair}
                market="margin"
                orderBook={orderBook}
                orderLevels={chartOrderLevels}
                priceRange={{ min: feed.low24h, max: feed.high24h }}
                lastPrice={lastTradedPrice}
                onLastPriceChange={setChartLastPrice}
                pricePrecision={feed.precision.pricePrecision}
                tickSize={feed.precision.tickSize}
                insightTabs
                activeView={mobileChartView}
                onViewChange={setMobileChartView}
                hideViewTabs
                hideFullscreenButton
                onFullscreenControlChange={setMobileFullscreenControl}
                recentTrades={recentTrades}
              />
            </div>

            {/* Bottom Action Bar */}
            <div className="bg-[#181a20] py-4 px-6 flex justify-center gap-4">
              <button onClick={() => { setQuickOrderSide("buy"); setQuickOrderOpen(true); }} className="flex-1 max-w-[160px] bg-[#2ecc71] text-white font-bold rounded-full py-2.5 text-sm active:scale-95 transition-transform">
                Buy
              </button>
              <button onClick={() => { setQuickOrderSide("sell"); setQuickOrderOpen(true); }} className="flex-1 max-w-[160px] bg-[#e74c3c] text-white font-bold rounded-full py-2.5 text-sm active:scale-95 transition-transform">
                Sell
              </button>
            </div>

            <OrderBookTabs
              className="min-[1150px]:hidden shrink-0"
              fixedHeight={320}
              menuMarket="margin"
              menuPair={selectedPair}

              marginContext={marginMenuContext}
              buyOrders={orderBook.buyOrders}
              sellOrders={orderBook.sellOrders}
              recentTrades={recentTrades}
              recentTradesLoading={recentTradesLoading}
              base={base}
              quote={quote}
              currentPrice={effectiveMarketPrice}
              bookLastPrice={orderBook.lastPrice}
              dayChangePercent={feed.changePercent24h}
              buyPercentage={orderBook.buyPercentage}
              sellPercentage={orderBook.sellPercentage}
              isConnected={orderBook.isConnected}
              lastUpdated={orderBook.lastUpdated}
              onSelectPrice={(price) => setClickedPrice((prev) => ({ price, seq: (prev?.seq ?? 0) + 1 }))}
              pricePrecision={feed.precision.pricePrecision}
              tickSize={feed.precision.tickSize}
              quantityPrecision={feed.precision.quantityPrecision}
            />
          </div>
        ) : (
          // --- TRADE VIEW ---
          <div className="flex flex-col flex-1 min-h-0 bg-[#181a20] pb-[65px]">
            <div className="grid min-w-0 flex-1 min-h-[360px] grid-cols-[minmax(0,55fr)_minmax(0,45fr)] gap-2 overflow-hidden p-2">
            <div className="flex min-h-0 min-w-0 flex-col overflow-y-auto rounded-xl border border-white/[0.06] bg-[#181a20]">
              {/* Left Side: Trade Form */}
              <div className="w-full">
                <Tabs
                  classNames={{
                    tab: "!py-3 !px-2 flex-1 hover:!bg-transparent data-[active]:!border-b-[2px] data-[active]:!border-primary data-[active]:!text-white !border-b-[2px] !border-transparent !rounded-none font-bold text-xs text-white/40",
                    list: "border-b border-white/[0.06] flex items-center before:!border-0 w-full",
                    panel: "!px-3 !pb-4",
                  }}
                  value={quickOrderSide}
                  onChange={(v) => setQuickOrderSide(v as "buy"|"sell")}
                >
                  <TabsList>
                    <TabsTab value="buy" className="data-[active]:!text-[#2ecc71] data-[active]:!border-[#2ecc71]">Buy</TabsTab>
                    <TabsTab value="sell" className="data-[active]:!text-[#e74c3c] data-[active]:!border-[#e74c3c]">Sell</TabsTab>
                  </TabsList>
                  <div className="px-3 py-2">{mobileTradeModeSwitcher}</div>
                  <TabsPanel value="buy">
                    <PlaceSpot key={`${selectedPair}-quick-buy`} onFill={setPlacedFill} onTpslChange={setTpslPreview} pair={selectedPair} mode={tradeMode} leverage={leverage} onLeverageChange={setLeverage} onLeverageChangeEnd={(val) => handleSetLeverage(val)} marketPrice={effectiveMarketPrice} clickedPrice={clickedPrice} marketPrecision={feed.precision} orderBook={orderBook} compactSide="buy" />
                  </TabsPanel>
                  <TabsPanel value="sell">
                    <PlaceSpot key={`${selectedPair}-quick-sell`} onFill={setPlacedFill} onTpslChange={setTpslPreview} pair={selectedPair} mode={tradeMode} leverage={leverage} onLeverageChange={setLeverage} onLeverageChangeEnd={(val) => handleSetLeverage(val)} marketPrice={effectiveMarketPrice} clickedPrice={clickedPrice} marketPrecision={feed.precision} orderBook={orderBook} compactSide="sell" />
                  </TabsPanel>
                </Tabs>
              </div>
            </div>

            <div className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-white/[0.06]">
            <OrderBookTabs
              className="flex-1 min-h-0"
              hideRecentTrades
              menuMarket="margin"
              menuPair={selectedPair}

              marginContext={marginMenuContext}
              onExpandOrderBook={() => setOrderBookOpen(true)}
              buyOrders={orderBook.buyOrders}
              sellOrders={orderBook.sellOrders}
              recentTrades={recentTrades}
              recentTradesLoading={recentTradesLoading}
              base={base}
              quote={quote}
              currentPrice={effectiveMarketPrice}
              bookLastPrice={orderBook.lastPrice}
              dayChangePercent={feed.changePercent24h}
              buyPercentage={orderBook.buyPercentage}
              sellPercentage={orderBook.sellPercentage}
              isConnected={orderBook.isConnected}
              lastUpdated={orderBook.lastUpdated}
              onSelectPrice={(price) => setClickedPrice((prev) => ({ price, seq: (prev?.seq ?? 0) + 1 }))}
              pricePrecision={feed.precision.pricePrecision}
              tickSize={feed.precision.tickSize}
              quantityPrecision={feed.precision.quantityPrecision}
            />
            </div>
            </div>

            {/* Mobile trading panel */}
            <TradingPanel
            selectedPair={selectedPair}
            market="margin"
            mobile
            className="rounded mt-2 min-h-[420px]"
            marketPrice={effectiveMarketPrice ?? feed.price}
            precision={feed.precision}
            leverage={leverage}
            marginMode={tradeMode}
          />
          </div>
        )}
      </div>

      <MobileBottomSheet opened={quickOrderOpen} onClose={() => setQuickOrderOpen(false)} title="Quick Order">
        <div className="p-4 flex flex-col">
          <Tabs
            classNames={{
              tab: "!py-3 !px-2 flex-1 hover:!bg-transparent data-[active]:!border-b-[2px] data-[active]:!text-white !border-b-[2px] !border-transparent !rounded-none font-bold text-sm text-white/40",
              list: "border-b border-white/[0.06] flex items-center before:!border-0 w-full",
              panel: "!px-0 !pb-4",
            }}
            value={quickOrderSide}
            onChange={(v) => setQuickOrderSide(v as "buy" | "sell")}
          >
            <TabsList>
              <TabsTab value="buy" className="data-[active]:!text-[#2ecc71] data-[active]:!border-[#2ecc71]">Buy</TabsTab>
              <TabsTab value="sell" className="data-[active]:!text-[#e74c3c] data-[active]:!border-[#e74c3c]">Sell</TabsTab>
            </TabsList>
            <div className="py-3">{mobileTradeModeSwitcher}</div>
            <TabsPanel value="buy">
              <PlaceSpot key={`${selectedPair}-sheet-buy`} onFill={setPlacedFill} onTpslChange={setTpslPreview} pair={selectedPair} mode={tradeMode} leverage={leverage} onLeverageChange={setLeverage} marketPrice={effectiveMarketPrice} clickedPrice={clickedPrice} marketPrecision={feed.precision} orderBook={orderBook} compactSide="buy" />
            </TabsPanel>
            <TabsPanel value="sell">
              <PlaceSpot key={`${selectedPair}-sheet-sell`} onFill={setPlacedFill} onTpslChange={setTpslPreview} pair={selectedPair} mode={tradeMode} leverage={leverage} onLeverageChange={setLeverage} marketPrice={effectiveMarketPrice} clickedPrice={clickedPrice} marketPrecision={feed.precision} orderBook={orderBook} compactSide="sell" />
            </TabsPanel>
          </Tabs>
        </div>
      </MobileBottomSheet>

      <MobileBottomSheet opened={orderBookOpen} onClose={() => setOrderBookOpen(false)} title="Order Book" allowBackgroundInteraction fullBleed>
        <div className="h-full min-h-0">
          <OrderBookTabs
            className="h-full"
            expandedMobile
            menuMarket="margin"
            menuPair={selectedPair}

            marginContext={marginMenuContext}
            buyOrders={orderBook.buyOrders}
            sellOrders={orderBook.sellOrders}
            recentTrades={recentTrades}
            recentTradesLoading={recentTradesLoading}
            base={base}
            quote={quote}
            currentPrice={effectiveMarketPrice}
            bookLastPrice={orderBook.lastPrice}
            buyPercentage={orderBook.buyPercentage}
            sellPercentage={orderBook.sellPercentage}
            isConnected={orderBook.isConnected}
            lastUpdated={orderBook.lastUpdated}
            onSelectPrice={(price) => setClickedPrice((prev) => ({ price, seq: (prev?.seq ?? 0) + 1 }))}
            pricePrecision={feed.precision.pricePrecision}
            tickSize={feed.precision.tickSize}
            quantityPrecision={feed.precision.quantityPrecision}
          />
        </div>
      </MobileBottomSheet>

      <MobileBottomNav />

      <Modal
        opened={marginAccountMissing}
        onClose={() => {}}
        withCloseButton={false}
        closeOnClickOutside={false}
        closeOnEscape={false}
        centered
        title={<span className="font-bold text-lg">Create Margin Account</span>}
        classNames={{ content: "!bg-gray-7 !border !border-white/10", header: "!bg-gray-7 !border-b !border-white/10" }}
      >
        <div className="flex flex-col gap-6 py-4">
          <p className="text-sm text-white/80">
            Welcome to Limiance Margin Trading! To get started, you must create a margin account and accept the terms and conditions.
          </p>
          <div className="p-4 bg-primary/10 border border-primary/20 rounded-xl flex flex-col gap-2">
            <h4 className="font-semibold text-primary text-sm">Margin Risk Warning</h4>
            <p className="text-xs text-white/60">
              Margin trading carries a high level of risk. You may sustain a total loss of your initial margin funds and any additional funds deposited to maintain your position. If the market moves against your position, you may be called upon to deposit a substantial amount of additional margin funds, on short notice, in order to maintain your position. If you do not provide the required funds within the time required by us, your position may be liquidated at a loss, and you will be liable for any resulting deficit in your account.
            </p>
          </div>
          <Button
            className="w-full !bg-primary hover:!bg-primary/90"
            size="md"
            loading={creatingMarginAccount}
            onClick={() => createMarginAccount()}
          >
            I Accept, Create Margin Account
          </Button>
          <Button
            variant="subtle"
            color="gray"
            className="w-full !text-white/50 hover:!text-white/80"
            onClick={() => window.history.back()}
          >
            Cancel and Go Back
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export default function MarginTradePage() {
  return (
    <KycRequiredGate featureName="Margin Trading" minimumTier={2}>
      <Suspense fallback={<MarginTradePageSkeleton />}>
        <MarginTrades />
      </Suspense>
    </KycRequiredGate>
  );
}