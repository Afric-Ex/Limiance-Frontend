"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader } from "@mantine/core";
import { modals } from "@mantine/modals";
import clsx from "clsx";
import {
  MdAutorenew,
  MdLayers,
  MdOutlineShield,
  MdRefresh,
  MdShowChart,
} from "react-icons/md";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { unwrapObject } from "@/src/lib/api-response";
import { DEFAULT_MODAL_SETTINGS } from "@/src/utils/constants";
import { successNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler } from "@/src/lib/error-handler";
import type { MarketPrecisionRules } from "@/src/utils/market-precision";
import { FuturesBatchOrderForm } from "@/src/components/trades/futures-batch-order-form";
import {
  FuturesAdlList,
  FuturesRiskLimitTable,
  parseFuturesAdl,
  parseFuturesInsurance,
  parseFuturesRiskLimit,
} from "@/src/components/trades/futures-risk-display";

type AnyRecord = Record<string, any>;

function extractRows(res: unknown): AnyRecord[] {
  let current: unknown = res;
  for (let depth = 0; depth < 4; depth += 1) {
    if (Array.isArray(current)) return current as AnyRecord[];
    if (!current || typeof current !== "object") return [];
    const record = current as AnyRecord;
    for (const key of ["items", "rows", "records", "results", "list", "tiers"]) {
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
}: {
  title: string;
  icon: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.02]">
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.05] px-3.5 py-2.5">
        <span className="flex items-center gap-2 text-xs font-bold text-white/85">
          <span className="text-primary">{icon}</span>
          {title}
        </span>
        {action}
      </div>
      <div className="p-3.5">{children}</div>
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

function DynamicTable({ rows }: { rows: AnyRecord[] }) {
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
      <table className="w-full min-w-[420px] text-2xs">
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

function useModeValue(res: unknown, fallback: string) {
  return useMemo(() => {
    const data = unwrapObject<AnyRecord>(res);
    const value = pick(data ?? {}, ["mode", "positionMode", "position_mode", "marginMode", "margin_mode"]);
    return String(value ?? fallback).toLowerCase().replace(/-/g, "_");
  }, [res, fallback]);
}

export function FuturesToolsPanel({
  pair,
  marketPrice,
  rules,
  leverage = 1,
  marginMode = "cross",
}: {
  pair: string;
  marketPrice?: number | null;
  rules: MarketPrecisionRules;
  leverage?: number;
  marginMode?: "cross" | "isolated";
}) {
  const t = useTranslations("Trading");
  const queryClient = useQueryClient();
  const [coin, setCoin] = useState("USDT");
  const [positionId, setPositionId] = useState("");
  const [marginAmount, setMarginAmount] = useState("");
  const [autoAdd, setAutoAdd] = useState(true);

  const positionModeQuery = useQuery({
    queryKey: tradingKeys.futuresPositionMode,
    queryFn: () => tradingService.fetchFuturesPositionMode(),
    retry: false,
  });
  const positionMode = useModeValue(positionModeQuery.data, "one_way");

  const marginModeQuery = useQuery({
    queryKey: tradingKeys.futuresMarginMode,
    queryFn: () => tradingService.fetchFuturesMarginMode(),
    retry: false,
  });
  const currentMarginMode = useModeValue(marginModeQuery.data, marginMode);

  const adlQuery = useQuery({
    queryKey: tradingKeys.futuresAdl,
    queryFn: () => tradingService.fetchFuturesAdl(),
    retry: false,
  });
  const adlItems = parseFuturesAdl(adlQuery.data);

  const insuranceQuery = useQuery({
    queryKey: tradingKeys.futuresInsurance(coin),
    queryFn: () => tradingService.fetchFuturesInsurance({ coin: coin || undefined }),
    retry: false,
  });
  const parsedInsurance = parseFuturesInsurance(insuranceQuery.data, coin || "USDT");

  const riskQuery = useQuery({
    queryKey: tradingKeys.futuresRiskLimit(pair),
    queryFn: () => tradingService.fetchFuturesRiskLimit({ symbol: pair }),
    retry: false,
  });
  const parsedRisk = parseFuturesRiskLimit(riskQuery.data, pair);

  const executionsQuery = useQuery({
    queryKey: tradingKeys.futuresExecutions({ symbol: pair }),
    queryFn: () => tradingService.fetchFuturesExecutions({ symbol: pair, limit: 25 }),
    retry: false,
  });
  const executionRows = extractRows(executionsQuery.data);

  const { mutate: setPositionMode, isPending: positionModePending } = useMutation({
    mutationFn: (mode: "hedge" | "one_way") => tradingService.setFuturesPositionMode(mode),
    onSuccess: () => {
      successNotification(t("success"));
      queryClient.invalidateQueries({ queryKey: tradingKeys.futuresPositionMode });
    },
    onError: (error) => errorMessageHandler(error as any),
  });

  const { mutate: setMarginMode, isPending: marginModePending } = useMutation({
    mutationFn: (mode: "cross" | "isolated") => tradingService.setFuturesMode(mode),
    onSuccess: () => {
      successNotification(t("success"));
      queryClient.invalidateQueries({ queryKey: tradingKeys.futuresMarginMode });
    },
    onError: (error) => errorMessageHandler(error as any),
  });

  const { mutate: addManualMargin, isPending: manualMarginPending } = useMutation({
    mutationFn: () =>
      tradingService.addFuturesManualMargin({
        positionId: positionId.trim(),
        amount: marginAmount.trim(),
      }),
    onSuccess: () => {
      successNotification(t("success"));
      setMarginAmount("");
      queryClient.invalidateQueries({ queryKey: ["margin-positions"] });
      queryClient.invalidateQueries({ queryKey: ["futures-positions"] });
    },
    onError: (error) => errorMessageHandler(error as any),
  });

  const { mutate: toggleAutoAdd, isPending: autoAddPending } = useMutation({
    mutationFn: (enabled: boolean) =>
      tradingService.setFuturesAutoAddMargin({
        ...(positionId.trim() ? { positionId: positionId.trim() } : {}),
        symbol: pair,
        enabled,
      }),
    onSuccess: () => successNotification(t("success")),
    onError: (error) => errorMessageHandler(error as any),
  });

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: tradingKeys.futuresAdl });
    queryClient.invalidateQueries({ queryKey: tradingKeys.futuresInsurance(coin) });
    queryClient.invalidateQueries({ queryKey: tradingKeys.futuresRiskLimit(pair) });
    queryClient.invalidateQueries({ queryKey: tradingKeys.futuresExecutions({ symbol: pair }) });
    queryClient.invalidateQueries({ queryKey: tradingKeys.futuresPositionMode });
    queryClient.invalidateQueries({ queryKey: tradingKeys.futuresMarginMode });
  };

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
        <FuturesBatchOrderForm
          pair={pair}
          marketPrice={marketPrice}
          rules={rules}
          leverage={leverage}
          marginMode={marginMode}
          positionMode={positionMode === "hedge" ? "hedge" : "one_way"}
        />
      ),
    });
  };

  const loading = (query: { isLoading: boolean; isFetching: boolean }, content: ReactNode) =>
    query.isLoading ? (
      <div className="flex items-center justify-center py-6">
        <Loader size={14} color="gray" />
      </div>
    ) : (
      content
    );

  return (
    <div className="flex flex-col gap-3 p-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-white/70">{t("futuresTools")}</span>
        <button
          type="button"
          onClick={refreshAll}
          className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 py-1 text-2xs font-semibold text-white/55 transition-colors hover:bg-white/[0.07] hover:text-white/85"
        >
          <MdRefresh size={12} />
          {t("refresh")}
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <Card title={t("positionMode")} icon={<MdShowChart size={14} />}>
          <div className="flex items-center gap-1 rounded-lg border border-white/[0.07] bg-black/20 p-1">
            {(["one_way", "hedge"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPositionMode(mode)}
                disabled={positionModePending}
                className={clsx(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-2xs font-bold capitalize transition-colors disabled:opacity-50",
                  positionMode === mode
                    ? "bg-primary/15 text-primary"
                    : "text-white/40 hover:text-white/70"
                )}
              >
                {mode === "one_way" ? t("oneWay") : t("hedge")}
              </button>
            ))}
          </div>
        </Card>

        <Card title={t("marginMode")} icon={<MdOutlineShield size={14} />}>
          <div className="flex items-center gap-1 rounded-lg border border-white/[0.07] bg-black/20 p-1">
            {(["cross", "isolated"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setMarginMode(mode)}
                disabled={marginModePending}
                className={clsx(
                  "flex flex-1 items-center justify-center rounded-md py-1.5 text-2xs font-bold capitalize transition-colors disabled:opacity-50",
                  currentMarginMode === mode
                    ? "bg-primary/15 text-primary"
                    : "text-white/40 hover:text-white/70"
                )}
              >
                {mode === "cross" ? t("cross") : t("isolated")}
              </button>
            ))}
          </div>
        </Card>

        <Card title={t("autoAddMargin")} icon={<MdAutorenew size={14} />}>
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-2xs text-white/45">{pair}</span>
              <button
                type="button"
                role="switch"
                aria-checked={autoAdd}
                disabled={autoAddPending}
                onClick={() => {
                  const next = !autoAdd;
                  setAutoAdd(next);
                  toggleAutoAdd(next);
                }}
                className={clsx(
                  "relative h-5 w-9 rounded-full transition-colors disabled:opacity-50",
                  autoAdd ? "bg-primary" : "bg-white/[0.15]"
                )}
              >
                <span
                  className={clsx(
                    "absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform",
                    autoAdd ? "left-4" : "left-0.5"
                  )}
                />
              </button>
            </div>
            <span className="text-2xs leading-relaxed text-white/35">
              {autoAdd ? t("enabled") : t("disabled")}
            </span>
          </div>
        </Card>

        <Card title={t("manualMargin")} icon={<MdOutlineShield size={14} />}>
          <div className="flex flex-col gap-2">
            <input
              value={positionId}
              onChange={(event) => setPositionId(event.target.value)}
              placeholder={t("positionId")}
              className="h-8 rounded-lg border border-white/[0.07] bg-white/[0.04] px-2.5 font-mono text-2xs text-white outline-none placeholder:text-white/25 focus:border-primary/50"
            />
            <div className="flex gap-2">
              <input
                value={marginAmount}
                onChange={(event) => setMarginAmount(event.target.value)}
                inputMode="decimal"
                placeholder={t("amount")}
                className="h-8 min-w-0 flex-1 rounded-lg border border-white/[0.07] bg-white/[0.04] px-2.5 font-mono text-2xs text-white outline-none placeholder:text-white/25 focus:border-primary/50"
              />
              <button
                type="button"
                onClick={() => addManualMargin()}
                disabled={manualMarginPending || !positionId.trim() || !marginAmount.trim()}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-2xs font-bold text-white transition-colors hover:bg-primary-strong disabled:opacity-45"
              >
                {manualMarginPending && <Loader size={10} color="white" />}
                {t("addMargin")}
              </button>
            </div>
          </div>
        </Card>

        <Card title={t("insuranceFund")} icon={<MdOutlineShield size={14} />}>
          <div className="flex flex-col gap-2">
            <input
              value={coin}
              onChange={(event) => setCoin(event.target.value.toUpperCase())}
              placeholder={t("coin")}
              className="h-8 rounded-lg border border-white/[0.07] bg-white/[0.04] px-2.5 text-2xs font-semibold uppercase text-white outline-none placeholder:text-white/25 focus:border-primary/50"
            />
            {loading(
              insuranceQuery,
              <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase tracking-wider text-white/40">
                    {parsedInsurance.quote} Reserve
                  </span>
                  <span className="font-mono text-sm font-bold text-white">
                    {parsedInsurance.balance != null
                      ? `$${parsedInsurance.balance.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
                      : "—"}
                  </span>
                </div>
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
                  Active
                </span>
              </div>
            )}
          </div>
        </Card>

        <Card title={t("adlRanking")} icon={<MdShowChart size={14} />}>
          {loading(adlQuery, <FuturesAdlList items={adlItems} compact />)}
        </Card>

        <Card title={t("riskLimit")} icon={<MdOutlineShield size={14} />}>
          {loading(riskQuery, <FuturesRiskLimitTable parsed={parsedRisk} />)}
        </Card>

        <Card title={t("batchOrders")} icon={<MdLayers size={14} />}>
          <div className="flex flex-col gap-2">
            <span className="text-2xs leading-relaxed text-white/40">
              {pair} · {leverage ?? 1}x · {marginMode ?? "cross"}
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

        <Card title={t("executions")} icon={<MdShowChart size={14} />}>
          {loading(
            executionsQuery,
            executionRows.length > 0 ? (
              <DynamicTable rows={executionRows} />
            ) : (
              <KeyValues data={unwrapObject<AnyRecord>(executionsQuery.data)} />
            )
          )}
        </Card>
      </div>
    </div>
  );
}
