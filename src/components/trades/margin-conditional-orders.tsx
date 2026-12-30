"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader } from "@mantine/core";
import clsx from "clsx";
import { tradingService, tradingKeys } from "@/src/services/trading";
import { readList } from "@/src/lib/api-response";
import { successNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { parseDate } from "@/src/lib/parse-date";

type CondRecord = Record<string, any>;

export type ConditionalKind = "conditional" | "tpsl" | "oco";

type Kind = ConditionalKind;

const pick = (record: CondRecord, keys: string[]) =>
  keys.map((key) => record?.[key]).find((value) => value !== undefined && value !== null && value !== "");

const rawType = (record: CondRecord) =>
  String(pick(record, ["order_type", "orderType", "type", "leg_type", "legType"]) ?? "").toLowerCase();

const kindOf = (record: CondRecord): Kind => {
  const type = rawType(record);
  if (
    type.includes("oco") ||
    Boolean(record?.ocoId ?? record?.oco_id ?? record?.orderListId ?? record?.order_list_id) ||
    (pick(record, ["tp_trigger_price", "takeProfit"]) && pick(record, ["sl_trigger_price", "stopLoss"]))
  ) {
    return "oco";
  }
  if (/tp|sl|take|stop|loss/.test(type)) return "tpsl";
  if (pick(record, ["tp_trigger_price", "sl_trigger_price", "takeProfit", "stopLoss"])) return "tpsl";
  return "conditional";
};

const normalize = (record: CondRecord) => ({
  id: String(pick(record, ["id", "orderId", "order_id", "conditionalId"]) ?? ""),
  pair: String(pick(record, ["pair", "symbol", "instrument", "tradingPair"]) ?? "—"),
  side: String(pick(record, ["order_side", "orderSide", "side", "direction"]) ?? ""),
  type: rawType(record) || "conditional",
  kind: kindOf(record),
  trigger: pick(record, ["trigger_price", "triggerPrice", "stopPrice", "tp_trigger_price", "sl_trigger_price"]),
  quantity: pick(record, ["quantity", "qty", "amount", "size"]),
  status: String(pick(record, ["status", "state"]) ?? ""),
  createdAt: pick(record, ["createdAt", "created_at", "timestamp", "time"]),
});

const fmt = (value: unknown, decimals = 6) => {
  const n = Number(value);
  return Number.isFinite(n)
    ? n.toLocaleString(undefined, { maximumFractionDigits: decimals })
    : "—";
};

const fmtDate = (value: unknown) => {
  const date = parseDate(value);
  return date ? date.toLocaleString() : "—";
};

const TERMINAL_CONDITIONAL_STATUSES = new Set([
  "cancelled",
  "canceled",
  "triggered",
  "filled",
  "rejected",
  "expired",
  "completed",
  "executed",
]);

const isOpenConditionalStatus = (status: string) =>
  !TERMINAL_CONDITIONAL_STATUSES.has(status.trim().toLowerCase());

const formatConditionalStatus = (status: string) => {
  const normalized = status.trim().toLowerCase().replace(/_/g, " ");
  return normalized || "—";
};

export function MarginConditionalOrdersPanel({
  pair,
  mobile = false,
  kind = "conditional",
}: {
  pair?: string;
  mobile?: boolean;
  kind?: ConditionalKind;
}) {
  const t = useTranslations("Trading");
  const queryClient = useQueryClient();
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const { data: rows = [], isLoading } = useQuery({
    queryKey: tradingKeys.marginConditional,
    queryFn: () => tradingService.fetchMarginConditionalOrders(),
    select: (res) => readList<CondRecord>(res).map(normalize),
    retry: false,
    refetchInterval: 30_000,
  });

  const filtered = useMemo(() => {
    let list = rows;
    if (pair) {
      const target = pair.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
      list = list.filter(
        (row) => row.pair.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() === target
      );
    }
    if (kind === "tpsl") return list.filter((row) => row.kind === "tpsl");
    if (kind === "oco") return list.filter((row) => row.kind === "oco");
    return list;
  }, [rows, pair, kind]);

  const cancel = async (id: string) => {
    if (!id) return;
    setCancellingId(id);
    try {
      await tradingService.cancelMarginConditional(id);
      successNotification(t("orderCancelled"));
      queryClient.invalidateQueries({ queryKey: tradingKeys.marginConditional });
    } catch (error) {
      errorMessageHandler(error as any);
    } finally {
      setCancellingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader size="sm" color="gray" />
      </div>
    );
  }

  if (filtered.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
        <span className="text-xs text-white/40">{t("noData")}</span>
      </div>
    );
  }

  if (mobile) {
    return (
      <div className="flex flex-col divide-y divide-white/[0.04]">
        {filtered.map((row, index) => (
          <div key={row.id || index} className="flex flex-col gap-2 px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">{row.pair}</span>
                <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-2xs uppercase text-white/50">
                  {row.type}
                </span>
              </div>
              <span className={clsx("text-2xs font-bold uppercase", /sell|short/i.test(row.side) ? "text-error-1" : "text-success-6")}>
                {row.side || "—"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-2xs">
              <span className="flex flex-col">
                <span className="text-white/35">{t("triggerPrice")}</span>
                <span className="font-mono text-white/80">{fmt(row.trigger)}</span>
              </span>
              <span className="flex flex-col">
                <span className="text-white/35">{t("quantity")}</span>
                <span className="font-mono text-white/80">{fmt(row.quantity)}</span>
              </span>
              <span className="flex flex-col">
                <span className="text-white/35">{t("status")}</span>
                <span className="text-white/70">{formatConditionalStatus(row.status)}</span>
              </span>
            </div>
            {isOpenConditionalStatus(row.status) && (
              <button
                type="button"
                onClick={() => cancel(row.id)}
                disabled={!row.id || cancellingId === row.id}
                className="self-start text-2xs font-semibold text-error-1 transition-colors hover:text-error-1/80 disabled:opacity-40"
              >
                {cancellingId === row.id ? t("loading") : t("cancel")}
              </button>
            )}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead className="sticky top-0 z-10 bg-[#181a20]">
          <tr className="border-b border-white/[0.06]">
            <th className="px-3 py-2 text-left font-medium text-white/40">{t("instrument")}</th>
            <th className="px-3 py-2 text-left font-medium text-white/40">{t("direction")}</th>
            <th className="px-3 py-2 text-left font-medium text-white/40">{t("type")}</th>
            <th className="px-3 py-2 text-left font-medium text-white/40">{t("triggerPrice")}</th>
            <th className="px-3 py-2 text-left font-medium text-white/40">{t("quantity")}</th>
            <th className="px-3 py-2 text-left font-medium text-white/40">{t("status")}</th>
            <th className="px-3 py-2 text-left font-medium text-white/40">{t("orderTime")}</th>
            <th className="px-3 py-2 text-right font-medium text-white/40">{t("action")}</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((row, index) => (
            <tr
              key={row.id || index}
              className="border-b border-white/[0.02] transition-colors hover:bg-white/[0.02]"
            >
              <td className="px-3 py-2.5 font-semibold text-white/90">{row.pair}</td>
              <td className="px-3 py-2.5">
                <span
                  className={clsx(
                    "font-bold uppercase",
                    /sell|short/i.test(row.side) ? "text-error-1" : "text-success-6"
                  )}
                >
                  {row.side || "—"}
                </span>
              </td>
              <td className="px-3 py-2.5 uppercase text-white/60">{row.type || "—"}</td>
              <td className="px-3 py-2.5 font-mono text-white/80">{fmt(row.trigger)}</td>
              <td className="px-3 py-2.5 font-mono text-white/80">{fmt(row.quantity)}</td>
              <td className="px-3 py-2.5 capitalize text-white/60">{formatConditionalStatus(row.status)}</td>
              <td className="px-3 py-2.5 font-mono text-white/50">{fmtDate(row.createdAt)}</td>
              <td className="px-3 py-2.5 text-right">
                {isOpenConditionalStatus(row.status) ? (
                  <button
                    type="button"
                    onClick={() => cancel(row.id)}
                    disabled={!row.id || cancellingId === row.id}
                    className="text-2xs font-semibold text-error-1 transition-colors hover:text-error-1/80 disabled:opacity-40"
                  >
                    {cancellingId === row.id ? t("loading") : t("cancel")}
                  </button>
                ) : (
                  <span className="text-2xs text-white/30">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
