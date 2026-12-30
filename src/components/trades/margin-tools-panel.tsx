"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader } from "@mantine/core";
import { modals } from "@mantine/modals";
import clsx from "clsx";
import {
  MdLayers,
  MdOutlineAccountBalanceWallet,
  MdOutlineShield,
  MdRefresh,
  MdShowChart,
} from "react-icons/md";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { unwrapObject } from "@/src/lib/api-response";
import { DEFAULT_MODAL_SETTINGS } from "@/src/utils/constants";
import { successNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { refreshActivePortfolioTopics } from "@/src/lib/portfolio-store";
import type { MarketPrecisionRules } from "@/src/utils/market-precision";
import { MarginBatchOrderForm } from "@/src/components/trades/margin-batch-order-form";

type AnyRecord = Record<string, any>;

function extractRows(res: unknown): AnyRecord[] {
  let current: unknown = res;
  for (let depth = 0; depth < 4; depth += 1) {
    if (Array.isArray(current)) return current as AnyRecord[];
    if (!current || typeof current !== "object") return [];
    const record = current as AnyRecord;
    for (const key of ["items", "rows", "records", "results", "list", "orders", "flows", "collateral", "assets"]) {
      if (Array.isArray(record[key])) return record[key] as AnyRecord[];
    }
    if (record.data === undefined || record.data === null) return [];
    current = record.data;
  }
  return [];
}

const pick = (record: AnyRecord, keys: string[]) =>
  keys.map((key) => record?.[key]).find((value) => value !== undefined && value !== null && value !== "");

const fmt = (value: unknown) => {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  const n = Number(value);
  if (Number.isFinite(n) && String(value).trim() !== "") {
    return n.toLocaleString(undefined, { maximumFractionDigits: 8 });
  }
  return String(value);
};

const humanize = (key: string) =>
  key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

function Card({
  title,
  icon,
  action,
  children,
  compact = false,
}: {
  title: string;
  icon: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  compact?: boolean;
}) {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.02]">
      <div
        className={clsx(
          "flex items-center justify-between gap-2 border-b border-white/[0.05]",
          compact ? "px-3 py-2" : "px-3.5 py-2.5"
        )}
      >
        <span className="flex items-center gap-2 text-xs font-bold text-white/85">
          <span className="text-primary">{icon}</span>
          {title}
        </span>
        {action}
      </div>
      <div className={compact ? "p-3" : "p-3.5"}>{children}</div>
    </div>
  );
}

function KeyValues({ data }: { data: AnyRecord | null }) {
  const t = useTranslations("Trading");
  const entries = useMemo(
    () =>
      Object.entries(data ?? {}).filter(
        ([key, value]) =>
          !/^(id|userId|user_id)$/i.test(key) &&
          (value === null || typeof value !== "object")
      ),
    [data]
  );
  if (!data || entries.length === 0) {
    return <span className="text-2xs text-white/35">{t("noData")}</span>;
  }
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
      {entries.slice(0, 12).map(([key, value]) => (
        <div key={key} className="flex items-center justify-between gap-2 border-b border-white/[0.03] py-1">
          <span className="truncate text-2xs text-white/40">{humanize(key)}</span>
          <span className="font-mono text-2xs font-semibold tabular-nums text-white/85">
            {fmt(value)}
          </span>
        </div>
      ))}
    </div>
  );
}

function DynamicTable({ rows, compact = false }: { rows: AnyRecord[]; compact?: boolean }) {
  const t = useTranslations("Trading");
  const columns = useMemo(() => {
    const keys = new Set<string>();
    rows.slice(0, 20).forEach((row) => {
      Object.entries(row ?? {}).forEach(([key, value]) => {
        if (value === null || typeof value !== "object") keys.add(key);
      });
    });
    return Array.from(keys).slice(0, 6);
  }, [rows]);

  if (rows.length === 0) {
    return <span className="text-2xs text-white/35">{t("noData")}</span>;
  }

  return (
    <div className="-mx-1 overflow-x-auto">
      <table className={clsx("w-full text-2xs", compact ? "min-w-[320px]" : "min-w-[420px]")}>
        <thead>
          <tr className="border-b border-white/[0.06]">
            {columns.map((column) => (
              <th key={column} className="px-1.5 py-1.5 text-left font-medium text-white/40">
                {humanize(column)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, 25).map((row, index) => (
            <tr key={row.id ?? index} className="border-b border-white/[0.02]">
              {columns.map((column) => (
                <td key={column} className="px-1.5 py-1.5 font-mono tabular-nums text-white/75">
                  {fmt(row[column])}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function MarginToolsPanel({
  pair,
  marketPrice,
  rules,
  leverage = 1,
  tradeMode = "cross",
  compact = false,
}: {
  pair: string;
  marketPrice?: number | null;
  rules: MarketPrecisionRules;
  leverage?: number;
  tradeMode?: "cross" | "isolated";
  compact?: boolean;
}) {
  const t = useTranslations("Trading");
  const queryClient = useQueryClient();
  const [autoBorrow, setAutoBorrow] = useState(false);
  const [autoRepay, setAutoRepay] = useState(false);
  const [maxLeverage, setMaxLeverage] = useState(String(leverage));
  const [tp, setTp] = useState("");
  const [sl, setSl] = useState("");
  const [tpSlSide, setTpSlSide] = useState<"BUY" | "SELL">("SELL");
  const [tpSlType, setTpSlType] = useState<"MARKET" | "LIMIT">("MARKET");
  const [tpSlLimit, setTpSlLimit] = useState("");
  const [tpSlQty, setTpSlQty] = useState("");

  const settingsQuery = useQuery({
    queryKey: tradingKeys.marginSettings,
    queryFn: () => tradingService.fetchMarginSettings(),
    retry: false,
  });

  useEffect(() => {
    const data = unwrapObject<AnyRecord>(settingsQuery.data);
    if (!data) return;
    const borrow = pick(data, ["auto_borrow_enabled", "autoBorrowEnabled"]);
    const repay = pick(data, ["auto_repay_enabled", "autoRepayEnabled"]);
    if (typeof borrow === "boolean") setAutoBorrow(borrow);
    if (typeof repay === "boolean") setAutoRepay(repay);
    const lev = pick(data, ["max_leverage", "maxLeverage"]);
    if (lev !== undefined) setMaxLeverage(String(lev));
  }, [settingsQuery.data]);

  const leveragesQuery = useQuery({
    queryKey: tradingKeys.marginLeverages,
    queryFn: () => tradingService.fetchMarginLeverages(),
    retry: false,
  });
  const leverageRows = extractRows(leveragesQuery.data);

  const collateralQuery = useQuery({
    queryKey: tradingKeys.marginCollateral,
    queryFn: () => tradingService.fetchMarginCollateral(),
    retry: false,
  });
  const collateralRows = extractRows(collateralQuery.data);

  const capitalFlowQuery = useQuery({
    queryKey: tradingKeys.marginCapitalFlow({ page: 1, limit: 25 }),
    queryFn: () => tradingService.fetchMarginCapitalFlow({ page: 1, limit: 25 }),
    retry: false,
  });
  const capitalFlowRows = extractRows(capitalFlowQuery.data);

  const conditionalQuery = useQuery({
    queryKey: tradingKeys.marginConditional,
    queryFn: () => tradingService.fetchMarginConditionalOrders(),
    retry: false,
  });
  const conditionalRows = extractRows(conditionalQuery.data);

  const { mutate: saveSettings, isPending: savingSettings } = useMutation({
    mutationFn: (data: { auto_borrow_enabled: boolean; auto_repay_enabled: boolean }) =>
      tradingService.updateMarginSettings(data),
    onSuccess: () => {
      successNotification(t("success"));
      queryClient.invalidateQueries({ queryKey: tradingKeys.marginSettings });
      queryClient.invalidateQueries({ queryKey: ["margin-account"] });
    },
    onError: (error) => errorMessageHandler(error as any),
  });

  const persistAutoSettings = (nextBorrow: boolean, nextRepay: boolean) => {
    const prevBorrow = autoBorrow;
    const prevRepay = autoRepay;
    setAutoBorrow(nextBorrow);
    setAutoRepay(nextRepay);
    saveSettings(
      { auto_borrow_enabled: nextBorrow, auto_repay_enabled: nextRepay },
      {
        onError: () => {
          setAutoBorrow(prevBorrow);
          setAutoRepay(prevRepay);
        },
      }
    );
  };

  const { mutate: saveLeverage, isPending: savingLeverage } = useMutation({
    mutationFn: () => tradingService.setMarginLeverage(Number(maxLeverage)),
    onSuccess: () => {
      successNotification(t("success"));
      queryClient.invalidateQueries({ queryKey: tradingKeys.marginLeverages });
      queryClient.invalidateQueries({ queryKey: tradingKeys.marginSettings });
    },
    onError: (error) => errorMessageHandler(error as any),
  });

  const { mutate: saveMode, isPending: savingMode } = useMutation({
    mutationFn: (mode: "cross" | "isolated") => tradingService.setMarginMode(mode),
    onSuccess: () => {
      successNotification(t("success"));
      queryClient.invalidateQueries({ queryKey: tradingKeys.marginSettings });
    },
    onError: (error) => errorMessageHandler(error as any),
  });

  const { mutate: cancelAllByPair, isPending: cancellingAll } = useMutation({
    mutationFn: () => tradingService.cancelAllMarginOrdersByPair(pair),
    onSuccess: () => {
      successNotification(t("batchCancelled"));
      queryClient.invalidateQueries({ queryKey: ["open-orders"] });
      queryClient.invalidateQueries({ queryKey: ["order-history"] });
      queryClient.invalidateQueries({ queryKey: ["margin-open-orders"] });
      queryClient.invalidateQueries({ queryKey: ["margin-order-history"] });
      queryClient.invalidateQueries({ queryKey: ["margin-account"] });
      queryClient.invalidateQueries({ queryKey: ["margin-positions"] });
      refreshActivePortfolioTopics();
    },
    onError: (error) => errorMessageHandler(error as any),
  });

  const [cancellingConditionalId, setCancellingConditionalId] = useState<string | null>(null);
  const cancelConditional = async (orderId: string) => {
    setCancellingConditionalId(orderId);
    try {
      await tradingService.cancelMarginConditional(orderId);
      successNotification(t("orderCancelled"));
      queryClient.invalidateQueries({ queryKey: tradingKeys.marginConditional });
    } catch (error) {
      errorMessageHandler(error as any);
    } finally {
      setCancellingConditionalId(null);
    }
  };

  const { mutate: placeTp, isPending: placingTp } = useMutation({
    mutationFn: () =>
      tradingService.placeMarginTakeProfit({
        symbol: pair,
        order_side: tpSlSide,
        order_type: tpSlType,
        trigger_price: tp,
        quantity: tpSlQty,
        limit_price: tpSlType === "LIMIT" ? tpSlLimit : tp,
      }),
    onSuccess: () => {
      successNotification(t("success"));
      setTp("");
      setTpSlLimit("");
      setTpSlQty("");
      queryClient.invalidateQueries({ queryKey: tradingKeys.marginConditional });
    },
    onError: (error) => errorMessageHandler(error as any),
  });

  const { mutate: placeSl, isPending: placingSl } = useMutation({
    mutationFn: () =>
      tradingService.placeMarginStopLoss({
        symbol: pair,
        order_side: tpSlSide,
        order_type: tpSlType,
        trigger_price: sl,
        quantity: tpSlQty,
        limit_price: tpSlType === "LIMIT" ? tpSlLimit : sl,
      }),
    onSuccess: () => {
      successNotification(t("success"));
      setSl("");
      setTpSlLimit("");
      setTpSlQty("");
      queryClient.invalidateQueries({ queryKey: tradingKeys.marginConditional });
    },
    onError: (error) => errorMessageHandler(error as any),
  });

  const openBatchOrders = () => {
    modals.open({
      ...DEFAULT_MODAL_SETTINGS,
      size: "lg",
      title: (
        <span className="flex items-center gap-2 text-sm font-bold text-white">
          <MdLayers size={16} className="text-primary" />
          {t("batchOrders")}
        </span>
      ),
      styles: {
        content: {
          backgroundColor: "#13151c",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: "16px",
        },
        header: { backgroundColor: "transparent", padding: "16px 20px" },
        body: { padding: "0 20px 20px" },
      },
      children: (
        <MarginBatchOrderForm
          pair={pair}
          marketPrice={marketPrice}
          rules={rules}
          leverage={leverage}
        />
      ),
    });
  };

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: tradingKeys.marginSettings });
    queryClient.invalidateQueries({ queryKey: tradingKeys.marginLeverages });
    queryClient.invalidateQueries({ queryKey: tradingKeys.marginCollateral });
    queryClient.invalidateQueries({ queryKey: tradingKeys.marginCapitalFlow({ page: 1, limit: 25 }) });
    queryClient.invalidateQueries({ queryKey: tradingKeys.marginTradesByPair(pair, 25) });
    queryClient.invalidateQueries({ queryKey: tradingKeys.marginConditional });
  };

  const loading = (query: { isLoading: boolean }, content: ReactNode) =>
    query.isLoading ? (
      <div className="flex items-center justify-center py-6">
        <Loader size={14} color="gray" />
      </div>
    ) : (
      content
    );

  const toggle = (value: boolean, onChange: (next: boolean) => void, disabled?: boolean) => (
    <button
      type="button"
      role="switch"
      aria-checked={value}
      disabled={disabled}
      onClick={() => onChange(!value)}
      className={clsx(
        "relative h-5 w-9 rounded-full transition-colors disabled:opacity-50",
        value ? "bg-primary" : "bg-white/[0.15]"
      )}
    >
      <span
        className={clsx(
          "absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform",
          value ? "left-4" : "left-0.5"
        )}
      />
    </button>
  );

  return (
    <div className={clsx("flex flex-col gap-3", compact ? "p-0" : "p-1")}>
      <div className={clsx("flex items-center justify-between gap-2", compact && "flex-wrap")}>
        <span className="text-xs font-bold text-white/70">{t("marginTools")}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => cancelAllByPair()}
            disabled={cancellingAll}
            className="rounded-lg border border-error-1/30 bg-error-1/10 px-2 py-1 text-2xs font-semibold text-error-1 transition-colors hover:bg-error-1/20 disabled:opacity-50"
          >
            {t("cancelAllByPair")}
          </button>
          <button
            type="button"
            onClick={refreshAll}
            className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 py-1 text-2xs font-semibold text-white/55 transition-colors hover:bg-white/[0.07] hover:text-white/85"
          >
            <MdRefresh size={12} />
            {t("refresh")}
          </button>
        </div>
      </div>

      <div className={clsx("grid gap-3", compact ? "grid-cols-1" : "md:grid-cols-2")}>
        <Card compact={compact} title={t("marginSettings")} icon={<MdOutlineShield size={14} />}>
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-2xs text-white/55">{t("autoBorrow")}</span>
              {toggle(autoBorrow, (next) => persistAutoSettings(next, autoRepay), savingSettings)}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-2xs text-white/55">{t("autoRepay")}</span>
              {toggle(autoRepay, (next) => persistAutoSettings(autoBorrow, next), savingSettings)}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-2xs text-white/55">{t("maxLeverage")}</span>
              <div className="flex items-center gap-1.5">
                <input
                  value={maxLeverage}
                  onChange={(event) => setMaxLeverage(event.target.value)}
                  inputMode="numeric"
                  className="h-7 w-16 rounded-md border border-white/[0.07] bg-white/[0.04] px-2 text-center font-mono text-2xs text-white outline-none focus:border-primary/50"
                />
                <button
                  type="button"
                  onClick={() => saveLeverage()}
                  disabled={savingLeverage}
                  className="rounded-md bg-primary/15 px-2 py-1 text-2xs font-bold text-primary transition-colors hover:bg-primary/25 disabled:opacity-50"
                >
                  {t("apply")}
                </button>
              </div>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-white/[0.07] bg-black/20 p-1">
              {(["cross", "isolated"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => saveMode(mode)}
                  disabled={savingMode}
                  className={clsx(
                    "flex flex-1 items-center justify-center rounded-md py-1.5 text-2xs font-bold capitalize transition-colors disabled:opacity-50",
                    tradeMode === mode ? "bg-primary/15 text-primary" : "text-white/40 hover:text-white/70"
                  )}
                >
                  {mode === "cross" ? t("cross") : t("isolated")}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => persistAutoSettings(autoBorrow, autoRepay)}
              disabled={savingSettings}
              className="rounded-lg bg-primary/15 py-1.5 text-2xs font-bold text-primary transition-colors hover:bg-primary/25 disabled:opacity-50"
            >
              {t("apply")}
            </button>
          </div>
        </Card>

        <Card compact={compact} title={t("leverage")} icon={<MdShowChart size={14} />}>
          {loading(
            leveragesQuery,
            leverageRows.length > 0 ? (
              <DynamicTable rows={leverageRows} compact={compact} />
            ) : (
              <KeyValues data={unwrapObject<AnyRecord>(leveragesQuery.data)} />
            )
          )}
        </Card>

        <Card compact={compact} title={t("collateral")} icon={<MdOutlineAccountBalanceWallet size={14} />}>
          {loading(
            collateralQuery,
            collateralRows.length > 0 ? (
              <DynamicTable rows={collateralRows} compact={compact} />
            ) : (
              <KeyValues data={unwrapObject<AnyRecord>(collateralQuery.data)} />
            )
          )}
        </Card>

        <Card compact={compact} title={t("capitalFlow")} icon={<MdShowChart size={14} />}>
          {loading(capitalFlowQuery, <DynamicTable rows={capitalFlowRows} compact={compact} />)}
        </Card>

        <Card compact={compact} title={t("batchOrders")} icon={<MdLayers size={14} />}>
          <div className="flex flex-col gap-2">
            <span className="text-2xs leading-relaxed text-white/40">
              {pair} · {leverage}x
            </span>
            <button
              type="button"
              onClick={openBatchOrders}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-primary/15 py-2 text-xs font-bold text-primary transition-colors hover:bg-primary/25"
            >
              <MdLayers size={14} />
              {t("batchOrder")}
            </button>
          </div>
        </Card>

        <Card compact={compact} title={t("takeProfit") + " / " + t("stopLoss")} icon={<MdOutlineShield size={14} />}>
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-2 gap-2">
              <div className="flex overflow-hidden rounded-lg border border-white/[0.07] bg-black/20">
                {(["BUY", "SELL"] as const).map((side) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => setTpSlSide(side)}
                    className={clsx(
                      "flex-1 py-1.5 text-2xs font-bold transition-colors",
                      tpSlSide === side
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
                {(["MARKET", "LIMIT"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setTpSlType(type)}
                    className={clsx(
                      "flex-1 py-1.5 text-2xs font-bold capitalize transition-colors",
                      tpSlType === type ? "bg-white/[0.1] text-white" : "text-white/35 hover:text-white/70"
                    )}
                  >
                    {type === "MARKET" ? t("market") : t("limit")}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                value={tp}
                onChange={(event) => setTp(event.target.value)}
                inputMode="decimal"
                placeholder={t("takeProfit")}
                className="h-8 rounded-lg border border-white/[0.07] bg-white/[0.04] px-2.5 font-mono text-2xs text-white outline-none placeholder:text-white/25 focus:border-primary/50"
              />
              <input
                value={sl}
                onChange={(event) => setSl(event.target.value)}
                inputMode="decimal"
                placeholder={t("stopLoss")}
                className="h-8 rounded-lg border border-white/[0.07] bg-white/[0.04] px-2.5 font-mono text-2xs text-white outline-none placeholder:text-white/25 focus:border-primary/50"
              />
              <input
                value={tpSlQty}
                onChange={(event) => setTpSlQty(event.target.value)}
                inputMode="decimal"
                placeholder={t("quantity")}
                className="h-8 rounded-lg border border-white/[0.07] bg-white/[0.04] px-2.5 font-mono text-2xs text-white outline-none placeholder:text-white/25 focus:border-primary/50"
              />
              {tpSlType === "LIMIT" ? (
                <input
                  value={tpSlLimit}
                  onChange={(event) => setTpSlLimit(event.target.value)}
                  inputMode="decimal"
                  placeholder={t("limitPrice")}
                  className="h-8 rounded-lg border border-white/[0.07] bg-white/[0.04] px-2.5 font-mono text-2xs text-white outline-none placeholder:text-white/25 focus:border-primary/50"
                />
              ) : (
                <div className="h-8 rounded-lg border border-white/[0.04] bg-white/[0.02] px-2.5 text-2xs leading-8 text-white/25">
                  {t("market")}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => placeTp()}
                disabled={placingTp || !tp || !tpSlQty}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-success-6/15 py-1.5 text-2xs font-bold text-success-6 transition-colors hover:bg-success-6/25 disabled:opacity-45"
              >
                {placingTp && <Loader size={10} color="green" />}
                {t("placeTp")}
              </button>
              <button
                type="button"
                onClick={() => placeSl()}
                disabled={placingSl || !sl || !tpSlQty}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-error-1/15 py-1.5 text-2xs font-bold text-error-1 transition-colors hover:bg-error-1/25 disabled:opacity-45"
              >
                {placingSl && <Loader size={10} color="red" />}
                {t("placeSl")}
              </button>
            </div>
          </div>
        </Card>

        <Card compact={compact} title={t("conditionalOrders")} icon={<MdOutlineShield size={14} />}>
          {loading(
            conditionalQuery,
            conditionalRows.length === 0 ? (
              <span className="text-2xs text-white/35">{t("noData")}</span>
            ) : (
              <div className="-mx-1 overflow-x-auto">
                <table className={clsx("w-full text-2xs", compact ? "min-w-[360px]" : "min-w-[520px]")}>
                  <thead>
                    <tr className="border-b border-white/[0.06]">
                      <th className="px-1.5 py-1.5 text-left font-medium text-white/40">{t("symbol")}</th>
                      <th className="px-1.5 py-1.5 text-left font-medium text-white/40">{t("orderSide")}</th>
                      <th className="px-1.5 py-1.5 text-left font-medium text-white/40">{t("type")}</th>
                      <th className="px-1.5 py-1.5 text-left font-medium text-white/40">{t("triggerPrice")}</th>
                      <th className="px-1.5 py-1.5 text-left font-medium text-white/40">{t("quantity")}</th>
                      <th className="px-1.5 py-1.5 text-right font-medium text-white/40">{t("action")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {conditionalRows.slice(0, 25).map((row, index) => {
                      const id = String(pick(row, ["id", "orderId", "order_id", "conditionalId"]) ?? "");
                      return (
                        <tr key={id || index} className="border-b border-white/[0.02]">
                          <td className="px-1.5 py-1.5 text-white/80">{fmt(pick(row, ["symbol", "pair"]))}</td>
                          <td className="px-1.5 py-1.5 uppercase text-white/75">{fmt(pick(row, ["order_side", "orderSide", "side"]))}</td>
                          <td className="px-1.5 py-1.5 uppercase text-white/60">{fmt(pick(row, ["order_type", "orderType", "type"]))}</td>
                          <td className="px-1.5 py-1.5 font-mono text-white/75">{fmt(pick(row, ["trigger_price", "triggerPrice", "stopPrice"]))}</td>
                          <td className="px-1.5 py-1.5 font-mono text-white/75">{fmt(pick(row, ["quantity", "qty", "amount"]))}</td>
                          <td className="px-1.5 py-1.5 text-right">
                            <button
                              type="button"
                              onClick={() => id && cancelConditional(id)}
                              disabled={!id || cancellingConditionalId === id}
                              className="text-2xs font-semibold text-error-1 transition-colors hover:text-error-1/80 disabled:opacity-40"
                            >
                              {cancellingConditionalId === id ? t("loading") : t("cancel")}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          )}
        </Card>
      </div>
    </div>
  );
}
