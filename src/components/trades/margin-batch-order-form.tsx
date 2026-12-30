"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { MdAdd, MdDeleteOutline, MdLayers } from "react-icons/md";
import {
  tradingService,
  type MarginBatchOrderInput,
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

type BatchSide = "BUY" | "SELL";
type BatchType = "limit" | "market";

type BatchRow = {
  id: string;
  side: BatchSide;
  type: BatchType;
  price: string;
  quantity: string;
  takeProfit: string;
  stopLoss: string;
};

const makeRow = (price: string = ""): BatchRow => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  side: "BUY",
  type: "limit",
  price,
  quantity: "",
  takeProfit: "",
  stopLoss: "",
});

const parse = (value: string) => {
  const n = parseFloat(String(value));
  return Number.isFinite(n) ? n : 0;
};

export function MarginBatchOrderForm({
  pair,
  marketPrice,
  rules,
  leverage = 1,
}: {
  pair: string;
  marketPrice?: number | null;
  rules: MarketPrecisionRules;
  leverage?: number;
}) {
  const t = useTranslations("Trading");
  const queryClient = useQueryClient();
  const defaultPrice = marketPrice && marketPrice > 0 ? String(marketPrice) : "";
  const [rows, setRows] = useState<BatchRow[]>(() => [makeRow(defaultPrice), makeRow(defaultPrice)]);
  const [prechecking, setPrechecking] = useState(false);

  const updateRow = (id: string, patch: Partial<BatchRow>) =>
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  const addRow = () => setRows((current) => [...current, makeRow(defaultPrice)]);
  const removeRow = (id: string) =>
    setRows((current) => (current.length <= 1 ? current : current.filter((row) => row.id !== id)));

  const validRows = useMemo(
    () =>
      rows.filter((row) => {
        const qty = parse(row.quantity);
        const px = parse(row.price);
        return qty > 0 && (row.type === "market" || px > 0);
      }),
    [rows]
  );

  const normalized = useMemo<MarginBatchOrderInput[]>(
    () =>
      validRows.map((row) => {
        const tp = parse(row.takeProfit);
        const sl = parse(row.stopLoss);
        return {
          symbol: pair.toUpperCase(),
          side: row.side,
          type: row.type,
          price: row.type === "market" ? undefined : parse(row.price),
          quantity: parse(row.quantity),
          leverage,
          ...(tp > 0 ? { takeProfit: tp } : {}),
          ...(sl > 0 ? { stopLoss: sl } : {}),
        };
      }),
    [validRows, pair, leverage]
  );

  const notional = useMemo(
    () =>
      rows.reduce((sum, row) => {
        const price = row.type === "market" ? Number(marketPrice ?? 0) : parse(row.price);
        return sum + price * parse(row.quantity);
      }, 0),
    [rows, marketPrice]
  );

  const margin = notional / Math.max(leverage, 1);
  const buyCount = rows.filter((row) => row.side === "BUY").length;
  const sellCount = rows.length - buyCount;

  const { mutate: submitBatch, isPending } = useMutation({
    mutationFn: () => tradingService.placeMarginBatchOrders(normalized),
    onSuccess: (res: any) => {
      const summary = inspectBatchOrderResult(res, normalized.length);
      queryClient.invalidateQueries({ queryKey: ["open-orders"] });
      queryClient.invalidateQueries({ queryKey: ["order-history"] });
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

  const confirmAndSubmit = async () => {
    if (normalized.length === 0 || isPending || prechecking) return;
    setPrechecking(true);
    let serverMargin = 0;
    try {
      const results = await Promise.all(
        normalized.map((leg) =>
          tradingService.preCheckMarginOrder({
            symbol: leg.symbol,
            side: leg.side,
            type: leg.type,
            price: leg.price,
            quantity: leg.quantity,
            leverage: leg.leverage,
          })
        )
      );
      for (const result of results) {
        const data = result?.data ?? result;
        if (data?.success === false || data?.valid === false) {
          const message = data?.message ?? data?.error ?? data?.reason ?? t("precheckFailed");
          throw new Error(String(message));
        }
        serverMargin += Number(
          data?.requiredMargin ?? data?.required_margin ?? data?.marginRequired ?? data?.margin_required ?? 0
        );
      }
    } catch (error) {
      errorMessageHandler(error);
      setPrechecking(false);
      return;
    }
    setPrechecking(false);

    const estimatedMargin = serverMargin > 0 ? serverMargin : margin;
    const tpslCount = normalized.filter((o) => (o.takeProfit ?? 0) > 0 || (o.stopLoss ?? 0) > 0).length;
    openTradeOrderConfirmation({
      title: `Confirm Margin Batch (${normalized.length})`,
      description: `Review ${normalized.length} margin orders for ${pair} before submitting.`,
      rows: [
        { label: "Pair", value: pair },
        { label: "Orders", value: `${normalized.length} (${buyCount} Buy / ${sellCount} Sell)` },
        { label: "Leverage", value: `${leverage}x` },
        ...(tpslCount > 0 ? [{ label: "With TP/SL", value: `${tpslCount}` }] : []),
        {
          label: t("estimatedMargin"),
          value: estimatedMargin > 0 ? `${estimatedMargin.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${pair.split("/")[1] ?? ""}` : "—",
        },
      ],
      warning: t("marginOrdersUseBorrowedFunds"),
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
              {pair} · {leverage}x
            </span>
          </div>
        </div>
        <span className="rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-2xs font-semibold text-white/60">
          {rows.length}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        {rows.map((row, index) => {
          const isMarket = row.type === "market";
          const rowPrice = isMarket ? Number(marketPrice ?? 0) : parse(row.price);
          const rowMargin = (rowPrice * parse(row.quantity)) / Math.max(leverage, 1);
          return (
            <div key={row.id} className="flex flex-col gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.025] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-white/[0.06] text-2xs font-bold text-white/50">
                    {index + 1}
                  </span>
                  <div className="flex overflow-hidden rounded-lg border border-white/[0.07] bg-black/20">
                    {(["BUY", "SELL"] as const).map((side) => (
                      <button
                        key={side}
                        type="button"
                        onClick={() => updateRow(row.id, { side })}
                        className={clsx(
                          "px-2.5 py-1 text-2xs font-bold transition-colors",
                          row.side === side
                            ? side === "BUY"
                              ? "bg-success-6/20 text-success-6"
                              : "bg-error-1/20 text-error-1"
                            : "text-white/35 hover:text-white/70"
                        )}
                      >
                        {side === "BUY" ? t("buy") : t("sell")}
                      </button>
                    ))}
                  </div>
                  <div className="flex overflow-hidden rounded-lg border border-white/[0.07] bg-black/20">
                    {(["limit", "market"] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => updateRow(row.id, { type })}
                        className={clsx(
                          "px-2 py-1 text-2xs font-bold capitalize transition-colors",
                          row.type === type
                            ? "bg-white/[0.1] text-white"
                            : "text-white/35 hover:text-white/70"
                        )}
                      >
                        {type === "limit" ? t("limit") : t("market")}
                      </button>
                    ))}
                  </div>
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

              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="text-2xs text-white/40">{t("price")}</span>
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
        className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-white/[0.12] bg-white/[0.02] py-2 text-xs font-semibold text-white/50 transition-colors hover:border-primary/40 hover:bg-primary/[0.06] hover:text-primary"
      >
        <MdAdd size={15} />
        {t("addOrder")}
      </button>

      <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-2xs">
        <span className="text-white/40">
          <span className="text-success-6">{buyCount} {t("buy")}</span>
          <span className="mx-1 text-white/20">·</span>
          <span className="text-error-1">{sellCount} {t("sell")}</span>
        </span>
        <span className="flex items-center gap-1 text-white/40">
          {t("estimatedMargin")}
          <span className="font-mono font-semibold tabular-nums text-white/80">
            {margin > 0 ? margin.toLocaleString("en-US", { maximumFractionDigits: 2 }) : "—"}
          </span>
        </span>
      </div>

      <button
        type="button"
        onClick={confirmAndSubmit}
        disabled={normalized.length === 0 || isPending || prechecking}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-3 text-sm font-bold text-white transition-all hover:bg-primary-strong active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
      >
        {isPending || prechecking ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
        ) : (
          <MdLayers size={15} />
        )}
        {t("submitBatch")}
      </button>
    </div>
  );
}
