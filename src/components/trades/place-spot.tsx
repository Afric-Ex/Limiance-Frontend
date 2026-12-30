"use client";

import { Slider, Loader, Popover } from "@mantine/core";
import { modals } from "@mantine/modals";
import { useTranslations } from "next-intl";
import { MarginBorrowRepayModal } from "./margin-borrow-repay-modal";
import { MarginTransferModal } from "./margin-transfer-modal";
import { SpotBatchOrderForm } from "./spot-batch-order-form";
import { openLimDiscountPanel } from "./lim-discount-panel";
import { openTradeOrderConfirmation, type TradeConfirmationRow } from "./trade-order-confirmation-modal";
import { useTradeConfirmations, type TradeConfirmationKey } from "@/src/hooks/use-trade-confirmations";
import { DEFAULT_MODAL_SETTINGS } from "@/src/utils/constants";
import { splitPair } from "@/src/utils/pair";
import {
  DEFAULT_MARKET_PRECISION,
  isMultipleOfStep,
  isValidDecimalInput,
  snapToStep,
  validateOrderPrecision,
  type MarketPrecisionRules,
} from "@/src/utils/market-precision";
import { MdExpandMore, MdRefresh, MdMoreHoriz } from "react-icons/md";
import { icons } from "../assets/icons";
import Image from "next/image";
import { useState, useEffect, useRef, useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { readList } from "@/src/lib/api-response";
import { placeSpotOrderWs, placeMarginOrderWs, placeMarginOcoOrderWs } from "@/src/lib/order-ws";
import { usePortfolioWs } from "@/src/hooks/use-portfolio-ws";
import { computeMarginOrderCapacity } from "@/src/lib/margin-capacity";
import { refreshActivePortfolioTopics } from "@/src/lib/portfolio-store";
import { applyOrderPlaced } from "@/src/lib/trades/order-event-sync";
import { successNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler } from "@/src/lib/error-handler";
import clsx from "clsx";

export type TpslPreview = {
  buyTp?: number;
  buySl?: number;
  sellTp?: number;
  sellSl?: number;
};

interface Props {
  pair?: string;          // "BTC/USDT"
  mode?: "spot" | "cross" | "isolated";
  leverage?: number;
  onLeverageChange?: (v: number) => void;
  marketPrice?: number | null;
  clickedPrice?: number | { price: number; seq: number } | null;
  marketPrecision?: MarketPrecisionRules;
  compactSide?: "buy" | "sell";
  // Bybit-style desktop form: one Buy/Sell toggle and a single stacked form.
  sideToggle?: boolean;
  onLeverageChangeEnd?: (val: number) => void;
  onTpslChange?: (preview: TpslPreview) => void;
  orderBook?: {
    buyOrders: readonly { price: number; quantity: number }[];
    sellOrders: readonly { price: number; quantity: number }[];
    isConnected?: boolean;
  };
  onFill?: (fill: {
    side: "buy" | "sell";
    price: number;
    quantity: number;
    takeProfit?: number;
    stopLoss?: number;
  }) => void;
}

type AdvancedTab = "tpsl" | "oco" | "conditional" | "trailing" | "batch";
type AdvancedOption = { value: AdvancedTab; label: string; disabled?: boolean };

const formatPct = (value: number): string => {
  if (!Number.isFinite(value)) return "0%";
  const rounded = Math.round(value * 10) / 10;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}%`;
};

// Full class strings (not built with template literals) so Tailwind can see them.
const STACKED_SLIDER = {
  buy: {
    bar: "!bg-success-6",
    thumb: "!border-2 !border-success-6 !bg-[#181a20] !w-3 !h-3",
  },
  sell: {
    bar: "!bg-error-1",
    thumb: "!border-2 !border-error-1 !bg-[#181a20] !w-3 !h-3",
  },
} as const;

const formatAmount = (value: number, maxDigits = 8) =>
  Number.isFinite(value)
    ? value.toLocaleString("en-US", { maximumFractionDigits: Math.max(0, Math.min(12, Math.trunc(maxDigits))) })
    : "0";

const LEVERAGE_PRESETS = [1, 3, 5, 10, 20, 50, 100];

function FieldRow({
  label,
  value,
  onChange,
  unit,
  readOnly,
  color,
  showMax,
  onMax,
  floating,
  maxDecimals = 6,
}: {
  label: string;
  value: number | string;
  onChange?: (v: number | string) => void;
  unit: string;
  readOnly?: boolean;
  color?: "buy" | "sell";
  showMax?: boolean;
  onMax?: () => void;
  floating?: boolean;
  maxDecimals?: number;
}) {
  const t = useTranslations("Trading");
  const [focused, setFocused] = useState(false);
  const labelFloated = focused || String(value ?? "").length > 0;
  const focusBorder = color === "buy" ? "focus-within:border-success-6" : color === "sell" ? "focus-within:border-error-1" : "";
  if (floating) {
    return (
      <div className={clsx("flex h-10 items-center rounded-lg border border-transparent bg-white/[0.05] px-3 transition-colors duration-75", !readOnly && focusBorder, readOnly && "opacity-80")}>
        <div className="relative flex h-full min-w-0 flex-1 items-center">
          <span className={clsx(
            "pointer-events-none absolute left-0 z-10 text-white/40 transition-all duration-150",
            labelFloated ? "top-1 text-[9px] leading-3" : "top-1/2 -translate-y-1/2 text-xs"
          )}>
            {label}
          </span>
          <input
            type="text"
            inputMode="decimal"
            readOnly={readOnly}
            value={value !== undefined && value !== null ? value : ""}
            aria-label={label}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onChange={(e) => {
              const val = e.target.value;
              if (isValidDecimalInput(val, maxDecimals)) onChange?.(val);
            }}
            className={clsx(
              "h-full w-full min-w-0 border-none bg-transparent p-0 font-mono text-xs font-semibold tabular-nums text-left text-white outline-none placeholder-white/20 focus:ring-0",
              labelFloated && "pt-3"
            )}
            placeholder={labelFloated ? "0.00" : ""}
          />
        </div>
        <span className="ml-2 shrink-0 text-[10px] font-semibold text-white/50">{unit}</span>
      </div>
    );
  }
  return (
    <div className={clsx("relative flex h-10 items-center rounded-lg border border-white/[0.06] bg-white/[0.03] px-2.5 transition-colors duration-75", !readOnly && focusBorder, readOnly && "opacity-70")}>
      <span className={clsx(
        "pointer-events-none absolute left-2.5 z-10 text-white/40 transition-all duration-150",
        labelFloated ? "top-1 text-[9px] leading-3" : "top-1/2 -translate-y-1/2 text-xs"
      )}>
        {label}
      </span>
      <input
        type="text"
        inputMode="decimal"
        readOnly={readOnly}
        value={value !== undefined && value !== null ? value : ""}
        aria-label={label}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => {
          const val = e.target.value;
          if (isValidDecimalInput(val, maxDecimals)) {
            onChange?.(val);
          }
        }}
        className={clsx(
          "h-full min-w-0 flex-1 border-none bg-transparent p-0 font-mono text-xs font-semibold tabular-nums text-left text-white outline-none placeholder-white/20 focus:ring-0",
          labelFloated && "pt-3"
        )}
        placeholder={labelFloated ? "0.00" : ""}
      />
      {showMax && (
        <button
          type="button"
          onClick={onMax}
          className="ml-1 shrink-0 text-2xs font-bold text-primary transition-colors hover:text-primary/80"
        >
          {t("max")}
        </button>
      )}
      <span className="ml-1.5 shrink-0 text-[10px] font-semibold text-white/50">{unit}</span>
    </div>
  );
}

export const PlaceSpot = ({ pair = "BTC/USDT", mode = "spot", leverage = 1, onLeverageChange, marketPrice, clickedPrice, marketPrecision, compactSide, sideToggle = false, onLeverageChangeEnd, onTpslChange, orderBook, onFill }: Props) => {
  const t = useTranslations("Trading");
  const rules = marketPrecision ?? DEFAULT_MARKET_PRECISION;
  const [activeTab, setActiveTab] = useState("market");
  const [advancedTab, setAdvancedTab] = useState<AdvancedTab | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [timeInForceOpen, setTimeInForceOpen] = useState(false);
  const [tpslTriggerType, setTpslTriggerType] = useState<"last" | "mark" | "index">("last");
  const [tpslExecType, setTpslExecType] = useState<"limit" | "market">("limit");
  const [buyTpslTrigger, setBuyTpslTrigger] = useState<number | string>("");
  const [sellTpslTrigger, setSellTpslTrigger] = useState<number | string>("");
  const [buyTpslPrice, setBuyTpslPrice] = useState<number | string>("");
  const [sellTpslPrice, setSellTpslPrice] = useState<number | string>("");
  const [buyTpslAmount, setBuyTpslAmount] = useState<number | string>("");
  const [sellTpslAmount, setSellTpslAmount] = useState<number | string>("");
  const [buyTpslPct, setBuyTpslPct] = useState(0);
  const [sellTpslPct, setSellTpslPct] = useState(0);
  const [buyPrice, setBuyPrice] = useState<number | string>("");
  const [buyAmount, setBuyAmount] = useState<number | string>("");
  const [buyPct, setBuyPct] = useState(0);
  const [sellPrice, setSellPrice] = useState<number | string>("");
  const [sellAmount, setSellAmount] = useState<number | string>("");
  const [sellPct, setSellPct] = useState(0);
  const [buyPriceEdited, setBuyPriceEdited] = useState(false);
  const [sellPriceEdited, setSellPriceEdited] = useState(false);
  const pendingOrderBookClickRef = useRef(false);
  const [tpslEnabled, setTpslEnabled] = useState(false);
  const [buyTp, setBuyTp] = useState<number | string>("");
  const [buySl, setBuySl] = useState<number | string>("");
  const [sellTp, setSellTp] = useState<number | string>("");
  const [sellSl, setSellSl] = useState<number | string>("");
  
  const [buyOcoPrice, setBuyOcoPrice] = useState<number | string>("");
  const [buyOcoStop, setBuyOcoStop] = useState<number | string>("");
  const [buyOcoLimit, setBuyOcoLimit] = useState<number | string>("");
  const [buyOcoTpLimit, setBuyOcoTpLimit] = useState<number | string>("");
  const [sellOcoPrice, setSellOcoPrice] = useState<number | string>("");
  const [sellOcoStop, setSellOcoStop] = useState<number | string>("");
  const [sellOcoLimit, setSellOcoLimit] = useState<number | string>("");
  const [sellOcoTpLimit, setSellOcoTpLimit] = useState<number | string>("");
  const [buyStopPrice, setBuyStopPrice] = useState<number | string>("");
  const [sellStopPrice, setSellStopPrice] = useState<number | string>("");
  const [buyCallbackRate, setBuyCallbackRate] = useState<number | string>("");
  const [sellCallbackRate, setSellCallbackRate] = useState<number | string>("");
  const [buyActivationPrice, setBuyActivationPrice] = useState<number | string>("");
  const [sellActivationPrice, setSellActivationPrice] = useState<number | string>("");
  const [postOnly, setPostOnly] = useState(false);
  const [timeInForce, setTimeInForce] = useState<"GTC" | "IOC" | "FOK">("GTC");
  const [conditionalLoading, setConditionalLoading] = useState(false);

  const effectiveTab = advancedTab ?? activeTab;
  const isCompactSide = compactSide !== undefined;
  const isCompactSideLimit = isCompactSide && effectiveTab === "limit";

  // TP/SL can be attached to Limit and Stop orders only. Market (and OCO)
  // orders never offer it — use the dedicated TP/SL order type instead.
  const tpslAvailable = effectiveTab === "limit" || effectiveTab === "stop";
  const tpslVisible = tpslAvailable && tpslEnabled;

  const orderTypeOptions: AdvancedOption[] = [
    { value: "limit" as AdvancedTab, label: t("limit") },
    { value: "market" as AdvancedTab, label: t("market") },
    { value: "tpsl", label: t("tpSl") },
    { value: "conditional", label: t("conditional") },
    { value: "stop" as AdvancedTab, label: t("stopLimit") },
    { value: "oco" as AdvancedTab, label: t("oco") },
    ...(mode === "spot" ? [{ value: "trailing" as AdvancedTab, label: t("trailingStop") }] : []),
    ...(mode === "spot" ? [{ value: "batch" as AdvancedTab, label: t("batchOrder") }] : []),
  ];

  const selectedOrderType = effectiveTab;
  const selectedOrderTypeLabel =
    selectedOrderType === "stop"
      ? t("stopLimit")
      : selectedOrderType === "tpsl"
        ? t("tpSl")
        : selectedOrderType === "oco"
          ? t("oco")
          : selectedOrderType === "trailing"
            ? t("trailingStop")
            : selectedOrderType === "batch"
              ? t("batchOrder")
              : t(selectedOrderType as "limit" | "market" | "conditional");

  const queryClient = useQueryClient();
  const { isEnabled: isConfirmationEnabled } = useTradeConfirmations();

  // Which "Order confirmations" preference governs the order type on screen.
  const confirmationKey: TradeConfirmationKey =
    activeTab === "market"
      ? "marketOrder"
      : activeTab === "stop"
        ? "stopOrder"
        : "limitOrder";

  const effectiveTabRef = useRef(effectiveTab);
  effectiveTabRef.current = effectiveTab;

  // reset edited flags when tab switches to limit or pair changes
  useEffect(() => {
    if (pendingOrderBookClickRef.current) {
      pendingOrderBookClickRef.current = false;
      return;
    }
    setBuyPriceEdited(false);
    setSellPriceEdited(false);
  }, [activeTab, pair]);

  // auto-fill limit price from market feed; skip if user has manually typed
  useEffect(() => {
    if (activeTab !== "limit" || !marketPrice) return;
    const n = Number(marketPrice);
    if (!Number.isFinite(n) || n <= 0) return;
    const snapped = snapToStep(n, rules.tickSize, rules.pricePrecision, "round");
    const formatted = snapped === "0" ? "" : snapped;
    if (!buyPriceEdited) setBuyPrice(formatted);
    if (!sellPriceEdited) setSellPrice(formatted);
  }, [activeTab, marketPrice, pair, buyPriceEdited, sellPriceEdited, rules.tickSize, rules.pricePrecision]);

  // order book row click — always overrides both price fields and marks as user-set.
  // If the form is not showing a limit price field (e.g. Market tab), switch to Limit.
  useEffect(() => {
    if (!clickedPrice) return;
    const raw = typeof clickedPrice === "number" ? clickedPrice : clickedPrice.price;
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return;
    const snapped = snapToStep(n, rules.tickSize, rules.pricePrecision, "round");
    const price = snapped === "0" ? "" : snapped;
    const tab = effectiveTabRef.current;
    if (tab !== "limit" && tab !== "stop") {
      pendingOrderBookClickRef.current = true;
      setAdvancedTab(null);
      setActiveTab("limit");
    }
    setBuyPrice(price);
    setSellPrice(price);
    setBuyPriceEdited(true);
    setSellPriceEdited(true);
  }, [clickedPrice, rules.tickSize, rules.pricePrecision]);

  // report live TP/SL preview so the chart can draw the levels
  useEffect(() => {
    const valid = (value: number | string) => {
      const n = parseFloat(String(value));
      return Number.isFinite(n) && n > 0 ? n : undefined;
    };
    if (!tpslVisible) {
      onTpslChange?.({});
      return;
    }
    onTpslChange?.({
      buyTp: valid(buyTp),
      buySl: valid(buySl),
      sellTp: valid(sellTp),
      sellSl: valid(sellSl),
    });
  }, [tpslVisible, buyTp, buySl, sellTp, sellSl, onTpslChange]);

  const [base, quote] = splitPair(pair);

  const { coins: portfolioResponse, marginAccount, balances, refreshBalances, isRefreshing } = usePortfolioWs({
    coins: true,
    margin: mode !== "spot",
  });

  const { data: marginSettings } = useQuery({
    queryKey: tradingKeys.marginSettings,
    queryFn: () => tradingService.fetchMarginSettings(),
    select: (res: any) => res?.data ?? res,
    enabled: mode !== "spot",
    retry: false,
    throwOnError: false,
  });

  const autoBorrowEnabled = Boolean(
    marginSettings?.auto_borrow_enabled ??
      marginSettings?.autoBorrowEnabled ??
      marginSettings?.auto_borrow ??
      marginSettings?.autoBorrow
  );

  const { data: liveSpotOpenOrders = [] } = useQuery({
    queryKey: tradingKeys.openOrders(pair, "spot"),
    queryFn: () => tradingService.fetchOpenOrders({ pair, market_type: "spot" }),
    select: (res: unknown) => readList<Record<string, any>>(res),
    enabled: mode === "spot",
    staleTime: 5000,
    retry: false,
    throwOnError: false,
  });

  const quoteAsset = portfolioResponse?.find((a: any) => a.symbol === quote);
  const baseAsset = portfolioResponse?.find((a: any) => a.symbol === base);

  const parseNum = (val: any) => {
    if (!val) return 0;
    const num = parseFloat(String(val).replace(/,/g, ''));
    return isNaN(num) ? 0 : num;
  };

  // Format a quantity number without scientific notation (e.g. 1e-7 -> "0.0000001")
  // Snapped to configured lot size and quantity precision.
  const fmtQty = (val: number): string => {
    if (!Number.isFinite(val) || val <= 0) return "";
    const snapped = snapToStep(val, rules.lotSize, rules.quantityPrecision, "floor");
    return snapped === "0" ? "" : snapped;
  };

  const { spotLockedQuote, spotLockedBase } = useMemo(() => {
    if (mode !== "spot" || !Array.isArray(liveSpotOpenOrders)) {
      return { spotLockedQuote: 0, spotLockedBase: 0 };
    }
    const targetPair = pair.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    let lockedQ = 0;
    let lockedB = 0;
    for (const o of liveSpotOpenOrders) {
      const oPair = String(o?.pair ?? o?.symbol ?? "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
      if (oPair && oPair !== targetPair) continue;
      const status = String(o?.status ?? o?.orderStatus ?? "").toUpperCase();
      if (["FILLED", "CANCELLED", "CANCELED", "REJECTED", "EXPIRED"].includes(status)) continue;
      const side = String(o?.side ?? o?.orderSide ?? "").toUpperCase();
      const qty = parseNum(o?.leavesQty ?? o?.leaves_quantity ?? o?.remainingQuantity ?? o?.quantity);
      const px = parseNum(o?.price);
      if (side === "BUY" && qty > 0 && px > 0) {
        lockedQ += qty * px;
      } else if (side === "SELL" && qty > 0) {
        lockedB += qty;
      }
    }
    return { spotLockedQuote: lockedQ, spotLockedBase: lockedB };
  }, [mode, liveSpotOpenOrders, pair]);

  const marginQuoteFree = marginAccount?.assets?.find((a) => a.asset?.toUpperCase() === quote.toUpperCase())?.free;
  const marginBaseFree = marginAccount?.assets?.find((a) => a.asset?.toUpperCase() === base.toUpperCase())?.free;

  const rawQuote =
    mode === "spot"
      ? Math.max(0, (quoteAsset ? parseNum(quoteAsset.spotBalance) : 0) - spotLockedQuote)
      : marginQuoteFree !== undefined
        ? parseNum(marginQuoteFree)
        : quoteAsset
          ? parseNum(quoteAsset.marginBalance)
          : 0;
  const rawBase =
    mode === "spot"
      ? Math.max(0, (baseAsset ? parseNum(baseAsset.spotBalance) : 0) - spotLockedBase)
      : marginBaseFree !== undefined
        ? parseNum(marginBaseFree)
        : baseAsset
          ? parseNum(baseAsset.marginBalance)
          : 0;
  const availQuote = rawQuote ? rawQuote.toLocaleString("en-US", { minimumFractionDigits: 2 }) : "0.00";
  const availBase  = rawBase  ? rawBase.toLocaleString("en-US",  { minimumFractionDigits: 6 }) : "0.00000000";

  const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  const clampPct = (v: number) => Math.max(0, Math.min(100, Number.isFinite(v) ? v : 0));
  const isMarginMode = mode !== "spot";
  const leverageFactor = Math.max(1, Number(leverage) || 1);
  const marginAutoBorrow = isMarginMode && autoBorrowEnabled;

  const marginTotalAssetsUsd =
    parseNum(marginAccount?.total_assets_usd ?? marginAccount?.totalAssetsUsd) ||
    parseNum(balances?.margin?.inUsd ?? "0");
  const marginTotalLiabilitiesUsd = parseNum(
    marginAccount?.total_liability_usd ??
      marginAccount?.totalLiabilitiesUsd ??
      marginAccount?.totalLiabilityUsd
  );
  const marginEquityUsd =
    parseNum(marginAccount?.equity_usd ?? marginAccount?.equityUsd ?? marginAccount?.equity) ||
    marginTotalAssetsUsd;
  const marginMaxLeverage =
    parseNum(marginAccount?.max_leverage ?? marginAccount?.maxLeverage) || 3;
  const quotePrice =
    (quoteAsset ? parseNum(quoteAsset.currencyPrice) : 0) || 1;
  const basePrice =
    (baseAsset ? parseNum(baseAsset.currencyPrice) : 0) || parseNum(marketPrice) || 0;
  const marginCapacity = computeMarginOrderCapacity({
    freeQuote: rawQuote,
    freeBase: rawBase,
    quotePrice,
    basePrice,
    autoBorrow: marginAutoBorrow,
    totalAssetsUsd: marginTotalAssetsUsd,
    totalLiabilitiesUsd: marginTotalLiabilitiesUsd,
    equityUsd: marginEquityUsd,
    maxLeverage: marginMaxLeverage,
  });

  // In margin mode an order is sized against the required margin
  // (notional / leverage), not the full notional. Short sells also borrow
  // the base asset, so they are allowed as long as margin covers them.
  const buyMarginInsufficient = (total: number) => {
    if (!isMarginMode) {
      return rawQuote <= 0 || (rawQuote > 0 && round2(total) > round2(rawQuote));
    }
    if (marginAutoBorrow) {
      return marginCapacity.maxBuyQuote <= 0 || total > marginCapacity.maxBuyQuote + 1e-9;
    }
    return rawQuote <= 0 || round2(total / leverageFactor) > round2(rawQuote);
  };

  const sellMarginInsufficient = (amountNum: number, price: number) => {
    if (!isMarginMode) return amountNum > rawBase;
    if (marginAutoBorrow) {
      return marginCapacity.maxSellBase <= 0 || amountNum > marginCapacity.maxSellBase + 1e-12;
    }
    if (rawBase > 0 && amountNum <= rawBase) return false;
    const excess = rawBase > 0 ? amountNum - rawBase : amountNum;
    if (rawQuote <= 0) return true;
    if (!(price > 0)) return true;
    return round2((excess * price) / leverageFactor) > round2(rawQuote);
  };

  const buyMaxAmountFor = (price: number) => {
    if (!(price > 0)) return 0;
    const spendable = isMarginMode
      ? marginAutoBorrow
        ? marginCapacity.maxBuyQuote
        : rawQuote * leverageFactor
      : rawQuote;
    return spendable / price;
  };

  const sellMaxAmountFor = (price: number) => {
    if (!isMarginMode) return rawBase;
    if (marginAutoBorrow) return marginCapacity.maxSellBase;
    return rawBase + (price > 0 ? (rawQuote * leverageFactor) / price : 0);
  };

  // Price each order type actually uses for sizing/total. Market never falls
  // back to a stale limit price; OCO uses its entry price.
  const effectivePriceFor = (side: "buy" | "sell"): number => {
    if (effectiveTab === "oco") return parseNum(side === "buy" ? buyOcoPrice : sellOcoPrice);
    if (effectiveTab === "trailing") {
      const act = parseNum(side === "buy" ? buyActivationPrice : sellActivationPrice);
      return act > 0 ? act : parseNum(marketPrice);
    }
    if (effectiveTab === "market") return parseNum(marketPrice);
    return parseNum(side === "buy" ? buyPrice : sellPrice);
  };

  const totalFor = (side: "buy" | "sell"): number =>
    effectivePriceFor(side) * parseNum(side === "buy" ? buyAmount : sellAmount);

  // Percentage of available balance the current amount represents.
  const calcPct = (side: "buy" | "sell", price: number, amount: number) => {
    if (side === "buy") {
      const denom = marginAutoBorrow ? marginCapacity.maxBuyQuote : rawQuote;
      return denom > 0 ? clampPct(((amount * price) / denom) * 100) : 0;
    }
    const denom = marginAutoBorrow ? marginCapacity.maxSellBase : rawBase;
    return denom > 0 ? clampPct((amount / denom) * 100) : 0;
  };

  const handleBuyMax = () => {
    const price = effectivePriceFor("buy");
    if (!price) return;
    setBuyAmount(fmtQty(buyMaxAmountFor(price)));
    setBuyPct(100);
  };

  const handleSellMax = () => {
    const price = effectivePriceFor("sell") || parseNum(marketPrice);
    const maxQty = sellMaxAmountFor(price);
    if (!(maxQty > 0)) return;
    setSellAmount(fmtQty(maxQty));
    setSellPct(100);
  };

  const buyTotal = totalFor("buy");
  const sellTotal = totalFor("sell");

  const autoBorrowAmountFor = (side: "buy" | "sell"): number => {
    if (!marginAutoBorrow) return 0;
    if (side === "buy") {
      const amountNum = parseNum(buyAmount);
      const price = effectivePriceFor("buy");
      if (!(amountNum > 0) || !(price > 0) || buyMarginInsufficient(buyTotal)) return 0;
      return Math.max(0, buyTotal - rawQuote);
    }
    const amountNum = parseNum(sellAmount);
    const price = effectivePriceFor("sell");
    if (!(amountNum > 0) || !(price > 0) || sellMarginInsufficient(amountNum, price)) return 0;
    return Math.max(0, amountNum - rawBase);
  };

  const minQty = Number(rules.minOrderQty) || 0;
  const minNotional = Number(rules.minNotional) || 0;
  const tickSize = Number(rules.tickSize) || 0;
  const lotSize = Number(rules.lotSize) || 0;

  const inlineErrorFor = (side: "buy" | "sell"): string | null => {
    const amountStr = side === "buy" ? buyAmount : sellAmount;
    const amountNum = parseNum(amountStr);
    if (amountNum > 0) {
      if (minQty > 0 && amountNum < minQty) return t("orderBelowMinQty", { value: minQty, asset: base });
      if (lotSize > 0 && !isMultipleOfStep(amountStr, lotSize)) return t("orderLotSizeError", { value: lotSize });
      if (side === "buy") {
        const total = totalFor("buy");
        if (buyMarginInsufficient(total)) {
          return t("orderInsufficientBalance", { asset: quote });
        }
        if (minNotional > 0 && total > 0 && total < minNotional) {
          return t("orderBelowMinNotional", { value: minNotional, quote });
        }
      } else {
        const price = effectivePriceFor("sell");
        if (sellMarginInsufficient(amountNum, price)) {
          return t("orderInsufficientBalance", { asset: isMarginMode ? quote : base });
        }
        if (minNotional > 0 && price > 0 && amountNum * price < minNotional) {
          return t("orderBelowMinNotional", { value: minNotional, quote });
        }
      }
    }
    if (effectiveTab !== "market" && effectiveTab !== "oco") {
      const priceStr = side === "buy" ? buyPrice : sellPrice;
      if (parseNum(priceStr) > 0 && tickSize > 0 && !isMultipleOfStep(priceStr, tickSize)) {
        return t("orderTickSizeError", { value: tickSize });
      }
    }
    return null;
  };
  const buyInlineError = inlineErrorFor("buy");
  const sellInlineError = inlineErrorFor("sell");
  const rulesHint =
    minQty > 0 || minNotional > 0
      ? t("orderLimitsHint", {
          qty: minQty > 0 ? `${minQty} ${base}` : "—",
          notional: minNotional > 0 ? `${minNotional} ${quote}` : "—",
        })
      : null;

  const getOrderType = (side: "buy" | "sell") => {
    if (activeTab === "limit") return side === "buy" ? "buy_limit" as const : "sell_limit" as const;
    if (activeTab === "stop")  return side === "buy" ? "buy_stop"  as const : "sell_stop"  as const;
    if (activeTab === "oco")   return "oco" as const;
    return "market" as const;
  };

  const buildPayload = (side: "buy" | "sell") => {
    const price = side === "buy" ? (activeTab === "oco" ? +buyOcoPrice : +buyPrice) : (activeTab === "oco" ? +sellOcoPrice : +sellPrice);
    const stopPrice = side === "buy" ? (activeTab === "oco" ? +buyOcoStop : (activeTab === "stop" ? +buyStopPrice : +buyPrice)) : (activeTab === "oco" ? +sellOcoStop : (activeTab === "stop" ? +sellStopPrice : +sellPrice));
    const quantity = side === "buy" ? +buyAmount : +sellAmount;
    const type = getOrderType(side);
    return { side, base, quote, type, price, quantity, leverage, stopPrice };
  };

  // TP/SL are attached to the entry order (`takeProfit` / `stopLoss`),
  // per WEBSOCKET_MESSAGES.md §3.5 / §4.5, rather than placed as separate orders.
  const buildTpslPayload = (side: "buy" | "sell") => {
    if (!tpslVisible) return {};
    const takeProfit = parseNum(side === "buy" ? buyTp : sellTp);
    const stopLoss = parseNum(side === "buy" ? buySl : sellSl);
    return {
      ...(takeProfit > 0 ? { takeProfit } : {}),
      ...(stopLoss > 0 ? { stopLoss } : {}),
    };
  };

  const assertOrderResponseOk = (res: any, fallback: string) => {
    const body = res?.data && typeof res.data === "object" ? res.data : res;
    if (res?.success === false || res?.status === false || body?.success === false || body?.status === false) {
      const msg = body?.message ?? body?.error ?? body?.reason ?? res?.message ?? res?.error ?? fallback;
      throw new Error(String(msg));
    }
  };

  const extractAckFill = (res: any) => {
    const body = res?.data && typeof res.data === "object" ? res.data : res;
    const filledQty = Number(
      body?.filledQuantity ??
        body?.filled_quantity ??
        body?.cumExecQty ??
        body?.executedQty ??
        body?.fill_qty ??
        0
    );
    // An order acknowledgement may report FILLED without returning execution
    // quantity. Status alone is not enough evidence to draw a fill on the chart.
    const isFilled = Number.isFinite(filledQty) && filledQty > 0;
    return { isFilled, filledQty };
  };

  const hasReturnedOrderId = (res: any) => {
    const body = res?.data && typeof res.data === "object" ? res.data : res;
    return Boolean(
      body?.id ??
        body?.orderId ??
        body?.order_id ??
        body?.ocoId ??
        body?.oco_id ??
        body?.conditionalId ??
        res?.id ??
        res?.orderId ??
        res?.ocoId
    );
  };

  const validateOrder = (payload: ReturnType<typeof buildPayload>) => {
    if (!Number.isFinite(Number(payload.quantity)) || Number(payload.quantity) <= 0) {
      errorMessageHandler(new Error(t("quantityMustBeGreaterThanZero")));
      return false;
    }
    if (activeTab === "market" && orderBook) {
      const relevantSide = payload.side === "buy" ? orderBook.sellOrders : orderBook.buyOrders;
      if (relevantSide.length === 0) {
        errorMessageHandler(
          new Error(
            payload.side === "buy"
              ? "Insufficient market depth: no ask liquidity on the order book. Use a Limit order or wait for the book to populate."
              : "Insufficient market depth: no bid liquidity on the order book. Use a Limit order or wait for the book to populate."
          )
        );
        return false;
      }
    }
    if (
      activeTab !== "market" &&
      (!Number.isFinite(Number(payload.price)) || Number(payload.price) <= 0)
    ) {
      errorMessageHandler(new Error(t("priceMustBeGreaterThanZero")));
      return false;
    }
    if (activeTab === "stop") {
      if (!Number.isFinite(Number(payload.stopPrice)) || Number(payload.stopPrice) <= 0) {
        errorMessageHandler(new Error(t("stopTriggerPriceMustBeGreaterThanZero")));
        return false;
      }
    }

    const isBuy = payload.side === "buy";
    const rawPrice = isBuy
      ? activeTab === "oco"
        ? buyOcoPrice
        : buyPrice
      : activeTab === "oco"
        ? sellOcoPrice
        : sellPrice;
    const rawStop = isBuy
      ? activeTab === "oco"
        ? buyOcoStop
        : buyStopPrice
      : activeTab === "oco"
        ? sellOcoStop
        : sellStopPrice;
    const rawQty = isBuy ? buyAmount : sellAmount;
    const rawTp = tpslEnabled ? (isBuy ? buyTp : sellTp) : null;
    const rawSl = tpslEnabled ? (isBuy ? buySl : sellSl) : null;

    const qtyNum = Number(payload.quantity);
    if (minQty > 0 && qtyNum < minQty) {
      errorMessageHandler(new Error(t("orderBelowMinQty", { value: minQty, asset: base })));
      return false;
    }
    if (lotSize > 0 && !isMultipleOfStep(rawQty, lotSize)) {
      errorMessageHandler(new Error(t("orderLotSizeError", { value: lotSize })));
      return false;
    }
    if (isBuy) {
      const totalPayable = activeTab === "market" ? qtyNum * parseNum(marketPrice) : qtyNum * Number(payload.price);
      if (buyMarginInsufficient(totalPayable)) {
        errorMessageHandler(new Error(t("orderInsufficientBalance", { asset: quote })));
        return false;
      }
      if (minNotional > 0 && totalPayable > 0 && totalPayable < minNotional) {
        errorMessageHandler(new Error(t("orderBelowMinNotional", { value: minNotional, quote })));
        return false;
      }
    } else {
      const sellPriceForNotional = activeTab === "market" ? parseNum(marketPrice) : Number(payload.price);
      if (sellMarginInsufficient(qtyNum, sellPriceForNotional)) {
        errorMessageHandler(new Error(t("orderInsufficientBalance", { asset: isMarginMode ? quote : base })));
        return false;
      }
      if (minNotional > 0 && sellPriceForNotional > 0 && qtyNum * sellPriceForNotional < minNotional) {
        errorMessageHandler(new Error(t("orderBelowMinNotional", { value: minNotional, quote })));
        return false;
      }
    }

    const precisionErr = validateOrderPrecision({
      rules,
      price: activeTab !== "market" ? rawPrice : null,
      stopPrice: activeTab === "stop" || activeTab === "oco" ? rawStop : null,
      quantity: rawQty,
      takeProfit: rawTp,
      stopLoss: rawSl,
      skipPriceCheck: activeTab === "market",
      effectiveMarketPrice: parseNum(marketPrice) || null,
      priceLabel: activeTab === "stop" ? t("limitPrice") : t("price"),
    });
    if (precisionErr) {
      errorMessageHandler(new Error(precisionErr));
      return false;
    }

    if (activeTab === "oco") {
      const ocoTp = parseNum(isBuy ? buyOcoPrice : sellOcoPrice);
      const ocoSl = parseNum(isBuy ? buyOcoStop : sellOcoStop);
      if (!(ocoTp > 0) || !(ocoSl > 0)) {
        errorMessageHandler(new Error(t("ocoRequiresTpAndSl")));
        return false;
      }
      // Spot OCO only accepts takeProfit/stopLoss; margin OCO also takes a
      // limit price for each leg.
      if (mode !== "spot") {
        const ocoTpLimit = isBuy ? buyOcoTpLimit : sellOcoTpLimit;
        const ocoSlLimit = isBuy ? buyOcoLimit : sellOcoLimit;
        if (!(parseNum(ocoTpLimit) > 0) || !(parseNum(ocoSlLimit) > 0)) {
          errorMessageHandler(new Error(t("ocoRequiresTpAndSl")));
          return false;
        }
        const ocoLimitChecks = [
          { value: ocoTpLimit, label: t("limitPrice") },
          { value: ocoSlLimit, label: t("stopLimit") },
        ];
        for (const { value, label } of ocoLimitChecks) {
          const ocoErr = validateOrderPrecision({ rules, price: value, priceLabel: label });
          if (ocoErr) {
            errorMessageHandler(new Error(ocoErr));
            return false;
          }
        }
      }
    }

    return true;
  };

  const placeOrder = async (side: "buy" | "sell") => {
    const payload = buildPayload(side);
    if (!validateOrder(payload)) {
      throw new Error("Validation failed");
    }

    // Spot orders go over the trading WebSocket (place_spot_order frame),
    // or REST for Spot OCO (dedicated endpoint).
    if (mode === "spot") {
      if (activeTab === "oco") {
        const res = await tradingService.placeSpotOCOOrder({
          pair: `${base}/${quote}`.toUpperCase(),
          quantity: String(payload.quantity),
          takeProfit: String(side === "buy" ? buyOcoPrice : sellOcoPrice),
          stopLoss: String(side === "buy" ? buyOcoStop : sellOcoStop),
        });
        assertOrderResponseOk(res, "Spot OCO placement failed");
        if (!hasReturnedOrderId(res)) {
          const check = await tradingService.fetchSpotOCOs({ page: 1, limit: 10 }).catch(() => null);
          const list = readList<Record<string, any>>(check);
          const pairNorm = `${base}${quote}`.toUpperCase();
          const matched = list.some(
            (o) => String(o?.pair ?? o?.symbol ?? "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase() === pairNorm
          );
          if (!matched) {
            throw new Error("Spot OCO was not recorded by the server");
          }
        }
        return res;
      }
      if (activeTab === "trailing") {
        const callbackRate = parseNum(side === "buy" ? buyCallbackRate : sellCallbackRate);
        if (!(callbackRate > 0)) {
          throw new Error("Callback rate (%) must be greater than 0");
        }
        const activationPrice = parseNum(side === "buy" ? buyActivationPrice : sellActivationPrice);
        const res = await tradingService.placeSpotTrailingStop({
          symbol: `${base}/${quote}`.toUpperCase(),
          side: side.toUpperCase() as "BUY" | "SELL",
          quantity: Number(payload.quantity),
          callbackRate,
          ...(activationPrice > 0 ? { triggerPrice: activationPrice } : {}),
          timeInForce,
        });
        assertOrderResponseOk(res, "Spot trailing stop placement failed");
        return res;
      }
      return placeSpotOrderWs({
        symbol: `${base}/${quote}`.toUpperCase(),
        side,
        type: activeTab === "stop" ? "stop" : activeTab === "market" ? "market" : "limit",
        quantity: Number(payload.quantity),
        price: activeTab === "market" ? marketPrice ?? undefined : Number(payload.price),
        stopPrice: Number(payload.stopPrice),
        postOnly: activeTab === "limit" ? postOnly : undefined,
        timeInForce: activeTab === "limit" ? timeInForce : undefined,
        ...buildTpslPayload(side),
      });
    }

    if (activeTab === "market") {
      return placeMarginOrderWs({
        ...payload,
        type: "market",
        price: marketPrice ?? undefined,
        ...buildTpslPayload(side),
      });
    }
    if (activeTab === "stop") {
      const res = await tradingService.placeMarginStopOrder({
        side,
        base,
        quote,
        type: payload.type as "buy_stop" | "sell_stop",
        stopPrice: Number(payload.stopPrice),
        quantity: Number(payload.quantity),
        orderType: "stop_limit",
        limitPrice: Number(payload.price),
        leverage: payload.leverage,
      });
      // A returned order_id means the server created the conditional
      // even if the envelope success flag is inconsistent — do not
      // report a created order as rejected (verified live 13 Dec).
      if (!hasReturnedOrderId(res)) {
        assertOrderResponseOk(res, "Margin stop-limit order was rejected");
      }
      return res;
    }
    if (activeTab === "oco") {
      const res = await placeMarginOcoOrderWs({
        symbol: `${base}/${quote}`.toUpperCase(),
        order_side: side.toUpperCase(),
        tp_trigger_price: String(side === "buy" ? buyOcoPrice : sellOcoPrice),
        tp_limit_price: String(side === "buy" ? buyOcoTpLimit : sellOcoTpLimit),
        sl_trigger_price: String(side === "buy" ? buyOcoStop : sellOcoStop),
        sl_limit_price: String(side === "buy" ? buyOcoLimit : sellOcoLimit),
        quantity: String(payload.quantity),
      });
      assertOrderResponseOk(res, "Margin OCO placement failed");
      return res;
    }
    return placeMarginOrderWs({
      ...payload,
      type: payload.type as "buy_limit" | "sell_limit",
      postOnly,
      timeInForce,
      ...buildTpslPayload(side),
    });
  };

  const refreshTradingBalances = () => {
    queryClient.invalidateQueries({ queryKey: ["open-orders"] });
    queryClient.invalidateQueries({ queryKey: ["order-history"] });
    queryClient.invalidateQueries({ queryKey: ["spot-ocos"] });
    queryClient.invalidateQueries({ queryKey: tradingKeys.marginConditional });
    queryClient.invalidateQueries({ queryKey: ["margin-positions"] });
    refreshActivePortfolioTopics();
  };

  const { mutate: placeBuy, isPending: buyLoading } = useMutation({
    mutationFn: () => placeOrder("buy"),
    onSuccess: (res: any) => {
      assertOrderResponseOk(res, "Buy order was rejected");
      const { isFilled, filledQty } = extractAckFill(res);
      if (onFill && isFilled) {
        const p = buildPayload("buy");
        const resPrice = Number(
          res?.data?.price ??
          res?.data?.avgPrice ??
          res?.data?.fillPrice ??
          res?.data?.executionPrice ??
          res?.price ??
          res?.avgPrice
        );
        const effectivePrice =
          Number.isFinite(resPrice) && resPrice > 0
            ? resPrice
            : activeTab === "market"
            ? (marketPrice ?? +p.price)
            : +p.price;
        onFill({
          side: "buy",
          price: effectivePrice,
          quantity: filledQty,
          takeProfit: tpslVisible ? parseNum(buyTp) || undefined : undefined,
          stopLoss: tpslVisible ? parseNum(buySl) || undefined : undefined,
        });
      }
      successNotification(t("buyOrderPlaced"));
      applyOrderPlaced(queryClient, res, {
        market: mode === "spot" ? "spot" : "margin",
        pair: `${base}/${quote}`.toUpperCase(),
        type: activeTab,
        side: "buy",
        quantity: +buildPayload("buy").quantity,
      });
      refreshTradingBalances();
      setBuyPrice(""); setBuyAmount(""); setBuyTp(""); setBuySl(""); setBuyPct(0);
      setBuyOcoPrice(""); setBuyOcoStop(""); setBuyOcoLimit(""); setBuyOcoTpLimit(""); setBuyStopPrice("");
    },
    onError: (e) => errorMessageHandler(e),
  });

  const { mutate: placeSell, isPending: sellLoading } = useMutation({
    mutationFn: () => placeOrder("sell"),
    onSuccess: (res: any) => {
      assertOrderResponseOk(res, "Sell order was rejected");
      const { isFilled, filledQty } = extractAckFill(res);
      if (onFill && isFilled) {
        const p = buildPayload("sell");
        const resPrice = Number(
          res?.data?.price ??
          res?.data?.avgPrice ??
          res?.data?.fillPrice ??
          res?.data?.executionPrice ??
          res?.price ??
          res?.avgPrice
        );
        const effectivePrice =
          Number.isFinite(resPrice) && resPrice > 0
            ? resPrice
            : activeTab === "market"
            ? (marketPrice ?? +p.price)
            : +p.price;
        onFill({
          side: "sell",
          price: effectivePrice,
          quantity: filledQty,
          takeProfit: tpslVisible ? parseNum(sellTp) || undefined : undefined,
          stopLoss: tpslVisible ? parseNum(sellSl) || undefined : undefined,
        });
      }
      successNotification(t("sellOrderPlaced"));
      applyOrderPlaced(queryClient, res, {
        market: mode === "spot" ? "spot" : "margin",
        pair: `${base}/${quote}`.toUpperCase(),
        type: activeTab,
        side: "sell",
        quantity: +buildPayload("sell").quantity,
      });
      refreshTradingBalances();
      setSellPrice(""); setSellAmount(""); setSellTp(""); setSellSl(""); setSellPct(0);
      setSellOcoPrice(""); setSellOcoStop(""); setSellOcoLimit(""); setSellOcoTpLimit(""); setSellStopPrice("");
    },
    onError: (e) => errorMessageHandler(e),
  });

  const confirmationRows = (side: "buy" | "sell"): TradeConfirmationRow[] => {
    const payload = buildPayload(side);
    const isBuy = side === "buy";
    const quantity = parseNum(payload.quantity);
    const referencePrice =
      activeTab === "oco"
        ? parseNum(isBuy ? buyOcoPrice : sellOcoPrice)
        : activeTab === "market"
          ? parseNum(marketPrice)
          : parseNum(payload.price);
    const total = referencePrice * quantity;
    const fmtPrice = (value: number) =>
      Number.isFinite(value) && value > 0
        ? `${value.toLocaleString("en-US", { maximumFractionDigits: rules.pricePrecision })} ${quote}`
        : "—";

    const rows: TradeConfirmationRow[] = [
      { label: t("pair"), value: `${base}/${quote}` },
      { label: t("side"), value: isBuy ? t("buy") : t("sell"), tone: side },
      { label: t("orderType"), value: selectedOrderTypeLabel },
    ];

    if (activeTab === "oco") {
      if (mode === "spot") {
        rows.push(
          { label: t("takeProfit"), value: fmtPrice(parseNum(isBuy ? buyOcoPrice : sellOcoPrice)) },
          { label: t("stopLoss"), value: fmtPrice(parseNum(isBuy ? buyOcoStop : sellOcoStop)) }
        );
      } else {
        rows.push(
          { label: t("takeProfitPrice"), value: fmtPrice(parseNum(isBuy ? buyOcoPrice : sellOcoPrice)) },
          { label: t("limitPrice"), value: fmtPrice(parseNum(isBuy ? buyOcoTpLimit : sellOcoTpLimit)) },
          { label: t("stopTrigger"), value: fmtPrice(parseNum(isBuy ? buyOcoStop : sellOcoStop)) },
          { label: t("stopLimit"), value: fmtPrice(parseNum(isBuy ? buyOcoLimit : sellOcoLimit)) }
        );
      }
    } else if (activeTab === "stop") {
      rows.push(
        { label: t("triggerPrice"), value: fmtPrice(parseNum(payload.stopPrice)) },
        { label: t("limitPrice"), value: fmtPrice(parseNum(payload.price)) }
      );
    } else if (activeTab === "market") {
      rows.push({ label: t("price"), value: fmtPrice(parseNum(marketPrice)) });
    } else {
      rows.push({ label: t("limitPrice"), value: fmtPrice(parseNum(payload.price)) });
    }

    rows.push(
      { label: t("quantity"), value: `${formatAmount(quantity, rules.quantityPrecision)} ${base}` },
      { label: t("orderValue"), value: fmtPrice(total) }
    );

    if (mode !== "spot") {
      rows.push({ label: t("leverage"), value: `${leverage}x` });
      rows.push({ label: t("marginMode"), value: mode === "cross" ? t("cross") : t("isolated") });
    }

    if (tpslEnabled) {
      const takeProfit = parseNum(isBuy ? buyTp : sellTp);
      const stopLoss = parseNum(isBuy ? buySl : sellSl);
      if (takeProfit > 0) rows.push({ label: t("takeProfit"), value: fmtPrice(takeProfit) });
      if (stopLoss > 0) rows.push({ label: t("stopLoss"), value: fmtPrice(stopLoss) });
    }

    if (activeTab === "limit") {
      rows.push({ label: t("timeInForce"), value: timeInForce });
      if (postOnly) rows.push({ label: t("postOnly"), value: t("yes") });
    }

    return rows;
  };

  const formatQuote = (value: number) =>
    Number.isFinite(value) && value > 0
      ? `${value.toLocaleString("en-US", { maximumFractionDigits: rules.pricePrecision })} ${quote}`
      : "—";

  // Server-side pre-check (spot + margin): returns an authoritative fee/notional
  // preview and can reject the order before we bother the user with a confirm.
  // Failures here are non-blocking so the normal placement flow still works.
  const preCheckRows = async (side: "buy" | "sell", payload: ReturnType<typeof buildPayload>) => {
    if (activeTab === "oco") return [];
    try {
      const symbol = `${base}/${quote}`.toUpperCase();
      const sideValue = side === "buy" ? "BUY" : "SELL";
      const price =
        activeTab === "market"
          ? Number(marketPrice ?? payload.price ?? 0)
          : Number(payload.price ?? 0);
      const quantity = Number(payload.quantity);
      const result =
        mode === "spot"
          ? await tradingService.preCheckSpotOrder({
              symbol,
              side: sideValue,
              type:
                activeTab === "market"
                  ? "market"
                  : activeTab === "stop"
                    ? "stop"
                    : "limit",
              price,
              quantity,
            })
          : await tradingService.preCheckMarginOrder({
              symbol,
              side: sideValue,
              type: activeTab === "market" ? "market" : "limit",
              price,
              quantity,
              leverage,
            });
      const data = result?.data ?? result;
      if (data?.success === false || data?.valid === false) {
        const message =
          data?.message ?? data?.error ?? data?.reason ?? t("precheckFailed");
        errorMessageHandler(new Error(String(message)));
        return null;
      }
      const rows: TradeConfirmationRow[] = [];
      const fee = Number(data?.estimatedFee ?? data?.fee);
      const total = Number(
        data?.estimatedTotal ?? data?.total ?? data?.orderValue
      );
      if (Number.isFinite(fee) && fee > 0) {
        rows.push({ label: t("estimatedFee"), value: formatQuote(fee) });
      }
      if (Number.isFinite(total) && total > 0) {
        rows.push({ label: t("estimatedTotal"), value: formatQuote(total) });
      }
      if (mode !== "spot") {
        const margin = Number(
          data?.requiredMargin ??
            data?.marginRequired ??
            data?.initialMargin ??
            data?.margin
        );
        if (Number.isFinite(margin) && margin > 0) {
          rows.push({ label: t("requiredMargin"), value: formatQuote(margin) });
        }
      }
      return rows;
    } catch {
      return [];
    }
  };

  const requestOrder = async (side: "buy" | "sell") => {
    const payload = buildPayload(side);
    if (!validateOrder(payload)) return;

    const extraRows = await preCheckRows(side, payload);
    if (extraRows === null) return;

    const submit = () => (side === "buy" ? placeBuy() : placeSell());

    if (!isConfirmationEnabled(confirmationKey)) {
      submit();
      return;
    }

    openTradeOrderConfirmation({
      title: t("confirmOrderOfType", { type: selectedOrderTypeLabel }),
      description: t("reviewOrderDetailsBeforeSubmitting"),
      rows: [...confirmationRows(side), ...extraRows],
      warning:
        mode !== "spot"
          ? t("marginOrdersUseBorrowedFunds")
          : undefined,
      confirmLabel: side === "buy" ? t("buyAsset", { base }) : t("sellAsset", { base }),
      side,
      onConfirm: submit,
    });
  };

  const openBorrowModal = () => {
    modals.open({
      ...DEFAULT_MODAL_SETTINGS,
      size: "lg",
      title: <span className="text-white font-bold text-base">{t("borrowRepayMargin")}</span>,
      styles: {
        content: {
          backgroundColor: "#13151c",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: "16px",
        },
        header: {
          backgroundColor: "transparent",
          padding: "16px 20px",
        },
        body: {
          padding: "0 20px 20px",
        },
      },
      children: <MarginBorrowRepayModal pair={pair} tradeMode={mode === "cross" ? "cross" : "isolated"} onClose={() => modals.closeAll()} />,
    });
  };

  const openTransferModal = () => {
    modals.open({
      ...DEFAULT_MODAL_SETTINGS,
      size: "lg",
      title: <span className="text-white font-bold text-base">{t("transferAssets")}</span>,
      styles: {
        content: {
          backgroundColor: "#13151c",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: "16px",
        },
        header: {
          backgroundColor: "transparent",
          padding: "16px 20px",
        },
        body: {
          padding: "0 20px 20px",
        },
      },
      children: <MarginTransferModal pair={pair} initialMode={mode} onClose={() => modals.closeAll()} />,
    });
  };

  const [activeSide, setActiveSide] = useState<"buy" | "sell">("buy");

  // One side of the form, stacked Bybit-style. Uses the same state, payloads
  // and mutations as the split layout — only the presentation differs.
  const renderStackedSide = (side: "buy" | "sell") => {
    const isBuy = side === "buy";
    const tone = isBuy ? "buy" : "sell";
    const price = isBuy ? buyPrice : sellPrice;
    const amount = isBuy ? buyAmount : sellAmount;
    const pct = isBuy ? buyPct : sellPct;
    const total = isBuy ? buyTotal : sellTotal;
    const loading = isBuy ? buyLoading : sellLoading;
    const rawAvail = isBuy ? rawQuote : rawBase;
    const refPrice = effectivePriceFor(side);
    const maxBuyAmount = buyMaxAmountFor(refPrice);
    const maxSellAmount = sellMaxAmountFor(refPrice);
    const maxAmount = isBuy ? maxBuyAmount : maxSellAmount;
    const borrowRequiredAmount = autoBorrowAmountFor(isBuy ? "buy" : "sell");
    const sliderStyle = STACKED_SLIDER[tone];

    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-white/50">{t("availableBalance")}</span>
          <span className="flex items-center gap-1.5 text-xs font-semibold text-white/90">
            {isBuy ? availQuote : availBase} {isBuy ? quote : base}
            <button
              type="button"
              onClick={refreshBalances}
              aria-label={t("refreshAvailableBalance")}
              title={t("refreshBalance")}
              className="text-white/40 transition-colors hover:text-white"
            >
              <MdRefresh size={14} className={isRefreshing ? "animate-spin" : ""} />
            </button>
          </span>
        </div>

        {effectiveTab === "oco" ? (
          mode === "spot" ? (
            <>
              <FieldRow floating maxDecimals={rules.pricePrecision} label={t("takeProfit")} value={isBuy ? buyOcoPrice : sellOcoPrice} onChange={(v) => {
                if (isBuy) { setBuyOcoPrice(v); setBuyPct(calcPct("buy", parseNum(v), parseNum(buyAmount))); }
                else { setSellOcoPrice(v); setSellPct(calcPct("sell", parseNum(v), parseNum(sellAmount))); }
              }} unit={quote} color={tone} />
              <FieldRow floating maxDecimals={rules.pricePrecision} label={t("stopLoss")} value={isBuy ? buyOcoStop : sellOcoStop} onChange={isBuy ? setBuyOcoStop : setSellOcoStop} unit={quote} color={tone} />
            </>
          ) : (
            <>
              <FieldRow floating maxDecimals={rules.pricePrecision} label={t("takeProfitPrice")} value={isBuy ? buyOcoPrice : sellOcoPrice} onChange={(v) => {
                if (isBuy) { setBuyOcoPrice(v); setBuyPct(calcPct("buy", parseNum(v), parseNum(buyAmount))); }
                else { setSellOcoPrice(v); setSellPct(calcPct("sell", parseNum(v), parseNum(sellAmount))); }
              }} unit={quote} color={tone} />
              <FieldRow floating maxDecimals={rules.pricePrecision} label={t("limitPrice")} value={isBuy ? buyOcoTpLimit : sellOcoTpLimit} onChange={isBuy ? setBuyOcoTpLimit : setSellOcoTpLimit} unit={quote} color={tone} />
              <FieldRow floating maxDecimals={rules.pricePrecision} label={t("stopTrigger")} value={isBuy ? buyOcoStop : sellOcoStop} onChange={isBuy ? setBuyOcoStop : setSellOcoStop} unit={quote} color={tone} />
              <FieldRow floating maxDecimals={rules.pricePrecision} label={t("stopLimit")} value={isBuy ? buyOcoLimit : sellOcoLimit} onChange={isBuy ? setBuyOcoLimit : setSellOcoLimit} unit={quote} color={tone} />
            </>
          )
        ) : effectiveTab === "stop" ? (
          <>
            <FieldRow floating maxDecimals={rules.pricePrecision} label={t("stopPrice")} value={isBuy ? buyStopPrice : sellStopPrice} onChange={isBuy ? setBuyStopPrice : setSellStopPrice} unit={quote} color={tone} />
            <FieldRow
              floating
              maxDecimals={rules.pricePrecision}
              label={t("limitPrice")}
              value={price}
              onChange={(v) => {
                if (isBuy) { setBuyPriceEdited(true); setBuyPrice(v); setBuyPct(calcPct("buy", parseNum(v), parseNum(buyAmount))); }
                else { setSellPriceEdited(true); setSellPrice(v); setSellPct(calcPct("sell", parseNum(v), parseNum(sellAmount))); }
              }}
              unit={quote}
              color={tone}
            />
          </>
        ) : effectiveTab !== "market" ? (
          <FieldRow
            floating
            maxDecimals={rules.pricePrecision}
            label={t("price")}
            value={price}
            onChange={(v) => {
              if (isBuy) { setBuyPriceEdited(true); setBuyPrice(v); setBuyPct(calcPct("buy", parseNum(v), parseNum(buyAmount))); }
              else { setSellPriceEdited(true); setSellPrice(v); setSellPct(calcPct("sell", parseNum(v), parseNum(sellAmount))); }
            }}
            unit={quote}
            color={tone}
          />
        ) : null}

        <FieldRow floating maxDecimals={rules.quantityPrecision} label={t("quantity")} value={amount} onChange={(v) => {
          if (isBuy) {
            setBuyAmount(v);
            setBuyPct(calcPct("buy", effectivePriceFor("buy"), parseNum(v)));
          } else {
            setSellAmount(v);
            setSellPct(calcPct("sell", 0, parseNum(v)));
          }
        }} unit={base} color={tone} />

        <div className="px-1.5 pb-1 pt-1 min-[1150px]:pb-5">
          <Slider
            min={0}
            max={100}
            step={0.1}
            label={formatPct}
            labelAlwaysOn
            value={pct}
            onChange={(v) => {
              if (isBuy) {
                setBuyPct(v);
                const p = effectivePriceFor("buy");
                if (p) setBuyAmount(fmtQty((maxBuyAmount * v) / 100));
              } else {
                setSellPct(v);
                setSellAmount(fmtQty(((maxSellAmount || 0) * v) / 100));
              }
            }}
            classNames={{
              track: "!h-1 before:!h-1 before:!bg-white/10",
              bar: sliderStyle.bar,
              thumb: sliderStyle.thumb,
            }}
          />
        </div>

        <FieldRow floating label={t("orderValue")} value={total || ""} unit={quote} readOnly />

        <div className="flex items-center justify-between text-xs">
          <span className="text-white/50">{isBuy ? t("maxBuyingAmount") : t("maxSellingAmount")}</span>
          <span className="font-semibold text-white/90">{formatAmount(maxAmount, rules.quantityPrecision)} {base}</span>
        </div>
        {borrowRequiredAmount > 0 && (
          <span className="px-1 text-2xs leading-4 text-[#f3ba2f]">
            {t("autoBorrowOrderHint", {
              amount: formatAmount(borrowRequiredAmount, 6),
              asset: isBuy ? quote : base,
            })}
          </span>
        )}

        {tpslAvailable && !isCompactSide && (
          <label className="flex cursor-pointer items-center gap-2 self-start text-xs font-semibold text-white/70">
            <input
              type="checkbox"
              checked={tpslEnabled}
              onChange={() => setTpslEnabled((v) => !v)}
              className="h-3.5 w-3.5 cursor-pointer accent-primary"
            />
            TP/SL
          </label>
        )}
        {tpslVisible && !isCompactSide && (
          <>
            <FieldRow floating maxDecimals={rules.pricePrecision} label={t("takeProfit")} value={isBuy ? buyTp : sellTp} onChange={isBuy ? setBuyTp : setSellTp} unit={quote} color={tone} />
            <FieldRow floating maxDecimals={rules.pricePrecision} label={t("stopLoss")} value={isBuy ? buySl : sellSl} onChange={isBuy ? setBuySl : setSellSl} unit={quote} color={tone} />
          </>
        )}

        {effectiveTab === "limit" && (
          <div className="flex items-center justify-between text-[10px] text-white/60 px-0.5">
            <label className="flex items-center gap-1.5 cursor-pointer hover:text-white transition-colors">
              <input
                type="checkbox"
                checked={postOnly}
                onChange={(e) => setPostOnly(e.target.checked)}
                className="w-3.5 h-3.5 rounded bg-white/5 border border-white/20 accent-primary cursor-pointer"
              />
              {t("postOnlyLabel")}
            </label>
            <div className="flex items-center gap-1">
              <span className="text-2xs text-white/40">TIF:</span>
              {(["GTC", "IOC", "FOK"] as const).map((tif) => (
                <button
                  key={tif}
                  type="button"
                  onClick={() => setTimeInForce(tif)}
                  className={clsx(
                    "px-1.5 py-0.5 rounded text-2xs font-semibold transition-colors",
                    timeInForce === tif ? "bg-primary/20 text-primary border border-primary/40" : "text-white/40 hover:text-white/70"
                  )}
                >
                  {tif}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={() => requestOrder(side)}
          disabled={
            loading ||
            parseNum(amount) <= 0 ||
            (!isMarginMode && rawAvail === 0) ||
            (isMarginMode && !marginAutoBorrow && rawQuote <= 0) ||
            (effectiveTab !== "market" && !(effectivePriceFor(side) > 0)) ||
            (isBuy
              ? buyMarginInsufficient(total)
              : sellMarginInsufficient(parseNum(amount), effectivePriceFor(side) || parseNum(marketPrice)))
          }
          className={clsx(
            "flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold text-white transition-all active:scale-95 disabled:opacity-50 min-[1150px]:py-3 min-[1150px]:text-sm",
            isBuy ? "bg-buy hover:bg-buy/90" : "bg-sell hover:bg-sell/90"
          )}
        >
          {loading && <Loader size={13} color="white" />}
          {isBuy ? t("buy") : t("sell")} {base}
        </button>
      </div>
    );
  };

  // Conditional order: a buy/sell that only activates once price crosses the
  // trigger, then executes as a market or limit order. Stop orders use the
  // REST endpoints because their trigger field names differ by market.
  const placeConditional = async (side: "buy" | "sell") => {
    const isBuy = side === "buy";
    const trigger = parseNum(isBuy ? buyTpslTrigger : sellTpslTrigger);
    const amount = parseNum(isBuy ? buyTpslAmount : sellTpslAmount);
    const limitPrice = parseNum(isBuy ? buyTpslPrice : sellTpslPrice);
    if (!(amount > 0)) {
      errorMessageHandler(new Error(t("quantityMustBeGreaterThanZero")));
      return;
    }
    if (!(trigger > 0)) {
      errorMessageHandler(new Error(t("stopTriggerPriceMustBeGreaterThanZero")));
      return;
    }
    const execPrice = tpslExecType === "limit" ? limitPrice : trigger;
    if (tpslExecType === "limit" && !(execPrice > 0)) {
      errorMessageHandler(new Error(t("priceMustBeGreaterThanZero")));
      return;
    }
    const precisionErr = validateOrderPrecision({ rules, stopPrice: trigger, price: execPrice, quantity: amount });
    if (precisionErr) {
      errorMessageHandler(new Error(precisionErr));
      return;
    }

    const symbol = `${base}/${quote}`.toUpperCase();
    setConditionalLoading(true);
    try {
      const res =
        mode === "spot"
          ? await tradingService.placeStopOrder({
              side,
              base,
              quote,
              type: isBuy ? "buy_stop" : "sell_stop",
              stopPrice: trigger,
              quantity: amount,
              stopOrderType: tpslExecType,
              ...(tpslExecType === "limit" ? { price: limitPrice } : {}),
            })
          : await tradingService.placeMarginStopOrder({
              side,
              type: isBuy ? "buy_stop" : "sell_stop",
              base,
              quote,
              stopPrice: trigger,
              quantity: amount,
              orderType: tpslExecType === "limit" ? "stop_limit" : "stop_market",
              ...(tpslExecType === "limit" ? { limitPrice } : {}),
            });
      assertOrderResponseOk(res, "Conditional order was rejected");
      if (mode !== "spot" && !hasReturnedOrderId(res)) {
        const [condRes, openRes] = await Promise.all([
          tradingService.fetchMarginConditionalOrders().catch(() => null),
          tradingService.fetchMarginOpenOrders({ pair: symbol }).catch(() => null),
        ]);
        const condRows = readList<Record<string, any>>(condRes);
        const openRows = readList<Record<string, any>>(openRes);
        const targetNorm = symbol.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
        const matches = [...condRows, ...openRows].some((row) => {
          const rowSym = String(row?.symbol ?? row?.pair ?? "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
          const rowTrigger = Number(row?.trigger_price ?? row?.triggerPrice ?? row?.stopPrice ?? 0);
          return rowSym === targetNorm && Math.abs(rowTrigger - trigger) <= Math.max(1e-6, trigger * 1e-4);
        });
        if (!matches) {
          throw new Error("Conditional order was not recorded by the server");
        }
      }
      successNotification(t("success"));
      applyOrderPlaced(queryClient, res, {
        market: mode === "spot" ? "spot" : "margin",
        pair: symbol,
        type: "conditional",
        side,
        quantity: amount,
      });
      refreshTradingBalances();
      if (isBuy) {
        setBuyTpslTrigger(""); setBuyTpslPrice(""); setBuyTpslAmount(""); setBuyTpslPct(0);
      } else {
        setSellTpslTrigger(""); setSellTpslPrice(""); setSellTpslAmount(""); setSellTpslPct(0);
      }
    } catch (error) {
      errorMessageHandler(error);
    } finally {
      setConditionalLoading(false);
    }
  };

  const renderTpslForm = () => {
    const isBuy = activeSide === "buy";
    const tone = isBuy ? "buy" : "sell";
    const trigger = isBuy ? buyTpslTrigger : sellTpslTrigger;
    const setTrigger = isBuy ? setBuyTpslTrigger : setSellTpslTrigger;
    const price = isBuy ? buyTpslPrice : sellTpslPrice;
    const setPrice = isBuy ? setBuyTpslPrice : setSellTpslPrice;
    const amount = isBuy ? buyTpslAmount : sellTpslAmount;
    const setAmount = isBuy ? setBuyTpslAmount : setSellTpslAmount;
    const pct = isBuy ? buyTpslPct : sellTpslPct;
    const setPct = isBuy ? setBuyTpslPct : setSellTpslPct;
    const refPrice = parseNum(
      (tpslExecType === "limit" ? price : marketPrice) || marketPrice || 0
    );
    const total = refPrice * parseNum(amount);
    const sliderStyle = STACKED_SLIDER[tone];

    return (
      <div className="flex flex-col gap-3">
        {!sideToggle && (
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-white/[0.05] p-1">
            {(["buy", "sell"] as const).map((side) => (
              <button
                key={side}
                type="button"
                onClick={() => setActiveSide(side)}
                aria-pressed={activeSide === side}
                className={clsx(
                  "h-9 rounded-md text-sm font-bold capitalize transition-colors",
                  activeSide === side
                    ? side === "buy" ? "bg-buy text-white" : "bg-sell text-white"
                    : "text-white/50 hover:text-white/80"
                )}
              >
                {side === "buy" ? t("buy") : t("sell")}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between">
          <span className="text-xs text-white/50">{t("triggerType")}</span>
          <div className="hidden items-center gap-1 rounded-lg bg-white/[0.04] p-0.5 min-[1150px]:flex">
            {(["last", "mark", "index"] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTpslTriggerType(type)}
                className={clsx(
                  "rounded-md px-2 py-1 text-2xs font-bold transition-colors",
                  tpslTriggerType === type
                    ? "bg-white/[0.08] text-white"
                    : "text-white/40 hover:text-white/70"
                )}
              >
                {type === "last" ? t("lastPrice") : type === "mark" ? t("markPrice") : t("indexPrice")}
              </button>
            ))}
          </div>
          <div className="relative min-[1150px]:hidden">
            <select
              aria-label={t("triggerType")}
              value={tpslTriggerType}
              onChange={(event) => setTpslTriggerType(event.currentTarget.value as "last" | "mark" | "index")}
              className="h-8 appearance-none rounded-md border border-white/[0.08] bg-white/[0.05] pl-2 pr-7 text-[10px] font-semibold text-white/85 outline-none"
            >
              <option value="last" className="bg-[#181a20]">{t("lastPrice")}</option>
              <option value="mark" className="bg-[#181a20]">{t("markPrice")}</option>
              <option value="index" className="bg-[#181a20]">{t("indexPrice")}</option>
            </select>
            <MdExpandMore aria-hidden="true" className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-white/50" size={16} />
          </div>
        </div>

        <FieldRow
          floating
          maxDecimals={rules.pricePrecision}
          label={t("triggerPrice")}
          value={trigger}
          onChange={setTrigger}
          unit={quote}
          color={tone}
        />

        <div className="flex items-center justify-between">
          <span className="text-xs text-white/50">{t("orderType")}</span>
          <div className="flex items-center gap-1 rounded-lg bg-white/[0.04] p-0.5">
            {(["limit", "market"] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setTpslExecType(type)}
                className={clsx(
                  "rounded-md px-2 py-1 text-2xs font-bold transition-colors",
                  tpslExecType === type
                    ? "bg-white/[0.08] text-white"
                    : "text-white/40 hover:text-white/70"
                )}
              >
                {type === "limit" ? t("limit") : t("market")}
              </button>
            ))}
          </div>
        </div>

        {tpslExecType === "limit" && (
          <FieldRow
            floating
            maxDecimals={rules.pricePrecision}
            label={t("orderPrice")}
            value={price}
            onChange={(v) => {
              setPrice(v);
              const p = parseNum(v) || parseNum(marketPrice);
              setPct(calcPct(isBuy ? "buy" : "sell", p, parseNum(amount)));
            }}
            unit={quote}
            color={tone}
          />
        )}

        <FieldRow
          floating
          maxDecimals={rules.quantityPrecision}
          label={t("quantity")}
          value={amount}
          onChange={(v) => {
            setAmount(v);
            setPct(calcPct(isBuy ? "buy" : "sell", refPrice, parseNum(v)));
          }}
          unit={base}
          color={tone}
        />

        <div className="px-1.5 pb-1 pt-1 min-[1150px]:pb-5">
          <Slider
            min={0}
            max={100}
            step={0.1}
            label={formatPct}
            labelAlwaysOn
            value={pct}
            onChange={(v) => {
              setPct(v);
              const price = refPrice || effectivePriceFor(isBuy ? "buy" : "sell");
              const cap = isBuy ? buyMaxAmountFor(price) : sellMaxAmountFor(price);
              setAmount(fmtQty((cap * v) / 100));
            }}
            classNames={{
              track: "!h-1 before:!h-1 before:!bg-white/10",
              bar: sliderStyle.bar,
              thumb: sliderStyle.thumb,
            }}
          />
        </div>

        <FieldRow
          floating
          label={t("orderValue")}
          value={total ? fmtQty(total) : ""}
          unit={quote}
          readOnly
        />

        <button
          type="button"
          onClick={() => placeConditional(activeSide)}
          disabled={conditionalLoading}
          className={clsx(
            "flex w-full items-center justify-center gap-2 rounded-lg py-3 text-sm font-bold text-white transition-all active:scale-95 disabled:opacity-50",
            isBuy ? "bg-buy hover:bg-buy/90" : "bg-sell hover:bg-sell/90"
          )}
        >
          {conditionalLoading && <Loader size={13} color="white" />}
          {isBuy ? t("buy") : t("sell")} {base}
        </button>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="hidden justify-end min-[1150px]:flex">
        <button
          type="button"
          onClick={() =>
            openLimDiscountPanel({
              market: mode === "spot" ? "spot" : "margin",
              pair,
              marginContext:
                mode === "spot"
                  ? undefined
                  : {
                      marketPrice,
                      leverage,
                      tradeMode: mode === "isolated" ? "isolated" : "cross",
                      precision: rules,
                    },
            })
          }
          aria-label="LIM fee discount settings"
          title="LIM fee discount"
          className="flex items-center gap-1 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2 py-1 text-[11px] font-semibold text-white/50 transition-colors hover:bg-white/[0.06] hover:text-white"
        >
          LIM fees
          <MdMoreHoriz size={15} />
        </button>
      </div>

      {/* Buy / Sell toggle (stacked layout only) */}
      {sideToggle && effectiveTab !== "batch" && (
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-white/[0.05] p-1">
          {(["buy", "sell"] as const).map((side) => (
            <button
              key={side}
              type="button"
              onClick={() => setActiveSide(side)}
              aria-pressed={activeSide === side}
              className={clsx(
                "h-9 rounded-md text-sm font-bold capitalize transition-colors",
                activeSide === side
                  ? side === "buy" ? "bg-buy text-white" : "bg-sell text-white"
                  : "text-white/50 hover:text-white/80"
              )}
            >
              {side === "buy" ? t("buy") : t("sell")}
              </button>
            ))}
          </div>
        )}

      {/* Unified order type selector: shared by desktop and mobile */}
      {isCompactSide && (
        <div className="flex items-center justify-between border-b border-white/[0.04] pb-2 text-[10px]">
          <span className="text-white/50">{t("available")}</span>
          <span className="flex items-center gap-1.5 font-semibold text-white/90">
            {compactSide === "buy" ? availQuote : availBase} {compactSide === "buy" ? quote : base}
            <button
              type="button"
              onClick={refreshBalances}
              aria-label={compactSide === "buy" ? t("refreshAvailableQuoteBalance") : t("refreshAvailableBaseBalance")}
              title={t("refreshBalance")}
              className="text-white/40 transition-colors hover:text-white"
            >
              <MdRefresh size={14} className={isRefreshing ? "animate-spin" : ""} />
            </button>
          </span>
        </div>
      )}
      {isCompactSide && mode !== "spot" && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={openBorrowModal}
            className="rounded-lg border border-[#f3ba2f]/30 bg-[#f3ba2f]/10 py-1.5 text-2xs font-bold text-[#f3ba2f] transition-colors hover:bg-[#f3ba2f]/20"
          >
            {t("borrow")}
          </button>
          <button
            type="button"
            onClick={openTransferModal}
            className="rounded-lg border border-primary/30 bg-primary/10 py-1.5 text-2xs font-bold text-primary transition-colors hover:bg-primary/20"
          >
            {t("transfer")}
          </button>
        </div>
      )}

      <div className={clsx("flex flex-wrap items-center gap-x-2 gap-y-1.5 pb-1", isCompactSide ? "justify-start" : "justify-between")}>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {!isCompactSide && <span className="shrink-0 text-xs font-medium text-white/50">{t("type")}</span>}
          <Popover
            opened={moreOpen}
            onChange={setMoreOpen}
            position="bottom-start"
            withArrow={false}
            shadow="xl"
          >
            <Popover.Target>
              <button
                type="button"
                onClick={() => setMoreOpen((open) => !open)}
                aria-label={t("orderTypeOf", { type: selectedOrderTypeLabel })}
                aria-expanded={moreOpen}
                className={clsx(
                  "flex h-9 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border border-white/[0.10] bg-white/[0.05] px-3 text-left text-xs font-semibold text-white transition-colors hover:bg-white/[0.08]",
                  isCompactSide ? "w-full max-w-none" : "max-w-[190px]"
                )}
              >
                <span className="truncate">{selectedOrderTypeLabel}</span>
                <MdExpandMore
                  size={16}
                  className={clsx("shrink-0 transition-transform", moreOpen && "rotate-180")}
                />
              </button>
            </Popover.Target>
            <Popover.Dropdown className="!z-[300] !w-[190px] !min-w-[190px] !rounded-xl !border !border-white/[0.08] bg-elevated !p-1 !shadow-xl">
              {orderTypeOptions.map((option) => {
                const value = option.value as string;
                const isSelected = selectedOrderType === value;
                return (
                  <button
                    key={value}
                    type="button"
                    disabled={option.disabled}
                    onClick={() => {
                      if (option.disabled) return;
                      if (value === "tpsl" || value === "oco") {
                        setActiveTab(value);
                        setAdvancedTab(value as AdvancedTab);
                      } else {
                        setActiveTab(value);
                        setAdvancedTab(null);
                      }
                      setMoreOpen(false);
                    }}
                    className={clsx(
                      "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
                      option.disabled
                        ? "cursor-not-allowed text-white/30"
                        : "text-white/80 hover:bg-white/[0.06]",
                      isSelected && "bg-primary/[0.10] !text-primary"
                    )}
                  >
                    <span>{option.label}</span>
                    {option.disabled && (
                      <span className="shrink-0 rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white/40">
                        {t("soon")}
                      </span>
                    )}
                  </button>
                );
              })}
            </Popover.Dropdown>
          </Popover>
        </div>
        {!isCompactSide && (
          <div className="ml-auto flex items-center gap-2 shrink-0">
            {mode !== "spot" && !isCompactSide && (
              <span
                onClick={openBorrowModal}
                className="pr-2 text-xs text-[#f3ba2f] font-bold border-r border-r-white/[0.06] hover:text-[#f3ba2f]/80 cursor-pointer py-1 transition-colors"
              >
                {t("borrow")}
              </span>
            )}
            <span
              onClick={openTransferModal}
              className="pr-2 text-xs text-primary border-r border-r-white/[0.06] hover:bg-white/5 cursor-pointer py-1 transition-colors"
            >
              {t("transfer")}
            </span>
            <Image src={icons.infoCircle} alt="" className="opacity-40 w-4 h-4" />
          </div>
        )}
      </div>

      {/* Leverage selector — cross / isolated only */}
      {mode !== "spot" && !isCompactSide && (
        <div className="flex flex-col gap-2 pb-1 border-b border-white/[0.04]">
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/40">{t("leverage")}</span>
            <span className="text-xs font-bold text-primary">{leverage}x</span>
          </div>
          <Slider
            min={1}
            max={mode === "cross" ? 10 : 125}
            step={1}
            value={leverage}
            onChange={(v) => onLeverageChange?.(v)}
            onChangeEnd={(v) => onLeverageChangeEnd ? onLeverageChangeEnd(v) : onLeverageChange?.(v)}
            classNames={{
              track: "!h-1 before:!h-1 before:!bg-white/10",
              bar: "!bg-primary",
              thumb: "!border-2 !border-primary !bg-[#181a20] !w-3 !h-3",
            }}
          />
          <div className="flex gap-1 mt-1">
            {LEVERAGE_PRESETS.filter(l => l <= (mode === "cross" ? 10 : 125)).map((l) => (
              <button
                key={l}
                onClick={() => {
                  onLeverageChange?.(l);
                  onLeverageChangeEnd?.(l);
                }}
                className={clsx(
                  "flex-1 text-2xs font-bold py-1 rounded transition-all",
                  leverage === l
                    ? "bg-primary/20 text-primary"
                    : "bg-white/[0.04] text-white/40 hover:bg-white/[0.08] hover:text-white/70"
                )}
              >
                {l}x
              </button>
            ))}
          </div>
        </div>
      )}

      {effectiveTab === "batch" ? (
        <SpotBatchOrderForm pair={`${base}/${quote}`.toUpperCase()} marketPrice={marketPrice} rules={rules} />
      ) : effectiveTab === "tpsl" || effectiveTab === "conditional" ? (
        renderTpslForm()
      ) : sideToggle ? (
        renderStackedSide(activeSide)
      ) : (
      <div className={clsx("grid gap-x-4 gap-y-0", compactSide ? "grid-cols-1" : "grid-cols-2")}>
        {/* BUY COLUMN */}
        {(!compactSide || compactSide === "buy") && (
        <div className="flex flex-col gap-2.5">
          {!isCompactSide && (
            <div className="flex items-center justify-between">
              <span className="text-white/40 text-xs">{t("avail")}</span>
              <span className="flex items-center gap-1.5 text-micro text-white/90 font-semibold">
                {availQuote} {quote}
                <button
                  type="button"
                  onClick={refreshBalances}
                  aria-label={t("refreshAvailableQuoteBalance")}
                  title={t("refreshBalance")}
                  className="text-white/40 hover:text-white transition-colors"
                >
                  <MdRefresh size={14} className={isRefreshing ? "animate-spin" : ""} />
                </button>
              </span>
            </div>
          )}

          {effectiveTab === "oco" ? (
            mode === "spot" ? (
              <>
                <FieldRow maxDecimals={rules.pricePrecision} label={t("takeProfit")} value={buyOcoPrice} onChange={(v) => {
                  setBuyOcoPrice(v);
                  setBuyPct(calcPct("buy", parseNum(v), parseNum(buyAmount)));
                }} unit={quote} color="buy" />
                <FieldRow maxDecimals={rules.pricePrecision} label={t("stopLoss")} value={buyOcoStop} onChange={setBuyOcoStop} unit={quote} color="buy" />
              </>
            ) : (
              <>
                <FieldRow maxDecimals={rules.pricePrecision} label={t("takeProfitPrice")} value={buyOcoPrice} onChange={(v) => {
                  setBuyOcoPrice(v);
                  setBuyPct(calcPct("buy", parseNum(v), parseNum(buyAmount)));
                }} unit={quote} color="buy" />
                <FieldRow maxDecimals={rules.pricePrecision} label={t("limitPrice")} value={buyOcoTpLimit} onChange={setBuyOcoTpLimit} unit={quote} color="buy" />
                <FieldRow maxDecimals={rules.pricePrecision} label={t("stopTrigger")} value={buyOcoStop} onChange={setBuyOcoStop} unit={quote} color="buy" />
                <FieldRow maxDecimals={rules.pricePrecision} label={t("stopLimit")} value={buyOcoLimit} onChange={setBuyOcoLimit} unit={quote} color="buy" />
              </>
            )
          ) : effectiveTab === "trailing" ? (
            <>
              <FieldRow maxDecimals={2} label="Callback Rate" value={buyCallbackRate} onChange={setBuyCallbackRate} unit="%" color="buy" />
              <FieldRow maxDecimals={rules.pricePrecision} label="Activation (opt.)" value={buyActivationPrice} onChange={setBuyActivationPrice} unit={quote} color="buy" />
            </>
          ) : effectiveTab === "stop" ? (
            <>
              <FieldRow maxDecimals={rules.pricePrecision} label={t("stop")} value={buyStopPrice} onChange={setBuyStopPrice} unit={quote} color="buy" />
              <FieldRow maxDecimals={rules.pricePrecision} label={t("limit")} value={buyPrice} onChange={(v) => {
                setBuyPriceEdited(true); setBuyPrice(v);
                setBuyPct(calcPct("buy", parseNum(v), parseNum(buyAmount)));
              }} unit={quote} color="buy" />
            </>
          ) : effectiveTab !== "market" ? (
            <FieldRow maxDecimals={rules.pricePrecision} label={t("price")} value={buyPrice} onChange={(v) => {
              setBuyPriceEdited(true); setBuyPrice(v);
              setBuyPct(calcPct("buy", parseNum(v), parseNum(buyAmount)));
            }} unit={quote} color="buy" />
          ) : null}

          <FieldRow maxDecimals={rules.quantityPrecision} label={t("qty")} value={buyAmount} onChange={(v) => {
            setBuyAmount(v);
            setBuyPct(calcPct("buy", effectivePriceFor("buy"), parseNum(v)));
          }} unit={base} color="buy" showMax onMax={handleBuyMax} />

          <div className={clsx("px-1 pt-1", isCompactSide ? "pb-1" : "pb-3")}>
            <Slider
              min={0} max={100} step={0.1}
              label={formatPct}
              labelAlwaysOn
              value={buyPct}
              onChange={(v) => {
                setBuyPct(v);
                const p = effectivePriceFor("buy");
                if (p) setBuyAmount(fmtQty((buyMaxAmountFor(p) * v) / 100));
              }}
              classNames={{
                track: "!h-1 before:!h-1 before:!bg-white/10",
                bar: "!bg-success-6",
                thumb: "!border-2 !border-success-6 !bg-[#181a20] !w-3 !h-3",
              }}
            />
          </div>

          <FieldRow label={t("total")} value={buyTotal || ""} unit={quote} readOnly />
          {rulesHint && <span className="px-1 text-2xs leading-4 text-white/40">{rulesHint}</span>}
          {buyInlineError && <span className="px-1 text-2xs font-semibold leading-4 text-error-1">{buyInlineError}</span>}
          {autoBorrowAmountFor("buy") > 0 && (
            <span className="px-1 text-2xs leading-4 text-[#f3ba2f]">
              {t("autoBorrowOrderHint", {
                amount: formatAmount(autoBorrowAmountFor("buy"), 6),
                asset: quote,
              })}
            </span>
          )}

          {/* TP/SL section */}
          {tpslVisible && !isCompactSide && (
            <>
              <FieldRow maxDecimals={rules.pricePrecision} label={t("tp")} value={buyTp} onChange={setBuyTp} unit={quote} color="buy" />
              <FieldRow maxDecimals={rules.pricePrecision} label={t("sl")} value={buySl} onChange={setBuySl} unit={quote} color="buy" />
            </>
          )}

          <button
            onClick={() => requestOrder("buy")}
            disabled={
              buyLoading ||
              !(Number(buyAmount) > 0) ||
              (!marginAutoBorrow && rawQuote === 0) ||
              (effectiveTab === "trailing" && !(Number(buyCallbackRate) > 0)) ||
              (effectiveTab !== "market" && effectiveTab !== "trailing" && !(effectivePriceFor("buy") > 0)) ||
              buyMarginInsufficient(buyTotal)
            }
            className={clsx(
              "mt-0.5 bg-buy hover:bg-buy/90 disabled:opacity-50 transition-all text-white font-bold rounded-lg flex items-center justify-center gap-2 hover:shadow-[0_0_12px_rgba(37,171,66,0.3)] active:scale-95",
              isCompactSide ? "text-xs py-2" : "text-sm py-2.5"
            )}
          >
            {buyLoading && <Loader size={13} color="white" />}
            {t("buy")} {base}
          </button>
        </div>
        )}

        {/* SELL COLUMN */}
        {(!compactSide || compactSide === "sell") && (
        <div className="flex flex-col gap-2.5">
          {!isCompactSide && (
            <div className="flex items-center justify-between">
              <span className="text-white/40 text-xs">{t("avail")}</span>
              <span className="flex items-center gap-1.5 text-micro text-white/90 font-semibold">
                {availBase} {base}
                <button
                  type="button"
                  onClick={refreshBalances}
                  aria-label={t("refreshAvailableBaseBalance")}
                  title={t("refreshBalance")}
                  className="text-white/40 hover:text-white transition-colors"
                >
                  <MdRefresh size={14} className={isRefreshing ? "animate-spin" : ""} />
                </button>
              </span>
            </div>
          )}

          {effectiveTab === "oco" ? (
            mode === "spot" ? (
              <>
                <FieldRow maxDecimals={rules.pricePrecision} label={t("takeProfit")} value={sellOcoPrice} onChange={(v) => {
                  setSellOcoPrice(v);
                  setSellPct(calcPct("sell", parseNum(v), parseNum(sellAmount)));
                }} unit={quote} color="sell" />
                <FieldRow maxDecimals={rules.pricePrecision} label={t("stopLoss")} value={sellOcoStop} onChange={setSellOcoStop} unit={quote} color="sell" />
              </>
            ) : (
              <>
                <FieldRow maxDecimals={rules.pricePrecision} label={t("takeProfitPrice")} value={sellOcoPrice} onChange={(v) => {
                  setSellOcoPrice(v);
                  setSellPct(calcPct("sell", parseNum(v), parseNum(sellAmount)));
                }} unit={quote} color="sell" />
                <FieldRow maxDecimals={rules.pricePrecision} label={t("limitPrice")} value={sellOcoTpLimit} onChange={setSellOcoTpLimit} unit={quote} color="sell" />
                <FieldRow maxDecimals={rules.pricePrecision} label={t("stopTrigger")} value={sellOcoStop} onChange={setSellOcoStop} unit={quote} color="sell" />
                <FieldRow maxDecimals={rules.pricePrecision} label={t("stopLimit")} value={sellOcoLimit} onChange={setSellOcoLimit} unit={quote} color="sell" />
              </>
            )
          ) : effectiveTab === "trailing" ? (
            <>
              <FieldRow maxDecimals={2} label="Callback Rate" value={sellCallbackRate} onChange={setSellCallbackRate} unit="%" color="sell" />
              <FieldRow maxDecimals={rules.pricePrecision} label="Activation (opt.)" value={sellActivationPrice} onChange={setSellActivationPrice} unit={quote} color="sell" />
            </>
          ) : effectiveTab === "stop" ? (
            <>
              <FieldRow maxDecimals={rules.pricePrecision} label={t("stop")} value={sellStopPrice} onChange={setSellStopPrice} unit={quote} color="sell" />
              <FieldRow maxDecimals={rules.pricePrecision} label={t("limit")} value={sellPrice} onChange={(v) => {
                setSellPriceEdited(true); setSellPrice(v);
                setSellPct(calcPct("sell", parseNum(v), parseNum(sellAmount)));
              }} unit={quote} color="sell" />
            </>
          ) : effectiveTab !== "market" ? (
            <FieldRow maxDecimals={rules.pricePrecision} label={t("price")} value={sellPrice} onChange={(v) => {
              setSellPriceEdited(true); setSellPrice(v);
              setSellPct(calcPct("sell", parseNum(v), parseNum(sellAmount)));
            }} unit={quote} color="sell" />
          ) : null}

          <FieldRow maxDecimals={rules.quantityPrecision} label={t("qty")} value={sellAmount} onChange={(v) => {
            setSellAmount(v);
            setSellPct(calcPct("sell", 0, parseNum(v)));
          }} unit={base} color="sell" showMax onMax={handleSellMax} />

          <div className={clsx("px-1 pt-1", isCompactSide ? "pb-1" : "pb-3")}>
            <Slider
              min={0} max={100} step={0.1}
              label={formatPct}
              labelAlwaysOn
              value={sellPct}
              onChange={(v) => {
                setSellPct(v);
                const sellPrice = effectivePriceFor("sell") || parseNum(marketPrice);
                setSellAmount(fmtQty((sellMaxAmountFor(sellPrice) || 0) * v / 100));
              }}
              classNames={{
                track: "!h-1 before:!h-1 before:!bg-white/10",
                bar: "!bg-error-1",
                thumb: "!border-2 !border-error-1 !bg-[#181a20] !w-3 !h-3",
              }}
            />
          </div>

          <FieldRow label={t("total")} value={sellTotal || ""} unit={quote} readOnly />
          {rulesHint && <span className="px-1 text-2xs leading-4 text-white/40">{rulesHint}</span>}
          {sellInlineError && <span className="px-1 text-2xs font-semibold leading-4 text-error-1">{sellInlineError}</span>}
          {autoBorrowAmountFor("sell") > 0 && (
            <span className="px-1 text-2xs leading-4 text-[#f3ba2f]">
              {t("autoBorrowOrderHint", {
                amount: formatAmount(autoBorrowAmountFor("sell"), 6),
                asset: base,
              })}
            </span>
          )}

          {tpslVisible && !isCompactSide && (
            <>
              <FieldRow maxDecimals={rules.pricePrecision} label={t("tp")} value={sellTp} onChange={setSellTp} unit={quote} color="sell" />
              <FieldRow maxDecimals={rules.pricePrecision} label={t("sl")} value={sellSl} onChange={setSellSl} unit={quote} color="sell" />
            </>
          )}

          <button
            onClick={() => requestOrder("sell")}
            disabled={
              sellLoading ||
              !(Number(sellAmount) > 0) ||
              (!isMarginMode && rawBase === 0) ||
              (isMarginMode && !marginAutoBorrow && rawQuote <= 0 && rawBase <= 0) ||
              (effectiveTab === "trailing" && !(Number(sellCallbackRate) > 0)) ||
              sellMarginInsufficient(parseNum(sellAmount), effectivePriceFor("sell") || parseNum(marketPrice))
            }
            className={clsx(
              "mt-0.5 bg-sell hover:bg-sell/90 disabled:opacity-50 transition-all text-white font-bold rounded-lg flex items-center justify-center gap-2 hover:shadow-[0_0_12px_rgba(246,70,93,0.3)] active:scale-95",
              isCompactSide ? "text-xs py-2" : "text-sm py-2.5"
            )}
          >
            {sellLoading && <Loader size={13} color="white" />}
            {t("sell")} {base}
          </button>
        </div>
        )}
      </div>
      )}

      {/* TP/SL toggle (split layout; only Limit/Stop offer it, and the stacked
          layout has its own checkbox) */}
      {!sideToggle && tpslAvailable && (
        <div className={clsx(
          "mt-1",
          isCompactSide ? "flex w-full min-w-0 flex-col items-stretch gap-2" : "flex items-center justify-between"
        )}>
          {isCompactSideLimit ? (
            <label className="flex cursor-pointer items-center gap-1.5 text-[10px] font-semibold text-white/70">
              <input
                type="checkbox"
                checked={tpslEnabled}
                onChange={() => setTpslEnabled((v) => !v)}
                className="h-3.5 w-3.5 cursor-pointer accent-primary"
              />
              TP/SL
            </label>
          ) : (
            <button
              onClick={() => setTpslEnabled((v) => !v)}
              className="flex items-center gap-1.5 text-xs font-semibold text-white/40 hover:text-white/70 transition-colors self-start"
            >
              <MdExpandMore className={clsx("transition-transform", tpslEnabled ? "rotate-180" : "")} size={16} />
              TP/SL
            </button>
          )}

          {tpslVisible && isCompactSide && (
            <div className="flex w-full min-w-0 flex-col gap-2">
              <FieldRow floating maxDecimals={rules.pricePrecision} label={t("takeProfit")} value={compactSide === "buy" ? buyTp : sellTp} onChange={compactSide === "buy" ? setBuyTp : setSellTp} unit={quote} color={compactSide} />
              <FieldRow floating maxDecimals={rules.pricePrecision} label={t("stopLoss")} value={compactSide === "buy" ? buySl : sellSl} onChange={compactSide === "buy" ? setBuySl : setSellSl} unit={quote} color={compactSide} />
            </div>
          )}

          {effectiveTab === "limit" && (
            isCompactSideLimit ? (
              <div className="flex items-center justify-between gap-2">
                <label className="flex cursor-pointer items-center gap-1 text-[10px] text-white/60">
                  <input
                    type="checkbox"
                    checked={postOnly}
                    onChange={(event) => setPostOnly(event.target.checked)}
                    className="h-3.5 w-3.5 rounded border border-white/20 bg-white/5 accent-primary"
                  />
                  {t("postOnlyLabel")}
                </label>
                <Popover opened={timeInForceOpen} onChange={setTimeInForceOpen} position="bottom-start" shadow="xl">
                  <Popover.Target>
                    <button
                      type="button"
                      onClick={() => setTimeInForceOpen((open) => !open)}
                      aria-label={t("timeInForce")}
                      aria-expanded={timeInForceOpen}
                      className="flex h-7 items-center gap-1 rounded-md border border-white/[0.10] bg-white/[0.05] px-2 text-[10px] font-semibold text-white/70"
                    >
                      {timeInForce}
                      <MdExpandMore size={14} className={clsx("transition-transform", timeInForceOpen && "rotate-180")} />
                    </button>
                  </Popover.Target>
                  <Popover.Dropdown className="!z-[300] !w-[190px] !rounded-lg !border !border-white/[0.08] !bg-[#181a20] !p-1">
                    {([
                      ["GTC", "timeInForceGtcMeaning"],
                      ["IOC", "timeInForceIocMeaning"],
                      ["FOK", "timeInForceFokMeaning"],
                    ] as const).map(([value, description]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          setTimeInForce(value);
                          setTimeInForceOpen(false);
                        }}
                        className={clsx(
                          "w-full rounded-md px-2.5 py-2 text-left text-[10px] transition-colors hover:bg-white/[0.06]",
                          timeInForce === value ? "text-primary" : "text-white/70"
                        )}
                      >
                        {value} ({t(description)})
                      </button>
                    ))}
                  </Popover.Dropdown>
                </Popover>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-xs text-white/60">
                <label className="flex items-center gap-1 cursor-pointer hover:text-white transition-colors">
                  <input
                    type="checkbox"
                    checked={postOnly}
                    onChange={(e) => setPostOnly(e.target.checked)}
                    className="w-3.5 h-3.5 rounded bg-white/5 border border-white/20 accent-primary cursor-pointer"
                  />
                  Post-Only
                </label>
                <div className="flex items-center gap-1">
                  <span className="text-2xs text-white/40">TIF:</span>
                  {(["GTC", "IOC", "FOK"] as const).map((tif) => (
                    <button
                      key={tif}
                      type="button"
                      onClick={() => setTimeInForce(tif)}
                      className={clsx(
                        "px-1.5 py-0.5 rounded text-2xs font-semibold transition-colors",
                        timeInForce === tif ? "bg-primary/20 text-primary border border-primary/40" : "text-white/40 hover:text-white/70"
                      )}
                    >
                      {tif}
                    </button>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      )}

    </div>
  );
};
