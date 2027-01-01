"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { MdAdd, MdDeleteOutline, MdLayers } from "react-icons/md";
import {
  tradingService,
  type FuturesBatchOrderInput,
} from "@/src/services/trading";
import { errorNotification, successNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { refreshActivePortfolioTopics } from "@/src/lib/portfolio-store";
import { inspectBatchOrderResult } from "@/src/lib/trades/batch-orders";
import { openTradeOrderConfirmation } from "./trade-order-confirmation-modal";
import {
  isValidDecimalInput,
  type MarketPrecisionRules,
} from "@/src/utils/market-precision";

type BatchSide = "buy" | "sell";
type BatchType =
  | "limit"
  | "market"
  | "stop_market"
  | "stop_limit"
  | "take_profit_market"
  | "take_profit_limit";

type BatchRow = {
  id: string;
  side: BatchSide;
  type: BatchType;
  price: string;
  triggerPrice: string;
  quantity: string;
  takeProfit: string;
  stopLoss: string;
};

const BATCH_TYPE_OPTIONS: { value: BatchType; label: string }[] = [
  { value: "limit", label: "Limit" },
  { value: "market", label: "Market" },
  { value: "stop_market", label: "Stop Market" },
  { value: "stop_limit", label: "Stop Limit" },
  { value: "take_profit_market", label: "Take Profit Market" },
  { value: "take_profit_limit", label: "Take Profit Limit" },
];

const isConditionalBatchType = (type: BatchType) =>
  type === "stop_market" ||
  type === "stop_limit" ||
  type === "take_profit_market" ||
  type === "take_profit_limit";

const needsLimitPrice = (type: BatchType) =>
  type === "limit" || type === "stop_limit" || type === "take_profit_limit";

const isMarketBatchType = (type: BatchType) =>
  type === "market" || type === "stop_market" || type === "take_profit_market";

const makeRow = (price: string = ""): BatchRow => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  side: "buy",
  type: "limit",
  price,
  triggerPrice: "",
  quantity: "",
  takeProfit: "",
  stopLoss: "",
});

const parse = (value: string) => {
  const n = parseFloat(String(value));
  return Number.isFinite(n) ? n : 0;
};

export function FuturesBatchOrderForm({
  pair,
  marketPrice,
  rules,
  leverage = 1,
  marginMode = "cross",
  positionMode = "one_way",
}: {
  pair: string;
  marketPrice?: number | null;
  rules: MarketPrecisionRules;
  leverage?: number;
  marginMode?: "cross" | "isolated";
  positionMode?: "one_way" | "hedge";
}) {
  const t = useTranslations("Trading");
  const queryClient = useQueryClient();
  const defaultPrice = marketPrice && marketPrice > 0 ? String(marketPrice) : "";
  const [rows, setRows] = useState<BatchRow[]>(() => [makeRow(defaultPrice), makeRow(defaultPrice)]);

  const updateRow = (id: string, patch: Partial<BatchRow>) =>
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  const addRow = () => setRows((current) => (current.length >= 20 ? current : [...current, makeRow(defaultPrice)]));
  const removeRow = (id: string) =>
    setRows((current) => (current.length <= 1 ? current : current.filter((row) => row.id !== id)));

  const rowsError = useMemo(() => {
    if (rows.length > 20) return "A batch can contain at most 20 orders.";
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const qty = parse(row.quantity);
      const px = parse(row.price);
      const trigger = parse(row.triggerPrice);
      const tp = parse(row.takeProfit);
      const sl = parse(row.stopLoss);
      const label = `Order ${index + 1}`;
      if (!(qty > 0)) return `${label}: quantity must be greater than 0.`;
      if (isConditionalBatchType(row.type) && !(trigger > 0)) {
        return `${label}: trigger price must be greater than 0.`;
      }
      if (needsLimitPrice(row.type) && !(px > 0)) return `${label}: limit price must be greater than 0.`;
      if (needsLimitPrice(row.type) && px > 0) {
        if (tp > 0 && row.side === "buy" && tp <= px) {
          return `${label}: take profit must be above the limit price for a buy order.`;
        }
        if (tp > 0 && row.side === "sell" && tp >= px) {
          return `${label}: take profit must be below the limit price for a sell order.`;
        }
        if (sl > 0 && row.side === "buy" && sl >= px) {
          return `${label}: stop loss must be below the limit price for a buy order.`;
        }
        if (sl > 0 && row.side === "sell" && sl <= px) {
          return `${label}: stop loss must be above the limit price for a sell order.`;
        }
      }
    }
    return null;
  }, [rows]);

  const validRows = useMemo(
    () =>
      rows.filter((row) => {
        const qty = parse(row.quantity);
        const px = parse(row.price);
        const trigger = parse(row.triggerPrice);
        return (
          qty > 0 &&
          (!needsLimitPrice(row.type) || px > 0) &&
          (!isConditionalBatchType(row.type) || trigger > 0)
        );
      }),
    [rows]
  );

  const normalized = useMemo<FuturesBatchOrderInput[]>(
    () =>
      validRows.map((row) => {
        const tp = parse(row.takeProfit);
        const sl = parse(row.stopLoss);
        return {
          pair,
          side: row.side,
          type: row.type,
          ...(needsLimitPrice(row.type) ? { price: parse(row.price) } : {}),
          ...(isConditionalBatchType(row.type) ? { triggerPrice: parse(row.triggerPrice) } : {}),
          quantity: parse(row.quantity),
          leverage,
          marginMode,
          positionMode,
          ...(row.type === "limit" ? { timeInForce: "GTC" as const } : {}),
          ...(tp > 0 ? { takeProfit: tp } : {}),
          ...(sl > 0 ? { stopLoss: sl } : {}),
        };
      }),
    [validRows, pair, leverage, marginMode, positionMode]
  );

  const notional = useMemo(
    () =>
    rows.reduce((sum, row) => {
      const price = needsLimitPrice(row.type)
        ? parse(row.price)
        : isConditionalBatchType(row.type)
          ? parse(row.triggerPrice) || Number(marketPrice ?? 0)
          : Number(marketPrice ?? 0);
      return sum + price * parse(row.quantity);
    }, 0),
    [rows, marketPrice]
  );

  const margin = notional / Math.max(leverage, 1);
  const longCount = rows.filter((row) => row.side === "buy").length;
  const shortCount = rows.length - longCount;

  const { mutate: submitBatch, isPending } = useMutation({
    mutationFn: () => tradingService.placeFuturesBatchOrders(normalized),
    onSuccess: (res: any) => {
      const summary = inspectBatchOrderResult(res, normalized.length);
      queryClient.invalidateQueries({ queryKey: ["open-orders"] });
      queryClient.invalidateQueries({ queryKey: ["futures-open-orders"] });
      queryClient.invalidateQueries({ queryKey: ["order-history"] });
      queryClient.invalidateQueries({ queryKey: ["futures-executions"] });
      refreshActivePortfolioTopics();
      if (summary.failedCount > 0) {
        const firstErr = summary.failures[0]?.message ?? "Some batch orders were rejected";
        if (summary.succeededCount === 0) {
          errorMessageHandler(new Error(firstErr));
          return;
        }
        errorNotification(`${summary.succeededCount} placed, ${summary.failedCount} failed: ${firstErr}`);
        const failedIds = new Set(
          summary.failures.map((f) => validRows[f.index]?.id).filter(Boolean)
        );
        if (failedIds.size > 0) {
          setRows((current) => current.filter((row) => failedIds.has(row.id)));
        }
        return;
      }
      successNotification(t("batchSubmitted"));
      setRows([makeRow(defaultPrice)]);
    },
    onError: (error) => errorMessageHandler(error),
  });

  const confirmAndSubmit = () => {
    if (normalized.length === 0 || isPending) return;
    if (rowsError) {
      errorMessageHandler(new Error(rowsError));
      return;
    }
    const tpslCount = normalized.filter((o) => (o.takeProfit ?? 0) > 0 || (o.stopLoss ?? 0) > 0).length;
    openTradeOrderConfirmation({
      title: `Confirm Futures Batch (${normalized.length})`,
      description: `Review ${normalized.length} futures orders for ${pair} before submitting.`,
      rows: [
        { label: "Pair", value: pair },
        { label: "Orders", value: `${normalized.length} (${longCount} Long / ${shortCount} Short)` },
        { label: "Leverage", value: `${leverage}x (${marginMode})` },
        ...(tpslCount > 0 ? [{ label: "With TP/SL", value: `${tpslCount}` }] : []),
        {
          label: t("estimatedMargin"),
          value: margin > 0 ? `${margin.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${pair.split("/")[1] ?? ""}` : "—",
        },
      ],
      warning: "Futures trading is leveraged. Your position can be liquidated if the market moves against you.",
      confirmLabel: t("submitBatch"),
      onConfirm: () => submitBatch(),
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-gradient-to-br from-primary/[0.12] via-white/[0.02] to-transparent px-3.5 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <MdLayers size={18} />
          </span>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-white">{t("batchOrder")}</span>
            <span className="text-2xs text-white/45">
              {pair} · {leverage}x · {marginMode}
            </span>
          </div>
        </div>
        <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-2xs font-semibold text-white/60">
          {rows.length}/20
        </span>
      </div>

      <div className="flex flex-col gap-2">
        {rows.map((row, index) => {
          const isMarket = isMarketBatchType(row.type);
          const isConditional = isConditionalBatchType(row.type);
          const hasLimitPrice = needsLimitPrice(row.type);
          const rowPrice = hasLimitPrice
            ? parse(row.price)
            : isConditional
              ? parse(row.triggerPrice) || Number(marketPrice ?? 0)
              : Number(marketPrice ?? 0);
          const rowMargin = (rowPrice * parse(row.quantity)) / Math.max(leverage, 1);
          return (
            <div key={row.id} className="flex flex-col gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.025] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-white/[0.06] text-2xs font-bold text-white/50">
                    {index + 1}
                  </span>
                  <div className="flex overflow-hidden rounded-lg border border-white/[0.07] bg-black/20">
                    {(["buy", "sell"] as const).map((side) => (
                      <button
                        key={side}
                        type="button"
                        onClick={() => updateRow(row.id, { side })}
                        className={clsx(
                          "px-2.5 py-1 text-2xs font-bold capitalize transition-colors",
                          row.side === side
                            ? side === "buy"
                              ? "bg-success-6/20 text-success-6"
                              : "bg-error-1/20 text-error-1"
                            : "text-white/35 hover:text-white/70"
                        )}
                      >
                        {side === "buy" ? t("buy") : t("sell")}
                      </button>
                    ))}
                  </div>
                  <select
                    aria-label="Order type"
                    value={row.type}
                    onChange={(event) =>
                      updateRow(row.id, { type: event.currentTarget.value as BatchType })
                    }
                    className="h-7 rounded-lg border border-white/[0.07] bg-black/20 px-1.5 text-2xs font-bold text-white/80 outline-none"
                  >
                    {BATCH_TYPE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value} className="bg-[#181a20]">
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() => removeRow(row.id)}
                  disabled={rows.length <= 1}
                  aria-label={t("removeOrder")}
                  className="flex h-6 w-6 items-center justify-center rounded-md text-white/35 transition-colors hover:bg-error-1/10 hover:text-error-1 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-white/35"
                >
                  <MdDeleteOutline size={15} />
                </button>
              </div>

              {isConditional && (
                <label className="flex flex-col gap-1">
                  <span className="text-2xs text-white/40">Trigger Price</span>
                  <div className="flex h-9 items-center rounded-lg border border-transparent bg-white/[0.05] px-2.5 transition-colors focus-within:border-primary/60">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.triggerPrice}
                      placeholder="0.00"
                      onChange={(event) => {
                        const value = event.target.value;
                        if (isValidDecimalInput(value, rules.pricePrecision))
                          updateRow(row.id, { triggerPrice: value });
                      }}
                      className="w-full min-w-0 border-none bg-transparent p-0 font-mono text-xs font-semibold tabular-nums text-white outline-none placeholder:text-white/25 focus:ring-0"
                    />
                  </div>
                </label>
              )}

              <div className={clsx("grid gap-2", hasLimitPrice || !isConditional ? "grid-cols-2" : "grid-cols-1")}>
                {(hasLimitPrice || !isConditional) && (
                  <label className="flex flex-col gap-1">
                    <span className="text-2xs text-white/40">
                      {isConditional ? "Limit Price" : t("price")}
                    </span>
                    <div
                      className={clsx(
                        "flex h-9 items-center rounded-lg border border-transparent bg-white/[0.05] px-2.5 transition-colors",
                        !isMarket && "focus-within:border-primary/60",
                        isMarket && "opacity-60"
                      )}
                    >
                      <input
                        type="text"
                        inputMode="decimal"
                        disabled={isMarket}
                        value={isMarket ? "" : row.price}
                        placeholder={isMarket ? t("market") : "0.00"}
                        onChange={(event) => {
                          const value = event.target.value;
                          if (isValidDecimalInput(value, rules.pricePrecision))
                            updateRow(row.id, { price: value });
                        }}
                        className="w-full min-w-0 border-none bg-transparent p-0 font-mono text-xs font-semibold tabular-nums text-white outline-none placeholder:text-white/25 focus:ring-0"
                      />
                    </div>
                  </label>
                )}
                <label className="flex flex-col gap-1">
                  <span className="text-2xs text-white/40">{t("quantity")}</span>
                  <div className="flex h-9 items-center rounded-lg border border-transparent bg-white/[0.05] px-2.5 transition-colors focus-within:border-primary/60">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.quantity}
                      placeholder="0.00"
                      onChange={(event) => {
                        const value = event.target.value;
                        if (isValidDecimalInput(value, rules.quantityPrecision))
                          updateRow(row.id, { quantity: value });
                      }}
                      className="w-full min-w-0 border-none bg-transparent p-0 font-mono text-xs font-semibold tabular-nums text-white outline-none placeholder:text-white/25 focus:ring-0"
                    />
                  </div>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="text-2xs text-white/40">{t("takeProfit")}</span>
                  <div className="flex h-8 items-center rounded-lg border border-transparent bg-white/[0.04] px-2.5 transition-colors focus-within:border-success-6/60">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.takeProfit}
                      placeholder={t("optional")}
                      onChange={(event) => {
                        const value = event.target.value;
                        if (isValidDecimalInput(value, rules.pricePrecision))
                          updateRow(row.id, { takeProfit: value });
                      }}
                      className="w-full min-w-0 border-none bg-transparent p-0 font-mono text-xs font-semibold tabular-nums text-white outline-none placeholder:text-white/25 focus:ring-0"
                    />
                  </div>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-2xs text-white/40">{t("stopLoss")}</span>
                  <div className="flex h-8 items-center rounded-lg border border-transparent bg-white/[0.04] px-2.5 transition-colors focus-within:border-error-1/60">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.stopLoss}
                      placeholder={t("optional")}
                      onChange={(event) => {
                        const value = event.target.value;
                        if (isValidDecimalInput(value, rules.pricePrecision))
                          updateRow(row.id, { stopLoss: value });
                      }}
                      className="w-full min-w-0 border-none bg-transparent p-0 font-mono text-xs font-semibold tabular-nums text-white outline-none placeholder:text-white/25 focus:ring-0"
                    />
                  </div>
                </label>
              </div>

              <div className="flex items-center justify-between text-2xs">
                <span className="text-white/35">{t("requiredMargin")}</span>
                <span className="font-mono font-semibold tabular-nums text-white/70">
                  {rowMargin > 0
                    ? `${rowMargin.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${pair.split("/")[1] ?? ""}`
                    : "—"}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={addRow}
        disabled={rows.length >= 20}
        className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/[0.12] bg-white/[0.02] py-2 text-xs font-semibold text-white/50 transition-colors hover:border-primary/40 hover:bg-primary/[0.06] hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
      >
        <MdAdd size={15} />
        {t("addOrder")}
      </button>

      <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-2xs">
        <span className="text-white/40">
          <span className="text-success-6">{longCount} {t("buy")}</span>
          <span className="mx-1 text-white/20">·</span>
          <span className="text-error-1">{shortCount} {t("sell")}</span>
        </span>
        <span className="flex items-center gap-1 text-white/40">
          {t("estimatedMargin")}
          <span className="font-mono font-semibold tabular-nums text-white/80">
            {margin > 0 ? margin.toLocaleString("en-US", { maximumFractionDigits: 2 }) : "—"}
          </span>
        </span>
      </div>

      {rowsError && (
        <p className="rounded-lg border border-error-1/30 bg-error-1/10 px-3 py-2 text-2xs text-error-1">
          {rowsError}
        </p>
      )}

      <button
        type="button"
        onClick={confirmAndSubmit}
        disabled={normalized.length === 0 || isPending}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-3 text-sm font-bold text-white transition-all hover:bg-primary-strong active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
      >
        {isPending ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
        ) : (
          <MdLayers size={15} />
        )}
        {t("submitBatch")}
      </button>
    </div>
  );
}
