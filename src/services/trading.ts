import { api } from "../lib/axios";
import type { OrderHistoryStatus } from "../lib/order-ws";
import { ApiResponse } from "../types/api";
import { OrderBooksResponse } from "../types/trading";

export type OrderSide = "buy" | "sell";
export type TradingMarket = "spot" | "margin" | "futures";
export type TradingMarketFilter = TradingMarket | "all";
export type SpotOrderType = "buy_limit" | "sell_limit" | "buy_stop" | "sell_stop" | "market";
export type FuturesOrderType =
  | "market"
  | "limit"
  | "stop"
  | "stop_market"
  | "stop_limit"
  | "take_profit"
  | "take_profit_market"
  | "take_profit_limit"
  | "stop_buy"
  | "stop_sell";

const slashSymbol = (base: string, quote: string) => `${base}/${quote}`.toUpperCase();
// Favorites endpoints expect a `BASE-QUOTE` identifier (e.g. BTC-USDT), not a
// slash-separated pair. Normalise whatever pair format the UI hands us.
const favoriteSymbol = (symbol: string) =>
  String(symbol ?? "")
    .trim()
    .toUpperCase()
    .replace(/[\s/_:]+/g, "-");
const filterOrdersByPair = (orders: any[], pair?: string) => {
  if (!pair) return orders;
  const normalizedPair = pair.replace("/", "").toUpperCase();
  return orders.filter((order: any) => {
    const orderPair =
      order.pair ||
      order.symbol ||
      (order.base && order.quote ? `${order.base}/${order.quote}` : "");
    return String(orderPair).replace("/", "").toUpperCase() === normalizedPair;
  });
};

function extractMarginPositions(payload: unknown): Record<string, unknown>[] {
  let current = payload;

  for (let depth = 0; depth < 3; depth += 1) {
    if (Array.isArray(current)) {
      return current.filter(
        (position) => position !== null && typeof position === "object" && !Array.isArray(position)
      ) as Record<string, unknown>[];
    }

    if (!current || typeof current !== "object") break;
    const record = current as Record<string, unknown>;
    const positions = record.positions ?? record.margin_positions ?? record.open_positions;
    if (positions === null) return [];
    if (Array.isArray(positions)) {
      return positions.filter(
        (position) => position !== null && typeof position === "object" && !Array.isArray(position)
      ) as Record<string, unknown>[];
    }
    current = record.data;
  }

  return [];
}

export const tradingKeys = {
  orderBooks: ["order-books"],
  openOrders: (pair?: string, market?: TradingMarketFilter) =>
    market ? ["open-orders", pair, market] : ["open-orders", pair],
  orderHistory: (market?: TradingMarket, pair?: string) => ["order-history", market, pair],
  // In tradingKeys:
  unifiedOrderHistory: (marketType?: string, page?: number) => ["unified-order-history", marketType, page],
  tradeHistory: (market?: TradingMarket, pair?: string) => ["trade-history", market, pair],
  spotRecentTrades: (symbol?: string) => ["spot-recent-trades", symbol],
  spotTradesByPair: (pair: string, limit?: number) => ["spot-trades-by-pair", pair, limit],
  spotOcoById: (id: string) => ["spot-oco", id],
  klineData: (symbol: string, interval: string, market?: string) => ["kline", symbol, interval, market],
  gainersLosers: ["gainers-losers"],
  spotPrice: (symbol: string) => ["spot-price", symbol],
  spotOcos: (status?: string) => ["spot-ocos", status],
  spotOrderById: (id: string) => ["spot-order", id],
  spotPnlHistory: (symbol?: string) => ["spot-pnl-history", symbol],
  userFeeTier: ["user-fee-tier"] as const,
  newListings: (limit?: number) => ["new-listings", limit],
  futuresMarkets: ["futures-markets"] as const,
  futuresFundingRate: (pair: string) => ["futures-funding-rate", pair],
  futuresPositionMode: ["futures-position-mode"] as const,
  futuresMarginMode: ["futures-margin-mode"],
  futuresLeverage: ["futures-leverage"],
  futuresAutoAddMargin: (symbol?: string, positionId?: string) =>
    ["futures-auto-add-margin", symbol, positionId],
  futuresRiskLimit: (symbol?: string) => ["futures-risk-limit", symbol],
  futuresInsurance: (coin?: string) => ["futures-insurance", coin],
  futuresAdl: ["futures-adl"] as const,
  futuresRecentTrades: (symbol?: string, limit?: number) => ["futures-recent-trades", symbol, limit],
  futuresTradesByPair: (pair: string, limit?: number) => ["futures-trades-by-pair", pair, limit],
  futuresExecutions: (symbolOrParams?: string | Record<string, unknown>) =>
    ["futures-executions", symbolOrParams],
  futuresOrderById: (id: string) => ["futures-order", id],
  marginOrderHistory: ["margin-order-history"],
  marginOpenOrders: ["margin-open-orders"],
  marginOrderById: (id: string) => ["margin-order", id],
  marginBorrowHistory: ["margin-borrow-history"],
  marginLiquidationHistory: ["margin-liquidation-history"],
  marginSettings: ["margin-settings"] as const,
  marginLeverages: ["margin-leverages"],
  marginCollateral: ["margin-collateral"] as const,
  marginTransactions: (page?: number) => ["margin-transactions", page],
  marginCapitalFlow: (typeOrParams?: string | Record<string, unknown>, coin?: string) =>
    typeof typeOrParams === "object"
      ? ["margin-capital-flow", typeOrParams]
      : ["margin-capital-flow", typeOrParams, coin],
  marginConditional: ["margin-conditional"] as const,
  marginConditionalOrders: ["margin-conditional"] as const,
  marginTradesByPair: (pair: string, limit?: number) => ["margin-trades-by-pair", pair, limit],
  marginPnlHistory: (symbol?: string) => ["margin-pnl-history", symbol],
  futuresPnlHistory: (symbol?: string) => ["futures-pnl-history", symbol],
  unifiedAccount: ["unified-account"] as const,
  unifiedTradesHistory: (params?: Record<string, unknown>) => ["unified-trades-history", params],
  convertHistory: ["convert-history"],
  fiatOrderHistory: ["fiat-order-history"],
  listedTokens: (params?: { query?: string; page?: number; limit?: number; isTradable?: boolean }) => ["listed-tokens", params],
  listedCurrencies: ["listed-currencies"],
} as const;

/**
 * One leg of a `POST trading/spot/batch` request. The gateway expects the
 * `symbol` as a slash pair (e.g. `BTC/USDT`); `price` is only meaningful for
 * non-market legs.
 */
export interface SpotBatchOrderInput {
  symbol: string;
  side: "BUY" | "SELL";
  type: "MARKET" | "LIMIT" | "STOP";
  price?: number;
  quantity: number;
  takeProfit?: number;
  stopLoss?: number;
}

/** Body accepted by `POST trading/spot/pre_check`. */
export interface SpotPreCheckInput {
  symbol: string;
  side: "BUY" | "SELL";
  /** Lower-case order type, per the gateway contract (`limit` / `market` / `stop`). */
  type: "limit" | "market" | "stop";
  price: number;
  quantity: number;
}

/** One leg of a `POST trading/futures/batch` request (1–20 orders). */
export type FuturesPositionMode = "one_way" | "hedge";

export interface FuturesBatchOrderInput {
  pair: string;
  side: "buy" | "sell";
  type: FuturesOrderType;
  price?: number;
  triggerPrice?: number;
  quantity: number;
  leverage?: number;
  marginMode?: "cross" | "isolated";
  positionMode?: FuturesPositionMode;
  timeInForce?: "GTC" | "IOC" | "FOK";
  postOnly?: boolean;
  reduceOnly?: boolean;
  takeProfit?: number;
  stopLoss?: number;
}

/** Body accepted by `POST trading/futures/pre_check`. */
export interface FuturesPreCheckInput {
  pair: string;
  side: "buy" | "sell";
  type: FuturesOrderType;
  price?: number;
  triggerPrice?: number;
  quantity: number;
  leverage?: number;
  marginMode?: "cross" | "isolated";
  positionMode?: FuturesPositionMode;
  timeInForce?: "GTC" | "IOC" | "FOK";
  postOnly?: boolean;
  reduceOnly?: boolean;
  takeProfit?: number;
  stopLoss?: number;
}

/** One leg of a `POST trading/margin/batch` request. */
export interface MarginBatchOrderInput {
  symbol: string;
  side: "BUY" | "SELL";
  type: "limit" | "market";
  price?: number;
  quantity: number;
  leverage?: number;
  takeProfit?: number;
  stopLoss?: number;
}

/** Body accepted by `POST trading/margin/pre_check`. */
export interface MarginPreCheckInput {
  symbol: string;
  side: "BUY" | "SELL";
  type: "limit" | "market";
  price?: number;
  quantity: number;
  leverage?: number;
}

/** Body accepted by `POST trading/margin/tp` and `POST trading/margin/sl`. */
export interface MarginConditionalOrderInput {
  symbol: string;
  order_side: "BUY" | "SELL";
  order_type: "MARKET" | "LIMIT";
  trigger_price: string;
  quantity: string;
  limit_price: string;
}

/** Amend payload accepted by PATCH trading/{spot,margin,futures}/orders/:id. */
export interface OrderAmendInput {
  orderId: string;
  price?: number | string;
  quantity?: number | string;
  triggerPrice?: number | string;
  takeProfit?: number | string;
  stopLoss?: number | string;
  timeInForce?: string;
  postOnly?: boolean;
}

/**
 * The gateway binds camelCase numeric fields. Empty / non-numeric values are
 * dropped so they never overwrite an existing level; 0 clears TP/SL.
 */
function buildOrderAmendBody(data: OrderAmendInput): Record<string, number | string | boolean> {
  const body: Record<string, number | string | boolean> = {};
  const put = (key: string, value: number | string | undefined) => {
    if (value === undefined || value === null || value === "") return;
    const n = Number(value);
    if (Number.isFinite(n) && n >= 0) body[key] = n;
  };
  put("price", data.price);
  put("quantity", data.quantity);
  put("triggerPrice", data.triggerPrice);
  put("takeProfit", data.takeProfit);
  put("stopLoss", data.stopLoss);
  if (data.timeInForce) body.timeInForce = data.timeInForce;
  if (typeof data.postOnly === "boolean") body.postOnly = data.postOnly;
  return body;
}

export const tradingService = {
  getFavorites: async () => {
    const response = await api.get("trading/favorites");
    return response.data;
  },

  addFavorite: async (symbol: string) => {
    const response = await api.post(`trading/favorites/${encodeURIComponent(favoriteSymbol(symbol))}`);
    const body = response.data;
    if (body?.status === false || body?.success === false) {
      throw new Error(body?.error || body?.message || body?.data?.message || "Failed to add favorite");
    }
    return body;
  },

  removeFavorite: async (symbol: string) => {
    const response = await api.delete(`trading/favorites/${encodeURIComponent(favoriteSymbol(symbol))}`);
    const body = response.data;
    if (body?.status === false || body?.success === false) {
      throw new Error(body?.error || body?.message || body?.data?.message || "Failed to remove favorite");
    }
    return body;
  },

  orderBooks: async (symbol = "BTC/USDT", depth = 50): Promise<ApiResponse<OrderBooksResponse>> => {
    const response = await api.get("trading/spot/orderbook", { params: { symbol, depth } });
    return response.data;
  },

  spotOrderBook: async (symbol: string, depth = 50) => {
    const response = await api.get("trading/spot/orderbook", { params: { symbol, depth } });
    return response.data;
  },

  marketOrderHistory: async (
    market: TradingMarket,
    params?: { pair?: string; page?: number; limit?: number; status?: string }
  ) => {
    const response = await api.get(`trading/${market}/order_history`, { params });
    return response.data;
  },

  tradeHistory: async (market: TradingMarketFilter, params?: { symbol?: string; page?: number; limit?: number }) => {
    const response = await api.get("trading/history", { params: { market_type: market, ...params } });
    return response.data;
  },

  /** 30-day volume, VIP fee tier, maker/taker bps and LIM discount status. */
  userFeeTier: async () => {
    const response = await api.get("trading/user_fee_tier");
    return response.data;
  },

  /** Unified execution history across spot, margin and futures. */
  unifiedTradesHistory: async (params?: {
    market_type?: "spot" | "margin" | "futures" | "all";
    page?: number;
    limit?: number;
  }) => {
    const response = await api.get("trading/trades/history", { params });
    return response.data;
  },

  /** Recently listed trading pairs with 24h metrics. */
  newListings: async (limitOrParams?: number | { page?: number; limit?: number }) => {
    const params = typeof limitOrParams === "number" ? { limit: limitOrParams } : limitOrParams;
    const response = await api.get("trading/new_listings", { params });
    return response.data;
  },

  // ─── Spot ────────────────────────────────────────────────────────────────
  placeLimitOrder: async (data: {
    side: OrderSide;
    base: string;
    quote: string;
    type: "buy_limit" | "sell_limit";
    price: number;
    quantity: number;
    takeProfit?: number;
    stopLoss?: number;
  }) => {
    const endpoint = data.side === "buy" ? "trading/spot/buy_limit" : "trading/spot/sell_limit";
    const response = await api.post(endpoint, {
      symbol: slashSymbol(data.base, data.quote),
      side: data.side.toUpperCase(),
      type: "LIMIT",
      quantity: Number(data.quantity),
      price: Number(data.price),
      ...(data.takeProfit !== undefined ? { takeProfit: Number(data.takeProfit) } : {}),
      ...(data.stopLoss !== undefined ? { stopLoss: Number(data.stopLoss) } : {}),
    });
    return response.data;
  },

  placeStopOrder: async (data: {
    side: OrderSide;
    base: string;
    quote: string;
    type: "buy_stop" | "sell_stop";
    stopPrice: number;
    quantity: number;
    stopOrderType?: "market" | "limit";
    price?: number;
    takeProfit?: number;
    stopLoss?: number;
  }) => {
    const endpoint = data.side === "buy" ? "trading/spot/buy_stop" : "trading/spot/sell_stop";
    const stopOrderType = data.stopOrderType ?? (data.price && data.price > 0 ? "limit" : "market");
    const response = await api.post(endpoint, {
      symbol: slashSymbol(data.base, data.quote),
      side: data.side.toUpperCase(),
      type: data.type,
      quantity: Number(data.quantity),
      triggerPrice: Number(data.stopPrice),
      stopOrderType,
      ...(stopOrderType === "limit" && data.price && data.price > 0 ? { price: Number(data.price) } : {}),
      ...(data.takeProfit !== undefined ? { takeProfit: Number(data.takeProfit) } : {}),
      ...(data.stopLoss !== undefined ? { stopLoss: Number(data.stopLoss) } : {}),
    });
    return response.data;
  },

  placeMarketOrder: async (data: {
    side: OrderSide;
    base: string;
    quote: string;
    type: "market";
    quantity: number;
    price?: number; // required by backend for max-notional validation on market orders
    takeProfit?: number;
    stopLoss?: number;
  }) => {
    const endpoint = data.side === "buy" ? "trading/spot/buy" : "trading/spot/sell";
    const response = await api.post(endpoint, {
      symbol: slashSymbol(data.base, data.quote),
      side: data.side.toUpperCase(),
      type: "MARKET",
      quantity: Number(data.quantity),
      ...(data.price && data.price > 0 ? { price: Number(data.price) } : {}),
      ...(data.takeProfit !== undefined ? { takeProfit: Number(data.takeProfit) } : {}),
      ...(data.stopLoss !== undefined ? { stopLoss: Number(data.stopLoss) } : {}),
    });
    return response.data;
  },

  closeSpotOrder: async (orderId: string, symbol?: string) => {
    const response = await api.post("trading/spot/close_order", {
      orderId,
      ...(symbol ? { symbol } : {}),
    });
    return response.data;
  },

  spotOrderStatus: async (orderId: string) => {
    const response = await api.get(`trading/transactions/spot/${orderId}`);
    return response.data;
  },

  // ─── Margin ──────────────────────────────────────────────────────────────
  getMarginAccount: async () => {
    const response = await api.get("trading/margin/account");
    return response.data;
  },
  createMarginAccount: async () => {
    const response = await api.post("trading/margin/account");
    return response.data;
  },

  placeMarginLimitOrder: async (data: {
    side: OrderSide;
    base: string;
    quote: string;
    type: "buy_limit" | "sell_limit";
    price: number;
    quantity: number;
    leverage: number;
  }) => {
    const endpoint = data.side === "buy" ? "trading/margin/buy_limit" : "trading/margin/sell_limit";
    const response = await api.post(endpoint, {
      symbol: slashSymbol(data.base, data.quote),
      side: data.side.toUpperCase(),
      type: "LIMIT",
      quantity: Number(data.quantity),
      price: Number(data.price),
      leverage: data.leverage,
    });
    return response.data;
  },

  placeMarginMarketOrder: async (data: {
    side: OrderSide;
    base: string;
    quote: string;
    type: "market";
    quantity: number;
    leverage?: number;
    price?: number; // forwarded for backend max-notional validation
    reduceOnly?: boolean;
  }) => {
    const endpoint = data.side === "buy" ? "trading/margin/buy" : "trading/margin/sell";
    const response = await api.post(endpoint, {
      symbol: slashSymbol(data.base, data.quote),
      side: data.side.toUpperCase(),
      type: "MARKET",
      quantity: Number(data.quantity),
      ...(data.leverage !== undefined ? { leverage: data.leverage } : {}),
      ...(data.price && data.price > 0 ? { price: Number(data.price) } : {}),
      ...(data.reduceOnly ? { reduceOnly: true } : {}),
    });
    return response.data;
  },

  placeMarginStopOrder: async (data: {
    side: OrderSide;
    base: string;
    quote: string;
    type: "buy_stop" | "sell_stop";
    stopPrice: number | string;
    quantity: number | string;
    orderType?: "limit" | "market" | "stop_limit" | "stop_market";
    limitPrice?: number | string;
    leverage?: number;
  }) => {
    const endpoint = data.side === "buy" ? "trading/margin/buy_stop" : "trading/margin/sell_stop";
    const order_type = data.orderType ?? (data.limitPrice ? "stop_limit" : "stop_market");
    const response = await api.post(endpoint, {
      symbol: slashSymbol(data.base, data.quote),
      order_type,
      trigger_price: String(data.stopPrice),
      quantity: String(data.quantity),
      ...(data.limitPrice !== undefined && data.limitPrice !== "" ? { limit_price: String(data.limitPrice) } : {}),
    });
    return response.data;
  },

  closeMarginOrder: async (orderId: string) => {
    const response = await api.delete(`trading/margin/orders/${orderId}`);
    return response.data;
  },

  editMarginOrder: async (data: OrderAmendInput) => {
    const body = buildOrderAmendBody(data);
    const { orderId } = data;
    const response = await api.patch(`trading/margin/orders/${orderId}`, body);
    return response.data;
  },

  cancelAllMarginOrders: async (symbol?: string) => {
    const response = await api.post("trading/margin/cancel_all", null, {
      params: symbol ? { symbol } : {},
    });
    return response.data;
  },

  marginBalance: async () => {
    const response = await api.get("wallet/balance/margin");
    return response.data;
  },

  marginPnlHistory: async (params?: { symbol?: string; page?: number; limit?: number }) => {
    const response = await api.get("trading/margin/pnl_history", { params });
    return response.data;
  },

  marginPositions: async () => {
    const response = await api.get("trading/margin/account");
    return extractMarginPositions(response.data);
  },

  setMarginLeverage: async (max_leverage: number) => {
    const response = await api.put("trading/margin/leverage", { max_leverage });
    return response.data;
  },

  setMarginMode: async (mode: "cross" | "isolated") => {
    const response = await api.put("trading/margin/mode", { mode });
    return response.data;
  },

  /** POST trading/margin/isolated/transfer — move collateral in/out of an isolated pair. */
  marginIsolatedTransfer: async (data: {
    symbol: string;
    asset: string;
    amount: number | string;
    direction: "to_isolated" | "to_cross";
  }) => {
    const body = {
      symbol: data.symbol,
      asset: data.asset,
      amount: String(data.amount),
      direction: data.direction,
    };
    const res = await api.post("trading/margin/isolated/transfer", body);
    return res.data;
  },

  borrowMargin: async (data: { asset: string; amount: number; symbol: string }) => {
    const response = await api.post("trading/margin/borrow", {
      asset: data.asset,
      amount: data.amount,
      symbol: data.symbol,
    });
    return response.data;
  },

  repayMargin: async (data: { asset: string; amount: number; symbol: string }) => {
    const response = await api.post("trading/margin/repay", {
      asset: data.asset,
      amount: data.amount,
      symbol: data.symbol,
    });
    return response.data;
  },

  /**
   * Close a Margin position. Margin has no native close endpoint, so this is
   * the same two-step flow the exchange UIs use: place an opposing MARKET order
   * to unwind the spot balance, then repay the borrowed asset (unless auto-repay
   * is enabled and the backend already settled the debt).
   *
   *   long  (borrowed quote, bought base) → SELL base, then repay quote debt
   *   short (borrowed base, sold for quote) → BUY base, then repay base debt
   */
  closeMarginPosition: async (data: {
    base: string;
    quote: string;
    side: string;
    quantity: number;
    lotSize?: number;
    quantityPrecision?: number;
  }) => {
    const isLong = /^(buy|long)$/i.test(String(data.side ?? ""));
    const closingSide: OrderSide = isLong ? "sell" : "buy";
    // Send the exact recorded position quantity with reduceOnly: the
    // backend exempts position-derived quantities (>6dp, net of fees)
    // from pair precision and clamps to the open position. Snapping
    // down to 6dp here previously left dust behind and could still be
    // rejected when the snap step was unavailable.
    const exactQty = Number(data.quantity);
    if (!Number.isFinite(exactQty) || exactQty <= 0) {
      throw new Error("Position size is too small to close at market (dust below 6-decimal precision).");
    }

    // Cancel resting orders for this pair first so a leftover limit
    // cannot fill after the close and reopen the position.
    try {
      await tradingService.cancelAllMarginOrdersByPair(`${data.base}/${data.quote}`);
    } catch {
      // Best effort: the reduce-only market close below is still safe.
    }

    const orderRes = await tradingService.placeMarginMarketOrder({
      side: closingSide,
      base: data.base,
      quote: data.quote,
      type: "market",
      quantity: exactQty,
      reduceOnly: true,
    });
    if (orderRes?.status === false || orderRes?.success === false) {
      const errorMsg =
        orderRes?.error || orderRes?.message || orderRes?.data?.message || orderRes?.data?.error;
      throw new Error(errorMsg || "Failed to place margin close order");
    }

    const verifyPositionState = async () => {
      const pairKey = `${data.base}${data.quote}`.toUpperCase();
      const positions = await tradingService.marginPositions().catch(() => []);
      const matching = positions.filter((p: any) => {
        const pPair = String(p?.pair ?? p?.symbol ?? `${p?.base ?? ""}${p?.quote ?? ""}`)
          .replace(/[/\\\-_\s]/g, "")
          .toUpperCase();
        return pPair === pairKey && Math.abs(Number(p?.quantity ?? p?.size ?? 0)) > 1e-6;
      });
      const sameSideStillOpen = matching.some((p: any) =>
        isLong ? /^(buy|long)$/i.test(String(p?.side ?? "")) : /^(sell|short)$/i.test(String(p?.side ?? ""))
      );
      const flipped =
        !sameSideStillOpen &&
        matching.some((p: any) =>
          isLong ? /^(sell|short)$/i.test(String(p?.side ?? "")) : /^(buy|long)$/i.test(String(p?.side ?? ""))
        );
      return { closed: !sameSideStillOpen && !flipped, flipped };
    };

    const settings = await tradingService.fetchMarginSettings();
    const autoRepay = Boolean(
      settings?.auto_repay_enabled ??
        settings?.autoRepayEnabled ??
        settings?.data?.auto_repay_enabled ??
        settings?.data?.autoRepayEnabled
    );
    if (autoRepay) {
      const state = await verifyPositionState();
      return { repayed: false, reason: "auto_repay" as const, ...state };
    }

    const debtAsset = isLong ? data.quote : data.base;

    // The market order needs a moment to settle before the proceeds are
    // available to repay with. Retry a couple of times, re-reading the debt.
    let debt = 0;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const account = await tradingService.getMarginAccount();
      const assets = account?.assets ?? account?.data?.assets ?? account?.data?.data?.assets ?? [];
      const row = Array.isArray(assets)
        ? assets.find(
            (a: any) => String(a?.asset ?? "").toUpperCase() === debtAsset.toUpperCase()
          )
        : undefined;
      debt = Number(row?.borrowed ?? 0) + Number(row?.interest ?? 0);
      if (!(debt > 0)) break;

      try {
        const repayRes = await tradingService.repayMargin({
          asset: debtAsset,
          amount: debt,
          symbol: `${data.base}/${data.quote}`,
        });
        if (repayRes?.status === false || repayRes?.success === false) {
          const errorMsg =
            repayRes?.error || repayRes?.message || repayRes?.data?.message || repayRes?.data?.error;
          throw new Error(errorMsg || "Repay failed");
        }
        const state = await verifyPositionState();
        return { repayed: true, ...state };
      } catch (err) {
        if (attempt === 2) throw err;
        await new Promise((resolve) => setTimeout(resolve, 800));
      }
    }

    const state = await verifyPositionState();
    return { repayed: false, reason: "no_debt" as const, ...state };
  },

  marginOrderHistory: async (params?: {
    status?: OrderHistoryStatus;
    symbol?: string;
    page?: number;
    limit?: number;
    startTime?: number;
    endTime?: number;
  }) => {
    const response = await api.get("trading/margin/order_history", {
      params: {
        ...(params?.status ? { status: params.status } : {}),
        ...(params?.symbol ? { symbol: params.symbol } : {}),
        ...(params?.page ? { page: params.page } : {}),
        ...(params?.limit ? { limit: params.limit } : {}),
        ...(params?.startTime ? { startTime: params.startTime } : {}),
        ...(params?.endTime ? { endTime: params.endTime } : {}),
      },
    });
    return response.data;
  },

  marginTradeHistory: async () => {
    return tradingService.tradeHistory("margin");
  },

  fetchMarginOpenOrders: async (params?: { pair?: string }) => {
    const response = await api.get("trading/margin/orders", {
      params: {
        status: "open",
        ...(params?.pair ? { symbol: params.pair } : {}),
      }
    });
    if (!Array.isArray(response.data?.data)) return response.data;
    return { ...response.data, data: filterOrdersByPair(response.data.data, params?.pair) };
  },

  marginBorrowHistory: async () => {
    const response = await api.get("trading/margin/borrow_history");
    return response.data;
  },

  marginLiquidationHistory: async () => {
    const response = await api.get("trading/margin/liquidation_history");
    return response.data;
  },

  /** GET trading/margin/settings — auto-borrow/repay, max leverage, mode. */
  fetchMarginSettings: async () => {
    const response = await api.get("trading/margin/settings");
    return response.data;
  },

  /** PUT trading/margin/settings — borrow-and-repay configuration. */
  updateMarginSettings: async (data: {
    auto_borrow_enabled?: boolean;
    auto_repay_enabled?: boolean;
  }) => {
    const response = await api.put("trading/margin/settings", data);
    return response.data;
  },

  /** GET trading/margin/leverage — current margin leverages. */
  fetchMarginLeverages: async () => {
    const response = await api.get("trading/margin/leverage");
    return response.data;
  },

  /** GET trading/margin/collateral — per-asset collateral balances. */
  fetchMarginCollateral: async () => {
    const response = await api.get("trading/margin/collateral");
    return response.data;
  },

  /** GET trading/margin/capital_flow — capital flow records. */
  fetchMarginCapitalFlow: async (params?: {
    page?: number;
    limit?: number;
    type?: string;
    coin?: string;
  }) => {
    const response = await api.get("trading/margin/capital_flow", { params });
    return response.data;
  },

  /** POST trading/margin/batch — place several margin orders at once. */
  placeMarginBatchOrders: async (orders: MarginBatchOrderInput[]) => {
    const response = await api.post("trading/margin/batch", {
      orders: orders.map((order) => ({
        symbol: order.symbol,
        side: order.side,
        type: order.type,
        ...(order.type !== "market" && Number.isFinite(Number(order.price))
          ? { price: Number(order.price) }
          : {}),
        quantity: Number(order.quantity),
        ...(Number.isFinite(Number(order.leverage)) ? { leverage: Number(order.leverage) } : {}),
        ...(Number(order.takeProfit) > 0 ? { takeProfit: Number(order.takeProfit) } : {}),
        ...(Number(order.stopLoss) > 0 ? { stopLoss: Number(order.stopLoss) } : {}),
      })),
    });
    return response.data;
  },

  /** POST trading/margin/pre_check — validate a margin order without placing. */
  preCheckMarginOrder: async (data: MarginPreCheckInput) => {
    const response = await api.post("trading/margin/pre_check", {
      symbol: data.symbol,
      side: data.side,
      type: data.type,
      ...(data.type !== "market" && Number.isFinite(Number(data.price))
        ? { price: Number(data.price) }
        : {}),
      quantity: Number(data.quantity),
      ...(Number.isFinite(Number(data.leverage)) ? { leverage: Number(data.leverage) } : {}),
    });
    return response.data;
  },

  /** POST trading/margin/batch_cancel — cancel several margin orders. */
  cancelMarginBatchOrders: async (orderIds: string[], symbol?: string) => {
    const response = await api.post("trading/margin/batch_cancel", {
      ...(orderIds.length ? { orderIds } : {}),
      ...(symbol ? { symbol } : {}),
    });
    return response.data;
  },

  /** POST trading/margin/cancel_all — cancel all margin orders by pair. */
  cancelAllMarginOrdersByPair: async (symbol: string) => {
    const response = await api.post("trading/margin/cancel_all", null, {
      params: { symbol },
    });
    return response.data;
  },

  /** DELETE trading/margin/conditional/:id — cancel a TP/SL/OCO leg. */
  cancelMarginConditional: async (orderId: string) => {
    const response = await api.delete(
      `trading/margin/conditional/${encodeURIComponent(orderId)}`
    );
    return response.data;
  },

  /** POST trading/margin/tp — place a margin take-profit order. */
  placeMarginTakeProfit: async (data: MarginConditionalOrderInput) => {
    const response = await api.post("trading/margin/tp", data);
    return response.data;
  },

  /** POST trading/margin/sl — place a margin stop-loss order. */
  placeMarginStopLoss: async (data: MarginConditionalOrderInput) => {
    const response = await api.post("trading/margin/sl", data);
    return response.data;
  },

  /** GET trading/margin/trades/:pair — recent margin trades for one pair. */
  fetchMarginTradesByPair: async (pair: string, limit?: number) => {
    const compact = String(pair ?? "").replace(/[/\\\-_\s]/g, "").toUpperCase();
    const response = await api.get(
      `trading/margin/trades/${encodeURIComponent(compact)}`,
      { params: limit ? { limit } : undefined }
    );
    return response.data;
  },

  /** GET trading/margin/conditional — active TP/SL/OCO conditional orders. */
  fetchMarginConditionalOrders: async () => {
    const response = await api.get("trading/margin/conditional");
    return response.data;
  },

  placeMarginOCOOrder: async (data: {
    symbol: string;
    order_side: string;
    tp_trigger_price: string;
    sl_trigger_price: string;
    quantity: string;
    tp_limit_price: string;
    sl_limit_price: string;
  }) => {
    const response = await api.post("trading/margin/oco", data);
    return response.data;
  },

  // ─── Futures ─────────────────────────────────────────────────────────────
  placeFuturesOrder: async (data: {
    pair: string;
    side: "buy" | "sell";
    type: FuturesOrderType;
    quantity: number;
    leverage?: number;
    price?: number;
    triggerPrice?: number | string;
    stopPrice?: number | string;
    marginMode?: "cross" | "isolated";
    positionMode?: FuturesPositionMode;
    timeInForce?: "GTC" | "IOC" | "FOK";
    postOnly?: boolean;
    reduceOnly?: boolean;
    takeProfit?: number | string;
    stopLoss?: number | string;
  }) => {
    const type = data.type === "stop_buy" || data.type === "stop_sell" ? "stop" : data.type;
    const isConditional =
      type === "stop" ||
      type === "stop_market" ||
      type === "stop_limit" ||
      type === "take_profit" ||
      type === "take_profit_market" ||
      type === "take_profit_limit";
    const triggerPrice = data.triggerPrice ?? data.stopPrice;
    if (
      isConditional &&
      (!Number.isFinite(Number(triggerPrice)) || Number(triggerPrice) <= 0)
    ) {
      throw new Error("Trigger price must be greater than zero");
    }

    const needsLimitPrice =
      type === "limit" || type === "stop_limit" || type === "take_profit_limit";
    if (
      needsLimitPrice &&
      (!Number.isFinite(Number(data.price)) || Number(data.price) <= 0)
    ) {
      throw new Error("Price must be greater than zero");
    }

    const response = await api.post("trading/futures/place_order", {
      pair: data.pair,
      side: data.side,
      type,
      quantity: data.quantity,
      ...(Number.isFinite(Number(data.leverage)) ? { leverage: Number(data.leverage) } : {}),
      marginMode: data.marginMode ?? "cross",
      ...(data.positionMode ? { positionMode: data.positionMode } : {}),
      ...(data.timeInForce ? { timeInForce: data.timeInForce } : {}),
      ...(data.postOnly ? { postOnly: true } : {}),
      ...(data.reduceOnly ? { reduceOnly: true } : {}),
      ...(data.price !== undefined ? { price: Number(data.price) } : {}),
      ...(isConditional ? { triggerPrice: Number(triggerPrice) } : {}),
      ...(data.takeProfit !== undefined ? { takeProfit: Number(data.takeProfit) } : {}),
      ...(data.stopLoss !== undefined ? { stopLoss: Number(data.stopLoss) } : {}),
    });
    return response.data;
  },

  setFuturesMode: async (mode: "cross" | "isolated") => {
    const response = await api.post("trading/futures/set_margin_mode", { mode });
    return response.data;
  },

  setFuturesLeverage: async (leverage: number, symbol?: string) => {
    const response = await api.post("trading/futures/set_leverage", {
      leverage,
      ...(symbol ? { symbol } : {}),
    });
    return response.data;
  },

  acceptFutures: async () => {
    const response = await api.post("users/accept_futures");
    return response.data;
  },

  fetchFuturesOpenOrders: async (params?: { pair?: string; status?: "open" | "all" }) => {
    const response = await api.get("trading/futures/orders", {
      params: {
        status: params?.status ?? "open",
        ...(params?.pair ? { symbol: params.pair } : {}),
      }
    });
    if (!Array.isArray(response.data?.data)) return response.data;
    return { ...response.data, data: filterOrdersByPair(response.data.data, params?.pair) };
  },

  futuresOrderHistory: async (params?: { pair?: string; page?: number; limit?: number; status?: OrderHistoryStatus }) => {
    const response = await api.get("trading/order_history", { 
      params: { 
        ...params,
        market_type: "futures"
      } 
    });
    if (!Array.isArray(response.data?.data)) return response.data;
    return { ...response.data, data: filterOrdersByPair(response.data.data, params?.pair) };
  },

  futuresTradeHistory: async () => {
    return tradingService.tradeHistory("futures");
  },

  closeFuturesPosition: async (data: { positionId: string }) => {
    // Correct endpoint: POST /trading/futures/close_position/{position_id}
    const response = await api.post(`trading/futures/close_position/${data.positionId}`);
    return response.data;
  },

  partialCloseFuturesPosition: async (data: { positionId: string; close_quantity: string }) => {
    // POST /trading/futures/partial_close/{position_id} body: { close_quantity: "0.05" }
    const response = await api.post(`trading/futures/partial_close/${data.positionId}`, {
      close_quantity: data.close_quantity,
    });
    return response.data;
  },


  updateFuturesPositionTPSL: async (data: { positionId: string; take_profit_price?: number | string; stop_loss_price?: number | string }) => {
    const response = await api.patch(`trading/futures/position/${encodeURIComponent(data.positionId)}/tpsl`, {
      take_profit_price: data.take_profit_price,
      stop_loss_price: data.stop_loss_price,
    });
    return response.data;
  },

  cancelFuturesOrder: async (orderId: string) => {
    const response = await api.delete(`trading/futures/orders/${encodeURIComponent(orderId)}`);
    return response.data;
  },

  editFuturesOrder: async (data: OrderAmendInput) => {
    const body = buildOrderAmendBody(data);
    const { orderId } = data;
    const response = await api.patch(`trading/futures/orders/${orderId}`, body);
    return response.data;
  },

  cancelAllFuturesOrders: async (symbol?: string) => {
    const response = await api.post("trading/futures/cancel_all", null, {
      params: symbol ? { symbol } : {},
    });
    return response.data;
  },

  futuresPnlHistory: async (params?: { symbol?: string; page?: number; limit?: number }) => {
    const response = await api.get("trading/futures/pnl_history", { params });
    return response.data;
  },

  /** GET trading/futures/adl — the user's ADL ranking. */
  fetchFuturesAdl: async () => {
    const response = await api.get("trading/futures/adl");
    return response.data;
  },

  /** GET trading/futures/insurance — insurance fund balance (optional coin). */
  fetchFuturesInsurance: async (params?: { coin?: string }) => {
    const response = await api.get("trading/futures/insurance", { params });
    return response.data;
  },

  /** GET trading/futures/risk_limit — risk-limit tiers, optionally by symbol. */
  fetchFuturesRiskLimit: async (params?: { symbol?: string }) => {
    const response = await api.get("trading/futures/risk_limit", { params });
    return response.data;
  },

  /** GET trading/futures/recent_trades — recent public trades (symbol required). */
  fetchFuturesRecentTrades: async (params: { symbol: string; limit?: number }) => {
    const response = await api.get("trading/futures/recent_trades", { params });
    return response.data;
  },

  /** GET trading/futures/trades/:pair — recent public trades for one pair. */
  fetchFuturesTradesByPair: async (pair: string, limit?: number) => {
    const compact = String(pair ?? "").replace(/[/\\\-_\s]/g, "").toUpperCase();
    const response = await api.get(
      `trading/futures/trades/${encodeURIComponent(compact)}`,
      { params: limit ? { limit } : undefined }
    );
    return response.data;
  },

  /** GET trading/futures/executions — fill/execution records. */
  fetchFuturesExecutions: async (params?: {
    symbol?: string;
    page?: number;
    limit?: number;
    cursor?: string;
  }) => {
    const response = await api.get("trading/futures/executions", { params });
    return response.data;
  },

  /** POST trading/futures/set_position_mode — `hedge` or `one_way`. */
  setFuturesPositionMode: async (mode: "hedge" | "one_way") => {
    const response = await api.post("trading/futures/set_position_mode", { mode });
    return response.data;
  },

  /** GET trading/futures/position_mode — current position mode. */
  fetchFuturesPositionMode: async () => {
    const response = await api.get("trading/futures/position_mode");
    return response.data;
  },

  /** POST trading/futures/batch — place 1–20 futures orders at once. */
  placeFuturesBatchOrders: async (orders: FuturesBatchOrderInput[]) => {
    const response = await api.post("trading/futures/batch", {
      orders: orders.map((order) => ({
        pair: order.pair,
        side: order.side,
        type: order.type,
        ...(order.type !== "market" && Number.isFinite(Number(order.price))
          ? { price: Number(order.price) }
          : {}),
        ...(Number.isFinite(Number(order.triggerPrice)) && Number(order.triggerPrice) > 0
          ? { triggerPrice: Number(order.triggerPrice) }
          : {}),
        quantity: Number(order.quantity),
        ...(Number.isFinite(Number(order.leverage)) ? { leverage: Number(order.leverage) } : {}),
        ...(order.marginMode ? { marginMode: order.marginMode } : {}),
        ...(order.positionMode ? { positionMode: order.positionMode } : {}),
        ...(order.timeInForce ? { timeInForce: order.timeInForce } : {}),
        ...(order.postOnly ? { postOnly: true } : {}),
        ...(order.reduceOnly ? { reduceOnly: true } : {}),
        ...(Number(order.takeProfit) > 0 ? { takeProfit: Number(order.takeProfit) } : {}),
        ...(Number(order.stopLoss) > 0 ? { stopLoss: Number(order.stopLoss) } : {}),
      })),
    });
    return response.data;
  },

  /** POST trading/futures/pre_check — validate margin/rules without placing. */
  preCheckFuturesOrder: async (data: FuturesPreCheckInput) => {
    const isConditional =
      data.type === "stop" ||
      data.type === "stop_buy" ||
      data.type === "stop_sell" ||
      data.type === "stop_market" ||
      data.type === "stop_limit" ||
      data.type === "take_profit" ||
      data.type === "take_profit_market" ||
      data.type === "take_profit_limit";
    const response = await api.post("trading/futures/pre_check", {
      pair: data.pair,
      side: data.side,
      type: data.type === "stop_buy" || data.type === "stop_sell" ? "stop" : data.type,
      ...(data.type !== "market" && Number.isFinite(Number(data.price))
        ? { price: Number(data.price) }
        : {}),
      ...(isConditional && Number.isFinite(Number(data.triggerPrice))
        ? { triggerPrice: Number(data.triggerPrice) }
        : {}),
      quantity: Number(data.quantity),
      ...(Number.isFinite(Number(data.leverage)) ? { leverage: Number(data.leverage) } : {}),
      ...(data.marginMode ? { marginMode: data.marginMode } : {}),
      ...(data.positionMode ? { positionMode: data.positionMode } : {}),
      ...(data.timeInForce ? { timeInForce: data.timeInForce } : {}),
      ...(data.postOnly ? { postOnly: true } : {}),
      ...(data.reduceOnly ? { reduceOnly: true } : {}),
      ...(Number(data.takeProfit) > 0 ? { takeProfit: Number(data.takeProfit) } : {}),
      ...(Number(data.stopLoss) > 0 ? { stopLoss: Number(data.stopLoss) } : {}),
    });
    return response.data;
  },

  /** POST trading/futures/batch_cancel — cancel up to 20 orders (ids and/or symbol). */
  cancelFuturesBatchOrders: async (orderIds: string[], symbol?: string) => {
    const response = await api.post("trading/futures/batch_cancel", {
      ...(orderIds.length ? { orderIds } : {}),
      ...(symbol ? { symbol } : {}),
    });
    return response.data;
  },

  /** POST trading/futures/manual_margin — add collateral to one position. */
  addFuturesManualMargin: async (data: { positionId: string; amount: string }) => {
    const response = await api.post("trading/futures/manual_margin", data);
    return response.data;
  },

  /**
   * GET trading/futures/auto_add_margin — toggle auto-add margin on a position
   * or symbol. Documented as GET with a JSON body, so the payload goes in `data`.
   */
  setFuturesAutoAddMargin: async (data: {
    positionId?: string;
    symbol?: string;
    enabled: boolean;
  }) => {
    // Browsers drop GET request bodies, so mirror the payload into query params
    // while still sending `data` for environments that support it.
    const response = await api.get("trading/futures/auto_add_margin", {
      params: data,
      data,
    });
    return response.data;
  },

  /** GET trading/futures/margin_mode — current futures margin mode. */
  fetchFuturesMarginMode: async (params?: { page?: number; limit?: number }) => {
    try {
      const response = await api.get("trading/futures/get_margin_mode", { params });
      return response.data;
    } catch {
      const response = await api.get("trading/futures/margin_mode", { params });
      return response.data;
    }
  },

  /** GET trading/futures/leverage — current futures leverage. */
  fetchFuturesLeverage: async (params?: { symbol?: string }) => {
    const response = await api.get("trading/futures/leverage", { params });
    return response.data;
  },


  // ─── Orders & History ────────────────────────────────────────────────────
  fetchOpenOrders: async (params?: { pair?: string; market_type?: TradingMarketFilter }) => {
    const m = params?.market_type || "spot";
    const response = await api.get("trading/order_history", {
      params: {
        status: "open",
        market_type: m,
        type: m,
        ...(params?.pair ? { pair: params.pair } : {}),
      },
    });
    if (!params?.pair || !Array.isArray(response.data?.data)) return response.data;
    return { ...response.data, data: filterOrdersByPair(response.data.data, params.pair) };
  },

  cancelSpotOrder: async (orderId: string) => {
    const response = await api.delete(`trading/spot/orders/${orderId}`);
    return response.data;
  },

  editSpotOrder: async (data: OrderAmendInput) => {
    const body = buildOrderAmendBody(data);
    const { orderId } = data;
    const response = await api.patch(`trading/spot/orders/${orderId}`, body);
    return response.data;
  },

  cancelAllSpotOrders: async (symbol?: string) => {
    const response = await api.post("trading/spot/cancel_all", null, {
      params: symbol ? { symbol } : {},
    });
    return response.data;
  },

  placeSpotOCOOrder: async (data: {
    pair: string;
    quantity: string;
    takeProfit: string;
    stopLoss: string;
  }) => {
    const response = await api.post("trading/spot/ocos", data);
    return response.data;
  },

  placeSpotTrailingStop: async (data: {
    symbol: string;
    side: "BUY" | "SELL";
    quantity: number;
    callbackRate: number;
    triggerPrice?: number;
    price?: number;
    timeInForce?: string;
  }) => {
    const response = await api.post("trading/spot/trailing_stop", data);
    return response.data;
  },

  fetchSpotOCOs: async (params?: { page?: number; limit?: number; status?: string }) => {
    const response = await api.get("trading/spot/ocos", { params });
    return response.data;
  },

  cancelSpotOCO: async (ocoId: string) => {
    const response = await api.delete(`trading/spot/ocos/${encodeURIComponent(ocoId)}`);
    return response.data;
  },

  /** GET trading/spot/ocos/:id — full detail for one OCO order. */
  fetchSpotOCOById: async (ocoId: string) => {
    const response = await api.get(`trading/spot/ocos/${encodeURIComponent(ocoId)}`);
    return response.data;
  },

  /**
   * POST trading/spot/pre_check — server-side validation + fee/notional preview
   * before an order is submitted. Resolves with the raw gateway envelope.
   */
  preCheckSpotOrder: async (data: SpotPreCheckInput) => {
    const response = await api.post("trading/spot/pre_check", {
      symbol: data.symbol,
      side: data.side,
      type: data.type,
      price: Number(data.price),
      quantity: Number(data.quantity),
    });
    return response.data;
  },

  /** POST trading/spot/batch — submit several spot orders atomically. */
  placeSpotBatchOrders: async (orders: SpotBatchOrderInput[]) => {
    const response = await api.post("trading/spot/batch", {
      orders: orders.map((order) => ({
        symbol: order.symbol,
        side: order.side,
        type: order.type,
        ...(order.type !== "MARKET" && Number.isFinite(Number(order.price))
          ? { price: Number(order.price) }
          : {}),
        quantity: Number(order.quantity),
        ...(Number(order.takeProfit) > 0 ? { takeProfit: Number(order.takeProfit) } : {}),
        ...(Number(order.stopLoss) > 0 ? { stopLoss: Number(order.stopLoss) } : {}),
      })),
    });
    return response.data;
  },

  /**
   * POST trading/spot/batch_cancel — cancel several spot orders. The gateway
   * takes a single `symbol`, so callers group selected orders by pair.
   */
  cancelSpotBatchOrders: async (orderIds: string[], symbol: string) => {
    const response = await api.post("trading/spot/batch_cancel", {
      orderIds,
      symbol,
    });
    return response.data;
  },

  spotPnlHistory: async (params?: { symbol?: string; page?: number; limit?: number }) => {
    const response = await api.get("trading/spot/pnl_history", { params });
    return response.data;
  },

  spotOrderHistory: async (params?: {
    status?: OrderHistoryStatus;
    page?: number;
    limit?: number;
  }) => {
    const response = await api.get("trading/order_history", { 
      params: { 
        ...params,
        market_type: "spot"
      } 
    });
    return response.data;
  },

  spotTradeHistory: async () => {
    return tradingService.tradeHistory("spot");
  },

  fetchSpotOrderById: async (id: string) => {
    const response = await api.get(`trading/transactions/spot/${id}`);
    return response.data;
  },

  spotRecentTrades: async (params?: { symbol?: string; limit?: number | string }) => {
    const response = await api.get("trading/spot/recent_trades", { params });
    return response.data;
  },

  marginRecentTrades: async (params?: { symbol?: string; limit?: number | string }) => {
    const response = await api.get("trading/margin/recent_trades", { params });
    return response.data;
  },

  futuresRecentTrades: async (params?: { symbol?: string; limit?: number | string }) => {
    const response = await api.get("trading/futures/recent_trades", { params });
    return response.data;
  },

  /** GET trading/spot/trades/:pair — recent public trades for one spot pair. */
  spotTradesByPair: async (pair: string, limit?: number) => {
    const compact = String(pair ?? "").replace(/[/\\\-_\s]/g, "").toUpperCase();
    const response = await api.get(
      `trading/spot/trades/${encodeURIComponent(compact)}`,
      { params: limit ? { limit } : undefined }
    );
    return response.data;
  },

  // ─── Market Data ─────────────────────────────────────────────────────────
  klineData: async (params: {
    symbol: string;
    interval: string;
    limit?: number;
    startTime?: string | number;
    endTime?: string | number;
    market?: string;
  }) => {
    const endpoint =
      params.market === "futures" ? "trading/futures/kline" : "trading/kline/historical";
    const response = await api.get(endpoint, {
      params: {
        symbol: params.symbol,
        ...(params.startTime !== undefined && params.startTime !== ""
          ? { "start-time": String(params.startTime), startTime: String(params.startTime) }
          : {}),
        ...(params.endTime !== undefined && params.endTime !== ""
          ? { "end-time": String(params.endTime), endTime: String(params.endTime) }
          : {}),
        interval: params.interval,
        limit: params.limit || 500,
        ...(params.market ? { market: params.market, marketType: params.market } : {}),
      },
    });
    return response.data;
  },

  gainersLosers: async (limit = 100) => {
    const response = await api.get(`trading/24_hours_movers`, { params: { limit } });
    return response.data;
  },

  /** Latest spot price in USD/NGN for one market, e.g. `LIMUSDT`. */
  spotPrice: async (symbol: string) => {
    const response = await api.get("trading/spot/price", { params: { symbol } });
    return response.data;
  },

  conversionRate: async (data: { fromAsset: string; toAsset: string; quantity: string }) => {
    const response = await api.post("trading/conversion_rate", data);
    return response.data;
  },

  listedPairs: async (params?: { q?: string; page?: number; limit?: number }) => {
    const response = await api.get("trading/listed_pairs", { params });
    return response.data;
  },

  listedCurrencies: async (params?: { q?: string; page?: number; limit?: number }) => {
    const response = await api.get("trading/listed_currencies", { params });
    return response.data;
  },

  listedTokens: async (params?: {
    page?: number;
    limit?: number;
    query?: string;
    isTradable?: boolean;
  }): Promise<{
    data: { symbol: string; name?: string; logo?: string }[];
    totalRecords?: string | number;
  } | null> => {
    const response = await api.get("trading/listed_tokens", { params });
    return response.data;
  },

  // ─── Payments & History ───────────────────────────────────────────────────
  convertHistory: async () => {
    const response = await api.get("trading/convert/history");
    return response.data;
  },

  fiatOrderHistory: async () => {
    const response = await api.get("wallet/fiat/history");
    return response.data;
  },

  getOrderHistory: async (params?: {
    market_type?: "spot" | "margin" | "futures" | "all";
    page?: number;
    limit?: number;
    status?: OrderHistoryStatus | string;
    order_type?: string;
    side?: string;
    pair?: string;
    from?: string;
    to?: string;
  }) => {
    const response = await api.get("trading/order_history", { params: {
      market_type: params?.market_type ?? "all",
      type: params?.market_type ?? "all",
      page: params?.page ?? 1,
      limit: params?.limit ?? 20,
      ...(params?.status && { status: String(params.status).toLowerCase() }),
      ...(params?.order_type && { order_type: params.order_type }),
      ...(params?.side && { side: params.side }),
      ...(params?.pair && { pair: params.pair }),
      ...(params?.from && { from: params.from }),
      ...(params?.to && { to: params.to }),
    }});
    return response;
  },

  // ─── Extended Spot / Margin / Futures / Unified Endpoints ────────────────
  futuresMarkets: async () => {
    const response = await api.get("trading/futures/markets");
    return response.data;
  },

  futuresFundingRate: async (pair: string) => {
    const response = await api.get("trading/futures/funding_rate", { params: { pair } });
    return response.data;
  },

  spotOrders: async (params?: {
    status?: "open" | "closed" | "all" | string;
    symbol?: string;
    page?: number;
    limit?: number;
    startTime?: number | string;
    endTime?: number | string;
    cursor?: string;
    openOnly?: boolean | string;
  }) => {
    const response = await api.get("trading/spot/orders", { params });
    return response.data;
  },

  spotOCOById: async (ocoId: string) => {
    const response = await api.get(`trading/spot/ocos/${encodeURIComponent(ocoId)}`);
    return response.data;
  },

  spotPreCheck: async (data: {
    symbol: string;
    side: string;
    type: string;
    quantity: number;
    price?: number;
    triggerPrice?: number;
    stopOrderType?: "market" | "limit";
    timeInForce?: string;
    postOnly?: boolean;
  }) => {
    const response = await api.post("trading/spot/pre_check", data);
    return response.data;
  },

  spotBatchPlace: async (orders: Array<Record<string, unknown>>) => {
    const response = await api.post("trading/spot/batch", { orders });
    return response.data;
  },

  spotBatchCancel: async (data: { orderIds?: string[]; symbol?: string }) => {
    const response = await api.post("trading/spot/batch_cancel", data);
    return response.data;
  },

  marginOrders: async (params?: {
    status?: "open" | "closed" | "all" | string;
    symbol?: string;
    page?: number;
    limit?: number;
    startTime?: number | string;
    endTime?: number | string;
    cursor?: string;
    openOnly?: boolean | string;
  }) => {
    const response = await api.get("trading/margin/orders", { params });
    return response.data;
  },

  fetchMarginOrderById: async (orderId: string) => {
    const response = await api.get(`trading/transactions/margin/${encodeURIComponent(orderId)}`);
    return response.data;
  },

  marginPreCheck: async (data: {
    symbol: string;
    side: string;
    type: string;
    quantity: number;
    price?: number;
    leverage?: number;
    timeInForce?: string;
    postOnly?: boolean;
  }) => {
    const response = await api.post("trading/margin/pre_check", data);
    return response.data;
  },

  marginBatchPlace: async (orders: Array<Record<string, unknown>>) => {
    const response = await api.post("trading/margin/batch", { orders });
    return response.data;
  },

  marginBatchCancel: async (data: { orderIds?: string[]; symbol?: string }) => {
    const response = await api.post("trading/margin/batch_cancel", data);
    return response.data;
  },

  marginSettings: async () => {
    const response = await api.get("trading/margin/settings");
    return response.data;
  },

  marginCollateral: async () => {
    const response = await api.get("trading/margin/collateral");
    return response.data;
  },

  marginTransactions: async (params?: { page?: number; limit?: number }) => {
    const response = await api.get("trading/margin/transactions", { params });
    return response.data;
  },

  marginCapitalFlow: async (params?: { page?: number; limit?: number; type?: string; coin?: string }) => {
    const response = await api.get("trading/margin/capital_flow", { params });
    return response.data;
  },

  marginConditionalOrders: async () => {
    const response = await api.get("trading/margin/conditional");
    return response.data;
  },

  placeMarginTP: async (data: {
    symbol: string;
    order_side: "buy" | "sell" | "long" | "short" | string;
    order_type: "limit" | "market" | "stop_limit" | "stop_market";
    trigger_price: string;
    quantity: string;
    limit_price?: string;
  }) => {
    const response = await api.post("trading/margin/tp", {
      ...data,
      order_side: data.order_side.toLowerCase(),
    });
    return response.data;
  },

  placeMarginSL: async (data: {
    symbol: string;
    order_side: "buy" | "sell" | "long" | "short" | string;
    order_type: "limit" | "market" | "stop_limit" | "stop_market";
    trigger_price: string;
    quantity: string;
    limit_price?: string;
  }) => {
    const response = await api.post("trading/margin/sl", {
      ...data,
      order_side: data.order_side.toLowerCase(),
    });
    return response.data;
  },

  cancelMarginConditionalOrder: async (orderId: string) => {
    const response = await api.delete(`trading/margin/conditional/${encodeURIComponent(orderId)}`);
    return response.data;
  },

  fetchFuturesOrderById: async (orderId: string) => {
    const response = await api.get(`trading/futures/orders/${encodeURIComponent(orderId)}`);
    return response.data;
  },

  futuresExecutions: async (params?: { symbol?: string; page?: number; limit?: number; cursor?: string }) => {
    const response = await api.get("trading/futures/executions", { params });
    return response.data;
  },

  futuresRiskLimit: async (symbol?: string) => {
    const response = await api.get("trading/futures/risk_limit", { params: symbol ? { symbol } : undefined });
    return response.data;
  },

  futuresInsurance: async (coin = "USDT") => {
    const response = await api.get("trading/futures/insurance", { params: { coin } });
    return response.data;
  },

  futuresADL: async () => {
    const response = await api.get("trading/futures/adl");
    return response.data;
  },

  futuresPositionMode: async () => {
    const response = await api.get("trading/futures/position_mode");
    return response.data;
  },

  futuresPreCheck: async (data: Record<string, unknown>) => {
    const response = await api.post("trading/futures/pre_check", data);
    return response.data;
  },

  futuresBatchPlace: async (orders: Array<Record<string, unknown>>) => {
    const response = await api.post("trading/futures/batch", { orders });
    return response.data;
  },

  futuresBatchCancel: async (data: { orderIds?: string[]; symbol?: string }) => {
    const response = await api.post("trading/futures/batch_cancel", data);
    return response.data;
  },

  unifiedAccount: async () => {
    const response = await api.get("trading/unified/account");
    return response.data;
  },

  updateUnifiedSettings: async (data: { unified_margin_enabled: boolean; auto_sweep_enabled: boolean }) => {
    const response = await api.put("trading/unified/settings", data);
    return response.data;
  },

  rebalanceUnifiedCollateral: async (data: {
    asset: string;
    from_account: string;
    to_account: string;
    amount: string;
  }) => {
    const response = await api.post("trading/unified/rebalance", data);
    return response.data;
  },
};