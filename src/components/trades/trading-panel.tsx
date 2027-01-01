"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  tradingKeys,
  tradingService,
  type TradingMarket,
  type TradingMarketFilter,
} from "@/src/services/trading";
import { parseDate } from "@/src/lib/parse-date";
import {
  cancelSpotOrderWs,
  closeFuturesPositionWs,
  getOpenOrdersWs,
  getSpotOpenOrdersWs,
  getMarginOpenOrdersWs,
  getFuturesOpenOrdersWs,
} from "@/src/lib/order-ws";
import { readList } from "@/src/lib/api-response";
import { successNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { usePortfolioWs } from "@/src/hooks/use-portfolio-ws";
import { PositionsTable, buildPositionRows, type PositionRow } from "@/src/components/trades/positions-table";
import { OpenOrdersShare } from "@/src/components/snapshot/open-orders-share";
import { OrderHistoryShare } from "@/src/components/snapshot/order-history-share";
import {
  formatOrderDate,
  formatOrderNumber,
  formatStatus,
  getAvgPrice,
  getFee,
  getFilledQuantity,
  getFilledValue,
  getOrderMarket,
  getOrderPair,
  getOrderPrice,
  getOrderQuantity,
  getOrderStatus,
  getOrderTotal,
  getOrderTypeLabel,
  getTriggerPrice,
  isBuySide,
  filterOpenOrdersByType,
} from "@/src/lib/trades/order-rows";
import {
  OrderHistoryTable,
  buildOrderHistoryRows,
  filterOrderHistoryRows,
  DATE_RANGES,
  type StatusFilter,
} from "@/src/components/trades/order-history-table";
import { useOrderHistory, ORDER_HISTORY_QUERY_KEY, type MarketHistoryPage } from "@/src/hooks/use-order-history";
import {
  isPendingOrderId,
  mergeLiveOpenOrders,
  removeOpenOrder,
} from "@/src/lib/trades/order-event-sync";
import { Loader, Checkbox, NumberInput, Popover, PopoverTarget, PopoverDropdown, TextInput, Modal } from "@mantine/core";
import { modals } from "@mantine/modals";
import { DEFAULT_MODAL_SETTINGS } from "@/src/utils/constants";
import { PnlShare } from "@/src/components/snapshot/pnl-share";
import { getPnlEntryValue, getPnlPairDetails, type PnlHistoryRecord } from "@/src/lib/trades/pnl-history";
import { MarginBorrowRepayModal } from "@/src/components/trades/margin-borrow-repay-modal";
import { MarginTransferModal } from "@/src/components/trades/margin-transfer-modal";
import {
  openOrderDetailModal,
  openTradingPerformanceModal,
  openUnifiedAccountModal,
  openFuturesRiskSpecsModal,
  isUnifiedCollateralEnabled,
} from "@/src/components/trades/fee-risk-banner";
import { botKeys, botService } from "@/src/services/bot";
import { SpotOcoPanel } from "@/src/components/trades/spot-oco-panel";
import { MarginConditionalOrdersPanel } from "@/src/components/trades/margin-conditional-orders";
import { FuturesToolsPanel } from "@/src/components/trades/futures-tools-panel";
import { MarginToolsPanel } from "@/src/components/trades/margin-tools-panel";
import { MarginCollateralView } from "@/src/components/trades/margin-collateral-view";
import {
  DEFAULT_MARKET_PRECISION,
  type MarketPrecisionRules,
} from "@/src/utils/market-precision";
import { ResponsiveFilters } from "@/src/components/shared/responsive-filters";
import clsx from "clsx";
import { MdMoreVert, MdCalculate, MdInfo, MdContentCopy, MdEdit } from "react-icons/md";

interface TradingPanelProps {
  selectedPair: string;
  market?: TradingMarket;
  className?: string;
  mobile?: boolean;
  marketPrice?: number | null;
  precision?: MarketPrecisionRules;
  leverage?: number;
  marginMode?: "cross" | "isolated";
}

type MainTab = "open_orders" | "positions" | "order_history" | "trade_history" | "assets" | "borrowings" | "collateral" | "tools" | "pnl";
type OrderTypeTab = "limit_market" | "conditional" | "tpsl" | "trailing_stop" | "oco" | "mmr_close" | "spread_trading";
type BorrowingRecord = Record<string, unknown>;

const COMPLETED_BORROWING_STATUSES = new Set(["REPAID", "DONE", "COMPLETED", "PAID"]);

function isCompletedBorrowing(borrowing: BorrowingRecord) {
  return [borrowing.status, borrowing.orderStatus].some((status) =>
    COMPLETED_BORROWING_STATUSES.has(String(status ?? "").trim().toUpperCase())
  );
}

function getBorrowingAsset(borrowing: BorrowingRecord) {
  const asset = borrowing.base ?? borrowing.asset ?? borrowing.symbol ?? borrowing.coin;
  return typeof asset === "string" && asset.trim() ? asset.trim() : undefined;
}

const MARGIN_TOOL_MODAL_STYLES = {
  content: { backgroundColor: "#181a20", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px" },
  header: { backgroundColor: "#181a20", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "16px 20px" },
  body: { backgroundColor: "#181a20", padding: "16px 20px 20px" },
};

function TradingCalculatorModal({ pair }: { pair: string }) {
  const tp = useTranslations("Trading");
  const [price, setPrice] = useState<number | string>("");
  const [quantity, setQuantity] = useState<number | string>("");
  const [leverage, setLeverage] = useState<number | string>(1);
  const [feePercent, setFeePercent] = useState<number | string>("");
  const [base, quote = "USDT"] = pair.split("/");
  const orderValue = (Number(price) || 0) * (Number(quantity) || 0);
  const requiredMargin = orderValue / Math.max(Number(leverage) || 1, 1);
  const estimatedFee = orderValue * ((Number(feePercent) || 0) / 100);

  const inputClassNames = {
    input: "!h-10 !bg-white/[0.04] !border-white/[0.08] !text-white !text-sm !tabular-nums",
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-4 text-white">
      <div className="grid grid-cols-2 gap-3">
        <NumberInput label={tp("entryPrice")} value={price} onChange={setPrice} min={0} hideControls classNames={inputClassNames} />
        <NumberInput label={tp("quantityWithBase", { base })} value={quantity} onChange={setQuantity} min={0} hideControls classNames={inputClassNames} />
        <NumberInput label={tp("leverage")} value={leverage} onChange={setLeverage} min={1} max={100} hideControls suffix="x" classNames={inputClassNames} />
        <NumberInput label={tp("feeRate")} value={feePercent} onChange={setFeePercent} min={0} hideControls suffix="%" classNames={inputClassNames} />
      </div>
      <div className="flex flex-col gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
        <div className="flex justify-between gap-3 text-xs"><span className="text-white/45">{tp("pair")}</span><span className="font-semibold">{pair}</span></div>
        <div className="flex justify-between gap-3 text-xs"><span className="text-white/45">{tp("orderValue")}</span><span className="font-mono tabular-nums">{orderValue.toLocaleString(undefined, { maximumFractionDigits: 8 })} {quote}</span></div>
        <div className="flex justify-between gap-3 text-xs"><span className="text-white/45">{tp("estimatedMargin")}</span><span className="font-mono tabular-nums">{requiredMargin.toLocaleString(undefined, { maximumFractionDigits: 8 })} {quote}</span></div>
        <div className="flex justify-between gap-3 text-xs"><span className="text-white/45">{tp("estimatedFee")}</span><span className="font-mono tabular-nums">{estimatedFee.toLocaleString(undefined, { maximumFractionDigits: 8 })} {quote}</span></div>
      </div>
      <p className="text-2xs leading-relaxed text-white/35">{tp("estimatesDisclaimer")}</p>
    </div>
  );
}

export function openTradingCalculator(pair: string, title: string) {
  modals.open({
    ...DEFAULT_MODAL_SETTINGS,
    size: "md",
    centered: true,
    withCloseButton: true,
    styles: MARGIN_TOOL_MODAL_STYLES,
    title,
    children: <TradingCalculatorModal pair={pair} />,
  });
}

export function TradingPanel({
  selectedPair,
  market = "spot",
  className,
  mobile = false,
  marketPrice,
  precision,
  leverage,
  marginMode,
}: TradingPanelProps) {
  const t = useTranslations("Trading");
  const [activeMainTab, setActiveMainTab] = useState<MainTab>("open_orders");
  const [historyDays, setHistoryDays] = useState<number>(7);
  const [historyStatus, setHistoryStatus] = useState<StatusFilter>("all");
  const [historyPage, setHistoryPage] = useState(1);
  const [activeOrderTypeTab, setActiveOrderTypeTab] = useState<OrderTypeTab>("limit_market");
  const [hideOtherPairs, setHideOtherPairs] = useState(false);
  const [selectedInstrument, setSelectedInstrument] = useState("all");
  const [selectedMarket, setSelectedMarket] = useState<TradingMarketFilter>(market || "all");
  // Trade History specific filters
  const [tradeHistoryDays, setTradeHistoryDays] = useState<number>(7);
  // Default to the current page's market (futures/margin pages showed
  // only spot trades while "all markets" was forced on); users can
  // still tick the checkbox to widen to all markets.
  const [tradeHistoryAllMarkets, setTradeHistoryAllMarkets] = useState(market === "spot");
  const [tradeHistoryInstrument, setTradeHistoryInstrument] = useState("all");
  
  const queryClient = useQueryClient();
  const { refreshBalances } = usePortfolioWs({});

  // Open Orders
  // WS-first (get_*_order_history?status=OPEN) because live fills are merged
  // into this cache by order-event-sync. REST is only a connection fallback;
  // the list is no longer refetched after every placement/fill.
  const openOrdersPair = hideOtherPairs ? selectedPair : undefined;
  const fetchOpenOrders = async () => {
    const markets: TradingMarket[] =
      selectedMarket === "all" ? ["spot", "margin", "futures"] : [selectedMarket];
    try {
      if (selectedMarket === "all") {
        try {
          const res = await getOpenOrdersWs({
            market_type: "all",
            symbol: openOrdersPair,
            limit: 100,
          });
          const rows = readList<Record<string, any>>(res);
          if (rows.length > 0 || res?.success) {
            let merged = rows;
            if (openOrdersPair) {
              const target = openOrdersPair.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
              merged = merged.filter(
                (order) =>
                  getOrderPair(order).replace(/[^a-zA-Z0-9]/g, "").toUpperCase() === target
              );
            }
            return { data: merged };
          }
        } catch {
          // Fall back to per-market queries
        }
      }
      const lists = await Promise.all(
        markets.map(async (m) => {
          const tag = (rows: Record<string, any>[]) =>
            rows.map((order) => ({
              ...order,
              market_type: order.market_type ?? order.marketType ?? order.market ?? m,
            }));
          if (m === "spot") {
            return tag(
              readList<Record<string, any>>(
                await getSpotOpenOrdersWs({ symbol: openOrdersPair, limit: 100 })
              )
            );
          }
          if (m === "margin") {
            return tag(
              readList<Record<string, any>>(
                await getMarginOpenOrdersWs({ symbol: openOrdersPair, limit: 100 })
              )
            );
          }
          return tag(
            readList<Record<string, any>>(
              await getFuturesOpenOrdersWs({ symbol: openOrdersPair, limit: 100 })
            )
          );
        })
      );
      let merged = lists.flat();
      if (openOrdersPair) {
        const target = openOrdersPair.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
        merged = merged.filter(
          (order) =>
            getOrderPair(order).replace(/[^a-zA-Z0-9]/g, "").toUpperCase() === target
        );
      }
      return { data: merged };
    } catch {
      return tradingService.fetchOpenOrders({
        pair: openOrdersPair,
        market_type: selectedMarket,
      });
    }
  };
  const { data: openOrders, isLoading: openOrdersLoading } = useQuery({
    queryKey: tradingKeys.openOrders(openOrdersPair, selectedMarket),
    queryFn: fetchOpenOrders,
    select: (res: unknown) =>
      mergeLiveOpenOrders(readList<Record<string, any>>(res), {
        pair: openOrdersPair,
        market: selectedMarket,
      }),
    refetchInterval: 5000,
    retry: false,
  });

  // Spot OCO orders & Margin Conditional / TP-SL orders for the OCO / Conditional sub-tabs
  const { data: spotOcoOrders = [] } = useQuery({
    queryKey: tradingKeys.spotOcos("open"),
    queryFn: () => tradingService.fetchSpotOCOs({ status: "open" }),
    select: (res: unknown) =>
      readList<Record<string, any>>(res).map((o) => ({
        ...o,
        id: String(o.id ?? o.oco_id ?? o.orderId ?? ""),
        pair: o.pair ?? o.symbol ?? (o.base && o.quote ? `${o.base}/${o.quote}` : ""),
        market_type: "spot",
        orderType: "oco",
        takeProfit: o.takeProfit ?? o.take_profit ?? o.tp_trigger_price,
        stopLoss: o.stopLoss ?? o.stop_loss ?? o.sl_trigger_price,
        _source: "spot_oco",
      })),
    enabled:
      activeMainTab === "open_orders" &&
      (selectedMarket === "spot" || selectedMarket === "all") &&
      (activeOrderTypeTab === "limit_market" ||
        activeOrderTypeTab === "oco" ||
        activeOrderTypeTab === "conditional" ||
        activeOrderTypeTab === "tpsl"),
    refetchInterval: 5000,
    retry: false,
    throwOnError: false,
  });

  const { data: marginConditionals = [] } = useQuery({
    queryKey: tradingKeys.marginConditionalOrders,
    queryFn: () => tradingService.marginConditionalOrders(),
    select: (res: unknown) =>
      readList<Record<string, any>>(res).map((c) => ({
        ...c,
        id: String(c.id ?? c.order_id ?? c.orderId ?? ""),
        pair: c.symbol ?? c.pair ?? "",
        side: c.order_side ?? c.side ?? "",
        price: c.limit_price ?? c.trigger_price ?? c.price ?? 0,
        quantity: c.quantity ?? 0,
        market_type: "margin",
        orderType: c.order_type ?? c.type ?? "conditional",
        _source: "margin_conditional",
      })),
    enabled:
      activeMainTab === "open_orders" &&
      (selectedMarket === "margin" || selectedMarket === "all") &&
      (activeOrderTypeTab === "conditional" || activeOrderTypeTab === "tpsl" || activeOrderTypeTab === "oco"),
    refetchInterval: 5000,
    retry: false,
    throwOnError: false,
  });

  // Order History: unified endpoint returns all markets or just this market based on the filter.
  const historyMarketType = selectedMarket;
  const historyDateWindow = useMemo(() => {
    const to = new Date();
    const from = new Date(to.getTime() - historyDays * 86_400_000);
    return { from: from.toISOString(), to: to.toISOString() };
  }, [historyDays]);
  const { data: historyPages = [], isLoading: orderHistoryLoading } = useOrderHistory({
    enabled: activeMainTab === "order_history",
    marketType: historyMarketType,
    page: historyPage,
    status: historyStatus === "all" ? undefined : historyStatus,
    from: historyDateWindow.from,
    to: historyDateWindow.to,
  });
  const { data: historySpotOcos = [] } = useQuery({
    queryKey: tradingKeys.spotOcos("history"),
    queryFn: () => tradingService.fetchSpotOCOs({ page: 1, limit: 50 }),
    select: (res: unknown) =>
      readList<Record<string, any>>(res).map((o) => ({
        ...o,
        id: String(o.id ?? o.ocoId ?? o.oco_id ?? o.orderId ?? ""),
        pair: o.pair ?? o.symbol ?? (o.base && o.quote ? `${o.base}/${o.quote}` : ""),
        type: "oco",
        side: o.side ?? o.orderSide ?? o.direction ?? "",
        status: o.status ?? o.state ?? "",
        createdAt: o.createdAt ?? o.created_at ?? o.timestamp ?? o.time ?? "",
        market_type: "spot" as const,
        orderType: "oco",
        _source: "spot_oco",
      })),
    enabled:
      activeMainTab === "order_history" &&
      (historyMarketType === "spot" || historyMarketType === "all"),
    retry: false,
    throwOnError: false,
  });
  const { data: historyMarginConditionals = [] } = useQuery({
    queryKey: [...tradingKeys.marginConditional, "history"],
    queryFn: () => tradingService.fetchMarginConditionalOrders(),
    select: (res: unknown) =>
      readList<Record<string, any>>(res).map((c) => ({
        ...c,
        id: String(c.id ?? c.order_id ?? c.orderId ?? c.conditionalId ?? ""),
        pair: c.symbol ?? c.pair ?? "",
        type: c.order_type ?? c.orderType ?? c.type ?? "conditional",
        side: c.order_side ?? c.orderSide ?? c.side ?? "",
        status: c.status ?? c.state ?? "",
        price: c.limit_price ?? c.trigger_price ?? c.price ?? 0,
        quantity: c.quantity ?? 0,
        createdAt: c.createdAt ?? c.created_at ?? c.timestamp ?? c.time ?? "",
        market_type: "margin" as const,
        orderType: c.order_type ?? c.orderType ?? c.type ?? "conditional",
        _source: "margin_conditional",
      })),
    enabled:
      activeMainTab === "order_history" &&
      (historyMarketType === "margin" || historyMarketType === "all"),
    retry: false,
    throwOnError: false,
  });
  const allHistoryRows = useMemo(() => {
    const baseRows = buildOrderHistoryRows(historyPages);
    const extraPages: MarketHistoryPage[] = [];
    if (historySpotOcos.length > 0) {
      extraPages.push({ market: "spot", rows: historySpotOcos, currentPage: 1, totalPages: 1 });
    }
    if (historyMarginConditionals.length > 0) {
      extraPages.push({ market: "margin", rows: historyMarginConditionals, currentPage: 1, totalPages: 1 });
    }
    if (extraPages.length === 0) return baseRows;
    const extraRows = buildOrderHistoryRows(extraPages);
    const seen = new Set(baseRows.map((r) => `${r.market}:${r.id}`).filter((k) => !k.endsWith(":")));
    const merged = [...baseRows];
    for (const row of extraRows) {
      const k = `${row.market}:${row.id}`;
      if (row.id && seen.has(k)) continue;
      if (row.id) seen.add(k);
      merged.push(row);
    }
    return merged.sort((a, b) => (b.timeMs ?? -Infinity) - (a.timeMs ?? -Infinity));
  }, [historyPages, historySpotOcos, historyMarginConditionals]);
  const historyTotalPages = historyPages[0]?.totalPages ?? 1;

  // Trade History — query durable unified executions (`GET /trading/history`)
  // plus Futures executions (`GET /trading/futures/executions`) when on futures.
  const tradeHistoryMarketFilter: TradingMarketFilter = tradeHistoryAllMarkets ? "all" : market;
  const { data: baseTradeHistory = [], isLoading: tradeHistoryLoading } = useQuery({
    queryKey: tradingKeys.tradeHistory(tradeHistoryMarketFilter as TradingMarket),
    queryFn: () => tradingService.tradeHistory(tradeHistoryMarketFilter),
    select: (res: unknown) => readList<Record<string, unknown>>(res),
    enabled: activeMainTab === "trade_history",
    retry: false,
  });
  const { data: futuresExecRows = [] } = useQuery({
    queryKey: tradingKeys.futuresExecutions(tradeHistoryAllMarkets ? undefined : selectedPair),
    queryFn: () =>
      tradingService.futuresExecutions({
        ...(tradeHistoryAllMarkets ? {} : { symbol: selectedPair }),
        limit: 100,
      }),
    select: (res: unknown) =>
      readList<Record<string, unknown>>(res).map((r) => ({ ...r, market: r.market ?? "futures" })),
    enabled: activeMainTab === "trade_history" && (market === "futures" || tradeHistoryAllMarkets),
    retry: false,
    throwOnError: false,
  });
  const tradeHistory = useMemo(() => {
    const merged = [...baseTradeHistory];
    const seen = new Set(merged.map((t: any) => String(t.id ?? t.tradeId ?? t.execId ?? "")).filter(Boolean));
    for (const row of futuresExecRows) {
      const id = String((row as any).id ?? (row as any).execId ?? (row as any).tradeId ?? "");
      if (id && seen.has(id)) continue;
      if (id) seen.add(id);
      merged.push(row);
    }
    return merged;
  }, [baseTradeHistory, futuresExecRows]);

  const botListMarket = market === "futures" ? "futures" : "spot";
  const { data: activeToolsCount = 0 } = useQuery({
    queryKey: botKeys.activeBots(botListMarket),
    queryFn: () => botService.getActiveBots(botListMarket),
    select: (res: unknown) => readList(res).length,
    retry: false,
    throwOnError: false,
  });

  const selectMainTab = (tab: MainTab) => {
    setActiveMainTab(tab);
    setActiveOrderTypeTab("limit_market");
    setSelectedInstrument("all");
    setHistoryPage(1);
  };

  // Positions: live futures positions (portfolio WebSocket) + margin positions (REST).
  // Shown on every page, like Bybit's unified account.
  const { futuresPositions, refreshBalances: refreshPositions } = usePortfolioWs({ futures: true });
  const { data: marginPositionList = [], isLoading: marginPositionsLoading, error: marginPositionsError } = useQuery({
    queryKey: ["margin-positions"],
    queryFn: () => tradingService.marginPositions(),
    retry: false,
    throwOnError: false,
    refetchInterval: 5000,
  });
  const marginPositionsErrorReported = useRef(false);
  useEffect(() => {
    if (!marginPositionsError) {
      marginPositionsErrorReported.current = false;
      return;
    }
    if (marginPositionsErrorReported.current) return;
    marginPositionsErrorReported.current = true;
    errorMessageHandler(marginPositionsError as any);
  }, [marginPositionsError]);
  const allPositions = useMemo(() => {
    const rows = buildPositionRows(futuresPositions, marginPositionList);
    if (market !== "futures" || !marketPrice || !selectedPair) return rows;
    const target = selectedPair.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    return rows.map((row) => {
      if (row.market !== "futures") return row;
      if (row.pair.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() !== target) return row;
      const markPrice = marketPrice;
      const pnl = row.isLong
        ? row.size * (markPrice - row.entryPrice)
        : row.size * (row.entryPrice - markPrice);
      const roe =
        row.initialMargin && row.initialMargin > 0 ? (pnl / row.initialMargin) * 100 : row.roe;
      return { ...row, markPrice, pnl, roe, value: row.size * markPrice };
    });
  }, [futuresPositions, marginPositionList, market, marketPrice, selectedPair]);

  // Borrowings (margin only)
  const { data: borrowings = [], isLoading: borrowingsLoading } = useQuery({
    queryKey: tradingKeys.marginBorrowHistory,
    queryFn: () => tradingService.marginBorrowHistory(),
    enabled: market === "margin",
    select: (res: unknown) =>
      [...readList<BorrowingRecord>(res)].sort(
        (a, b) => Number(isCompletedBorrowing(a)) - Number(isCompletedBorrowing(b))
      ),
    retry: false,
  });

  // Portfolio assets
  const { coins: portfolioResponse } = usePortfolioWs({ coins: true });

  const { mutate: closeOrder, isPending: closeOrderPending } = useMutation({
    mutationFn: (param: string | { id: string; market?: string; source?: string }) => {
      const orderId = typeof param === "string" ? param : param.id;
      const source = typeof param === "object" ? param.source : undefined;
      if (source === "spot_oco") return tradingService.cancelSpotOCO(orderId);
      if (source === "margin_conditional") return tradingService.cancelMarginConditionalOrder(orderId);
      const orderMarket = (typeof param === "object" && param.market ? param.market : market).toLowerCase();
      if (orderMarket === "futures") return tradingService.cancelFuturesOrder(orderId);
      if (orderMarket === "margin") return tradingService.closeMarginOrder(orderId);
      return cancelSpotOrderWs(orderId);
    },
    onSuccess: (_res, param) => {
      successNotification(t("orderCancelled"));
      const orderId = typeof param === "string" ? param : param.id;
      removeOpenOrder(queryClient, orderId);
    queryClient.invalidateQueries({ queryKey: tradingKeys.spotOcos("open") });
    queryClient.invalidateQueries({ queryKey: tradingKeys.marginConditionalOrders });
    queryClient.invalidateQueries({ queryKey: ["futures-open-orders"] });
    queryClient.invalidateQueries({ queryKey: ["futures-executions"] });
    queryClient.invalidateQueries({ queryKey: [ORDER_HISTORY_QUERY_KEY] });
    refreshBalances();
  },
  onError: (e) => errorMessageHandler(e),
});

const { mutate: cancelAllOrders, isPending: cancelAllPending } = useMutation({
    mutationFn: () => {
      const sym = hideOtherPairs ? selectedPair : undefined;
      if (selectedMarket === "futures") return tradingService.cancelAllFuturesOrders(sym);
      if (selectedMarket === "margin") return tradingService.cancelAllMarginOrders(sym);
      if (selectedMarket === "spot") return tradingService.cancelAllSpotOrders(sym);
      return Promise.allSettled([
        tradingService.cancelAllSpotOrders(sym),
        tradingService.cancelAllMarginOrders(sym),
        tradingService.cancelAllFuturesOrders(sym),
      ]);
    },
    onSuccess: () => {
      successNotification(t("allOpenOrdersCancelled"));
      (openOrders ?? []).forEach((order: any) => {
        if (order?.id) removeOpenOrder(queryClient, String(order.id));
      });
      queryClient.invalidateQueries({ queryKey: ["open-orders"] });
      queryClient.invalidateQueries({ queryKey: tradingKeys.spotOcos("open") });
      queryClient.invalidateQueries({ queryKey: tradingKeys.marginConditionalOrders });
      queryClient.invalidateQueries({ queryKey: [ORDER_HISTORY_QUERY_KEY] });
      refreshBalances();
    },
    onError: (e) => errorMessageHandler(e),
  });

  // Batch cancel selected spot/futures orders. Both gateways cancel per symbol,
  // so we group the selection by market + pair and fire one request per group.
  const { mutate: cancelSelectedOrders, isPending: cancelSelectedPending } = useMutation({
    mutationFn: async (orders: any[]) => {
      const groups = new Map<string, { market: string; symbol: string; ids: string[] }>();
      for (const order of orders) {
        if (!order?.id) continue;
        const symbol = getOrderPair(order);
        if (!symbol) continue;
        const orderMarket = getOrderMarket(order).toLowerCase();
        if (!["spot", "futures", "margin"].includes(orderMarket)) continue;
        const key = `${orderMarket}:${symbol}`;
        const group = groups.get(key) ?? { market: orderMarket, symbol, ids: [] };
        group.ids.push(String(order.id));
        groups.set(key, group);
      }
      if (groups.size === 0) return [];
      const results = await Promise.allSettled(
        Array.from(groups.values()).map((group) => {
          if (group.market === "futures")
            return tradingService.cancelFuturesBatchOrders(group.ids, group.symbol);
          if (group.market === "margin")
            return tradingService.cancelMarginBatchOrders(group.ids, group.symbol);
          return tradingService.cancelSpotBatchOrders(group.ids, group.symbol);
        })
      );
      const failure = results.find((result) => result.status === "rejected");
      if (failure && failure.status === "rejected") throw failure.reason;
      return orders;
    },
    onSuccess: (orders) => {
      successNotification(t("batchCancelled"));
      (orders ?? []).forEach((order: any) => removeOpenOrder(queryClient, String(order.id)));
      queryClient.invalidateQueries({ queryKey: ["open-orders"] });
      queryClient.invalidateQueries({ queryKey: ["futures-open-orders"] });
      queryClient.invalidateQueries({ queryKey: ["futures-executions"] });
      queryClient.invalidateQueries({ queryKey: [ORDER_HISTORY_QUERY_KEY] });
      refreshBalances();
    },
    onError: (e) => errorMessageHandler(e),
  });

  // Position close: futures via the WS contract action, margin via the
  // client-orchestrated opposing-order + repay flow.
  const [closingPositionIds, setClosingPositionIds] = useState<Set<string>>(new Set());
  const { mutate: closePosition } = useMutation({
    mutationFn: async (row: PositionRow) => {
      if (row.market === "margin") {
        return tradingService.closeMarginPosition({
          base: row.base,
          quote: row.quote,
          side: row.isLong ? "buy" : "sell",
          quantity: row.size,
          lotSize: precision?.lotSize,
          quantityPrecision: precision?.quantityPrecision,
        });
      }
      // Futures: cancel resting orders for the pair first so a leftover
      // limit cannot fill after the close and reopen the position.
      try {
        await tradingService.cancelAllFuturesOrders(row.pair);
      } catch {
        // Best effort — proceed with the close regardless.
      }
      return closeFuturesPositionWs(row.id);
    },
    onSuccess: (res: any, row) => {
      refreshPositions();
      refreshBalances();
      queryClient.invalidateQueries({ queryKey: ["margin-positions"] });
      queryClient.invalidateQueries({ queryKey: ["open-orders"] });
      queryClient.invalidateQueries({ queryKey: ["futures-open-orders"] });
      queryClient.invalidateQueries({ queryKey: ["futures-executions"] });
      queryClient.invalidateQueries({ queryKey: ["futures-pnl-history"] });
      queryClient.invalidateQueries({ queryKey: [ORDER_HISTORY_QUERY_KEY] });
      if (row.market === "margin") {
        queryClient.invalidateQueries({ queryKey: ["margin-account"] });
        queryClient.invalidateQueries({ queryKey: ["margin-pnl-history"] });
        queryClient.invalidateQueries({ queryKey: ["margin-order-history"] });
        queryClient.invalidateQueries({ queryKey: ["margin-open-orders"] });
        queryClient.invalidateQueries({ queryKey: ["margin-conditional"] });
        if (res?.flipped) {
          errorMessageHandler(
            new Error("Close order created an opposing margin position — please review your open positions.")
          );
          return;
        }
        if (res?.closed === false) {
          errorMessageHandler(
            new Error("Close order submitted, but the margin position is still open.")
          );
          return;
        }
      }
      successNotification(t("positionClosed"));
    },
    onError: (e) => errorMessageHandler(e),
    onSettled: (_data, _error, row) =>
      setClosingPositionIds((current) => {
        const next = new Set(current);
        next.delete(row.key);
        return next;
      }),
  });
  const handleClosePosition = (row: PositionRow) => {
    if (row.market === "futures" && !row.id) return;
    setClosingPositionIds((current) => new Set(current).add(row.key));
    closePosition(row);
  };
  const { mutate: partialClosePosition } = useMutation({
    mutationFn: (data: { positionId: string; close_quantity: string }) =>
      tradingService.partialCloseFuturesPosition(data),
    onSuccess: () => {
      successNotification(t("partialCloseExecuted"));
      refreshPositions();
      refreshBalances();
      queryClient.invalidateQueries({ queryKey: ["futures-open-orders"] });
      queryClient.invalidateQueries({ queryKey: ["futures-executions"] });
      queryClient.invalidateQueries({ queryKey: ["futures-pnl-history"] });
      queryClient.invalidateQueries({ queryKey: [ORDER_HISTORY_QUERY_KEY] });
      modals.closeAll();
    },
    onError: (e) => errorMessageHandler(e),
  });

  const { mutate: editOrderTpsl } = useMutation({
    mutationFn: (data: { id: string; market: string; takeProfit?: number; stopLoss?: number }) => {
      const orderMarket = data.market.toLowerCase();
      if (orderMarket === "futures") {
        return tradingService.editFuturesOrder({ orderId: data.id, takeProfit: data.takeProfit, stopLoss: data.stopLoss });
      }
      if (orderMarket === "margin") {
        return tradingService.editMarginOrder({ orderId: data.id, takeProfit: data.takeProfit, stopLoss: data.stopLoss });
      }
      return tradingService.editSpotOrder({ orderId: data.id, takeProfit: data.takeProfit, stopLoss: data.stopLoss });
    },
    onSuccess: () => {
      successNotification(t("tpSlUpdated"));
      queryClient.invalidateQueries({ queryKey: ["open-orders"] });
      queryClient.invalidateQueries({ queryKey: ["futures-open-orders"] });
      queryClient.invalidateQueries({ queryKey: ["futures-executions"] });
      modals.closeAll();
    },
    onError: (e) => errorMessageHandler(e),
  });

  const { mutate: editOrder } = useMutation({
    mutationFn: (data: {
      id: string;
      market: string;
      price?: number;
      quantity?: number;
      timeInForce?: string;
      postOnly?: boolean;
    }) => {
      const orderMarket = data.market.toLowerCase();
      const payload = {
        orderId: data.id,
        price: data.price,
        quantity: data.quantity,
        timeInForce: data.timeInForce,
        postOnly: data.postOnly,
      };
      if (orderMarket === "futures") return tradingService.editFuturesOrder(payload);
      if (orderMarket === "margin") return tradingService.editMarginOrder(payload);
      return tradingService.editSpotOrder(payload);
    },
    onSuccess: () => {
      successNotification(t("orderModified"));
      refreshBalances();
      queryClient.invalidateQueries({ queryKey: ["open-orders"] });
      queryClient.invalidateQueries({ queryKey: ["futures-open-orders"] });
      queryClient.invalidateQueries({ queryKey: ["futures-executions"] });
      modals.closeAll();
    },
    onError: (e) => errorMessageHandler(e),
  });

  const handleModifyOrder = (order: any) => {
    if (isPendingOrderId(order?.id)) return;
    const orderMarket = getOrderMarket(order);
    const currentPrice = getOrderPrice(order);
    const currentQuantity = getOrderQuantity(order);
    modals.open({
      title: `${t("modifyOrder")} (${getOrderPair(order)})`,
      centered: true,
      children: (
        <ModifyOrderModalForm
          initialPrice={currentPrice != null ? String(currentPrice) : ""}
          initialQuantity={currentQuantity != null ? String(currentQuantity) : ""}
          onSubmit={(price, quantity) => {
            editOrder({
              id: String(order.id),
              market: orderMarket,
              price: price ? Number(price) : undefined,
              quantity: quantity ? Number(quantity) : undefined,
              timeInForce: String(order.timeInForce ?? order.time_in_force ?? "GTC"),
              postOnly: Boolean(order.postOnly ?? order.post_only ?? false),
            });
          }}
        />
      ),
    });
  };

  const handleEditOrderTpsl = (order: any) => {
    if (isPendingOrderId(order?.id)) return;
    const currentTp = order.takeProfit ?? order.take_profit ?? "";
    const currentSl = order.stopLoss ?? order.stop_loss ?? "";
    const orderMarket = getOrderMarket(order);

    modals.open({
      title: `${t("editTpSl")} (${getOrderPair(order)})`,
      centered: true,
      children: (
        <TpslOrderModalForm
          initialTp={currentTp ? String(currentTp) : ""}
          initialSl={currentSl ? String(currentSl) : ""}
          onSubmit={(tp, sl) => {
            editOrderTpsl({
              id: order.id,
              market: orderMarket,
              takeProfit: tp ? Number(tp) : undefined,
              stopLoss: sl ? Number(sl) : undefined,
            });
          }}
        />
      ),
    });
  };
  const { mutate: updatePositionTpsl } = useMutation({
    mutationFn: (data: { positionId: string; take_profit_price?: string; stop_loss_price?: string }) =>
      tradingService.updateFuturesPositionTPSL({
        positionId: data.positionId,
        take_profit_price: data.take_profit_price?.trim() === "" ? 0 : data.take_profit_price,
        stop_loss_price: data.stop_loss_price?.trim() === "" ? 0 : data.stop_loss_price,
      }),
    onSuccess: () => {
      successNotification(t("tpSlUpdated"));
      refreshPositions();
      queryClient.invalidateQueries({ queryKey: ["futures-open-orders"] });
      queryClient.invalidateQueries({ queryKey: ["futures-executions"] });
      modals.closeAll();
    },
    onError: (e) => errorMessageHandler(e),
  });

  const { mutate: toggleAutoAddMargin } = useMutation({
    mutationFn: (data: { positionId?: string; symbol?: string; enabled: boolean }) =>
      tradingService.setFuturesAutoAddMargin(data),
    onSuccess: (_res, vars) => {
      successNotification(`Auto-add margin ${vars.enabled ? "enabled" : "disabled"}`);
      refreshPositions();
    },
    onError: (e) => errorMessageHandler(e),
  });

  const { mutate: addManualMargin } = useMutation({
    mutationFn: (data: { positionId: string; amount: string }) =>
      tradingService.addFuturesManualMargin(data),
    onSuccess: (_res, data) => {
      successNotification(
        Number(data.amount) < 0 ? "Margin removed from position" : "Margin added to position"
      );
      refreshPositions();
      refreshBalances();
    },
    onError: (e) => errorMessageHandler(e),
  });

  const filteredOrders = useMemo(() => {
    const base = [...(openOrders ?? [])];
    const seen = new Set(base.map((o: any) => String(o.id ?? "")).filter(Boolean));
    for (const extra of [...spotOcoOrders, ...marginConditionals]) {
      const id = String((extra as any).id ?? "");
      if (id && seen.has(id)) continue;
      if (id) seen.add(id);
      base.push(extra);
    }
    let filtered = base;

    if (selectedMarket !== "all") {
      filtered = filtered.filter((order: any) => {
        const m = String(order.market_type || order.marketType || order.market || "").toLowerCase();
        return m === selectedMarket;
      });
    }

    if (hideOtherPairs && selectedPair) {
      const normalized = selectedPair.replace("/", "").toUpperCase();
      filtered = filtered.filter((order: any) => {
        const orderPair = getOrderPair(order).replace("/", "").toUpperCase();
        return orderPair === normalized;
      });
    }

    if (selectedInstrument !== "all") {
      filtered = filtered.filter((order: any) => {
        const orderPair = getOrderPair(order);
        return orderPair.includes(selectedInstrument);
      });
    }

    return filtered;
  }, [openOrders, spotOcoOrders, marginConditionals, selectedMarket, hideOtherPairs, selectedPair, selectedInstrument]);

  const openOrderCount = filteredOrders?.length ?? 0;
  const filteredPositions = useMemo(() => {
    const normalize = (value: string) => value.replace(/[/\\\-_\s]/g, "").toUpperCase();
    let rows = allPositions;
    if (selectedMarket !== "all") rows = rows.filter((row) => row.market === selectedMarket);
    if (hideOtherPairs && selectedPair) {
      const current = normalize(selectedPair);
      rows = rows.filter((row) => normalize(row.pair) === current);
    }
    if (selectedInstrument !== "all") rows = rows.filter((row) => row.pair.includes(selectedInstrument));
    return rows;
  }, [allPositions, selectedMarket, hideOtherPairs, selectedPair, selectedInstrument]);
  const positionCount = filteredPositions.length;

  const filteredHistory = useMemo(
    () =>
      filterOrderHistoryRows(allHistoryRows, {
        orderType: activeOrderTypeTab,
        days: historyDays,
        instrument: selectedInstrument,
        hideOtherPairs,
        selectedPair,
        status: historyStatus,
      }),
    [allHistoryRows, activeOrderTypeTab, historyDays, selectedInstrument, hideOtherPairs, selectedPair, historyStatus]
  );

  // Instrument choices come from the pairs actually present in the current tab.
  const instrumentOptions = useMemo(() => {
    const pairs = new Set<string>();
    if (activeMainTab === "positions") allPositions.forEach((row) => pairs.add(row.pair));
    else if (activeMainTab === "order_history") allHistoryRows.forEach((row) => pairs.add(row.pair));
    else (openOrders ?? []).forEach((order: any) => pairs.add(getOrderPair(order)));
    pairs.delete("—");
    if (selectedInstrument !== "all") pairs.add(selectedInstrument);
    return Array.from(pairs).sort();
  }, [activeMainTab, allPositions, allHistoryRows, openOrders, selectedInstrument]);
  const borrowingCount = borrowings.filter((borrow: BorrowingRecord) => !isCompletedBorrowing(borrow)).length;

  const handleCalculator = () => {
    openTradingCalculator(selectedPair, t("tradingCalculator"));
  };

  const openBorrowRepay = (
    initialTab: "borrow" | "repay",
    initialAsset?: string,
    overrides?: { pair?: string; tradeMode?: "cross" | "isolated" }
  ) => {
    const modalPair = overrides?.pair ?? selectedPair;
    const modalTradeMode = overrides?.tradeMode ?? marginMode ?? "cross";
    modals.open({
      ...DEFAULT_MODAL_SETTINGS,
      size: "md",
      centered: true,
      withCloseButton: true,
      styles: MARGIN_TOOL_MODAL_STYLES,
      title: t("borrowRepayMargin"),
      children: <MarginBorrowRepayModal pair={modalPair} tradeMode={modalTradeMode} initialTab={initialTab} initialAsset={initialAsset} onClose={() => modals.closeAll()} />,
    });
  };

  const handleTransferCollateral = () => {
    modals.open({
      ...DEFAULT_MODAL_SETTINGS,
      size: "md",
      centered: true,
      withCloseButton: true,
      styles: MARGIN_TOOL_MODAL_STYLES,
      title: t("transferAssets"),
      children: <MarginTransferModal pair={selectedPair} initialMode={marginMode ?? "cross"} onClose={() => modals.closeAll()} />,
    });
  };

  const openAddMarginConditional = () => {
    modals.open({
      ...DEFAULT_MODAL_SETTINGS,
      size: "sm",
      centered: true,
      styles: MARGIN_TOOL_MODAL_STYLES,
      title: <span className="text-sm font-bold text-white">Place Margin TP / SL</span>,
      children: (
        <MarginTpSlQuickForm
          pair={selectedPair}
          onDone={() => {
            queryClient.invalidateQueries({ queryKey: tradingKeys.marginConditionalOrders });
            modals.closeAll();
          }}
        />
      ),
    });
  };

  return (
    <div className={clsx("flex flex-col bg-[#181a20] rounded overflow-hidden", className)}>
      {/* Margin Trading Info Bar */}
      {market === "margin" && (
        <div className="flex min-w-0 items-center gap-3 border-b border-white/[0.06] px-3 py-2.5 text-xs sm:px-4">
          <div className="min-w-0 flex-1 overflow-x-auto scrollbar-none">
            <div className="flex w-max items-center gap-1.5 whitespace-nowrap text-[10px] text-white/60 sm:gap-2 sm:text-xs">
            <span className="font-semibold text-white/45">{t("marginSteps")}</span>
            <button onClick={handleTransferCollateral} className="text-primary hover:underline">
              {t("transferCollateral")}
            </button>
            <span aria-hidden="true">›</span>
            <button onClick={() => openBorrowRepay("borrow")} className="text-primary hover:underline">
              {t("borrowTrade")}
            </button>
            <button onClick={() => openBorrowRepay("repay")} className="text-white/60 hover:text-white">
              {t("manualRepay")}
            </button>
            </div>
          </div>
          <button type="button" onClick={handleCalculator} aria-label={t("openTradingCalculator")} title={t("calculator")} className="flex shrink-0 items-center gap-1 text-white/60 hover:text-white">
            <MdCalculate size={16} />
            <span className="hidden sm:inline">{t("calculator")}</span>
          </button>
        </div>
      )}

      {/* Main Tabs */}
      <div className="flex items-center border-b border-white/[0.06] shrink-0">
        <div className="flex items-center gap-1 px-4 overflow-x-auto scrollbar-none">
          <Tab active={activeMainTab === "open_orders"} onClick={() => selectMainTab("open_orders")}>
            {t("openOrdersTab")} <span className="text-white/40">({openOrderCount})</span>
          </Tab>
          <Tab active={activeMainTab === "positions"} onClick={() => selectMainTab("positions")}>
            {t("positions")} <span className="text-white/40">({positionCount})</span>
          </Tab>
          <Tab active={activeMainTab === "order_history"} onClick={() => selectMainTab("order_history")}>
            {t("orderHistoryTab")}
          </Tab>
          <Tab active={activeMainTab === "trade_history"} onClick={() => selectMainTab("trade_history")}>
            {t("tradeHistoryTab")}
          </Tab>
          <Tab active={activeMainTab === "assets"} onClick={() => selectMainTab("assets")}>
            {t("assetsTab")}
          </Tab>
          {market === "margin" && (
            <Tab active={activeMainTab === "borrowings"} onClick={() => selectMainTab("borrowings")}>
              {t("borrowingsTab")} <span className="text-white/40">({borrowingCount})</span>
            </Tab>
          )}
          {market === "margin" && (
            <Tab active={activeMainTab === "collateral"} onClick={() => selectMainTab("collateral")}>
              {t("collateral")}
            </Tab>
          )}
          <Tab active={activeMainTab === "tools"} onClick={() => selectMainTab("tools")}>
            {t("toolsTab")} <span className="text-white/40">({activeToolsCount})</span>
          </Tab>
          {market !== "spot" && (
            <Tab active={activeMainTab === "pnl"} onClick={() => selectMainTab("pnl")}>
              {t("pnlTab")}
            </Tab>
          )}
        </div>
      </div>

      {/* Order Type Sub-Tabs (open orders + order history) */}
      {(activeMainTab === "open_orders" || activeMainTab === "order_history") && (
        <div className="flex items-center justify-between px-4 py-2 border-b border-white/[0.06] shrink-0">
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
            <SubTab active={activeOrderTypeTab === "limit_market"} onClick={() => setActiveOrderTypeTab("limit_market")}>
              {t("limitMarketOrders")}
            </SubTab>
            <SubTab active={activeOrderTypeTab === "conditional"} onClick={() => setActiveOrderTypeTab("conditional")}>
              {t("conditional")}
            </SubTab>
            <SubTab active={activeOrderTypeTab === "tpsl"} onClick={() => setActiveOrderTypeTab("tpsl")}>
              {t("tpSl")}
            </SubTab>
            <SubTab active={activeOrderTypeTab === "oco"} onClick={() => setActiveOrderTypeTab("oco")}>
              {t("oco")}
            </SubTab>
          </div>
          <div className="ml-3 flex shrink-0 items-center gap-2">
            {activeMainTab === "order_history" ? (
              <>
                <select
                  aria-label={t("orderHistoryDateRange")}
                  value={historyDays}
                  onChange={(event) => {
                    setHistoryDays(Number(event.currentTarget.value));
                    setHistoryPage(1);
                  }}
                  className="h-8 max-w-[126px] rounded border border-white/10 bg-white/[0.05] px-2 text-xs font-semibold text-white/80 outline-none"
                >
                  {DATE_RANGES.map((range) => (
                    <option key={range.days} value={range.days}>{t(range.labelKey)}</option>
                  ))}
                </select>
                <OrderHistoryShare rows={filteredHistory} />
              </>
            ) : (
              <OpenOrdersShare orders={filteredOrders} />
            )}
            {market === "margin" &&
              activeMainTab === "open_orders" &&
              (activeOrderTypeTab === "conditional" || activeOrderTypeTab === "tpsl") && (
                <button
                  type="button"
                  onClick={openAddMarginConditional}
                  className="rounded border border-primary/40 bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20 transition-colors"
                >
                  + TP/SL
                </button>
              )}
          </div>
        </div>
      )}

      {/* Filters Bar */}
      {(activeMainTab === "open_orders" || activeMainTab === "positions" || activeMainTab === "order_history") && (
        <div className="flex items-center gap-3 px-4 py-2 border-b border-white/[0.06] shrink-0">
          <ResponsiveFilters>
          <select
            value={selectedMarket}
            onChange={(e) => {
              setSelectedMarket(e.target.value as TradingMarketFilter);
              setHistoryPage(1);
            }}
            aria-label={t("market")}
            className="h-6 px-2 text-xs bg-white/[0.05] border border-white/10 rounded text-white/80 outline-none"
          >
            <option value="all">{t("allMarkets")}</option>
            <option value="spot">{t("spot")}</option>
            <option value="margin">{t("margin")}</option>
            <option value="futures">{t("futures")}</option>
          </select>

          <select
            value={selectedInstrument}
            onChange={(e) => setSelectedInstrument(e.target.value)}
            className="h-6 px-2 text-xs bg-white/[0.05] border border-white/10 rounded text-white/80 outline-none"
          >
              <option value="all">{t("allInstruments")}</option>
            {instrumentOptions.map((pair) => (
              <option key={pair} value={pair}>
                {pair}
              </option>
            ))}
          </select>

          {activeMainTab === "order_history" && (
            <select
              value={historyStatus}
              onChange={(e) => {
                setHistoryStatus(e.target.value as StatusFilter);
                setHistoryPage(1);
              }}
              aria-label={t("orderStatus")}
              className="ml-auto h-6 rounded border border-white/10 bg-white/[0.05] px-2 text-xs font-semibold text-primary outline-none"
            >
              <option value="all">{t("allOrders")}</option>
              <option value="closed">{t("closedAll")}</option>
              <option value="FILLED">{t("filled")}</option>
              <option value="CANCELLED">{t("cancelled")}</option>
              <option value="REJECTED">{t("rejected")}</option>
            </select>
          )}
          </ResponsiveFilters>

          {activeMainTab === "open_orders" && openOrderCount > 0 && (
            <button
              type="button"
              onClick={() => cancelAllOrders()}
              disabled={cancelAllPending}
              className="ml-auto flex items-center gap-1.5 rounded border border-error-1/40 bg-error-1/10 px-2.5 py-1 text-xs font-semibold text-error-1 transition-colors hover:bg-error-1/20 disabled:opacity-50"
            >
              {cancelAllPending && <Loader size={11} color="red" />}
              {t("cancelAll")}
            </button>
          )}

          <Popover width={200} position="bottom-end">
            <PopoverTarget>
              <button className={clsx("text-white/40 hover:text-white", activeMainTab !== "order_history" && openOrderCount === 0 && "ml-auto")}>
                <MdMoreVert size={18} />
              </button>
            </PopoverTarget>
            <PopoverDropdown className="!bg-[#1c1e27] !border-white/[0.08] !p-2">
              <Checkbox
                classNames={{
                  label: "!text-xs !text-white/80",
                  input: "!border-white/20 !bg-transparent checked:!bg-primary",
                }}
                label={t("hideOtherPairs")}
                checked={hideOtherPairs}
                onChange={(e) => setHideOtherPairs(e.target.checked)}
              />
            </PopoverDropdown>
          </Popover>
        </div>
      )}

      {/* Trade History filter bar */}
      {activeMainTab === "trade_history" && (
        <div className="flex flex-col border-b border-white/[0.06] shrink-0">
          <div className="flex items-center justify-between px-4 py-2 border-b border-white/[0.04]">
            <select
              aria-label={t("tradeHistoryDateRange")}
              value={tradeHistoryDays}
              onChange={(event) => setTradeHistoryDays(Number(event.currentTarget.value))}
              className="h-8 max-w-[126px] rounded border border-white/10 bg-white/[0.05] px-2 text-xs font-semibold text-white/80 outline-none"
            >
              {DATE_RANGES.map((range) => (
                <option key={range.days} value={range.days}>{t(range.labelKey)}</option>
              ))}
            </select>
            <button
              type="button"
              className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors font-semibold shrink-0"
              onClick={() => openTradingPerformanceModal(market)}
            >
              {t("tradingPerformance")} <MdInfo size={13} className="opacity-60" />
            </button>
          </div>
          {/* Filters row */}
          <div className="flex items-center gap-3 px-4 py-2">
            <Checkbox
              classNames={{ label: "!text-xs !text-white/60", input: "!border-white/20 !bg-transparent checked:!bg-primary" }}
              label={t("allMarkets")}
              checked={tradeHistoryAllMarkets}
              onChange={(e) => setTradeHistoryAllMarkets(e.target.checked)}
            />
            <select
              value={tradeHistoryInstrument}
              onChange={(e) => setTradeHistoryInstrument(e.target.value)}
              className="h-6 px-2 text-xs bg-white/[0.05] border border-white/10 rounded text-white/80 outline-none"
            >
            <option value="all">{t("allInstruments")}</option>
              {Array.from(new Set((tradeHistory ?? []).map((t: any) => t.pair ?? t.symbol ?? "").filter(Boolean))).sort().map((pair) => (
                <option key={String(pair)} value={String(pair)}>{String(pair)}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Content Area */}
      <div className="flex-1 overflow-auto min-h-0">
        {activeMainTab === "open_orders" && activeOrderTypeTab === "oco" && selectedMarket === "spot" ? (
          <SpotOcoPanel pair={hideOtherPairs ? selectedPair : undefined} mobile={mobile} />
        ) : activeMainTab === "open_orders" && selectedMarket === "margin" && activeOrderTypeTab !== "limit_market" ? (
          <MarginConditionalOrdersPanel
            pair={hideOtherPairs ? selectedPair : undefined}
            mobile={mobile}
            kind={activeOrderTypeTab as "conditional" | "tpsl" | "oco"}
          />
        ) : activeMainTab === "open_orders" ? (
          <OpenOrdersTable
            orders={filteredOrders}
            loading={openOrdersLoading}
            onCancel={closeOrder}
            cancelling={closeOrderPending}
            onModifyOrder={handleModifyOrder}
            onEditOrderTpsl={handleEditOrderTpsl}
            onViewDetail={(id: string, orderMarket: string) => {
              const m = orderMarket === "futures" ? "futures" : orderMarket === "margin" || orderMarket === "cross" || orderMarket === "isolated" ? "margin" : "spot";
              openOrderDetailModal(id, m);
            }}
            onBatchCancel={cancelSelectedOrders}
            batchCancelling={cancelSelectedPending}
            orderType={activeOrderTypeTab}
            mobile={mobile}
          />
        ) : null}
        {activeMainTab === "positions" && (
          <PositionsTable
            rows={filteredPositions}
            loading={marginPositionsLoading}
            emptyState={<EmptyState />}
            closingIds={closingPositionIds}
            onClose={handleClosePosition}
            onPartialClose={(positionId, close_quantity) => partialClosePosition({ positionId, close_quantity })}
            onUpdateTpsl={(positionId, take_profit_price, stop_loss_price) =>
              updatePositionTpsl({ positionId, take_profit_price, stop_loss_price })
            }
            onAutoAddMargin={(row, enabled) =>
              toggleAutoAddMargin({ positionId: row.id, symbol: row.pair, enabled })
            }
            onAddManualMargin={(positionId, amount) => addManualMargin({ positionId, amount })}
            mobile={mobile}
          />
        )}
        {activeMainTab === "order_history" && (
          <OrderHistoryTable
            rows={filteredHistory}
            loading={orderHistoryLoading}
            emptyState={<EmptyState />}
            page={historyPage}
            totalPages={historyTotalPages}
            onPage={setHistoryPage}
            mobile={mobile}
          />
        )}
        {activeMainTab === "trade_history" && (
          <TradeHistoryTable
            trades={tradeHistory}
            loading={tradeHistoryLoading}
            mobile={mobile}
            days={tradeHistoryDays}
            allMarkets={tradeHistoryAllMarkets}
            instrument={tradeHistoryInstrument}
            selectedPair={selectedPair}
            market={market}
          />
        )}
        {activeMainTab === "assets" && <AssetsTable assets={portfolioResponse} mobile={mobile} />}
        {activeMainTab === "borrowings" && (
          <BorrowingsTable
            borrowings={borrowings}
            loading={borrowingsLoading}
            onRepay={(borrow: BorrowingRecord) => {
              const recordMode = String(borrow.mode ?? "").toLowerCase();
              openBorrowRepay("repay", getBorrowingAsset(borrow), {
                pair: typeof borrow.pair === "string" ? borrow.pair : undefined,
                tradeMode:
                  recordMode === "isolated" ? "isolated" : recordMode === "cross" ? "cross" : undefined,
              });
            }}
            mobile={mobile}
          />
        )}
        {activeMainTab === "collateral" && market === "margin" && (
          <div className={clsx("overflow-y-auto", mobile ? "p-3" : "p-4")}>
            <MarginCollateralView pair={selectedPair} compact={mobile} />
          </div>
        )}
        {activeMainTab === "tools" &&
          (market === "futures" ? (
            <FuturesToolsPanel
              pair={selectedPair}
              marketPrice={marketPrice}
              rules={precision ?? DEFAULT_MARKET_PRECISION}
              leverage={leverage}
              marginMode={marginMode}
            />
          ) : market === "margin" ? (
            <MarginToolsPanel
              pair={selectedPair}
              marketPrice={marketPrice}
              rules={precision ?? DEFAULT_MARKET_PRECISION}
              leverage={leverage}
              tradeMode={marginMode ?? "cross"}
            />
          ) : (
            <ToolsPanel selectedPair={selectedPair} market={market} />
          ))}
        {activeMainTab === "pnl" && <PnLPanel selectedPair={hideOtherPairs ? selectedPair : undefined} market={market} />}
      </div>
    </div>
  );
}

// Tab Components
function Tab({ active, onClick, children, disabled }: any) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        "flex items-center gap-1 px-3 py-3 text-xs font-semibold transition-colors border-b-2 whitespace-nowrap",
        active ? "border-primary text-primary" : "border-transparent text-white/50 hover:text-white/80",
        disabled && "opacity-40 cursor-not-allowed"
      )}
    >
      {children}
    </button>
  );
}

function SubTab({ active, onClick, children, disabled }: any) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        "px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap",
        active ? "bg-white/10 text-white" : "text-white/50 hover:text-white/80 hover:bg-white/5",
        disabled && "opacity-40 cursor-not-allowed"
      )}
    >
      {children}
    </button>
  );
}

// ─── Mobile card helpers ───────────────────────────────────────────────
function MobileRow({ label, value, valueClass }: { label: string; value: React.ReactNode; valueClass?: string }) {
  return (
    <div className="flex justify-between items-center text-xs">
      <span className="text-white/40 shrink-0">{label}</span>
      <span className={clsx("text-right truncate ml-2", valueClass || "text-white/90")}>{value}</span>
    </div>
  );
}


function ModifyOrderModalForm({
  initialPrice,
  initialQuantity,
  onSubmit,
}: {
  initialPrice: string;
  initialQuantity: string;
  onSubmit: (price: string, quantity: string) => void;
}) {
  const t = useTranslations("Trading");
  const [price, setPrice] = useState(initialPrice);
  const [quantity, setQuantity] = useState(initialQuantity);
  const isPositive = (v: string) => Number.isFinite(Number(v)) && Number(v) > 0;
  const valid = isPositive(price) && isPositive(quantity);
  return (
    <div className="flex min-w-[280px] flex-col gap-3 p-1">
      <NumberInput
        label={t("price")}
        value={price}
        onChange={(value) => setPrice(String(value ?? ""))}
        min={0}
        hideControls
        error={price !== "" && !isPositive(price) ? t("enterValidPrice") : undefined}
      />
      <NumberInput
        label={t("quantity")}
        value={quantity}
        onChange={(value) => setQuantity(String(value ?? ""))}
        min={0}
        hideControls
        error={quantity !== "" && !isPositive(quantity) ? t("quantityMustBeGreaterThanZero") : undefined}
      />
      <button
        type="button"
        disabled={!valid}
        onClick={() => onSubmit(price.trim(), quantity.trim())}
        className="mt-2 h-10 w-full rounded bg-primary text-sm font-semibold text-white transition-opacity disabled:opacity-40"
      >
        {t("confirmUpdate")}
      </button>
    </div>
  );
}

function TpslOrderModalForm({
  initialTp,
  initialSl,
  onSubmit,
}: {
  initialTp: string;
  initialSl: string;
  onSubmit: (takeProfit: string, stopLoss: string) => void;
}) {
  const t = useTranslations("Trading");
  const [takeProfit, setTakeProfit] = useState(initialTp);
  const [stopLoss, setStopLoss] = useState(initialSl);
  const isPrice = (v: string) => v === "" || (Number.isFinite(Number(v)) && Number(v) > 0);
  const valid = isPrice(takeProfit) && isPrice(stopLoss);
  return (
    <div className="flex min-w-[280px] flex-col gap-3 p-1">
      <TextInput
        label={t("takeProfitPrice")}
        placeholder={t("enterTargetPrice")}
        value={takeProfit}
        onChange={(e) => setTakeProfit(e.currentTarget.value)}
        error={!isPrice(takeProfit) ? t("enterValidPrice") : undefined}
      />
      <TextInput
        label={t("stopLossPrice")}
        placeholder={t("enterTriggerPrice")}
        value={stopLoss}
        onChange={(e) => setStopLoss(e.currentTarget.value)}
        error={!isPrice(stopLoss) ? t("enterValidPrice") : undefined}
      />
      <button
        type="button"
        disabled={!valid}
        onClick={() => onSubmit(takeProfit.trim(), stopLoss.trim())}
        className="mt-2 h-10 w-full rounded bg-primary text-sm font-semibold text-white transition-opacity disabled:opacity-40"
      >
        {t("confirmUpdate")}
      </button>
    </div>
  );
}

// Table Components
function OpenOrdersTable({
  orders,
  loading,
  onCancel,
  cancelling,
  onModifyOrder,
  onEditOrderTpsl,
  onViewDetail,
  onBatchCancel,
  batchCancelling,
  orderType,
  mobile,
}: any) {
  const tp = useTranslations("Trading");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const filteredOrders = filterOpenOrdersByType(orders, orderType);
  const selectableOrders = filteredOrders.filter((order: any) => {
    if (!order?.id) return false;
    const orderMarket = getOrderMarket(order).toLowerCase();
    return ["spot", "futures", "margin"].includes(orderMarket);
  });
  const orderIdsKey = selectableOrders.map((order: any) => String(order.id)).join(",");

  useEffect(() => {
    setSelectedIds((current) => {
      const next = new Set<string>();
      selectableOrders.forEach((order: any) => {
        if (current.has(String(order.id))) next.add(String(order.id));
      });
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderIdsKey]);

  const toggleOrder = (id: string) =>
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const allSelectableSelected =
    selectableOrders.length > 0 &&
    selectableOrders.every((order: any) => selectedIds.has(String(order.id)));

  const toggleAllSelectable = () => {
    setSelectedIds(
      allSelectableSelected
        ? new Set()
        : new Set(selectableOrders.map((order: any) => String(order.id)))
    );
  };

  const selectedOrders = filteredOrders.filter((order: any) =>
    selectedIds.has(String(order.id))
  );

  const selectionToolbar =
    selectedOrders.length > 0 && onBatchCancel ? (
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] bg-primary/[0.05] px-4 py-2">
        <span className="text-xs font-medium text-white/55">
          {tp("selectedCount", { count: selectedOrders.length })}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedIds(new Set())}
            className="rounded-lg px-2 py-1 text-2xs font-semibold text-white/50 transition-colors hover:bg-white/[0.06] hover:text-white/80"
          >
            {tp("clearSelection")}
          </button>
          <button
            type="button"
            onClick={() => {
              onBatchCancel(selectedOrders);
              setSelectedIds(new Set());
            }}
            disabled={batchCancelling}
            className="flex items-center gap-1.5 rounded-lg border border-error-1/40 bg-error-1/10 px-2.5 py-1 text-2xs font-bold text-error-1 transition-colors hover:bg-error-1/20 disabled:opacity-50"
          >
            {batchCancelling && <Loader size={10} color="red" />}
            {tp("cancelSelected")}
          </button>
        </div>
      </div>
    ) : null;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader size="sm" color="gray" />
      </div>
    );
  }

  if (!filteredOrders || filteredOrders.length === 0) {
    return <EmptyState />;
  }

  if (mobile) {
    return (
      <div className="flex flex-col">
        {selectionToolbar}
        <div className="flex flex-col divide-y divide-white/[0.04]">
        {filteredOrders.map((order: any, idx: number) => (
          <div key={order.id ?? idx} className="px-4 py-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {order?.id && ["spot", "futures", "margin"].includes(getOrderMarket(order).toLowerCase()) && (
                  <Checkbox
                    size="xs"
                    aria-label={tp("selectAll")}
                    checked={selectedIds.has(String(order.id))}
                    onChange={() => toggleOrder(String(order.id))}
                    classNames={{
                      input: "!border-white/20 !bg-transparent checked:!bg-primary",
                    }}
                  />
                )}
                <span className="font-bold text-sm text-white">{getOrderPair(order)}</span>
                <span className={clsx("text-xs font-bold uppercase", isBuySide(order.side) ? "text-success-5" : "text-error-1")}>{order.side}</span>
                <span className="text-2xs text-white/40 capitalize bg-white/[0.06] px-1.5 py-0.5 rounded">{getOrderTypeLabel(order)}</span>
              </div>
              <div className="flex items-center gap-3">
                {onModifyOrder && order.id && getOrderPrice(order) != null && (
                  <button type="button" onClick={() => onModifyOrder(order)} disabled={isPendingOrderId(order.id)} className="text-xs font-semibold text-white/40 active:text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors">{tp("modifyOrder")}</button>
                )}
                <button onClick={() => onCancel({ id: order.id, market: getOrderMarket(order), source: order._source })} disabled={cancelling || isPendingOrderId(order.id)} className="text-xs font-semibold text-white/40 active:text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors">{tp("cancel")}</button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
              <MobileRow label={tp("price")} value={formatOrderNumber(getOrderPrice(order))} />
              {getTriggerPrice(order) !== null && (
                <MobileRow label={tp("triggerPrice")} value={formatOrderNumber(getTriggerPrice(order))} />
              )}
              <MobileRow label={tp("avgFill")} value={formatOrderNumber(getAvgPrice(order))} />
              <MobileRow label={tp("amount")} value={`${formatOrderNumber(getFilledQuantity(order))} / ${formatOrderNumber(getOrderQuantity(order))}`} />
              <MobileRow
                label={tp("total")}
                value={`${getOrderTotal(order)?.toLocaleString(undefined, { maximumFractionDigits: 2 }) ?? "—"} (${tp("filled")} ${getFilledValue(order) !== null ? formatOrderNumber(getFilledValue(order)) : "—"})`}
              />
              <MobileRow label={tp("fee")} value={getFee(order) ? `${formatOrderNumber(getFee(order))} ${order.feeCurrency ?? ""}`.trim() : "—"} />
              <MobileRow label={tp("status")} value={formatStatus(getOrderStatus(order))} />
              <MobileRow label={tp("time")} value={formatOrderDate(order.createdAt)} />
              <MobileRow label={tp("tpSl")} value={
                <div className="flex items-center gap-1.5 justify-end">
                  <span>{order.takeProfit ? <span className="text-success-6">{formatOrderNumber(order.takeProfit)}</span> : "—"} / {order.stopLoss ? <span className="text-error-1">{formatOrderNumber(order.stopLoss)}</span> : "—"}</span>
                  {onEditOrderTpsl && !isPendingOrderId(order.id) && (
                    <button
                      type="button"
                      onClick={() => onEditOrderTpsl(order)}
                      className="text-white/40 hover:text-white transition-colors"
                      title="Edit TP/SL"
                    >
                      <MdEdit size={12} />
                    </button>
                  )}
                </div>
              } />
            </div>
          </div>
        ))}
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      {selectionToolbar}
      <table className="w-full text-xs">
        <thead className="sticky top-0 bg-[#181a20] z-10">
          <tr className="border-b border-white/[0.06]">
            <th className="w-8 px-3 py-2 text-left align-middle">
              {selectableOrders.length > 0 && (
                <Checkbox
                  size="xs"
                  aria-label={tp("selectAll")}
                  checked={allSelectableSelected}
                  onChange={toggleAllSelectable}
                  classNames={{
                    input: "!border-white/20 !bg-transparent checked:!bg-primary",
                  }}
                />
              )}
            </th>
            <TableHeader>{tp("market")}</TableHeader>
            <TableHeader>{tp("instrument")}</TableHeader>
            <TableHeader>{tp("orderType")}</TableHeader>
            <TableHeader>{tp("direction")}</TableHeader>
            <TableHeader>{tp("orderPrice")}</TableHeader>
            <TableHeader>{tp("filledOrderQuantity")}</TableHeader>
            <TableHeader>{tp("orderValue")}</TableHeader>
            <TableHeader>{tp("tpSl")}</TableHeader>
            <TableHeader>{tp("fee")}</TableHeader>
            <TableHeader>{tp("status")}</TableHeader>
            <TableHeader>{tp("orderTime")}</TableHeader>
            <TableHeader>{tp("orderId")}</TableHeader>
            <TableHeader align="right">{tp("action")}</TableHeader>
          </tr>
        </thead>
        <tbody>
          {filteredOrders.map((order: any, idx: number) => (
            <tr key={order.id ?? idx} className="border-b border-white/[0.02] hover:bg-white/[0.02]">
              <td className="px-3 py-2.5">
                {order?.id && ["spot", "futures", "margin"].includes(getOrderMarket(order).toLowerCase()) ? (
                  <Checkbox
                    size="xs"
                    aria-label={tp("selectAll")}
                    checked={selectedIds.has(String(order.id))}
                    onChange={() => toggleOrder(String(order.id))}
                    classNames={{
                      input: "!border-white/20 !bg-transparent checked:!bg-primary",
                    }}
                  />
                ) : null}
              </td>
              <td className="px-3 py-2.5 text-white/70 capitalize">{getOrderMarket(order)}</td>
              <td className="px-3 py-2.5 font-semibold text-white/90">{getOrderPair(order)}</td>
              <td className="px-3 py-2.5 text-white/70 capitalize">{getOrderTypeLabel(order)}</td>
              <td className="px-3 py-2.5">
                <span className={clsx("font-bold", isBuySide(order.side) ? "text-success-5" : "text-error-1")}>
                  {String(order.side || "").toUpperCase()}
                </span>
              </td>
              <td className="px-3 py-2.5 text-white/90 font-mono">
                <div>{formatOrderNumber(getOrderPrice(order))}</div>
                {getTriggerPrice(order) !== null && (
                  <div className="text-2xs text-white/40">
                    {tp("triggerPrice")}: {formatOrderNumber(getTriggerPrice(order))}
                  </div>
                )}
                {getAvgPrice(order) && String(getAvgPrice(order)) !== String(getOrderPrice(order)) && (
                  <div className="text-2xs text-white/40">{tp("avgPrefix")} {formatOrderNumber(getAvgPrice(order))}</div>
                )}
              </td>
              <td className="px-3 py-2.5 text-white/90 font-mono">
                {formatOrderNumber(getFilledQuantity(order))} / {formatOrderNumber(getOrderQuantity(order))}
              </td>
              <td className="px-3 py-2.5 text-white/90 font-mono">
                <div>{getOrderTotal(order)?.toLocaleString(undefined, { maximumFractionDigits: 2 }) ?? "—"}</div>
                <div className="text-2xs text-white/40">
                  {tp("filled")} {getFilledValue(order) !== null ? formatOrderNumber(getFilledValue(order)) : "—"}
                </div>
              </td>
              <td className="px-3 py-2.5 text-white/70">
                <div className="flex items-center gap-1.5">
                  <span>
                    {order.takeProfit ? <span className="text-success-6">{formatOrderNumber(order.takeProfit)}</span> : "—"}
                    {" / "}
                    {order.stopLoss ? <span className="text-error-1">{formatOrderNumber(order.stopLoss)}</span> : "—"}
                  </span>
                  {onEditOrderTpsl && !isPendingOrderId(order.id) && (
                    <button
                      type="button"
                      onClick={() => onEditOrderTpsl(order)}
                      className="text-white/40 hover:text-white transition-colors p-0.5"
                      title="Edit TP/SL"
                    >
                      <MdEdit size={12} />
                    </button>
                  )}
                </div>
              </td>
              <td className="px-3 py-2.5 text-white/70 font-mono">
                {getFee(order) ? `${formatOrderNumber(getFee(order))} ${order.feeCurrency ?? ""}`.trim() : "—"}
              </td>
              <td className="px-3 py-2.5 text-white/70">{formatStatus(getOrderStatus(order))}</td>
              <td className="px-3 py-2.5 text-white/70 font-mono">{formatOrderDate(order.createdAt)}</td>
              <td className="px-3 py-2.5 text-white/50 font-mono text-2xs">
                {order.id ? (
                  isPendingOrderId(order.id) ? (
                    <span className="text-white/40" title="Waiting for server order id">
                      Pending...
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onViewDetail?.(String(order.id), getOrderMarket(order))}
                      className="hover:text-primary underline decoration-white/20 underline-offset-2 transition-colors"
                      title="Inspect full order details"
                    >
                      {String(order.id).slice(0, 8)}...
                    </button>
                  )
                ) : (
                  "—"
                )}
              </td>
              <td className="px-3 py-2.5 text-right">
                <div className="flex items-center justify-end gap-2">
                  {onModifyOrder && order.id && getOrderPrice(order) != null && (
                    <button
                      onClick={() => onModifyOrder(order)}
                      disabled={isPendingOrderId(order.id)}
                      className="text-xs font-semibold text-white/40 hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      {tp("modifyOrder")}
                    </button>
                  )}
                  <button
                    onClick={() => onCancel({ id: order.id, market: getOrderMarket(order), source: order._source })}
                    disabled={cancelling || isPendingOrderId(order.id)}
                    className="text-xs font-semibold text-white/40 hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    {tp("cancel")}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TradeHistoryTable({
  trades,
  loading,
  mobile,
  days,
  allMarkets = true,
  instrument,
  market,
}: any) {
  const tp = useTranslations("Trading");
  const fmt = (value: unknown, decimals = 6) => {
    const n = Number(value);
    return Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: decimals }) : "—";
  };
  const fmtDate = (value: unknown) => {
    const date = parseDate(value);
    return date ? date.toLocaleString() : "—";
  };
  const first = (trade: any, keys: string[]) => keys.map((k) => trade[k]).find((v) => v !== undefined && v !== null && v !== "");
  const getPair = (t: any) => t.pair ?? (t.base && t.quote ? `${t.base}/${t.quote}` : t.symbol ?? "");

  if (loading) return <div className="flex items-center justify-center py-12"><Loader size="sm" color="gray" /></div>;

  // Apply filters
  const cutoff = Date.now() - (days ?? 7) * 864e5;
  const filtered = (trades ?? []).filter((t: any) => {
    const status = String(t?.status ?? t?.orderStatus ?? "").toUpperCase();
    const execQty = Number(first(t, ["filledQuantity", "filled_quantity", "executedQuantity", "cumExecQty", "fillQty", "fill_qty", "qty"]));
    if (["CANCELLED", "CANCELED", "REJECTED", "EXPIRED", "OPEN", "NEW"].includes(status) && !(Number.isFinite(execQty) && execQty > 0)) {
      return false;
    }
    const timeStr = first(t, ["createdAt", "created_at", "executedAt", "timestamp", "time"]);
    const timeMs = parseDate(timeStr)?.getTime() ?? 0;
    if (timeMs && timeMs < cutoff) return false;
    if (!allMarkets && market) {
      const mkt = String(first(t, ["market", "market_type", "marketType"]) ?? "spot").toLowerCase();
      if (mkt !== String(market).toLowerCase()) return false;
    }
    if (instrument && instrument !== "all") {
      if (!getPair(t).includes(instrument)) return false;
    }
    return true;
  }).sort((a: any, b: any) => {
    const ta = parseDate(first(a, ["createdAt","created_at","executedAt","timestamp","time"]))?.getTime() ?? 0;
    const tb = parseDate(first(b, ["createdAt","created_at","executedAt","timestamp","time"]))?.getTime() ?? 0;
    return tb - ta;
  });

  if (!filtered.length) return <EmptyState message={tp("noTradeHistory")} />;

  const readTradeExecution = (trade: any) => {
    const hasExecId = Boolean(trade?.tradeId ?? trade?.trade_id ?? trade?.execId ?? trade?.fillId);
    const rawFilledQty = Number(first(trade, ["filledQuantity", "filled_quantity", "executedQuantity", "cumExecQty", "fillQty", "fill_qty", "qty"]));
    const filledQty =
      Number.isFinite(rawFilledQty) && rawFilledQty > 0
        ? rawFilledQty
        : hasExecId
          ? Number(first(trade, ["quantity", "amount", "size"]) ?? 0)
          : 0;
    const rawFilledPrice = Number(first(trade, ["filledPrice", "fill_price", "avgPrice", "avg_price", "executionPrice", "execPrice"]));
    const filledPrice =
      Number.isFinite(rawFilledPrice) && rawFilledPrice > 0
        ? rawFilledPrice
        : filledQty > 0 && (hasExecId || Number(trade?.price) > 0)
          ? Number(trade?.price ?? 0)
          : 0;
    const rawFilledVal = Number(first(trade, ["filledValue", "filled_value", "cumExecValue", "executedValue", "quoteAmount", "quote_amount", "total"]));
    const filledValue =
      Number.isFinite(rawFilledVal) && rawFilledVal > 0
        ? rawFilledVal
        : filledQty > 0 && filledPrice > 0
          ? filledPrice * filledQty
          : 0;
    return { filledPrice, filledQty, filledValue };
  };

  if (mobile) {
    return (
      <div className="flex flex-col divide-y divide-white/[0.04]">
        {filtered.map((trade: any, idx: number) => {
          const pair = getPair(trade);
          const side = String(first(trade, ["side","orderSide","direction"]) ?? "").toUpperCase();
          const isBuy = side === "BUY";
          const { filledPrice, filledQty, filledValue } = readTradeExecution(trade);
          const fee = Number(first(trade, ["fee","commission","tradingFee","trading_fee"]));
          const feeAsset = String(first(trade, ["feeAsset","fee_asset","commissionAsset"]) ?? "");
          const closedPnlRaw = first(trade, ["closedPnl","closed_pnl","realizedPnl","realized_pnl","pnl"]);
          const closedPnl = closedPnlRaw === undefined ? null : Number(closedPnlRaw);
          const txId = String(first(trade, ["id","tradeId","trade_id","transactionId","transaction_id","fillId"]) ?? "");
          const time = first(trade, ["createdAt","created_at","executedAt","timestamp","time"]);
          const orderType = String(first(trade, ["orderType","order_type","type"]) ?? "Limit");
          return (
            <div key={txId || idx} className="px-4 py-3 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-white">{pair || "—"}</span>
                  <span className={clsx("text-xs font-bold", isBuy ? "text-[#25AB42]" : "text-[#F6465D]")}>{side || "—"}</span>
                  <span className="text-2xs bg-white/[0.06] px-1.5 py-0.5 rounded text-white/50 capitalize">{orderType}</span>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                <MobileRow label={tp("filledPrice")} value={fmt(filledPrice, 6)} />
                <MobileRow label={tp("filledQty")} value={fmt(filledQty, 6)} />
                <MobileRow label={tp("filledValue")} value={fmt(filledValue, 2)} />
                {Number.isFinite(fee) && fee !== 0 && <MobileRow label={tp("tradingFee")} value={`${fmt(fee, 8)} ${feeAsset}`} />}
                {closedPnl !== null && Number.isFinite(closedPnl) && (
                  <MobileRow
                    label={tp("realizedPnl")}
                    value={`${closedPnl > 0 ? "+" : ""}${fmt(closedPnl, 4)}`}
                  />
                )}
                <MobileRow label={tp("time")} value={fmtDate(time)} />
                {txId && (
                  <div className="col-span-2 flex items-center gap-1 text-2xs text-white/30">
                    <span>ID: {txId.length > 12 ? txId.slice(0, 12) + "…" : txId}</span>
                    <button type="button" onClick={() => navigator.clipboard?.writeText(txId).catch(() => {})}><MdContentCopy size={10} /></button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1100px] text-xs">
        <thead className="sticky top-0 bg-[#181a20] z-10">
          <tr className="border-b border-white/[0.06]">
            <TableHeader>{tp("market")}</TableHeader>
            <TableHeader>{tp("instrument")}</TableHeader>
            <TableHeader>{tp("orderType")}</TableHeader>
            <TableHeader>{tp("direction")}</TableHeader>
            <TableHeader>{tp("filledValue")}</TableHeader>
            <TableHeader>{tp("filledPrice")}</TableHeader>
            <TableHeader>{tp("filledQty")}</TableHeader>
            <TableHeader>{tp("filledType")}</TableHeader>
            <TableHeader>{tp("tradingFees")}</TableHeader>
            <TableHeader>{tp("realizedPnl")}</TableHeader>
            <TableHeader>{tp("transactionTime")}</TableHeader>
            <TableHeader>{tp("transactionId")}</TableHeader>
          </tr>
        </thead>
        <tbody>
          {filtered.map((trade: any, idx: number) => {
            const pair = getPair(trade);
            const mkt = String(first(trade, ["market","market_type"]) ?? "Spot");
            const side = String(first(trade, ["side","orderSide","direction"]) ?? "").toUpperCase();
            const isBuy = side === "BUY" || side === "LONG";
            const orderType = String(first(trade, ["orderType","order_type","type"]) ?? "Limit");
            const filledType = String(first(trade, ["filledType","filled_type","execType","exec_type","tradeType"]) ?? "Normal");
            const { filledPrice, filledQty, filledValue } = readTradeExecution(trade);
            const fee = Number(first(trade, ["fee","commission","tradingFee","trading_fee","feeAmount","fee_amount"]));
            const feeAsset = String(first(trade, ["feeAsset","fee_asset","commissionAsset"]) ?? "");
            const closedPnlRaw = first(trade, ["closedPnl","closed_pnl","realizedPnl","realized_pnl","pnl"]);
            const closedPnl = closedPnlRaw === undefined ? null : Number(closedPnlRaw);
            const txId = String(first(trade, ["id","tradeId","trade_id","transactionId","transaction_id","fillId"]) ?? "");
            const time = first(trade, ["createdAt","created_at","executedAt","timestamp","time"]);
            const [base, quote] = pair.includes("/") ? pair.split("/") : ["", ""];
            return (
              <tr key={txId || idx} className="border-b border-white/[0.02] hover:bg-white/[0.02]">
                <td className="px-3 py-2.5 text-white/70 capitalize">{mkt}</td>
                <td className="px-3 py-2.5 font-semibold text-white/90">{pair || "—"}</td>
                <td className="px-3 py-2.5 text-white/70 capitalize">{orderType}</td>
                <td className="px-3 py-2.5">
                  <span className={clsx("font-bold", isBuy ? "text-[#25AB42]" : "text-[#F6465D]")}>{side || "—"}</span>
                </td>
                <td className="px-3 py-2.5 font-mono text-white/90">
                  {Number.isFinite(filledValue) && filledValue > 0 ? fmt(filledValue, 4) : "—"}
                  {quote && <span className="ml-1 text-white/40">{quote}</span>}
                </td>
                <td className="px-3 py-2.5 font-mono text-white/90">{Number.isFinite(filledPrice) && filledPrice > 0 ? fmt(filledPrice, 6) : "—"}</td>
                <td className="px-3 py-2.5 font-mono text-white/90">
                  {Number.isFinite(filledQty) && filledQty > 0 ? fmt(filledQty, 6) : "—"}
                  {base && <span className="ml-1 text-white/40">{base}</span>}
                </td>
                <td className="px-3 py-2.5 text-white/70 capitalize">{filledType}</td>
                <td className="px-3 py-2.5 font-mono text-white/70">
                  {Number.isFinite(fee) && fee !== 0 ? <>{fmt(fee, 8)}{feeAsset && <span className="ml-1 text-white/40">{feeAsset}</span>}</> : "-"}
                </td>
                <td className={clsx("px-3 py-2.5 font-mono", closedPnl !== null && Number.isFinite(closedPnl) ? (closedPnl >= 0 ? "text-[#25AB42]" : "text-[#F6465D]") : "text-white/40")}>
                  {closedPnl !== null && Number.isFinite(closedPnl) ? `${closedPnl > 0 ? "+" : ""}${fmt(closedPnl, 4)}` : "-"}
                </td>
                <td className="px-3 py-2.5 font-mono text-white/70 whitespace-nowrap">{fmtDate(time)}</td>
                <td className="px-3 py-2.5">
                  {txId ? (
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(txId).catch(() => {})}
                      title={tp("idClickToCopy", { id: txId })}
                      className="inline-flex items-center gap-1 font-mono text-white/60 hover:text-white transition-colors"
                    >
                      {txId.length > 12 ? txId.slice(0, 12) + "…" : txId}
                      <MdContentCopy size={11} className="text-white/30" />
                    </button>
                  ) : "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function AssetsTable({ assets, mobile }: any) {
  const tp = useTranslations("Trading");
  if (!assets || assets.length === 0) {
    return <EmptyState message={tp("noAssetsFound")} />;
  }

  if (mobile) {
    return (
      <div className="flex flex-col divide-y divide-white/[0.04]">
        {assets.map((asset: any, idx: number) => {
          const spot = Number(asset.spotBalance ?? asset.free ?? 0);
          const margin = Number(asset.marginBalance ?? 0);
          const locked = Number(asset.locked ?? 0);
          const available = spot - locked;
          const usdValue = Number(asset.usdValue ?? 0);
          if (spot === 0 && margin === 0 && locked === 0) return null;
          return (
            <div key={asset.symbol ?? idx} className="px-4 py-3 flex flex-col gap-2">
              <span className="font-bold text-sm text-white">{asset.symbol}</span>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                <MobileRow label={tp("spot")} value={spot.toLocaleString(undefined, { maximumFractionDigits: 6 })} />
                <MobileRow label={tp("available")} value={available.toLocaleString(undefined, { maximumFractionDigits: 6 })} />
                <MobileRow label={tp("inOrder")} value={locked.toLocaleString(undefined, { maximumFractionDigits: 6 })} />
                <MobileRow label={tp("usdValue")} value={`$${usdValue.toFixed(2)}`} />
                {margin > 0 && <MobileRow label={tp("margin")} value={margin.toLocaleString(undefined, { maximumFractionDigits: 6 })} />}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead className="sticky top-0 bg-[#181a20] z-10">
          <tr className="border-b border-white/[0.06]">
            <TableHeader>{tp("asset")}</TableHeader>
            <TableHeader>{tp("spotBalance")}</TableHeader>
            <TableHeader>{tp("marginBalance")}</TableHeader>
            <TableHeader>{tp("available")}</TableHeader>
            <TableHeader>{tp("inOrder")}</TableHeader>
            <TableHeader>{tp("usdValue")}</TableHeader>
          </tr>
        </thead>
        <tbody>
          {assets.map((asset: any, idx: number) => {
            const spot = Number(asset.spotBalance ?? asset.free ?? 0);
            const margin = Number(asset.marginBalance ?? 0);
            const locked = Number(asset.locked ?? 0);
            const available = spot - locked;
            const usdValue = Number(asset.usdValue ?? 0);

            if (spot === 0 && margin === 0 && locked === 0) return null;

            return (
              <tr key={asset.symbol ?? idx} className="border-b border-white/[0.02] hover:bg-white/[0.02]">
                <td className="px-3 py-2.5 font-semibold text-white/90">{asset.symbol}</td>
                <td className="px-3 py-2.5 font-mono text-white/90">{spot.toLocaleString(undefined, { maximumFractionDigits: 8 })}</td>
                <td className="px-3 py-2.5 font-mono text-white/90">{margin.toLocaleString(undefined, { maximumFractionDigits: 8 })}</td>
                <td className="px-3 py-2.5 font-mono text-white/90">{available.toLocaleString(undefined, { maximumFractionDigits: 8 })}</td>
                <td className="px-3 py-2.5 font-mono text-white/70">{locked.toLocaleString(undefined, { maximumFractionDigits: 8 })}</td>
                <td className="px-3 py-2.5 font-mono text-white/90">${usdValue.toFixed(2)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function BorrowingsTable({ borrowings, loading, onRepay, mobile }: {
  borrowings: BorrowingRecord[];
  loading: boolean;
  onRepay: (borrow: BorrowingRecord) => void;
  mobile: boolean;
}) {
  const tp = useTranslations("Trading");
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader size="sm" color="gray" />
      </div>
    );
  }

  if (!borrowings || borrowings.length === 0) {
    return <EmptyState message={tp("noBorrowings")} />;
  }

  const assetOf = (b: any) => b.base ?? b.asset ?? b.symbol ?? b.coin ?? "—";
  const num = (value: any, fallback = 0) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed.toLocaleString("en-US", { maximumFractionDigits: 8 }) : fallback.toLocaleString("en-US", { maximumFractionDigits: 8 });
  };
  const borrowedOf = (b: any) => num(b.borrowAmount ?? b.amount ?? b.borrowed ?? b.principal);
  const interestOf = (b: any) => num(b.interestAccrued ?? b.interest);
  const totalDebtOf = (b: any) => {
    const explicit = b.totalDebt ?? b.debt;
    if (explicit !== undefined && explicit !== null && Number.isFinite(Number(explicit))) return num(explicit);
    return num(Number(b.borrowAmount ?? b.amount ?? b.borrowed ?? 0) + Number(b.interestAccrued ?? b.interest ?? 0));
  };

  if (mobile) {
    return (
      <div className="flex flex-col divide-y divide-white/[0.04]">
        {borrowings.map((borrow: any, idx: number) => (
          <div key={borrow.id ?? idx} className="px-4 py-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-white">{assetOf(borrow)}</span>
              {isCompletedBorrowing(borrow) ? (
                <span className="rounded-full bg-success-6/15 px-2 py-1 text-[10px] font-semibold text-success-6">
                  {tp("repaid")}
                </span>
              ) : (
                <button type="button" onClick={() => onRepay(borrow)} className="text-xs font-semibold text-primary">
                  {tp("repay")}
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
              <MobileRow label={tp("borrowed")} value={borrowedOf(borrow)} />
              <MobileRow label={tp("interest")} value={interestOf(borrow)} />
              <MobileRow label={tp("totalDebt")} value={totalDebtOf(borrow)} />
              <MobileRow label={tp("time")} value={borrow.createdAt ? new Date(borrow.createdAt).toLocaleDateString() : "—"} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead className="sticky top-0 bg-[#181a20] z-10">
          <tr className="border-b border-white/[0.06]">
            <TableHeader>{tp("asset")}</TableHeader>
            <TableHeader>{tp("borrowed")}</TableHeader>
            <TableHeader>{tp("interest")}</TableHeader>
            <TableHeader>{tp("totalDebt")}</TableHeader>
            <TableHeader>{tp("time")}</TableHeader>
            <TableHeader align="right">{tp("action")}</TableHeader>
          </tr>
        </thead>
        <tbody>
          {borrowings.map((borrow: any, idx: number) => (
            <tr key={borrow.id ?? idx} className="border-b border-white/[0.02] hover:bg-white/[0.02]">
              <td className="px-3 py-2.5 font-semibold text-white/90">{assetOf(borrow)}</td>
              <td className="px-3 py-2.5 font-mono text-white/90">{borrowedOf(borrow)}</td>
              <td className="px-3 py-2.5 font-mono text-white/70">{interestOf(borrow)}</td>
              <td className="px-3 py-2.5 font-mono text-white/90">{totalDebtOf(borrow)}</td>
              <td className="px-3 py-2.5 text-white/70 font-mono">
                {borrow.createdAt ? new Date(borrow.createdAt).toLocaleString() : "—"}
              </td>
              <td className="px-3 py-2.5 text-right">
                {isCompletedBorrowing(borrow) ? (
                  <span className="rounded-full bg-success-6/15 px-2 py-1 text-[10px] font-semibold text-success-6">
                    {tp("repaid")}
                  </span>
                ) : (
                  <button type="button" onClick={() => onRepay(borrow)} className="text-xs font-semibold text-white/70 hover:text-primary">
                    {tp("repay")}
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ToolsPanel({ selectedPair, market }: { selectedPair: string; market: TradingMarket }) {
  const tp = useTranslations("Trading");
  const qc = useQueryClient();
  const botMarket = market === "futures" ? "futures" : "spot";
  const { data: bots = [], isLoading } = useQuery({
    queryKey: botKeys.activeBots(botMarket),
    queryFn: () => botService.getActiveBots(botMarket),
    select: (res: unknown) => readList<Record<string, any>>(res),
    retry: false,
    throwOnError: false,
  });

  const { mutate: stopBot, isPending: stopping } = useMutation({
    mutationFn: (botId: string) => botService.stopBot(botId),
    onSuccess: () => {
      successNotification("Trading bot stopped");
      qc.invalidateQueries({ queryKey: botKeys.activeBots(botMarket) });
    },
    onError: (err) => errorMessageHandler(err),
  });

  return (
    <div className="flex flex-col gap-3 p-4 text-xs text-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
        <div className="text-white/60">Active automated strategies & account tools</div>
        <div className="flex items-center gap-2">
          {isUnifiedCollateralEnabled() && (
            <button
              type="button"
              onClick={() => openUnifiedAccountModal()}
              className="rounded border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-white/85 hover:bg-white/[0.08]"
            >
              Unified Collateral
            </button>
          )}
          {market === "futures" && (
            <button
              type="button"
              onClick={() => openFuturesRiskSpecsModal(selectedPair)}
              className="rounded border border-white/15 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-white/85 hover:bg-white/[0.08]"
            >
              Risk Limits & ADL
            </button>
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader size="sm" color="gray" />
        </div>
      ) : bots.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 gap-2">
          <MdInfo size={28} className="text-white/20" />
          <p className="text-xs text-white/40">{tp("noActiveTools")}</p>
          <p className="text-xs text-white/30 max-w-md text-center">{tp("toolsDescription")}</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.06] text-white/40">
              <tr>
                <TableHeader>Strategy</TableHeader>
                <TableHeader>Pair</TableHeader>
                <TableHeader>Invested</TableHeader>
                <TableHeader>PnL</TableHeader>
                <TableHeader>Status</TableHeader>
                <TableHeader align="right">{tp("action")}</TableHeader>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {bots.map((bot: any, idx: number) => (
                <tr key={bot.id ?? idx} className="hover:bg-white/[0.02]">
                  <td className="px-3 py-2 font-semibold text-white capitalize">{bot.strategy ?? "Grid"}</td>
                  <td className="px-3 py-2">{bot.pair ?? "—"}</td>
                  <td className="px-3 py-2 font-mono">{bot.investmentAmount ?? 0} {bot.asset ?? ""}</td>
                  <td className={clsx("px-3 py-2 font-mono font-semibold", Number(bot.pnl ?? 0) >= 0 ? "text-success-6" : "text-error-1")}>
                    {Number(bot.pnl ?? 0) >= 0 ? "+" : ""}{Number(bot.pnl ?? 0).toFixed(2)}
                  </td>
                  <td className="px-3 py-2 capitalize text-white/70">{bot.status ?? "active"}</td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      disabled={stopping || bot.status === "stopped"}
                      onClick={() => stopBot(String(bot.id))}
                      className="text-xs font-semibold text-white/50 hover:text-error-1 disabled:opacity-40"
                    >
                      Stop
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function PnLPanel({ selectedPair, market = "spot" }: { selectedPair?: string; market?: TradingMarket }) {
  const tp = useTranslations("Trading");
  const [selectedRow, setSelectedRow] = useState<PnlHistoryRecord | null>(null);
  const [pnlRange, setPnlRange] = useState<"7" | "30" | "90" | "all">("all");
  const [pnlSide, setPnlSide] = useState<"all" | "buy" | "sell">("all");
  const { data: pnlData = [], isLoading } = useQuery({
    queryKey:
      market === "futures"
        ? tradingKeys.futuresPnlHistory(selectedPair)
        : market === "margin"
        ? tradingKeys.marginPnlHistory(selectedPair)
        : tradingKeys.spotPnlHistory(selectedPair),
    queryFn: () => {
      if (market === "futures") return tradingService.futuresPnlHistory({ symbol: selectedPair });
      if (market === "margin") return tradingService.marginPnlHistory({ symbol: selectedPair });
      return tradingService.spotPnlHistory({ symbol: selectedPair });
    },
    select: (res: any) => {
      const rows = res?.data ?? res ?? [];
      return Array.isArray(rows) ? rows : [];
    },
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader size="sm" color="yellow" />
      </div>
    );
  }

  const marketTitle = market === "futures" ? tp("futures") : market === "margin" ? tp("margin") : tp("spot");

  if (!pnlData.length) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-3">
        <MdInfo size={32} className="text-white/20" />
        <p className="text-xs text-white/40">{tp("noPnlRecords", { market: marketTitle })}</p>
        <p className="text-xs text-white/30 max-w-md text-center">
          {tp("pnlDescription", { market: marketTitle })}
        </p>
      </div>
    );
  }

  const rangeCutoff = pnlRange === "all" ? null : Date.now() - Number(pnlRange) * 86_400_000;
  const filteredPnlData = pnlData.filter((row: any) => {
    if (pnlSide !== "all") {
      const side = String(row.side ?? "").toLowerCase();
      const isBuy = side === "buy" || side === "long";
      if (pnlSide === "buy" && !isBuy) return false;
      if (pnlSide === "sell" && isBuy) return false;
    }
    if (rangeCutoff !== null) {
      const date = parseDate(row.createdAt ?? row.closedAt ?? row.updatedAt ?? row.time);
      if (!date || date.getTime() < rangeCutoff) return false;
    }
    return true;
  });

  return (
    <>
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-3 py-2 text-xs">
      <div className="flex items-center gap-1">
        {(["7", "30", "90", "all"] as const).map((range) => (
          <button
            key={range}
            type="button"
            onClick={() => setPnlRange(range)}
            className={clsx(
              "rounded-md px-2 py-1 text-2xs font-semibold transition-colors",
              pnlRange === range ? "bg-primary/20 text-primary" : "text-white/45 hover:bg-white/[0.05] hover:text-white/80"
            )}
          >
            {range === "all" ? "All" : `${range}D`}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1">
        {(["all", "buy", "sell"] as const).map((side) => (
          <button
            key={side}
            type="button"
            onClick={() => setPnlSide(side)}
            className={clsx(
              "rounded-md px-2 py-1 text-2xs font-semibold capitalize transition-colors",
              pnlSide === side ? "bg-white/[0.12] text-white" : "text-white/45 hover:bg-white/[0.05] hover:text-white/80"
            )}
          >
            {side === "all" ? "All sides" : side === "buy" ? "Long/Buy" : "Short/Sell"}
          </button>
        ))}
      </div>
    </div>
    {filteredPnlData.length === 0 ? (
      <div className="flex flex-col items-center justify-center gap-2 py-12">
        <MdInfo size={28} className="text-white/20" />
        <p className="text-xs text-white/40">No PnL records match the selected filters.</p>
      </div>
    ) : (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1120px] text-left text-xs">
        <thead className="border-b border-white/[0.06] bg-white/[0.02]">
          <tr>
            <TableHeader>{tp("date")}</TableHeader>
            <TableHeader>{tp("pair")}</TableHeader>
            <TableHeader>{tp("side")}</TableHeader>
            <TableHeader align="right">{tp("entryPrice")}</TableHeader>
            <TableHeader align="right">{tp("exitPrice")}</TableHeader>
            <TableHeader align="right">{tp("closedQty")}</TableHeader>
            <TableHeader align="right">{tp("entryValue")}</TableHeader>
            <TableHeader align="right">{tp("exitValue")}</TableHeader>
            <TableHeader align="right">{tp("fee")}</TableHeader>
            <TableHeader align="right">{tp("realizedPnl")}</TableHeader>
            <TableHeader>{tp("status")}</TableHeader>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.04]">
          {filteredPnlData.map((row: any, i: number) => {
            const pairDetails = getPnlPairDetails(row);
            const rawPnl = row.closedPnl ?? row.pnl ?? row.realizedPnl ?? row.profit;
            const parsedPnl = rawPnl === null || rawPnl === undefined || rawPnl === "" ? NaN : Number(rawPnl);
            const pnl = Number.isFinite(parsedPnl) ? parsedPnl : null;
            const isProfit = (pnl ?? 0) >= 0;
            const date = parseDate(row.createdAt ?? row.updatedAt ?? row.time);
            const { pair, base, quote } = pairDetails;
            const entryPrice = row.avgEntryPrice ?? row.entryPrice;
            const exitPrice = row.avgExitPrice ?? row.avgPrice ?? row.price;
            const closedQuantity = row.closedSize ?? row.cumExecQty ?? row.quantity ?? row.amount;
            const entryValue = getPnlEntryValue(row);
            const exitValue = row.cumExitValue ?? row.cumExecValue;
            const fee = row.cumExecFee ?? row.fee;
            const feeCurrency = String(row.feeCurrency || quote || "").trim();
            const status = row.orderStatus || row.status || row.execType || "—";
            const closedNum = Number(closedQuantity ?? 0);
            const exitValNum = Number(exitValue ?? 0);
            const maxRefVal = Math.max(Math.abs(entryValue ?? 0), Math.abs(exitValNum));
            const anomalousPnl =
              pnl !== null &&
              ((Number.isFinite(closedNum) && closedNum > 0 && closedNum <= 1e-6 && Math.abs(pnl) > 1) ||
                (maxRefVal > 0 && Math.abs(pnl) > maxRefVal * 5));
            return (
              <tr
                key={row.id ?? i}
                role="button"
                tabIndex={0}
                aria-label={`${pair} ${tp("realizedPnl")}`}
                onClick={() => setSelectedRow(row)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelectedRow(row);
                  }
                }}
                className="cursor-pointer hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary-strong"
              >
                <td className="whitespace-nowrap px-3 py-2 text-white/50">
                  {date ? date.toLocaleString(undefined, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—"}
                </td>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-white">{pair}</td>
                <td className={clsx("px-3 py-2 font-bold", ["BUY", "LONG"].includes(String(row.side ?? "").toUpperCase()) ? "text-buy" : "text-sell")}>
                  {String(row.side ?? "—").toUpperCase()}
                </td>
                <td className="px-3 py-2 text-right font-mono text-white/90">{formatPnlNumber(entryPrice, 2)}</td>
                <td className="px-3 py-2 text-right font-mono text-white/90">{formatPnlNumber(exitPrice, 2)}</td>
                <td className="px-3 py-2 text-right font-mono text-white/90">
                  {formatPnlNumber(closedQuantity)} <span className="text-white/40">{base}</span>
                </td>
                <td className="px-3 py-2 text-right font-mono text-white/90">
                  {formatPnlNumber(entryValue, 2)} <span className="text-white/40">{quote}</span>
                </td>
                <td className="px-3 py-2 text-right font-mono text-white/90">
                  {formatPnlNumber(exitValue, 2)} <span className="text-white/40">{quote}</span>
                </td>
                <td className="px-3 py-2 text-right font-mono text-white/70">
                  {formatPnlNumber(fee, 8)} <span className="text-white/40">{feeCurrency}</span>
                </td>
                <td className={clsx("whitespace-nowrap px-3 py-2 text-right font-mono font-bold", pnl === null ? "text-white/50" : isProfit ? "text-buy" : "text-sell")}>
                  {pnl === null ? "—" : `${isProfit ? "+" : ""}${formatPnlNumber(pnl)}`}
                  {pnl !== null && <span className="ml-1 text-white/40">{quote}</span>}
                  {anomalousPnl && (
                    <span
                      title="Reported PnL is unusually large relative to closed size/notional"
                      className="ml-1.5 rounded bg-amber-500/15 px-1 py-0.5 text-[10px] font-semibold text-amber-300"
                    >
                      Check
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-white/60">{status}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    )}
    <PnlDetailsModal row={selectedRow} market={market} onClose={() => setSelectedRow(null)} />
    </>
  );
}

function PnlDetailsModal({
  row,
  market,
  onClose,
}: {
  row: PnlHistoryRecord | null;
  market: TradingMarket;
  onClose: () => void;
}) {
  const tp = useTranslations("Trading");
  if (!row) return null;

  const { pair, base, quote } = getPnlPairDetails(row);
  const rawPnl = row.closedPnl ?? row.pnl ?? row.realizedPnl ?? row.profit;
  const parsedPnl = rawPnl === null || rawPnl === undefined || rawPnl === "" ? NaN : Number(rawPnl);
  const pnl = Number.isFinite(parsedPnl) ? parsedPnl : null;
  const isProfit = (pnl ?? 0) >= 0;
  const side = String(row.side ?? "—").toUpperCase();
  const date = parseDate(row.createdAt ?? row.updatedAt ?? row.time);
  const quantity = row.closedSize ?? row.cumExecQty ?? row.quantity ?? row.amount;
  const feeCurrency = String(row.feeCurrency || quote || "").trim();
  const leverageValue = String(row.leverageValue ?? "").trim();
  const marketTitle = market === "futures" ? tp("futures") : market === "margin" ? tp("margin") : tp("spot");
  const details: [string, string][] = [
    [tp("market"), marketTitle],
    [tp("side"), side],
    [tp("date"), date ? date.toLocaleString() : "—"],
    [tp("entryPrice"), formatPnlNumber(row.avgEntryPrice ?? row.entryPrice, 2)],
    [tp("exitPrice"), formatPnlNumber(row.avgExitPrice ?? row.avgPrice ?? row.price, 2)],
    [tp("closedQty"), `${formatPnlNumber(quantity)}${base ? ` ${base}` : ""}`],
    [tp("entryValue"), `${formatPnlNumber(getPnlEntryValue(row), 2)}${quote ? ` ${quote}` : ""}`],
    [tp("exitValue"), `${formatPnlNumber(row.cumExitValue ?? row.cumExecValue, 2)}${quote ? ` ${quote}` : ""}`],
    [tp("fee"), `${formatPnlNumber(row.cumExecFee ?? row.fee, 8)}${feeCurrency ? ` ${feeCurrency}` : ""}`],
    [tp("leverage"), leverageValue ? `${leverageValue}x` : "—"],
    [tp("status"), String(row.orderStatus || row.status || row.execType || "—")],
  ];

  return (
    <Modal
      opened
      onClose={onClose}
      title={`${tp("pnlTab")} · ${pair}`}
      centered
      size="lg"
      styles={{
        content: { backgroundColor: "#181a20", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px", color: "white" },
        header: { backgroundColor: "#181a20", color: "white" },
        body: { backgroundColor: "#181a20", padding: "16px 20px 20px" },
      }}
    >
      <div className="space-y-5">
        <div className="flex items-start justify-between gap-4 rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
          <div>
            <p className="text-xs text-white/50">{tp("realizedPnl")}</p>
            <p className={clsx("mt-1 font-mono text-2xl font-bold", pnl === null ? "text-white/50" : isProfit ? "text-buy" : "text-sell")}>
              {pnl === null ? "—" : `${isProfit ? "+" : ""}${formatPnlNumber(pnl)}${quote ? ` ${quote}` : ""}`}
            </p>
            <p className="mt-1 text-xs text-white/50">{side}</p>
          </div>
          <PnlShare row={row} market={market} />
        </div>
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {details.map(([label, value]) => (
            <div key={label} className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
              <dt className="text-[11px] text-white/45">{label}</dt>
              <dd className="mt-1 break-words text-sm font-medium text-white/90">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Modal>
  );
}

function formatPnlNumber(value: unknown, digits = 6) {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  return Number.isFinite(number)
    ? number.toLocaleString(undefined, { maximumFractionDigits: digits })
    : "—";
}

function TableHeader({ children, align = "left" }: { children: React.ReactNode; align?: "left" | "right" | "center" }) {
  return (
    <th className={clsx("px-3 py-2 text-white/40 font-medium uppercase text-2xs tracking-wide", `text-${align}`)}>
      {children}
    </th>
  );
}

function EmptyState({ message }: { message?: string }) {
  const tp = useTranslations("Trading");
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <svg width="84" height="92" viewBox="0 0 84 92" fill="none" className="opacity-60">
        <rect width="23" height="74" rx="1" transform="matrix(-1 0 0 1 53 9)" fill="url(#paint0_linear)" />
        <rect opacity="0.41" x="17" y="39" width="4" height="19" transform="rotate(180 17 39)" fill="url(#paint1_linear)" />
        <rect opacity="0.41" width="4" height="15" transform="matrix(-1 0 0 1 71 56)" fill="url(#paint2_linear)" />
        <path d="M51.6118 27H19V60.3582C19 63.4741 21.5259 66 24.6418 66H58.4775L55.45 64.6792C52.9147 63.573 51.2857 61.0589 51.3122 58.2929L51.6118 27Z" fill="#16171A" stroke="#71757A" />
        <path d="M59.5074 34.2344H64.9999V58.4667C64.9999 62.2498 62.2217 65.4589 58.4775 66.0005V66.0005" stroke="#71757A" />
        <rect x="25.8506" y="35.3945" width="18.5957" height="7" stroke="#F7A600" />
        <line x1="25.8506" y1="53.9902" x2="45.1063" y2="53.9902" stroke="#F7A600" />
        <line x1="25.8506" y1="48.9727" x2="45.1063" y2="48.9727" stroke="#F7A600" />
        <defs>
          <linearGradient id="paint0_linear" x1="7.82979" y1="158.355" x2="8.80749" y2="3.73347" gradientUnits="userSpaceOnUse">
            <stop offset="0.190594" stopColor="#F7A600" />
            <stop offset="1" stopColor="#F7A600" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="paint1_linear" x1="18.3617" y1="79.6587" x2="18.7323" y2="39.9605" gradientUnits="userSpaceOnUse">
            <stop offset="0.190594" stopColor="#F7A600" />
            <stop offset="1" stopColor="#F7A600" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="paint2_linear" x1="1.3617" y1="32.099" x2="1.59269" y2="0.757234" gradientUnits="userSpaceOnUse">
            <stop offset="0.190594" stopColor="#F7A600" />
            <stop offset="1" stopColor="#F7A600" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
      <span className="text-xs font-medium text-white/30">{message ?? tp("noAvailableData")}</span>
    </div>
  );
}

function MarginTpSlQuickForm({
  pair,
  onDone,
}: {
  pair: string;
  onDone: () => void;
}) {
  const [kind, setKind] = useState<"tp" | "sl">("tp");
  const [side, setSide] = useState<"sell" | "buy">("sell");
  const [triggerPrice, setTriggerPrice] = useState("");
  const [limitPrice, setLimitPrice] = useState("");
  const [quantity, setQuantity] = useState("");

  const { mutate, isPending } = useMutation({
    mutationFn: () => {
      const payload = {
        symbol: pair,
        order_side: side,
        order_type: (limitPrice.trim() ? "limit" : "market") as "limit" | "market",
        trigger_price: triggerPrice.trim(),
        quantity: quantity.trim(),
        ...(limitPrice.trim() ? { limit_price: limitPrice.trim() } : {}),
      };
      return kind === "tp"
        ? tradingService.placeMarginTP(payload)
        : tradingService.placeMarginSL(payload);
    },
    onSuccess: (res: any) => {
      const body = res?.data && typeof res.data === "object" ? res.data : res;
      if (res?.success === false || res?.status === false || body?.success === false || body?.status === false) {
        const msg = body?.message ?? body?.error ?? res?.message ?? res?.error ?? "Conditional order was rejected";
        errorMessageHandler(new Error(String(msg)));
        return;
      }
      successNotification(`Margin ${kind.toUpperCase()} conditional order placed`);
      onDone();
    },
    onError: (err) => errorMessageHandler(err),
  });

  const valid = Number(triggerPrice) > 0 && Number(quantity) > 0;

  return (
    <div className="flex flex-col gap-3 text-xs text-white">
      <div className="grid grid-cols-2 gap-2">
        {(["tp", "sl"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={clsx(
              "rounded py-1.5 font-semibold",
              kind === k ? "bg-primary/20 text-primary" : "bg-white/[0.05] text-white/60"
            )}
          >
            {k === "tp" ? "Take Profit" : "Stop Loss"}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        {(["sell", "buy"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSide(s)}
            className={clsx(
              "rounded py-1.5 font-semibold capitalize",
              side === s ? "bg-white/15 text-white" : "bg-white/[0.04] text-white/50"
            )}
          >
            {s}
          </button>
        ))}
      </div>
      <TextInput
        label="Trigger Price"
        placeholder="e.g. 95000"
        value={triggerPrice}
        onChange={(e) => setTriggerPrice(e.currentTarget.value)}
      />
      <TextInput
        label="Limit Price (optional — Market if blank)"
        placeholder="Optional limit price"
        value={limitPrice}
        onChange={(e) => setLimitPrice(e.currentTarget.value)}
      />
      <TextInput
        label="Quantity"
        placeholder="e.g. 0.01"
        value={quantity}
        onChange={(e) => setQuantity(e.currentTarget.value)}
      />
      <button
        type="button"
        disabled={!valid || isPending}
        onClick={() => mutate()}
        className="mt-1 h-9 rounded bg-primary text-xs font-bold text-white disabled:opacity-40"
      >
        {isPending ? "Submitting..." : `Place Margin ${kind.toUpperCase()}`}
      </button>
    </div>
  );
}
