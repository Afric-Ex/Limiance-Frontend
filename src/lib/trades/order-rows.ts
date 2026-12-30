import { parseDate } from "@/src/lib/parse-date";

const ORDER_MARKET_TYPES = new Set(["spot", "futures", "margin", "cross", "isolated"]);

// The API overloads `type` with the market ("spot"/"futures"), not the order
// type, so ignore those values and keep only a real order type when present.
export const getOrderType = (order: any) => {
  const raw = String(order?.orderType ?? order?.order_type ?? "").toLowerCase();
  if (raw && !ORDER_MARKET_TYPES.has(raw)) return raw;
  const type = String(order?.type ?? "").toLowerCase();
  return ORDER_MARKET_TYPES.has(type) ? "" : type;
};

export const hasConditional = (order: any) =>
  Number(order?.takeProfit) > 0 ||
  Number(order?.stopLoss) > 0 ||
  Number(order?.tp_trigger_price) > 0 ||
  Number(order?.sl_trigger_price) > 0;

export const isOcoOrder = (order: any) => {
  const type = getOrderType(order);
  if (type.includes("oco") || order?._source === "spot_oco") return true;
  if (order?.ocoId || order?.oco_id || order?.orderListId || order?.order_list_id) return true;
  if (order?._source === "margin_conditional" && Number(order?.tp_trigger_price) > 0 && Number(order?.sl_trigger_price) > 0) {
    return true;
  }
  return false;
};

export function filterOpenOrdersByType(
  orders: readonly any[] | null | undefined,
  tab: string
): any[] {
  if (!orders) return [];
  if (tab === "tpsl") {
    return orders.filter(
      (order) =>
        hasConditional(order) ||
        /^(tp|sl|tpsl|take_profit|stop_loss)$/i.test(getOrderType(order))
    );
  }
  if (tab === "oco") {
    return orders.filter(isOcoOrder);
  }
  if (tab === "conditional") {
    return orders.filter(
      (order) =>
        order?._source === "margin_conditional" ||
        /stop|tp|sl|conditional|trigger/i.test(getOrderType(order)) ||
        hasConditional(order)
    );
  }
  return [...orders];
}

export const formatOrderNumber = (value: unknown) => {
  if (value === null || value === undefined || value === "") return "-";
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue.toLocaleString(undefined, { maximumFractionDigits: 6 }) : "-";
};

export const formatOrderDate = (value: unknown) => {
  const date = parseDate(value);
  return date ? date.toLocaleString() : "—";
};

export const getOrderPair = (order: any) =>
  order?.pair ||
  (order?.base && order?.quote ? `${order.base}/${order.quote}` : order?.symbol || "—");

export const getOrderTypeLabel = (order: any) => {
  if (isOcoOrder(order)) return "OCO";
  const type = getOrderType(order);
  if (type) return type.replace(/^(buy|sell|long|short)_/, "");
  if (hasConditional(order)) return "TP/SL";
  return Number(order?.price) > 0 ? "Limit" : "Market";
};

export const getOrderMarket = (order: any) => {
  const market = String(order?.market_type ?? order?.marketType ?? order?.market ?? order?.type ?? "").toLowerCase();
  return ORDER_MARKET_TYPES.has(market) ? market : "spot";
};

export const getOrderPrice = (order: any) =>
  order?.price ?? order?.orderPrice ?? order?.order_price ?? order?.avgPrice ?? order?.fillPrice;

export const isOrderFilled = (order: any) => {
  const status = String(order?.orderStatus ?? order?.status ?? order?.state ?? "").toUpperCase();
  return status === "FILLED" || status === "CLOSED";
};

export const getAvgPrice = (order: any) => {
  const val =
    order?.avgPrice ??
    order?.avg_price ??
    order?.averagePrice ??
    order?.average_price ??
    order?.fillPrice ??
    order?.fill_price;
  const parsed = Number(val);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  // Open / unfilled orders do not have an average fill price; never surface a
  // stale or echoed order price as the fill price.
  const status = String(getOrderStatus(order) ?? "").toUpperCase();
  const hasFilledQty = Number(getFilledQuantity(order)) > 0;
  const isTerminalFill = status === "FILLED" || status === "CLOSED";
  if (!isTerminalFill && !hasFilledQty) return null;
  return val;
};

export const getTriggerPrice = (order: any) => {
  const val =
    order?.triggerPrice ??
    order?.trigger_price ??
    order?.stopPrice ??
    order?.stop_price ??
    order?.stopLimitPrice ??
    order?.stop_limit_price ??
    order?.tp_trigger_price ??
    order?.sl_trigger_price ??
    order?.takeProfitPrice ??
    order?.stopLossPrice ??
    order?.activationPrice ??
    order?.activation_price ??
    order?.trigger?.price ??
    order?.trigger?.trigger_price;
  const parsed = Number(val);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return val;
};

export const getFilledValue = (order: any) => {
  const val =
    order?.cumExecValue ??
    order?.cumulative_executed_value ??
    order?.cumulativeExecutedValue ??
    order?.filledValue ??
    order?.filled_value ??
    order?.executedValue ??
    order?.executed_value;
  const parsed = Number(val);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    const quantity = Number(getFilledQuantity(order));
    const avg = Number(getAvgPrice(order));
    if (Number.isFinite(quantity) && quantity > 0 && Number.isFinite(avg) && avg > 0) {
      return avg * quantity;
    }
    return null;
  }
  return val;
};

export const getFee = (order: any) => {
  const candidates = [
    order?.cumExecFee,
    order?.cumulative_fee,
    order?.cumulativeFee,
    order?.feeTotal,
    order?.fee_total,
    order?.feeAmount,
    order?.fee_amount,
    order?.fillFee,
    order?.fill_fee,
    order?.execFee,
    order?.exec_fee,
    order?.tradingFee,
    order?.trading_fee,
    order?.commission,
    order?.fee,
  ];
  const val = candidates.find((candidate) => {
    if (candidate === undefined || candidate === null || candidate === "") return false;
    const n = Number(candidate);
    return Number.isFinite(n) && n > 0;
  });
  return val ?? null;
};

export const getOrderStatus = (order: any) => order?.orderStatus ?? order?.order_status ?? order?.status ?? order?.state;

export const formatStatus = (value: unknown) => {
  const status = String(value ?? "").replace(/[_-]+/g, " ").trim().toLowerCase();
  return status ? status.replace(/\b\w/g, (char) => char.toUpperCase()) : "—";
};

export const getOrderQuantity = (order: any) => {
  const direct = order?.quantity ?? order?.amount ?? order?.size ?? order?.origQty;
  if (direct !== undefined && direct !== null && direct !== "") return direct;
  const executed = Number(order?.cumExecQty ?? order?.cumulative_executed_quantity);
  const leaves = Number(order?.leavesQty ?? order?.leaves_quantity);
  return Number.isFinite(executed) && Number.isFinite(leaves) ? executed + leaves : undefined;
};

export const getFilledQuantity = (order: any) => {
  const val =
    order?.filledQuantity ??
    order?.filled_quantity ??
    order?.filled ??
    order?.cumExecQty ??
    order?.cumulative_executed_quantity ??
    order?.cumulativeExecutedQuantity ??
    order?.executedQty ??
    order?.executedQuantity;
  if (val === undefined || val === null || val === "") return 0;
  const parsed = Number(val);
  return Number.isFinite(parsed) && parsed > 0 ? val : 0;
};

export const getOrderTotal = (order: any) => {
  const total = Number(order?.total);
  if (Number.isFinite(total) && total >= 0) return total;
  const price = Number(getOrderPrice(order));
  const quantity = Number(getOrderQuantity(order));
  return Number.isFinite(price) && Number.isFinite(quantity) ? price * quantity : null;
};

export const isBuySide = (side: unknown) => ["BUY", "LONG"].includes(String(side ?? "").toUpperCase());

const num = (value: unknown): number | null => {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export interface OpenOrderRow {
  key: string;
  id: string;
  pair: string;
  base: string;
  quote: string;
  market: string;
  side: string;
  isBuy: boolean;
  price: number | null;
  quantity: number | null;
  filledQuantity: number | null;
  filledPercent: number | null;
  status: string;
  timeMs: number | null;
}

/** Display rows for the Open Orders snapshot: newest first, same field rules as the table. */
export function buildOpenOrderRows(orders: readonly any[]): OpenOrderRow[] {
  return orders.map((order, index) => {
    const price = num(getOrderPrice(order));
    const quantity = num(getOrderQuantity(order));
    const filledQuantity = num(getFilledQuantity(order));
    const filledPercent =
      quantity && quantity > 0 && filledQuantity !== null && filledQuantity > 0
        ? Math.min(100, (filledQuantity / quantity) * 100)
        : filledQuantity === 0
          ? 0
          : null;
    const id = String(order?.id ?? order?.orderId ?? order?.order_id ?? "");
    const pair = getOrderPair(order);
    const [base = "", quote = ""] = pair.split("/");

    return {
      key: id || `open-${index}`,
      id,
      pair,
      base,
      quote,
      market: getOrderMarket(order),
      side: String(order?.side ?? "").toUpperCase(),
      isBuy: isBuySide(order?.side),
      price,
      quantity,
      filledQuantity,
      filledPercent,
      status: formatStatus(getOrderStatus(order)),
      timeMs: parseDate(order?.createdAt ?? order?.created_at ?? order?.timestamp ?? order?.time)?.getTime() ?? null,
    };
  });
}
