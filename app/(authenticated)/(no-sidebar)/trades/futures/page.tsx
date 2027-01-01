'use client';

import { Search } from '@/src/components/icons/search';
import { Skeleton } from '@/src/components/shared/skeleton';
import { BalanceNotice } from '@/src/components/shared/balance-notice';
import { useAssets } from '@/src/hooks/use-assets';
import { KycRequiredGate } from '@/src/components/shared/kyc-required-gate';
import { OpenFuturesModal } from '@/src/components/trades/open-futures-modal';
import { useMarketFeed } from '@/src/hooks/use-market-feed';
import { useOrderBook } from '@/src/hooks/use-order-book';
import { useRecentTrades } from '@/src/hooks/use-recent-trades';
import { OrderBookTabs } from '@/src/components/trades/order-book-tabs';
import { ChartViewTabs, type ChartView } from '@/src/components/trades/chart-view-tabs';
import { SpotPairHeader } from '@/src/components/trades/spot-pair-header';
import { TradingPanel } from '@/src/components/trades/trading-panel';
import { FundingRateCountdown } from '@/src/components/trades/funding-rate-countdown';
import { usePortfolioWs } from '@/src/hooks/use-portfolio-ws';
import { readList } from '@/src/lib/api-response';
import { getLatestTradePrice } from '@/src/lib/recent-trades';
import { mergeLiveOpenOrders } from '@/src/lib/trades/order-event-sync';
import { errorMessageHandler } from '@/src/lib/error-handler';
import { successNotification, loadingNotification, dismissNotification } from '@/src/lib/notification-handler';
import { useUserStore } from '@/src/stores/user-store';
import { tradingKeys, tradingService } from '@/src/services/trading';
import {
  placeFuturesOrderWs,
  getFuturesPositionModeWs,
  setFuturesPositionModeWs,
} from '@/src/lib/order-ws';
import { openFuturesRiskSpecsModal, openUnifiedAccountModal, isUnifiedCollateralEnabled } from '@/src/components/trades/fee-risk-banner';
import { openLimDiscountPanel } from '@/src/components/trades/lim-discount-panel';
import { openTradeOrderConfirmation, type TradeConfirmationRow } from '@/src/components/trades/trade-order-confirmation-modal';
import { useTradeConfirmations, type TradeConfirmationKey } from '@/src/hooks/use-trade-confirmations';
import { DEFAULT_MODAL_SETTINGS } from '@/src/utils/constants';
import {
  Checkbox,
  Loader,
  NumberInput,
  Popover,
  PopoverDropdown,
  PopoverTarget,
  Slider,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  TextInput,
} from '@mantine/core';
import { modals } from '@mantine/modals';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { MdKeyboardArrowDown, MdMoreVert, MdRefresh, MdSwapVert } from 'react-icons/md';
import { MobileTopBar } from '@/src/components/shared/mobile-top-bar';
import { IoChevronDown, IoChevronUp, IoSwapHorizontal, IoBarChartOutline, IoListOutline } from 'react-icons/io5';
import { MobileBottomSheet } from '@/src/components/shared/mobile-bottom-sheet';
import { MobileBottomNav } from '@/src/components/shared/mobile-bottom-nav';
import { PageSuspense } from "@/src/components/shared/page-suspense";
import { FuturesTradePageSkeleton } from "@/src/components/skeletons/trades";
import type { OrderLevel } from "@/src/components/trades/candlestick-chart";
import { MobileMarketStats } from "@/src/components/trades/mobile-market-stats";
import { countDecimalPlaces, snapToStep, validateOrderPrecision } from "@/src/utils/market-precision";
import { matchesPairSearch, normalizePair } from "@/src/utils/pair";
import { useTranslations } from "next-intl";

const CandlestickChart = dynamic(
  () => import('@/src/components/trades/candlestick-chart'),
  { ssr: false, loading: () => <Skeleton variant="chart" height="100%" /> }
);

const LEVERAGE_PRESETS = [1, 2, 3, 5, 10, 15, 20, 25, 50, 75, 100];

const formatPct = (value: number): string => {
  if (!Number.isFinite(value)) return '0%';
  const rounded = Math.round(value * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`;
};

// Futures shows Buy/Long and Sell/Short together (no active side), so the slider
// uses the neutral brand colour. Full class strings so Tailwind can see them.
const FUTURES_SLIDER_CLASSES = {
  track: '!h-1 before:!h-1 before:!bg-white/10',
  bar: '!bg-primary',
  thumb: '!border-2 !border-primary !bg-[#181a20] !w-3 !h-3',
} as const;

function FloatingFuturesInput({
  label,
  value,
  onChange,
  placeholder,
  unit,
  decimalScale,
  accent = 'primary',
}: {
  label: string;
  value: number | string;
  onChange: (value: number | string) => void;
  placeholder?: string;
  unit?: string;
  decimalScale?: number;
  accent?: 'primary' | 'success' | 'error';
}) {
  const [focused, setFocused] = useState(false);
  const labelFloated = focused || String(value ?? '').length > 0;
  const borderColor =
    accent === 'success'
      ? 'border-success-6/20 focus-within:border-success-6/60'
      : accent === 'error'
        ? 'border-error-1/20 focus-within:border-error-1/60'
        : 'border-white/[0.06] focus-within:border-primary';

  return (
    <div className={clsx('relative flex h-9 min-w-0 items-center rounded-lg border bg-white/[0.03] px-3 transition-colors', borderColor)}>
      <span className={clsx(
        'pointer-events-none absolute left-3 z-10 text-white/40 transition-all duration-150',
        labelFloated ? 'top-1 text-[9px] leading-3' : 'top-1/2 -translate-y-1/2 text-xs'
      )}>
        {label}
      </span>
      <NumberInput
        hideControls
        decimalScale={decimalScale}
        value={value}
        onChange={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        classNames={{
          root: '!h-full !min-w-0 !flex-1',
          input: clsx(
            '!h-full !border-0 !bg-transparent !px-0 !pb-0 !text-left !text-xs !font-semibold !text-white focus:!ring-0',
            labelFloated ? '!pt-3' : '!pt-0'
          ),
        }}
        placeholder={labelFloated ? placeholder : ''}
      />
      {unit && <span className="ml-2 shrink-0 text-[10px] font-semibold text-white/50">{unit}</span>}
    </div>
  );
}

type OrderType = 'limit' | 'market' | 'stop' | 'conditional';
type TradeSide = 'buy' | 'sell';
type MarginMode = 'cross' | 'isolated';
type TimeInForce = 'GTC' | 'IOC' | 'FOK';

const FUTURES_PREFS_KEY = 'limiance.futures.prefs.v1';
const FUTURES_MODE_TOAST_ID = 'futures-margin-mode-switch';
const FUTURES_POSITION_MODE_TOAST_ID = 'futures-position-mode-switch';

function readFuturesPrefs(): { marginMode?: MarginMode; leverage?: number } {
  if (typeof window === 'undefined') return {};
  try {
    const parsed = JSON.parse(localStorage.getItem(FUTURES_PREFS_KEY) || '{}');
    return {
      marginMode: parsed.marginMode === 'isolated' ? 'isolated' : parsed.marginMode === 'cross' ? 'cross' : undefined,
      leverage: Number.isFinite(Number(parsed.leverage)) && Number(parsed.leverage) >= 1 ? Number(parsed.leverage) : undefined,
    };
  } catch {
    return {};
  }
}

function writeFuturesPrefs(marginMode: MarginMode, leverage: number) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(FUTURES_PREFS_KEY, JSON.stringify({ marginMode, leverage }));
  } catch { /* ignore storage errors */ }
}

function FuturesTradesInner() {
  const t = useTranslations("Trading");
  const { handleOpenInternalTransferModal } = useAssets();
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  // Futures is deep-linkable like spot/margin: /trades/futures?pair=BTC_USDT
  const searchParams = useSearchParams();
  const pairParam = searchParams.get('pair');
  const initialPair = pairParam ? normalizePair(pairParam) : 'BTC/USDT';
  const [selectedPair, setSelectedPair] = useState(initialPair);

  // Mirror ?pair= changes into state when navigating here while already mounted.
  useEffect(() => {
    setSelectedPair(pairParam ? normalizePair(pairParam) : 'BTC/USDT');
  }, [pairParam]);
  const [pairSearch, setPairSearch] = useState('');
  // Mobile and desktop headers are BOTH mounted (one is hidden by CSS), so they
  // need separate state — sharing it would open both dropdowns at once.
  const [pairMenuOpen, setPairMenuOpen] = useState(false);
  const [pairMenuDesktopOpen, setPairMenuDesktopOpen] = useState(false);
  const [futuresPrice, setFuturesPrice] = useState<number | string>('');
  const [stopLimitPrice, setStopLimitPrice] = useState<number | string>(''); // separate limit price for stop-limit orders
  const [futuresAmount, setFuturesAmount] = useState<number | string>('');
  const [sliderValue, setSliderValue] = useState(0);
  const [buyingSide, setBuyingSide] = useState<TradeSide | null>(null);
  const [orderType, setOrderType] = useState<OrderType>('limit');
  const [conditionalKind, setConditionalKind] = useState<'stop' | 'take_profit'>('stop');
  const [conditionalExecType, setConditionalExecType] = useState<'market' | 'limit'>('market');
  const [timeInForce, setTimeInForce] = useState<TimeInForce>('GTC');
  const [timeInForceOpen, setTimeInForceOpen] = useState(false);
  const [postOnly, setPostOnly] = useState(false);
  const [reduceOnly, setReduceOnly] = useState(false);
  const [marginMode, setMarginMode] = useState<MarginMode>(() => readFuturesPrefs().marginMode ?? 'cross');
  const [leverage, setLeverage] = useState<number>(() => readFuturesPrefs().leverage ?? 10);
  const prefsHydratedFromServerRef = useRef(false);
  const [tpslEnabled, setTpslEnabled] = useState(false);
  const [takeProfit, setTakeProfit] = useState<number | string>('');
  const [stopLoss, setStopLoss] = useState<number | string>('');
  const [flashClass, setFlashClass] = useState('');
  const [chartLastPrice, setChartLastPrice] = useState<number | null>(null);
  const accountModalShownRef = useRef(false);
  const openFuturesModalIdRef = useRef<string | null>(null);
  const router = useRouter();
  const priceUserEditedRef = useRef(false); // true when user has manually typed a custom price
  const pendingOrderBookPriceRef = useRef<string | null>(null);
  const [chartExpanded, setChartExpanded] = useState(false);
  const [mobileMode, setMobileMode] = useState<"trade" | "chart">("trade");
  const [futuresPriceView, setFuturesPriceView] = useState<"last" | "mark">("last");
  const [futuresPriceSelectorOpen, setFuturesPriceSelectorOpen] = useState(false);
  const [mobileChartView, setMobileChartView] = useState<ChartView>("chart");
  const [mobileFullscreenControl, setMobileFullscreenControl] = useState<{
    toggle: () => void;
    isFullscreen: boolean;
  } | null>(null);
  const [orderBookOpen, setOrderBookOpen] = useState(false);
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
    setChartLastPrice(null);
  }, [selectedPair]);
  const [quickOrderOpen, setQuickOrderOpen] = useState(false);

  const feed = useMarketFeed(selectedPair, "futures");
  const displayPriceDecimals =
    feed.precision.tickSize > 0
      ? countDecimalPlaces(feed.precision.tickSize)
      : feed.precision.pricePrecision;
  const toPriceInput = useCallback(
    (value: number | string | null | undefined): string => {
      if (value === '' || value === null || value === undefined) return '';
      const n = Number(value);
      if (!Number.isFinite(n) || n <= 0) return '';
      const snapped = snapToStep(n, feed.precision.tickSize, feed.precision.pricePrecision, 'round');
      return snapped === '0' ? '' : snapped;
    },
    [feed.precision.tickSize, feed.precision.pricePrecision]
  );
  const orderBook = useOrderBook(selectedPair, "futures");

  // Futures screen: open positions, per-coin balances and the account total.
  // This is the only surface that opens get_futures_positions.
  const { coins: portfolio, refreshBalances, futuresPositions, isRefreshing, notice } = usePortfolioWs({
    coins: true,
    balanceAccount: "futures",
    futures: true,
  });

  const { data: openOrders = [], refetch: refetchOpenOrders } = useQuery({
    queryKey: ['futures-open-orders', selectedPair],
    queryFn: () => tradingService.fetchFuturesOpenOrders({ pair: selectedPair }),
    select: (res: unknown) =>
      mergeLiveOpenOrders(readList<Record<string, any>>(res), {
        pair: selectedPair,
        market: "futures",
      }),
    refetchInterval: 5000,
    retry: false,
    throwOnError: false,
  });

  const { recentTrades, recentTradesLoading } = useRecentTrades(selectedPair, "futures");
  const latestTradePrice = getLatestTradePrice(recentTrades);
  const bestAsk = orderBook.sellOrders[0]?.price;
  const bestBid = orderBook.buyOrders[0]?.price;
  const orderBookMidPrice = bestAsk && bestBid ? (bestAsk + bestBid) / 2 : bestAsk ?? bestBid ?? null;

  const isFeedPriceConsistent =
    feed.price != null &&
    feed.price > 0 &&
    (bestBid == null || bestAsk == null || (feed.price >= bestBid * 0.98 && feed.price <= bestAsk * 1.02));

  // Futures: header + order-book centre price come from the mark price.
  // orderBook.markPrice (futures_order_book_update) first, then feed.price,
  // which is the markPrice from the futures_markets stream.
  const markPrice =
    (orderBook.markPrice != null && orderBook.markPrice > 0 ? orderBook.markPrice : null) ??
    (feed.price != null && feed.price > 0 ? Number(feed.price) : null);

  const effectiveMarketPrice =
    (chartLastPrice != null && chartLastPrice > 0 ? chartLastPrice : null) ??
    markPrice ??
    (orderBook.lastPrice != null && orderBook.lastPrice > 0 ? orderBook.lastPrice : null) ??
    (latestTradePrice != null && latestTradePrice > 0 ? latestTradePrice : null) ??
    orderBookMidPrice ??
    (isFeedPriceConsistent ? feed.price : null) ??
    (feed.price != null && feed.price > 0 ? feed.price : null) ??
    null;
  const lastTradedPrice = orderBook.lastPrice ?? latestTradePrice ?? chartLastPrice ?? feed.price ?? null;
  const mobileDisplayedPrice = futuresPriceView === "mark" ? markPrice : lastTradedPrice;
  const mobileAlternatePrice = futuresPriceView === "mark" ? lastTradedPrice : markPrice;

  useEffect(() => () => {
    dismissNotification(FUTURES_MODE_TOAST_ID);
    dismissNotification(FUTURES_POSITION_MODE_TOAST_ID);
  }, []);

  const { data: serverMarginMode } = useQuery({
    queryKey: tradingKeys.futuresMarginMode,
    queryFn: () => tradingService.fetchFuturesMarginMode(),
    retry: false,
    throwOnError: false,
  });

  const { data: serverLeverage } = useQuery({
    queryKey: [...tradingKeys.futuresLeverage, selectedPair],
    queryFn: () => tradingService.fetchFuturesLeverage({ symbol: selectedPair }),
    retry: false,
    throwOnError: false,
  });

  const marketMaxLeverage = Number(feed.maxLeverage);
  const maxLeverage =
    Number.isFinite(marketMaxLeverage) && marketMaxLeverage > 0
      ? Math.floor(marketMaxLeverage)
      : 50;

  useEffect(() => {
    if (prefsHydratedFromServerRef.current) return;
    if (!serverMarginMode && !serverLeverage) return;
    const saved = readFuturesPrefs();
    const rawMode = (serverMarginMode as any)?.data ?? serverMarginMode;
    const modeCandidate = String(rawMode?.mode ?? rawMode?.marginMode ?? rawMode?.margin_mode ?? '').toLowerCase();
    const rawLev = (serverLeverage as any)?.data ?? serverLeverage;
    const levCandidate = Number(rawLev?.leverage ?? rawLev?.maxLeverage ?? rawLev?.max_leverage);
    // Server settings are the source of truth (persist across devices);
    // localStorage is only a fallback while the server has no value.
    const nextMode: MarginMode | undefined =
      modeCandidate === 'isolated' || modeCandidate === 'cross'
        ? modeCandidate
        : saved.marginMode;
    const nextLev =
      Number.isFinite(levCandidate) && levCandidate >= 1 ? levCandidate : saved.leverage;
    if (nextMode) setMarginMode(nextMode);
    if (nextLev) setLeverage(Math.min(nextLev, maxLeverage));
    prefsHydratedFromServerRef.current = true;
  }, [serverMarginMode, serverLeverage, maxLeverage]);

  useEffect(() => {
    const rawLev = (serverLeverage as any)?.data ?? serverLeverage;
    const levCandidate = Number(rawLev?.leverage ?? rawLev?.maxLeverage ?? rawLev?.max_leverage);
    if (Number.isFinite(levCandidate) && levCandidate >= 1) {
      setLeverage(Math.min(levCandidate, maxLeverage));
    }
  }, [serverLeverage, maxLeverage]);

  useEffect(() => {
    const rawMode = (serverMarginMode as any)?.data ?? serverMarginMode;
    const modeCandidate = String(
      rawMode?.mode ?? rawMode?.marginMode ?? rawMode?.margin_mode ?? ''
    ).toLowerCase();
    if (modeCandidate === 'isolated' || modeCandidate === 'cross') {
      setMarginMode(modeCandidate);
    }
  }, [serverMarginMode]);

  const { mutate: handleSetFuturesLeverage } = useMutation({
    mutationFn: (lev: number) => tradingService.setFuturesLeverage(lev, selectedPair),
    onSuccess: (_, lev) => {
      setLeverage(lev);
      writeFuturesPrefs(marginMode, lev);
      successNotification(`Leverage set to ${lev}x`, FUTURES_MODE_TOAST_ID);
      queryClient.invalidateQueries({ queryKey: [...tradingKeys.futuresLeverage, selectedPair] });
    },
    onError: (err: any) => {
      errorMessageHandler(err);
    },
  });

  const { mutate: handleSetFuturesMode, isPending: switchingFuturesMode } = useMutation({
    mutationFn: (mode: MarginMode) => tradingService.setFuturesMode(mode),
    onSuccess: (_, mode) => {
      setMarginMode(mode);
      const cap = maxLeverage;
      const nextLev = leverage > cap ? cap : leverage;
      writeFuturesPrefs(mode, nextLev);
      successNotification(`Margin mode set to ${mode === 'cross' ? 'Cross' : 'Isolated'}`, FUTURES_MODE_TOAST_ID);
      queryClient.invalidateQueries({ queryKey: tradingKeys.futuresMarginMode });
      if (leverage > cap) {
        setLeverage(cap);
        handleSetFuturesLeverage(cap);
      }
    },
    onError: (err: any) => {
      dismissNotification(FUTURES_MODE_TOAST_ID);
      errorMessageHandler(err);
    },
  });

  const handleFuturesModeChange = (v: string | null) => {
    const m = (v ?? 'cross') as MarginMode;
    if (m === marginMode || switchingFuturesMode) return;
    const label = m === 'cross' ? 'Cross' : 'Isolated';
    loadingNotification(`Switching to ${label}…`, FUTURES_MODE_TOAST_ID);
    handleSetFuturesMode(m);
  };

  // Leverage chip + popover, shared by the desktop form header and the mobile switcher.
  const leverageControl = (
    <Popover classNames={{ dropdown: '!bg-[#181a20] !border-white/[0.06] !p-4' }}>
      <PopoverTarget>
        <button className="px-3 py-1.5 bg-white/5 hover:bg-white/10 transition-colors rounded flex items-center gap-1">
          <span className="text-xs font-bold text-white/90">{leverage}x</span>
          <MdKeyboardArrowDown className="text-white/50" />
        </button>
      </PopoverTarget>
      <PopoverDropdown>
        <div className="w-[220px] flex flex-col gap-3">
          <span className="text-xs font-medium text-white/40">Adjust Leverage</span>
          <Slider
            classNames={{
              track: '!h-1 before:!h-1 bg-white/10',
              bar: '!bg-primary',
              thumb: '!border-2 !border-primary !bg-white',
            }}
            value={leverage}
            onChange={setLeverage}
            onChangeEnd={(val) => handleSetFuturesLeverage(val)}
            min={1}
            max={maxLeverage}
            step={1}
          />
          <div className="grid grid-cols-5 gap-1">
            {LEVERAGE_PRESETS.filter((value) => value <= maxLeverage).map((value) => (
              <button
                type="button"
                key={value}
                onClick={() => {
                  setLeverage(value);
                  handleSetFuturesLeverage(value);
                }}
                className={clsx(
                  'rounded py-1 text-2xs font-bold transition-colors',
                  leverage === value ? 'bg-primary/20 text-primary' : 'bg-white/[0.05] text-white/55 hover:text-white/85'
                )}
              >
                {value}x
              </button>
            ))}
          </div>
        </div>
      </PopoverDropdown>
    </Popover>
  );

  // Mobile mode and leverage selectors.
  const mobileMarginModeSwitcher = (
    <div className="flex items-center gap-2">
      <div className="relative min-w-0 flex-1">
        <select
          aria-label="Margin mode"
          value={marginMode}
          onChange={(event) => handleFuturesModeChange(event.currentTarget.value)}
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
            handleSetFuturesLeverage(nextLeverage);
          }}
          className="h-8 w-full appearance-none rounded-md border border-white/[0.06] bg-white/[0.05] px-2 pr-7 text-xs font-semibold text-white/85 outline-none"
        >
          {LEVERAGE_PRESETS.filter((value) => value <= maxLeverage).map((value) => (
            <option key={value} value={value} className="bg-[#181a20]">{value}x</option>
          ))}
        </select>
        <MdKeyboardArrowDown aria-hidden="true" className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-white/50" size={16} />
      </div>
    </div>
  );

  const user = useUserStore((state) => state.user);
  const hydrated = useUserStore((state) => state.hydrated);
  const userLoading = useUserStore((state) => state.loading);
  const userError = useUserStore((state) => state.error);
  const fetchUser = useUserStore((state) => state.fetchUser);
  const { isEnabled: isConfirmationEnabled } = useTradeConfirmations();

  // Which "Order confirmations" preference governs the selected order type.
  const confirmationKey: TradeConfirmationKey =
    orderType === 'market'
      ? 'marketOrder'
      : orderType === 'stop' || orderType === 'conditional'
        ? 'stopOrder'
        : 'limitOrder';

  // Available for order sizing = the quote asset (e.g. USDT) balance in the futures wallet,
  // and nothing else. It must NEVER fall back to the total wallet value (every other
  // asset valued in USD): that would let an order be sized against money that cannot
  // be used as margin for this pair.
  const futuresQuoteAsset = selectedPair.split('/')[1] ?? 'USDT';
  const availableLoaded = (portfolio?.length ?? 0) > 0;
  const availableQuote = useMemo(() => {
    const entry = portfolio?.find((p: any) => p.symbol === futuresQuoteAsset);
    return Number.parseFloat(entry?.futuresBalance ?? '0') || 0;
  }, [portfolio, futuresQuoteAsset]);

  const hasFuturesAccount = user?.isFuturesAccepted;

  // The account status is only considered known once the user details have
  // loaded successfully. While they are loading (slow/unresponsive server) or
  // the fetch failed, the page stays in its loading state instead of assuming
  // the user has no futures account and prompting them to create one.
  // Once resolved, stay resolved: background user refreshes (e.g. the 30s
  // account-restriction poll) flip `userLoading` and must not swap the trade
  // screen for the skeleton and wipe in-progress form/chart state.
  const [futuresAccountResolved, setFuturesAccountResolved] = useState(false);
  useEffect(() => {
    if (hydrated && !userLoading && !userError && user !== null) {
      setFuturesAccountResolved(true);
    }
  }, [hydrated, userLoading, userError, user]);

  const { data: positionModeData, refetch: refetchPositionMode } = useQuery({
    queryKey: tradingKeys.futuresPositionMode,
    queryFn: async () => {
      try {
        return await getFuturesPositionModeWs();
      } catch {
        return await tradingService.futuresPositionMode();
      }
    },
    enabled: Boolean(hasFuturesAccount),
    select: (res: any) => {
      const raw = res?.data?.mode ?? res?.mode ?? res?.data?.position_mode ?? res?.position_mode;
      return raw === 'hedge' ? ('hedge' as const) : ('one_way' as const);
    },
    retry: false,
    throwOnError: false,
  });
  const positionMode = positionModeData ?? 'one_way';
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const { mutate: handleSetPositionMode, isPending: updatingPositionMode } = useMutation({
    mutationFn: async (nextMode: 'one_way' | 'hedge') => {
      try {
        return await setFuturesPositionModeWs(nextMode);
      } catch {
        return await tradingService.setFuturesPositionMode(nextMode);
      }
    },
    onMutate: (nextMode) => {
      const label = nextMode === 'hedge' ? 'Hedge Mode' : 'One-Way Mode';
      loadingNotification(`Switching position mode to ${label}.`, FUTURES_POSITION_MODE_TOAST_ID);
    },
    onSuccess: (_, nextMode) => {
      successNotification(
        `Position mode set to ${nextMode === 'hedge' ? 'Hedge Mode' : 'One-Way Mode'}`,
        FUTURES_POSITION_MODE_TOAST_ID
      );
      void refetchPositionMode();
    },
    onError: (err: any) => {
      dismissNotification(FUTURES_POSITION_MODE_TOAST_ID);
      errorMessageHandler(err);
    },
  });

  useEffect(() => {
    if (!hydrated || user === null) return;

    // The login payload can omit isFuturesAccepted, which normalizes to false
    // even for users who already opened a futures account. Refresh once before
    // deciding, and close the prompt if the fresh flag says the account exists.
    if (hasFuturesAccount) {
      if (openFuturesModalIdRef.current) {
        modals.close(openFuturesModalIdRef.current);
        openFuturesModalIdRef.current = null;
      }
      return;
    }

    // Still waiting on (or retrying) the user details — don't prompt yet. The
    // page stays on its loading skeleton until the server answers.
    if (userLoading || userError) return;

    if (accountModalShownRef.current) return;
    accountModalShownRef.current = true;

    void (async () => {
      await fetchUser();
      const latest = useUserStore.getState();
      if (latest.error || latest.user?.isFuturesAccepted) {
        accountModalShownRef.current = false;
        return;
      }
      if (openFuturesModalIdRef.current) return;

      openFuturesModalIdRef.current = modals.open({
        modalId: 'open-futures-account',
        children: (
          <OpenFuturesModal
            onConfirm={() => {
              openFuturesModalIdRef.current = null;
              // Handled by the modal store update
            }}
            onExit={() => {
              openFuturesModalIdRef.current = null;
              modals.closeAll();
              router.push('/dashboard');
            }}
          />
        ),
        closeOnClickOutside: false,
        closeOnEscape: false,
        ...DEFAULT_MODAL_SETTINGS,
      });
    })();
  }, [hasFuturesAccount, user, hydrated, userLoading, userError, fetchUser, router]);

  // If the user details request failed (slow or unresponsive server), keep
  // retrying in the background so the page can leave its loading state as soon
  // as the server responds, instead of falling back to the create-account modal.
  useEffect(() => {
    if (!hydrated || user === null || hasFuturesAccount) return;
    if (!userError || userLoading) return;

    const timer = setTimeout(() => {
      void fetchUser();
    }, 3000);
    return () => clearTimeout(timer);
  }, [hydrated, user, hasFuturesAccount, userLoading, userError, fetchUser]);

  useEffect(() => {
    if (orderType === 'market') {
      setFuturesPrice('');
      return;
    }
    // NOTE: no tick-by-tick auto-fill here. Refilling the field whenever
    // it became empty corrupted typed values (clear-to-retype was
    // instantly overwritten by the live price, prepending digits).
    // Pair/order-type changes pre-fill once in the effect below.
  }, [orderType]);

  // When user switches pair or order type, reset amounts but only pre-fill price if the field is empty
  const prevOrderTypeRef = useRef(orderType);
  const prevPairRef = useRef(selectedPair);
  useEffect(() => {
    const pairChanged = prevPairRef.current !== selectedPair;
    const typeChanged = prevOrderTypeRef.current !== orderType;
    prevOrderTypeRef.current = orderType;
    prevPairRef.current = selectedPair;

    if (!pairChanged && !typeChanged) return; // ignore feed.price ticks

    const pendingOrderBookPrice = typeChanged ? pendingOrderBookPriceRef.current : null;
    if (typeChanged) pendingOrderBookPriceRef.current = null;

    setFuturesPrice(
      pendingOrderBookPrice ?? (orderType === 'market' ? '' : toPriceInput(feed.price ?? ''))
    );
    setFuturesAmount('');
    setSliderValue(0);
    setTakeProfit('');
    setStopLoss('');
    setStopLimitPrice('');
    priceUserEditedRef.current = pendingOrderBookPrice !== null; // reset when pair or order type changes
    // Intentionally depend only on pair/type so live price ticks do not reset
    // the user's entered amounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPair, orderType]);

  const prevPriceRef = useRef<number | null>(null);
  useEffect(() => {
    setFlashClass('');
    prevPriceRef.current = null;
  }, [selectedPair]);
  useEffect(() => {
    if (feed.price === null) return;
    const prev = prevPriceRef.current;
    prevPriceRef.current = feed.price;
    if (prev === null || feed.price === prev) return;
    setFlashClass(feed.price > prev ? 'animate-flash-green' : 'animate-flash-red');
    const timer = setTimeout(() => setFlashClass(''), 600);
    return () => clearTimeout(timer);
  }, [feed.price]);

  const [baseAsset, quoteAsset = "USDT"] = selectedPair.split('/');
  // For stop-limit / conditional: futuresPrice is the TRIGGER price, stopLimitPrice is the LIMIT price
  const workingPrice = Number(futuresPrice) || feed.price || 0;
  const effectiveLimitPrice =
    orderType === 'stop' || (orderType === 'conditional' && conditionalExecType === 'limit')
      ? (Number(stopLimitPrice) || workingPrice)
      : workingPrice;
  const quantity = Number(futuresAmount) || 0;
  const orderValue = effectiveLimitPrice * quantity;
  const cost = leverage > 0 ? orderValue / leverage : 0;
  const maxNotional = availableQuote * leverage;
  const maxQuantity = effectiveLimitPrice > 0 ? maxNotional / effectiveLimitPrice : 0;
  const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  const insufficientMargin = availableQuote > 0 && round2(cost) > round2(availableQuote);
  const chartOrderLevels: OrderLevel[] = [
    ...(workingPrice && (quantity > 0 || tpslEnabled)
      ? [{
          id: 'entry-preview',
          label: 'Entry',
          price: workingPrice,
          color: 'entry' as const,
          detail: `${orderType.toUpperCase()} ${leverage}x`,
        }]
      : []),
    ...(tpslEnabled && Number(takeProfit)
      ? [{
          id: 'take-profit-preview',
          label: 'TP',
          price: Number(takeProfit),
          color: 'tp' as const,
        }]
      : []),
    ...(tpslEnabled && Number(stopLoss)
      ? [{
          id: 'stop-loss-preview',
          label: 'SL',
          price: Number(stopLoss),
          color: 'sl' as const,
        }]
      : []),
  ];
  // Open positions for the selected pair — draw Entry/TP/SL lines on the chart
  const positionLevels =
    (Array.isArray(futuresPositions) ? futuresPositions : [])
      .filter((p: any) => {
        const pPair = p.pair || `${p.base || ""}/${p.quote || "USDT"}`;
        return pPair.replace("/", "").replace("-", "").toUpperCase() === selectedPair.replace("/", "").replace("-", "").toUpperCase();
      })
      .flatMap((p: any) => {
        const side = String(p.side || "").toLowerCase();
        const sideLabel =
          side === "long" || side === "buy" ? "LONG" :
          side === "short" || side === "sell" ? "SHORT" :
          (p.side || "").toUpperCase();
        const size = Number(p.quantity ?? p.size ?? 0);
        const entry = Number(p.price || p.entryPrice || p.entry_price || 0);
        const tp = Number(p.takeProfit || p.take_profit_price || p.take_profit || p.tp_price || p.tp || 0);
        const sl = Number(p.stopLoss || p.stop_loss_price || p.stop_loss || p.sl_price || p.sl || 0);
        const key = p.id || p._id || p.position_id || `${p.pair}-${size}-${entry}`;
        const detail = `${sideLabel}${size ? ` ${size}` : ""}${p.leverage ? ` ${p.leverage}X` : ""}`;
        return [
          ...(entry ? [{ id: `pos-${key}-entry`, label: "Entry", price: entry, color: "entry" as const, detail }] : []),
          ...(tp ? [{ id: `pos-${key}-tp`, label: "TP", price: tp, color: "tp" as const }] : []),
          ...(sl ? [{ id: `pos-${key}-sl`, label: "SL", price: sl, color: "sl" as const }] : []),
        ];
      });
  positionLevels.forEach((level) => chartOrderLevels.push(level));

  // Open futures orders — draw Entry/TP/SL lines alongside open positions
  (openOrders ?? []).forEach((order: any) => {
    const entry = Number(order.price ?? order.entryPrice);
    const tp = Number(order.takeProfit ?? order.take_profit ?? order.take_profit_price ?? 0);
    const sl = Number(order.stopLoss ?? order.stop_loss ?? order.stop_loss_price ?? 0);
    const side = String(order.side ?? '').toUpperCase();
    const qty = Number(order.quantity ?? order.amount ?? 0);
    const id = String(order.id ?? order.orderId ?? `${side}-${entry}-${qty}`);
    if (Number.isFinite(entry) && entry > 0) {
      chartOrderLevels.push({
        id: `forder-${id}-entry`,
        label: 'Order',
        price: entry,
        color: 'entry',
        detail: `${side || 'ORDER'}${qty ? ` ${qty}` : ''}`,
      });
    }
    if (Number.isFinite(tp) && tp > 0) {
      chartOrderLevels.push({ id: `forder-${id}-tp`, label: 'TP', price: tp, color: 'tp' });
    }
    if (Number.isFinite(sl) && sl > 0) {
      chartOrderLevels.push({ id: `forder-${id}-sl`, label: 'SL', price: sl, color: 'sl' });
    }
  });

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

  // Order book row click: fill the limit price input (switching from Market to
  // Limit so the input is visible) and keep it when the pair/type reset runs.
  const handleOrderBookPriceSelect = (price: number) => {
    const nextPrice = toPriceInput(price);
    if (!nextPrice) return;
    const isStopLimit = orderType === 'stop' || (orderType === 'conditional' && conditionalExecType === 'limit');
    if (orderType === 'market') {
      pendingOrderBookPriceRef.current = nextPrice;
      setOrderType('limit');
    }
    if (isStopLimit) setStopLimitPrice(nextPrice);
    setFuturesPrice(nextPrice);
    priceUserEditedRef.current = true;
  };

  const filteredMarkets = (feed.markets || []).filter((market: any) => {
    if (!pairSearch.trim()) return true;
    return matchesPairSearch(market, pairSearch);
  });

  // Close both dropdowns, update selected pair, and keep ?pair= in URL synced.
  const handleSelectPair = (base: string, quote: string) => {
    const nextPair = normalizePair(`${base}/${quote}`);
    setSelectedPair(nextPair);
    router.replace(`/trades/futures?pair=${encodeURIComponent(nextPair)}`, { scroll: false });
    setPairSearch('');
    setPairMenuOpen(false);
    setPairMenuDesktopOpen(false);
  };

  const validateFuturesPrecision = () =>
    validateOrderPrecision({
      rules: feed.precision,
      price:
        orderType === 'market' || (orderType === 'conditional' && conditionalExecType === 'market')
          ? null
          : orderType === 'stop' || orderType === 'conditional'
            ? stopLimitPrice || futuresPrice
            : futuresPrice,
      stopPrice: orderType === 'stop' || orderType === 'conditional' ? futuresPrice : null,
      quantity: futuresAmount,
      takeProfit: tpslEnabled ? takeProfit : null,
      stopLoss: tpslEnabled ? stopLoss : null,
      skipPriceCheck:
        orderType === 'market' || (orderType === 'conditional' && conditionalExecType === 'market'),
      effectiveMarketPrice: effectiveMarketPrice ?? feed.price,
      priceLabel: orderType === 'stop' || orderType === 'conditional' ? 'Limit price' : 'Price',
    });

  const validatePostOnly = (side: TradeSide) => {
    if (!postOnly || orderType !== 'limit' || !workingPrice) return;
    const bestBid = orderBook.buyOrders?.[0]?.price;
    const bestAsk = orderBook.sellOrders?.[0]?.price;
    if (side === 'buy' && bestAsk && workingPrice >= bestAsk) {
      throw new Error('Post-only buy order would cross the order book. Set a price below the best ask or disable Post-Only.');
    }
    if (side === 'sell' && bestBid && workingPrice <= bestBid) {
      throw new Error('Post-only sell order would cross the order book. Set a price above the best bid or disable Post-Only.');
    }
  };

  const validateTpsl = (side: TradeSide) => {
    if (!tpslEnabled) return;
    if (!workingPrice) throw new Error('Price is required before adding TP/SL.');

    const tp = Number(takeProfit) || 0;
    const sl = Number(stopLoss) || 0;

    if (!tp && !sl) throw new Error('Enter a take profit or stop loss value.');
    if (tp && side === 'buy' && tp <= workingPrice) throw new Error('Take profit must be above entry price for a long position.');
    if (tp && side === 'sell' && tp >= workingPrice) throw new Error('Take profit must be below entry price for a short position.');
    if (sl && side === 'buy' && sl >= workingPrice) throw new Error('Stop loss must be below entry price for a long position.');
    if (sl && side === 'sell' && sl <= workingPrice) throw new Error('Stop loss must be above entry price for a short position.');
  };

  const { mutate: placeOrder, isPending: orderPending } = useMutation({
    mutationFn: async (side: TradeSide): Promise<any> => {
      if (!hasFuturesAccount) {
        throw new Error('Open your futures account before placing an order.');
      }
      if (!quantity) {
        throw new Error('Enter a valid quantity.');
      }
      if (orderType !== 'market' && !workingPrice) {
        throw new Error(
          orderType === 'stop' || orderType === 'conditional' ? 'Enter a trigger price.' : 'Enter a valid price.'
        );
      }
      if (cost > availableQuote && availableQuote > 0) {
        throw new Error('Insufficient futures balance for this margin requirement.');
      }

      validatePostOnly(side);
      validateTpsl(side);
      const precisionErr = validateFuturesPrecision();
      if (precisionErr) {
        throw new Error(precisionErr);
      }

      if (orderType === 'conditional') {
        const condType =
          conditionalKind === 'take_profit'
            ? conditionalExecType === 'limit'
              ? ('take_profit_limit' as const)
              : ('take_profit_market' as const)
            : conditionalExecType === 'limit'
              ? ('stop_limit' as const)
              : ('stop_market' as const);
        const res = await tradingService.placeFuturesOrder({
          pair: selectedPair,
          side,
          type: condType,
          quantity,
          leverage,
          triggerPrice: workingPrice,
          ...(conditionalExecType === 'limit' ? { price: effectiveLimitPrice, timeInForce } : {}),
          marginMode,
          positionMode,
          ...(reduceOnly ? { reduceOnly: true } : {}),
          ...(tpslEnabled && Number(takeProfit) > 0 ? { takeProfit: Number(takeProfit) } : {}),
          ...(tpslEnabled && Number(stopLoss) > 0 ? { stopLoss: Number(stopLoss) } : {}),
        });
        const body = res?.data && typeof res.data === 'object' ? res.data : res;
        if (res?.success === false || res?.status === false || body?.success === false || body?.status === false) {
          throw new Error(String(body?.message ?? body?.error ?? res?.message ?? res?.error ?? 'Futures conditional order was rejected.'));
        }
        return res;
      }

      const payload = {
        pair: selectedPair,
        side,
        type:
          orderType === 'market'
            ? ('market' as const)
            : orderType === 'stop'
              ? side === 'buy'
                ? ('stop_buy' as const)
                : ('stop_sell' as const)
              : ('limit' as const),
        quantity,
        leverage,
        ...(orderType === 'limit' ? { price: workingPrice, timeInForce, ...(postOnly ? { postOnly: true } : {}) } : {}),
        // Stop-limit: stopPrice = trigger, price = limit execution price
        ...(orderType === 'stop' ? { stopPrice: workingPrice, price: effectiveLimitPrice } : {}),
        marginMode,
        positionMode,
        ...(reduceOnly ? { reduceOnly: true } : {}),
        ...(tpslEnabled && Number(takeProfit) > 0 ? { takeProfit: Number(takeProfit) } : {}),
        ...(tpslEnabled && Number(stopLoss) > 0 ? { stopLoss: Number(stopLoss) } : {}),
      };

      return placeFuturesOrderWs(payload);
    },
    onSuccess: (res, side) => {
      const body = res?.data && typeof res.data === 'object' ? res.data : res;
      const filledQty = Number(
        body?.filledQuantity ?? body?.filled_quantity ?? body?.cumExecQty ?? body?.executedQty ?? body?.fill_qty ?? 0
      );
      // Only draw a fill when the acknowledgement includes executed quantity.
      // A terminal status without execution data must not be rendered as a fill.
      const isFilled = Number.isFinite(filledQty) && filledQty > 0;
      if (isFilled) {
        const resPrice = Number(body?.avgPrice ?? body?.fillPrice ?? body?.executionPrice ?? body?.price);
        setPlacedFill({
          side,
          price: Number.isFinite(resPrice) && resPrice > 0 ? resPrice : workingPrice,
          quantity: filledQty,
          takeProfit: Number(takeProfit) > 0 ? Number(takeProfit) : undefined,
          stopLoss: Number(stopLoss) > 0 ? Number(stopLoss) : undefined,
        });
      }
      successNotification(`Futures ${side} order placed successfully`);
      refreshBalances();
      refetchOpenOrders();
      queryClient.invalidateQueries({ queryKey: ['open-orders'] });
      queryClient.invalidateQueries({ queryKey: ['futures-open-orders'] });
      queryClient.invalidateQueries({ queryKey: ['order-history'] });
      setBuyingSide(null);
      setFuturesAmount('');
      setSliderValue(0);
      setTakeProfit('');
      setStopLoss('');
      setStopLimitPrice('');
      setReduceOnly(false);
    },
    onError: (error: any) => {
      errorMessageHandler(error);
      setBuyingSide(null);
    },
  });

  // Entry point for the Buy/Sell buttons: validate, then either ask for the
  // user's confirmation (when enabled in settings) or submit immediately.
  const requestOrder = async (side: TradeSide) => {
    if (!hasFuturesAccount) {
      errorMessageHandler(new Error('Open your futures account before placing an order.'));
      return;
    }
    if (!quantity) {
      errorMessageHandler(new Error('Enter a valid quantity.'));
      return;
    }
    if (orderType !== 'market' && !workingPrice) {
      errorMessageHandler(new Error(orderType === 'stop' ? 'Enter a trigger price.' : 'Enter a valid price.'));
      return;
    }
    if (cost > availableQuote && availableQuote > 0) {
      errorMessageHandler(new Error('Insufficient futures balance for this margin requirement.'));
      return;
    }
    try {
      validatePostOnly(side);
      validateTpsl(side);
      const precisionErr = validateFuturesPrecision();
      if (precisionErr) {
        throw new Error(precisionErr);
      }
    } catch (error: any) {
      errorMessageHandler(error);
      return;
    }

    // Server-side pre-check: authoritative margin/fee preview. Network failures
    // are non-blocking so the normal place-order flow still works.
    let precheckFee = 0;
    let precheckMargin = 0;
    let precheckTotal = 0;
    let precheckLiquidation = 0;
    try {
      const precheckType =
        orderType === 'conditional'
          ? conditionalKind === 'take_profit'
            ? conditionalExecType === 'limit'
              ? ('take_profit_limit' as const)
              : ('take_profit_market' as const)
            : conditionalExecType === 'limit'
              ? ('stop_limit' as const)
              : ('stop_market' as const)
          : orderType === 'market'
            ? ('market' as const)
            : orderType === 'stop'
              ? ('stop' as const)
              : ('limit' as const);
      const result = await tradingService.preCheckFuturesOrder({
        pair: selectedPair,
        side,
        type: precheckType,
        ...(orderType === 'market' ? {} : { price: effectiveLimitPrice || workingPrice }),
        ...(orderType === 'conditional'
          ? { triggerPrice: workingPrice, ...(conditionalExecType === 'limit' ? { timeInForce } : {}) }
          : orderType === 'stop'
            ? { triggerPrice: workingPrice, timeInForce }
            : {}),
        quantity,
        leverage,
        marginMode,
        positionMode,
        ...(reduceOnly ? { reduceOnly: true } : {}),
        ...(orderType === 'limit' ? { timeInForce, ...(postOnly ? { postOnly: true } : {}) } : {}),
        ...(tpslEnabled && Number(takeProfit) > 0 ? { takeProfit: Number(takeProfit) } : {}),
        ...(tpslEnabled && Number(stopLoss) > 0 ? { stopLoss: Number(stopLoss) } : {}),
      });
      const data = result?.data ?? result;
      const nested = data?.data && typeof data.data === 'object' ? data.data : null;
      const failed =
        result?.success === false ||
        result?.status === false ||
        data?.success === false ||
        data?.valid === false ||
        nested?.success === false ||
        nested?.valid === false;
      if (failed) {
        const reasonSource = nested ?? data ?? result ?? {};
        const rawMessage =
          reasonSource?.message ??
          reasonSource?.error ??
          reasonSource?.reason ??
          reasonSource?.detail ??
          (Array.isArray(reasonSource?.errors) ? reasonSource.errors[0] : undefined) ??
          (Array.isArray(reasonSource?.reasons) ? reasonSource.reasons[0] : undefined);
        const message =
          typeof rawMessage === 'string'
            ? rawMessage
            : rawMessage && typeof rawMessage === 'object'
              ? String((rawMessage as any).message ?? (rawMessage as any).reason ?? JSON.stringify(rawMessage))
              : 'Futures pre-check failed.';
        errorMessageHandler(new Error(String(message)));
        return;
      }
      precheckFee = Number(data?.estimatedFee ?? data?.fee) || 0;
      precheckMargin =
        Number(
          data?.requiredMargin ??
            data?.marginRequired ??
            data?.initialMargin ??
            data?.margin
        ) || 0;
      precheckTotal = Number(data?.estimatedTotal ?? data?.total ?? data?.orderValue) || 0;
      precheckLiquidation =
        Number(
          data?.estimatedLiquidationPrice ??
            data?.liquidationPrice ??
            data?.liquidation_price ??
            data?.liqPrice
        ) || 0;
    } catch {
      // Non-blocking; the order can still be submitted.
    }

    const submit = () => {
      setBuyingSide(side);
      placeOrder(side);
    };

    if (!isConfirmationEnabled(confirmationKey)) {
      submit();
      return;
    }

    const fmtPx = (value: number) =>
      value > 0
        ? `${value.toLocaleString('en-US', {
            minimumFractionDigits: displayPriceDecimals,
            maximumFractionDigits: displayPriceDecimals,
          })} USDT`
        : '—';
    const referencePrice =
      orderType === 'market' ? (effectiveMarketPrice ?? feed.price ?? 0) : effectiveLimitPrice;

    const rows: TradeConfirmationRow[] = [
      { label: 'Pair', value: selectedPair },
      { label: 'Side', value: side === 'buy' ? 'Buy / Long' : 'Sell / Short', tone: side },
      {
        label: 'Order type',
        value:
          orderType === 'conditional'
            ? `${conditionalKind === 'take_profit' ? 'Take Profit' : 'Stop'} ${conditionalExecType === 'limit' ? 'Limit' : 'Market'}`
            : orderType === 'stop'
              ? 'Stop Limit'
              : orderType === 'market'
                ? 'Market'
                : 'Limit',
      },
    ];

    if (orderType === 'stop' || orderType === 'conditional') {
      rows.push({ label: 'Trigger price', value: fmtPx(workingPrice) });
      rows.push({
        label: 'Execution price',
        value:
          orderType === 'conditional' && conditionalExecType === 'market'
            ? 'Market price'
            : fmtPx(effectiveLimitPrice),
      });
    } else {
      rows.push({ label: 'Price', value: orderType === 'market' ? 'Market price' : fmtPx(referencePrice) });
    }
    if (orderType === 'limit') {
      rows.push({ label: 'Time in force', value: timeInForce });
      if (postOnly) rows.push({ label: 'Post-Only', value: 'Yes' });
    }
    rows.push({
      label: 'Position mode',
      value: positionMode === 'hedge' ? 'Hedge' : 'One-way',
    });
    if (reduceOnly) rows.push({ label: 'Reduce-Only', value: 'Yes' });

    rows.push(
      {
        label: 'Quantity',
        value: `${quantity.toLocaleString('en-US', { maximumFractionDigits: feed.precision.quantityPrecision })} ${baseAsset}`,
      },
      { label: 'Leverage', value: `${leverage}x` },
      { label: 'Margin mode', value: marginMode === 'cross' ? 'Cross' : 'Isolated' },
      {
        label: 'Margin required',
        value: `${cost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT`,
      }
    );

    if (tpslEnabled) {
      const tp = Number(takeProfit) || 0;
      const sl = Number(stopLoss) || 0;
      if (tp > 0) rows.push({ label: 'Take profit', value: fmtPx(tp) });
      if (sl > 0) rows.push({ label: 'Stop loss', value: fmtPx(sl) });
    }

    if (precheckMargin > 0) {
      rows.push({ label: 'Estimated margin', value: fmtPx(precheckMargin) });
    }
    if (precheckLiquidation > 0) {
      rows.push({ label: 'Est. liquidation price', value: fmtPx(precheckLiquidation) });
    }
    if (precheckFee > 0) {
      rows.push({ label: 'Estimated fee', value: fmtPx(precheckFee) });
    }
    if (precheckTotal > 0) {
      rows.push({ label: 'Estimated total', value: fmtPx(precheckTotal) });
    }

    openTradeOrderConfirmation({
      title: `Confirm ${orderType} order`,
      description: 'Review the details below before submitting your futures order.',
      rows,
      warning:
        'Futures trading is leveraged. Your position can be liquidated if the market moves against you.',
      confirmLabel: side === 'buy' ? 'Buy / Long' : 'Sell / Short',
      side,
      onConfirm: submit,
    });
  };

  // Format qty without scientific notation, snapped to lot size & quantity precision
  const fmtFuturesQty = (val: number): string => {
    if (!Number.isFinite(val) || val <= 0) return "";
    const snapped = snapToStep(val, feed.precision.lotSize, feed.precision.quantityPrecision, 'floor');
    return snapped === "0" ? "" : snapped;
  };

  const updateSliderValue = (value: number) => {
    const nextValue = Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0));
    setSliderValue(nextValue);
    // Use feed.price as fallback when user hasn't typed a price yet
    const effectivePrice = effectiveLimitPrice || feed.price || 0;
    if (!effectivePrice) return;
    const effectiveMax = effectivePrice > 0 ? (availableQuote * leverage) / effectivePrice : 0;
    const nextQuantity = (effectiveMax * nextValue) / 100;
    setFuturesAmount(fmtFuturesQty(nextQuantity));
  };

  const inputLabel = orderType === 'stop' || orderType === 'conditional' ? 'Trigger' : 'Price';
  const inputPlaceholder = feed.price ? toPriceInput(feed.price) : '0';
  const stopLimitPlaceholder = workingPrice > 0 ? toPriceInput(workingPrice) : inputPlaceholder;

  const mobileOrderTypeSelector = (
    <div className="relative">
      <select
        aria-label="Order type"
        value={orderType}
        onChange={(event) => setOrderType(event.currentTarget.value as OrderType)}
        className="h-9 w-full appearance-none rounded-lg border border-white/[0.06] bg-white/[0.05] px-3 pr-8 text-xs font-semibold text-white/85 outline-none"
      >
        <option value="limit" className="bg-[#181a20]">Limit</option>
        <option value="market" className="bg-[#181a20]">Market</option>
        <option value="stop" className="bg-[#181a20]">Stop-limit</option>
        <option value="conditional" className="bg-[#181a20]">Conditional</option>
      </select>
      <MdKeyboardArrowDown aria-hidden="true" className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-white/50" size={16} />
    </div>
  );

  const mobilePositionModeSelector = (
    <div className="relative">
      <select
        aria-label="Position mode"
        value={positionMode}
        disabled={updatingPositionMode}
        onChange={(event) => {
          const nextMode = event.currentTarget.value;
          if ((nextMode === 'one_way' || nextMode === 'hedge') && nextMode !== positionMode) {
            handleSetPositionMode(nextMode);
          }
        }}
        className="h-8 w-full appearance-none rounded-md border border-white/[0.06] bg-white/[0.05] px-2 pr-7 text-xs font-semibold text-white/85 outline-none disabled:opacity-50"
      >
        <option value="one_way" className="bg-[#181a20]">One-Way</option>
        <option value="hedge" className="bg-[#181a20]">Hedge</option>
      </select>
      <MdKeyboardArrowDown aria-hidden="true" className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-white/50" size={16} />
    </div>
  );

  const tradeFormPanel = (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between text-xs">
        <div className="text-white/40" title="Funds available to open new positions (excludes margin locked in open positions)">Available</div>
        <div className="ml-auto flex items-center gap-1 text-[10px] font-semibold text-white/90">
          {availableLoaded ? (
            <>
              {availableQuote.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
              {futuresQuoteAsset}
            </>
          ) : (
            <span
              role="status"
              aria-label="Loading available balance"
              className="inline-block h-4 w-24 animate-pulse rounded bg-white/10 align-middle"
            />
          )}
          <button
            type="button"
            onClick={refreshBalances}
            aria-label="Refresh available futures balance"
            title="Refresh balance"
            className="text-white/40 hover:text-white transition-colors"
          >
            <MdRefresh size={14} className={isRefreshing ? "animate-spin" : ""} />
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => handleOpenInternalTransferModal('funding', 'futures')}
        className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary/20"
      >
        <MdSwapVert size={14} />
        Transfer
      </button>

      <BalanceNotice notice={notice} />

      {/* Leverage selector (same as margin) */}
      <div className="hidden flex-col gap-2 border-b border-white/[0.04] pb-1 min-[1150px]:flex">
        <div className="flex items-center justify-between">
          <span className="text-xs text-white/40">Leverage</span>
          <span className="text-xs font-bold text-primary">{leverage}x</span>
        </div>
        <Slider
          min={1}
          max={maxLeverage}
          step={1}
          value={leverage}
          onChange={setLeverage}
          onChangeEnd={(val) => handleSetFuturesLeverage(val)}
          classNames={{
            track: '!h-1 before:!h-1 before:!bg-white/10',
            bar: '!bg-primary',
            thumb: '!border-2 !border-primary !bg-[#181a20] !w-3 !h-3',
          }}
        />
        <div className="flex gap-1 mt-1">
          {LEVERAGE_PRESETS.filter((value) => value <= maxLeverage).map((value) => (
            <button
              type="button"
              key={value}
              onClick={() => {
                setLeverage(value);
                handleSetFuturesLeverage(value);
              }}
              className={clsx(
                'flex-1 text-2xs font-bold py-1 rounded transition-all',
                leverage === value
                  ? 'bg-primary/20 text-primary'
                  : 'bg-white/[0.04] text-white/40 hover:bg-white/[0.08] hover:text-white/70'
              )}
            >
              {value}x
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        {orderType === 'conditional' && (
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/[0.06] bg-white/[0.02] p-0.5">
              {(
                [
                  ['stop', 'Stop'],
                  ['take_profit', 'Take Profit'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setConditionalKind(value)}
                  className={clsx(
                    'rounded-md py-1 text-[11px] font-semibold transition-colors',
                    conditionalKind === value ? 'bg-primary/20 text-primary' : 'text-white/50 hover:text-white/80'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="hidden grid-cols-2 gap-1 rounded-lg border border-white/[0.06] bg-white/[0.02] p-0.5 min-[1150px]:grid">
              {(
                [
                  ['market', 'Trigger Market'],
                  ['limit', 'Trigger Limit'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setConditionalExecType(value)}
                  className={clsx(
                    'rounded-md py-1 text-[11px] font-semibold transition-colors',
                    conditionalExecType === value ? 'bg-white/[0.12] text-white' : 'text-white/50 hover:text-white/80'
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="relative min-[1150px]:hidden">
              <select
                aria-label="Conditional execution type"
                value={conditionalExecType}
                onChange={(event) => setConditionalExecType(event.currentTarget.value as 'market' | 'limit')}
                className="h-8 w-full appearance-none rounded-md border border-white/[0.08] bg-white/[0.05] px-2 pr-7 text-[11px] font-semibold text-white/85 outline-none"
              >
                <option value="market" className="bg-[#181a20]">Trigger Market</option>
                <option value="limit" className="bg-[#181a20]">Trigger Limit</option>
              </select>
              <MdKeyboardArrowDown aria-hidden="true" className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-white/50" size={16} />
            </div>
          </div>
        )}
        {orderType !== 'market' && (
          <FloatingFuturesInput
            label={inputLabel}
            value={futuresPrice}
            placeholder={inputPlaceholder}
            unit="USDT"
            decimalScale={feed.precision.pricePrecision}
            onChange={(val) => {
                setFuturesPrice(val);
                priceUserEditedRef.current = val !== '' && val !== feed.price;
                // Price edits keep qty; the slider follows the current qty.
                const limitPrice =
                  orderType === 'stop' || (orderType === 'conditional' && conditionalExecType === 'limit')
                    ? Number(stopLimitPrice) || Number(val) || feed.price || 0
                    : Number(val) || feed.price || 0;
                const q = Number(futuresAmount) || 0;
                if (limitPrice > 0 && q > 0 && availableQuote > 0) {
                  const maxQty = (availableQuote * leverage) / limitPrice;
                  setSliderValue(maxQty > 0 ? Math.max(0, Math.min(100, Math.round((q / maxQty) * 100))) : 0);
                } else if (q <= 0) {
                  setSliderValue(0);
                }
            }}
          />
        )}
        {/* Stop-limit / Conditional Limit: second field for the limit execution price */}
        {(orderType === 'stop' || (orderType === 'conditional' && conditionalExecType === 'limit')) && (
          <FloatingFuturesInput
            label="Limit Price"
            value={stopLimitPrice}
            placeholder={stopLimitPlaceholder}
            unit="USDT"
            decimalScale={feed.precision.pricePrecision}
            onChange={(val) => {
                setStopLimitPrice(val);
                const limitPrice = Number(val) || workingPrice || feed.price || 0;
                const q = Number(futuresAmount) || 0;
                if (limitPrice > 0 && q > 0 && availableQuote > 0) {
                  const maxQty = (availableQuote * leverage) / limitPrice;
                  setSliderValue(maxQty > 0 ? Math.max(0, Math.min(100, Math.round((q / maxQty) * 100))) : 0);
                } else if (q <= 0) {
                  setSliderValue(0);
                }
            }}
          />
        )}

        <FloatingFuturesInput
          label="Quantity"
          value={futuresAmount}
          placeholder="0"
          unit={baseAsset}
          decimalScale={feed.precision.quantityPrecision}
          onChange={(v) => {
              setFuturesAmount(v);
              // Back-calculate slider from qty
              const effectivePrice = effectiveLimitPrice || feed.price || 0;
              const effectiveMax = effectivePrice > 0 ? (availableQuote * leverage) / effectivePrice : 0;
              if (effectiveMax > 0) {
                const pct = Math.max(0, Math.min(100, (Number(v) / effectiveMax) * 100));
                setSliderValue(Number.isFinite(pct) ? pct : 0);
              } else {
                setSliderValue(0);
              }
          }}
        />

        <div className="px-1.5 pb-1 pt-1">
          <Slider
            min={0}
            max={100}
            step={0.1}
            label={formatPct}
            labelAlwaysOn
            value={sliderValue}
            onChange={updateSliderValue}
            classNames={FUTURES_SLIDER_CLASSES}
          />
        </div>

        <div className="flex items-center justify-between">
          <Checkbox
            checked={tpslEnabled}
            onChange={(event) => setTpslEnabled(event.currentTarget.checked)}
            label="TP/SL"
            classNames={{
              label: '!text-xs !text-white/60 font-semibold !pl-2',
              input: '!border-white/20 !bg-transparent checked:!bg-primary',
            }}
          />
          <span className="text-2xs text-white/40">
            Max {fmtFuturesQty(maxQuantity) || "0"} {baseAsset}
          </span>
        </div>

        {tpslEnabled && (
          <div className="flex flex-col gap-2">
            <FloatingFuturesInput
              label="Take Profit"
              value={takeProfit}
              onChange={setTakeProfit}
              placeholder="0.00"
              unit="USDT"
              decimalScale={feed.precision.pricePrecision}
              accent="success"
            />
            <FloatingFuturesInput
              label="Stop Loss"
              value={stopLoss}
              onChange={setStopLoss}
              placeholder="0.00"
              unit="USDT"
              decimalScale={feed.precision.pricePrecision}
              accent="error"
            />
          </div>
        )}

        {orderType === 'limit' && (
          <div className="flex items-center justify-between gap-2 text-xs text-white/60">
            <label className="flex cursor-pointer items-center gap-1.5 hover:text-white transition-colors">
              <input
                type="checkbox"
                checked={postOnly}
                onChange={(e) => setPostOnly(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer rounded border border-white/20 bg-white/5 accent-primary"
              />
              Post-Only
            </label>
            <div className="flex items-center gap-1">
              <span className="text-2xs text-white/40">TIF:</span>
              <Popover opened={timeInForceOpen} onChange={setTimeInForceOpen} position="bottom-end" shadow="xl">
                <PopoverTarget>
                  <button
                    type="button"
                    onClick={() => setTimeInForceOpen((open) => !open)}
                    aria-label="Time in force"
                    aria-expanded={timeInForceOpen}
                    className="flex h-7 items-center gap-1 rounded-md border border-white/[0.10] bg-white/[0.05] px-2 text-[10px] font-semibold text-white/70"
                  >
                    {timeInForce}
                    <MdKeyboardArrowDown size={14} className={clsx('transition-transform', timeInForceOpen && 'rotate-180')} />
                  </button>
                </PopoverTarget>
                <PopoverDropdown className="!z-[300] !w-[100px] !rounded-lg !border !border-white/[0.08] !bg-[#181a20] !p-1">
                  {(['GTC', 'IOC', 'FOK'] as const).map((tif) => (
                    <button
                      key={tif}
                      type="button"
                      onClick={() => {
                        setTimeInForce(tif);
                        setTimeInForceOpen(false);
                      }}
                      className={clsx(
                        'w-full rounded-md px-2.5 py-2 text-left text-[10px] transition-colors hover:bg-white/[0.06]',
                        timeInForce === tif ? 'text-primary' : 'text-white/70'
                      )}
                    >
                      {tif}
                    </button>
                  ))}
                </PopoverDropdown>
              </Popover>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-xs text-white/60">
          <label className="flex cursor-pointer items-center gap-1.5 hover:text-white transition-colors">
            <input
              type="checkbox"
              checked={reduceOnly}
              onChange={(e) => setReduceOnly(e.target.checked)}
              className="h-3.5 w-3.5 cursor-pointer rounded border border-white/20 bg-white/5 accent-primary"
            />
            Reduce-Only
          </label>
          {positionMode === 'hedge' && (
            <span className="text-2xs text-white/35">Hedge mode</span>
          )}
        </div>

        <div className="flex flex-col gap-1 border-t border-white/[0.06] py-1">
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-white/40">Entry</span>
            <span className="text-[10px] font-semibold text-white/90">
              {workingPrice
                ? `${workingPrice.toLocaleString('en-US', {
                    minimumFractionDigits: displayPriceDecimals,
                    maximumFractionDigits: displayPriceDecimals,
                  })} USDT`
                : `${(0).toFixed(displayPriceDecimals)} USDT`}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-white/40">Cost</span>
            <span className="text-[10px] font-semibold text-white/90">
              {cost.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-white/40">Order Value</span>
            <span className="text-[10px] font-semibold text-white/90">
              {orderValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDT
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-1">
          <button
            onClick={() => requestOrder('buy')}
            disabled={
              orderPending ||
              !hasFuturesAccount ||
              quantity <= 0 ||
              (orderType !== 'market' && !workingPrice) ||
              insufficientMargin
            }
            className="bg-success-6 hover:bg-success-5 disabled:opacity-50 transition-colors text-[11px] py-2.5 rounded-lg flex items-center justify-center gap-1 active:scale-95 font-bold text-white"
          >
            {orderPending && buyingSide === 'buy' && <Loader size={12} color="white" />}
            Buy / Long
          </button>
          <button
            onClick={() => requestOrder('sell')}
            disabled={
              orderPending ||
              !hasFuturesAccount ||
              quantity <= 0 ||
              (orderType !== 'market' && !workingPrice) ||
              insufficientMargin
            }
            className="bg-error-1 hover:bg-error-2 disabled:opacity-50 transition-colors text-[11px] py-2.5 rounded-lg flex items-center justify-center gap-1 active:scale-95 font-bold text-white"
          >
            {orderPending && buyingSide === 'sell' && <Loader size={12} color="white" />}
            Sell / Short
          </button>
        </div>
      </div>
    </div>
  );

  if (!mounted) return <FuturesTradePageSkeleton />;

  // Keep the page on its loading skeleton until the account status is known.
  // This prevents the create-account prompt from flashing while the server is
  // slow to respond or temporarily unreachable.
  if (!futuresAccountResolved) return <FuturesTradePageSkeleton />;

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
                  <IoSwapHorizontal size={16} className="text-white/40" />
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="text-body font-bold text-white/90 truncate">
                      {selectedPair}
                    </span>
                    <span className="text-primary text-2xs bg-primary/10 px-1 rounded shrink-0 whitespace-nowrap">Perp</span>
                  </div>
                  <MdKeyboardArrowDown className="text-white/40" size={16} />
                </button>
              </PopoverTarget>
              <PopoverDropdown className="!bg-[#181a20] !border-white/[0.06] !p-0">
                <div className="max-h-[400px] overflow-auto flex flex-col p-2">
                  <TextInput
                    value={pairSearch}
                    onChange={(event) => setPairSearch(event.currentTarget.value)}
                    classNames={{
                      input: '!h-8 !bg-white/5 placeholder:!text-white/30 !border-0 focus:!border focus:!border-primary !rounded mb-2 text-xs',
                    }}
                    placeholder="Search pairs..."
                    leftSection={<Search className="w-4 h-4" />}
                  />
                  {filteredMarkets.length === 0 ? (
                    <div className="text-center py-8 text-xs text-white/30">No pairs found</div>
                  ) : (
                    filteredMarkets.slice(0, 25).map((market) => {
                      const symbol = `${market.base}/${market.quote}`;
                      return (
                        <button
                          key={market.symbol}
                          onClick={() => handleSelectPair(market.base, market.quote)}
                          className={clsx(
                            'flex items-center justify-between p-2 hover:bg-white/5 rounded transition-colors text-left',
                            selectedPair === symbol && 'bg-white/5'
                          )}
                        >
                          <span className="text-xs font-bold">
                            {market.base}<span className="text-white/40">/{market.quote} Perp</span>
                          </span>
                          <span className={clsx('text-xs font-semibold', market.percent_change >= 0 ? 'text-success-2' : 'text-error-1')}>
                            {market.percent_change >= 0 ? '+' : ''}{market.percent_change}%
                          </span>
                        </button>
                      );
                    })
                  )}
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
          showPriceArrow
          priceDecimals={displayPriceDecimals}
        />

        {/* Chart Column (Responsive) */}
        <div className="flex flex-col gap-1 overflow-hidden min-w-0 min-[1150px]:col-start-1 min-[1150px]:row-start-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded bg-[#181a20] px-3 py-2 text-xs">
            <span className="flex items-center gap-1 text-white/50">
              Mark
              <b className="text-white/90">
                {markPrice != null
                  ? markPrice.toLocaleString('en-US', { maximumFractionDigits: displayPriceDecimals })
                  : '—'}
              </b>
            </span>
            <span className="flex items-center gap-1 text-white/50">
              Index
              <b className="text-white/90">
                {feed.indexPrice != null
                  ? feed.indexPrice.toLocaleString('en-US', { maximumFractionDigits: displayPriceDecimals })
                  : '—'}
              </b>
            </span>
            <FundingRateCountdown
              fundingRate={feed.fundingRate}
              nextFundingTime={feed.nextFundingTime}
              compact
            />
          </div>
          <div className={clsx("bg-[#181a20] rounded relative flex flex-col transition-all duration-300", chartExpanded ? "h-[950px] shrink-0" : "flex-1 min-[1150px]:min-h-0")}>
            <CandlestickChart
              key={selectedPair}
              symbol={selectedPair}
              market="futures"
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
          menuMarket="futures"
          menuPair={selectedPair}
          buyOrders={orderBook.buyOrders}
          sellOrders={orderBook.sellOrders}
          recentTrades={recentTrades}
          recentTradesLoading={recentTradesLoading}
          base={baseAsset}
          quote={quoteAsset}
          currentPrice={effectiveMarketPrice}
          bookLastPrice={orderBook.lastPrice} centerPrice={markPrice}
          dayChangePercent={feed.changePercent24h}
          buyPercentage={orderBook.buyPercentage}
          sellPercentage={orderBook.sellPercentage}
          isConnected={orderBook.isConnected}
          lastUpdated={orderBook.lastUpdated}
          pricePrecision={feed.precision.pricePrecision}
          tickSize={feed.precision.tickSize}
          quantityPrecision={feed.precision.quantityPrecision}
          onSelectPrice={handleOrderBookPriceSelect}
        />

        {/* Desktop trading panel: Positions / Open Orders / Order History / ... (spans under chart + order book) */}
        <div className="hidden min-[1150px]:flex flex-col min-w-0 min-h-[260px] max-h-[420px] col-span-2 col-start-1 row-start-3">
          <TradingPanel
            selectedPair={selectedPair}
            market="futures"
            className="flex-1 min-h-0"
            marketPrice={effectiveMarketPrice ?? feed.price}
            precision={feed.precision}
            leverage={leverage}
            marginMode={marginMode}
          />
        </div>

        {/* COL 3: Trade Form (Responsive) */}
        <div className="bg-[#181a20] flex flex-col flex-1 p-4 overflow-auto max-[1150px]:min-h-[400px] min-[1150px]:col-start-3 min-[1150px]:row-start-1 min-[1150px]:row-span-3">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Popover classNames={{ dropdown: '!bg-[#181a20] !border-white/[0.06] !px-1 !pt-3 !pb-2' }}>
                <PopoverTarget>
                  <button className="px-3 py-1.5 bg-white/5 hover:bg-white/10 transition-colors rounded flex items-center gap-1">
                    <span className="text-xs font-bold text-white/90">{marginMode === 'cross' ? 'Cross' : 'Isolated'}</span>
                    <MdKeyboardArrowDown className="text-white/50" />
                  </button>
                </PopoverTarget>
                <PopoverDropdown>
                  <div className="flex gap-2 flex-col">
                    <span className="pl-2 text-white/40 text-xs">Margin Type</span>
                    <div className="w-[120px] grid grid-rows-2 rounded border border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() => handleFuturesModeChange('cross')}
                        className={clsx(
                          'h-8 flex cursor-pointer hover:bg-white/5 items-center border-b border-b-white/[0.06] px-3 text-xs font-bold',
                          marginMode === 'cross' ? 'text-white/90 bg-white/5' : 'text-white/50'
                        )}
                      >
                        Cross
                      </button>
                      <button
                        type="button"
                        onClick={() => handleFuturesModeChange('isolated')}
                        className={clsx(
                          'h-8 flex cursor-pointer hover:bg-white/5 items-center px-3 text-xs font-bold',
                          marginMode === 'isolated' ? 'text-white/90 bg-white/5' : 'text-white/50'
                        )}
                      >
                        Isolated
                      </button>
                    </div>
                  </div>
                </PopoverDropdown>
              </Popover>

              {leverageControl}
              <button
                type="button"
                onClick={() => openLimDiscountPanel({ market: 'futures', pair: selectedPair })}
                aria-label="LIM fee discount settings"
                title="LIM fee discount"
                className="flex items-center gap-1 whitespace-nowrap rounded px-2 py-1.5 text-[11px] font-semibold text-white/50 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                LIM fees
                <MdMoreVert size={14} />
              </button>
            </div>
            <Popover
              opened={moreMenuOpen}
              onChange={setMoreMenuOpen}
              position="bottom-end"
              width={230}
              classNames={{ dropdown: '!bg-[#181a20] !border-white/[0.08] !p-2' }}
            >
              <PopoverTarget>
                <button
                  type="button"
                  aria-label="Futures preferences & specs"
                  onClick={() => setMoreMenuOpen((v) => !v)}
                  className="rounded p-1 text-white/50 hover:bg-white/5 hover:text-white transition-colors"
                >
                  <MdMoreVert size={16} />
                </button>
              </PopoverTarget>
              <PopoverDropdown>
                <div className="flex flex-col gap-1.5 text-xs">
                  <div className="px-2 py-1 text-[11px] font-semibold text-white/40">
                    Position Mode
                  </div>
                  <div className="grid grid-cols-2 gap-1 px-1">
                    {(['one_way', 'hedge'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        disabled={updatingPositionMode}
                        onClick={() => {
                          if (positionMode !== m) handleSetPositionMode(m);
                          setMoreMenuOpen(false);
                        }}
                        className={clsx(
                          'rounded px-2 py-1.5 text-[11px] font-semibold transition-colors',
                          positionMode === m
                            ? 'bg-primary/20 text-primary'
                            : 'bg-white/[0.04] text-white/60 hover:text-white'
                        )}
                      >
                        {m === 'one_way' ? 'One-Way' : 'Hedge'}
                      </button>
                    ))}
                  </div>
                  <div className="my-1 border-t border-white/[0.06]" />
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      openFuturesRiskSpecsModal(selectedPair);
                    }}
                    className="rounded px-2 py-1.5 text-left text-white/80 hover:bg-white/5 transition-colors"
                  >
                    Risk Limits, Insurance & ADL
                  </button>
                  {isUnifiedCollateralEnabled() && (
                    <button
                      type="button"
                      onClick={() => {
                        setMoreMenuOpen(false);
                        openUnifiedAccountModal();
                      }}
                      className="rounded px-2 py-1.5 text-left text-white/80 hover:bg-white/5 transition-colors"
                    >
                      Unified Collateral Account
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMoreMenuOpen(false);
                      openLimDiscountPanel({ market: 'futures', pair: selectedPair });
                    }}
                    className="rounded px-2 py-1.5 text-left text-white/80 hover:bg-white/5 transition-colors"
                  >
                    LIM Fee Discount
                  </button>
                </div>
              </PopoverDropdown>
            </Popover>
          </div>

          <Tabs
            classNames={{
              tab: '!p-0 hover:!bg-transparent text-xs font-bold text-white/50 hover:!text-white/80 data-[active]:!text-white !border-0',
              list: '!flex !items-center before:!border-0 !gap-6 mb-4',
              root: '!flex !flex-col',
            }}
            value={orderType}
            onChange={(value) => setOrderType((value as OrderType) ?? 'limit')}
          >
            <TabsList>
              <TabsTab value="limit">Limit</TabsTab>
              <TabsTab value="market">Market</TabsTab>
              <TabsTab value="stop">Stop-limit</TabsTab>
              <TabsTab value="conditional">Conditional</TabsTab>
            </TabsList>
            <TabsPanel value="limit">{tradeFormPanel}</TabsPanel>
            <TabsPanel value="market">{tradeFormPanel}</TabsPanel>
            <TabsPanel value="stop">{tradeFormPanel}</TabsPanel>
            <TabsPanel value="conditional">{tradeFormPanel}</TabsPanel>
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
            price={mobileDisplayedPrice}
            changePercent={feed.changePercent24h}
            high={feed.high24h}
            low={feed.low24h}
            change={feed.change24h}
            volume={feed.volume24h}
            volumePrice={feed.price}
            base={baseAsset}
            quote={quoteAsset}
            priceDecimals={displayPriceDecimals}
            priceLabel={futuresPriceView === "mark" ? t("markPrice") : t("lastTradedPrice")}
            onPriceLabelClick={() => setFuturesPriceSelectorOpen(true)}
            secondaryPrice={mobileAlternatePrice}
            secondaryPriceLabel={futuresPriceView === "mark" ? t("lastTradedPrice") : t("markPrice")}
          />
        )}
        {mobileMode === "chart" ? (
          // --- CHART VIEW ---
          <div className="flex flex-col flex-1 overflow-auto custom-scrollbar pb-[65px]">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-[#181a20] px-3 py-2">
              <span className="text-2xs text-white/50">
                Mark{' '}
                <b className="text-white/90">
                  {markPrice != null
                    ? markPrice.toLocaleString('en-US', { maximumFractionDigits: displayPriceDecimals })
                    : '—'}
                </b>
              </span>
              <span className="text-2xs text-white/50">
                Index{' '}
                <b className="text-white/90">
                  {feed.indexPrice != null
                    ? feed.indexPrice.toLocaleString('en-US', { maximumFractionDigits: displayPriceDecimals })
                    : '—'}
                </b>
              </span>
              <FundingRateCountdown
                fundingRate={feed.fundingRate}
                nextFundingTime={feed.nextFundingTime}
                compact
              />
            </div>
            <div className="h-[400px] shrink-0 bg-[#181a20]">
              <CandlestickChart
                key={selectedPair}
                symbol={selectedPair}
                market="futures"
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
              <button onClick={() => setQuickOrderOpen(true)} className="flex-1 max-w-[160px] bg-[#2ecc71] text-white font-bold rounded-full py-2.5 text-sm active:scale-95 transition-transform">
                Long
              </button>
              <button onClick={() => setQuickOrderOpen(true)} className="flex-1 max-w-[160px] bg-[#e74c3c] text-white font-bold rounded-full py-2.5 text-sm active:scale-95 transition-transform">
                Short
              </button>
            </div>

            <OrderBookTabs
              className="min-[1150px]:hidden shrink-0"
              fixedHeight={320}
              menuMarket="futures"
              menuPair={selectedPair}
              buyOrders={orderBook.buyOrders}
              sellOrders={orderBook.sellOrders}
              recentTrades={recentTrades}
              recentTradesLoading={recentTradesLoading}
              base={baseAsset}
              quote={quoteAsset}
              currentPrice={effectiveMarketPrice}
              bookLastPrice={orderBook.lastPrice} centerPrice={markPrice}
              dayChangePercent={feed.changePercent24h}
              buyPercentage={orderBook.buyPercentage}
              sellPercentage={orderBook.sellPercentage}
              isConnected={orderBook.isConnected}
              lastUpdated={orderBook.lastUpdated}
              pricePrecision={feed.precision.pricePrecision}
              tickSize={feed.precision.tickSize}
              quantityPrecision={feed.precision.quantityPrecision}
              onSelectPrice={handleOrderBookPriceSelect}
            />
          </div>
        ) : (
          // --- TRADE VIEW ---
          <div className="flex flex-col flex-1 min-h-0 bg-[#181a20] pb-[65px]">
            <div className="grid min-w-0 flex-1 min-h-[360px] grid-cols-[minmax(0,55fr)_minmax(0,45fr)] gap-2 overflow-hidden p-2">
              <div className="flex min-h-0 min-w-0 flex-col overflow-y-auto rounded-xl border border-white/[0.06] bg-[#181a20]">
                <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-[#181a20]">
                  <div className="w-full px-3 py-4">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <FundingRateCountdown
                        fundingRate={feed.fundingRate}
                        nextFundingTime={feed.nextFundingTime}
                        compact
                      />
                    </div>
                    <div className="mb-3 flex flex-col gap-2">
                      {mobileMarginModeSwitcher}
                      {mobilePositionModeSelector}
                      {mobileOrderTypeSelector}
                    </div>
                    {tradeFormPanel}
                  </div>
                </div>
              </div>
              <div className="flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border border-white/[0.06]">
            <OrderBookTabs
              className="flex-1 min-h-0"
              hideRecentTrades
              menuMarket="futures"
              menuPair={selectedPair}
              onExpandOrderBook={() => setOrderBookOpen(true)}
              buyOrders={orderBook.buyOrders}
              sellOrders={orderBook.sellOrders}
              recentTrades={recentTrades}
              recentTradesLoading={recentTradesLoading}
              base={baseAsset}
              quote={quoteAsset}
              currentPrice={effectiveMarketPrice}
              bookLastPrice={orderBook.lastPrice} centerPrice={markPrice}
              dayChangePercent={feed.changePercent24h}
              buyPercentage={orderBook.buyPercentage}
              sellPercentage={orderBook.sellPercentage}
              isConnected={orderBook.isConnected}
              lastUpdated={orderBook.lastUpdated}
              pricePrecision={feed.precision.pricePrecision}
              tickSize={feed.precision.tickSize}
              quantityPrecision={feed.precision.quantityPrecision}
              onSelectPrice={handleOrderBookPriceSelect}
            />
              </div>
            </div>

            {/* Mobile trading panel */}
            <TradingPanel
            selectedPair={selectedPair}
            market="futures"
            mobile
            className="rounded mt-2 min-h-[420px]"
            marketPrice={effectiveMarketPrice ?? feed.price}
            precision={feed.precision}
            leverage={leverage}
            marginMode={marginMode}
          />
          </div>
        )}
      </div>

      <MobileBottomSheet opened={quickOrderOpen} onClose={() => setQuickOrderOpen(false)} title="Quick Order">
        <div className="p-4 flex flex-col">
          <div className="mb-3 flex flex-col gap-2">
            {mobileMarginModeSwitcher}
            {mobilePositionModeSelector}
            {mobileOrderTypeSelector}
          </div>
          {tradeFormPanel}
        </div>
      </MobileBottomSheet>

      <MobileBottomSheet opened={orderBookOpen} onClose={() => setOrderBookOpen(false)} title="Order Book" allowBackgroundInteraction fullBleed>
        <div className="h-full min-h-0">
          <OrderBookTabs
            className="h-full"
            expandedMobile
            menuMarket="futures"
            menuPair={selectedPair}
            buyOrders={orderBook.buyOrders}
            sellOrders={orderBook.sellOrders}
            recentTrades={recentTrades}
            recentTradesLoading={recentTradesLoading}
            base={baseAsset}
            quote={quoteAsset}
            currentPrice={effectiveMarketPrice}
            bookLastPrice={orderBook.lastPrice}
            centerPrice={markPrice}
            dayChangePercent={feed.changePercent24h}
            buyPercentage={orderBook.buyPercentage}
            sellPercentage={orderBook.sellPercentage}
            isConnected={orderBook.isConnected}
            lastUpdated={orderBook.lastUpdated}
              onSelectPrice={handleOrderBookPriceSelect}
            pricePrecision={feed.precision.pricePrecision}
            tickSize={feed.precision.tickSize}
            quantityPrecision={feed.precision.quantityPrecision}
          />
        </div>
      </MobileBottomSheet>

      <MobileBottomSheet
        opened={futuresPriceSelectorOpen}
        onClose={() => setFuturesPriceSelectorOpen(false)}
        title={t("price")}
        allowBackgroundInteraction
      >
        <div className="flex flex-col gap-2 pb-2">
          {(["last", "mark"] as const).map((priceView) => (
            <button
              key={priceView}
              type="button"
              onClick={() => {
                setFuturesPriceView(priceView);
                setFuturesPriceSelectorOpen(false);
              }}
              className={clsx(
                "rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition-colors",
                futuresPriceView === priceView
                  ? "bg-primary/10 text-primary"
                  : "text-white/70 hover:bg-white/[0.06]"
              )}
            >
              {priceView === "last" ? t("lastTradedPrice") : t("markPrice")}
            </button>
          ))}
        </div>
      </MobileBottomSheet>

      <MobileBottomNav />
    </div>
  );
}

export default function FuturesTrades() {
  return (
    <KycRequiredGate featureName="Futures Trading" minimumTier={2}>
      <PageSuspense fallback={<FuturesTradePageSkeleton />}>
        <FuturesTradesInner />
      </PageSuspense>
    </KycRequiredGate>
  );
}
