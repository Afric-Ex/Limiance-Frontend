"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader } from "@mantine/core";
import { modals } from "@mantine/modals";
import clsx from "clsx";
import { MdChevronRight, MdOutlineWorkspaces } from "react-icons/md";
import { tradingService, tradingKeys } from "@/src/services/trading";
import { readList, unwrapObject } from "@/src/lib/api-response";
import { DEFAULT_MODAL_SETTINGS } from "@/src/utils/constants";
import { successNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { parseDate } from "@/src/lib/parse-date";

type OcoRecord = Record<string, any>;

const pick = (record: OcoRecord, keys: string[]) =>
  keys.map((key) => record?.[key]).find((value) => value !== undefined && value !== null && value !== "");

const normalize = (record: OcoRecord) => ({
  id: String(pick(record, ["id", "ocoId", "oco_id", "orderId", "order_id"]) ?? ""),
  pair: String(pick(record, ["pair", "symbol", "instrument", "tradingPair"]) ?? "—"),
  side: String(pick(record, ["side", "orderSide", "direction"]) ?? ""),
  quantity: pick(record, ["quantity", "qty", "amount", "size"]),
  takeProfit: pick(record, ["takeProfit", "take_profit", "tp", "tpTriggerPrice", "takeProfitPrice"]),
  stopLoss: pick(record, ["stopLoss", "stop_loss", "sl", "slTriggerPrice", "stopLossPrice"]),
  status: String(pick(record, ["status", "state"]) ?? ""),
  exitOrderId: pick(record, ["exitOrderId", "exit_order_id", "exitOrderID"]),
  createdAt: pick(record, ["createdAt", "created_at", "timestamp", "time"]),
  raw: record,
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

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-white/[0.05] py-2.5 last:border-0">
      <span className="text-xs text-white/45">{label}</span>
      <span className="text-right font-mono text-xs font-semibold tabular-nums text-white/90">
        {value}
      </span>
    </div>
  );
}

function OcoDetailsContent({ ocoId, onClose }: { ocoId: string; onClose: () => void }) {
  const t = useTranslations("Trading");
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: tradingKeys.spotOcoById(ocoId),
    queryFn: () => tradingService.fetchSpotOCOById(ocoId),
    select: (res) => normalize(unwrapObject<OcoRecord>(res) ?? {}),
    retry: false,
  });

  const { mutate: cancelOco, isPending: cancelling } = useMutation({
    mutationFn: () => tradingService.cancelSpotOCO(ocoId),
    onSuccess: () => {
      successNotification(t("orderCancelled"));
      queryClient.invalidateQueries({ queryKey: ["spot-ocos"] });
      onClose();
    },
    onError: (error) => errorMessageHandler(error as any),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader size="sm" color="gray" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="py-10 text-center text-xs text-white/45">
        {t("ocoLoadFailed")}
      </div>
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-1 text-white">
      <div className="mb-2 flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.03] px-3 py-2.5">
        <div className="flex flex-col">
          <span className="text-sm font-bold">{data.pair}</span>
          <span className="font-mono text-2xs text-white/40">{data.id || ocoId}</span>
        </div>
        <span
          className={clsx(
            "rounded-full px-2.5 py-1 text-2xs font-bold uppercase tracking-wide",
            /open|active|pending/i.test(data.status)
              ? "bg-success-6/15 text-success-6"
              : "bg-white/[0.07] text-white/55"
          )}
        >
          {data.status || t("oco")}
        </span>
      </div>

      <DetailRow label={t("side")} value={data.side.toUpperCase() || "—"} />
      <DetailRow label={t("quantity")} value={fmt(data.quantity)} />
      <DetailRow
        label={t("takeProfit")}
        value={<span className="text-success-6">{fmt(data.takeProfit)}</span>}
      />
      <DetailRow
        label={t("stopLoss")}
        value={<span className="text-error-1">{fmt(data.stopLoss)}</span>}
      />
      <DetailRow label={t("time")} value={fmtDate(data.createdAt)} />
      {data.exitOrderId && (
        <DetailRow label={t("exitOrderId")} value={String(data.exitOrderId)} />
      )}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 rounded-lg border border-white/[0.08] bg-white/[0.04] py-2.5 text-xs font-semibold text-white/70 transition-colors hover:bg-white/[0.08]"
        >
          {t("close")}
        </button>
        <button
          type="button"
          onClick={() => cancelOco()}
          disabled={cancelling}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-error-1/30 bg-error-1/10 py-2.5 text-xs font-bold text-error-1 transition-colors hover:bg-error-1/20 disabled:opacity-50"
        >
          {cancelling && <Loader size={11} color="red" />}
          {t("cancel")}
        </button>
      </div>
    </div>
  );
}

export function SpotOcoPanel({ pair, mobile = false }: { pair?: string; mobile?: boolean }) {
  const t = useTranslations("Trading");

  const { data: ocos = [], isLoading } = useQuery({
    queryKey: tradingKeys.spotOcos("open"),
    queryFn: () => tradingService.fetchSpotOCOs({ page: 1, limit: 50, status: "open" }),
    select: (res) => readList<OcoRecord>(res).map(normalize),
    refetchInterval: 5000,
    retry: false,
  });

  const filtered = useMemo(() => {
    if (!pair) return ocos;
    const target = pair.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
    return ocos.filter(
      (oco) => oco.pair.replace(/[^a-zA-Z0-9]/g, "").toUpperCase() === target
    );
  }, [ocos, pair]);

  const openDetails = (ocoId: string) => {
    if (!ocoId) return;
    modals.open({
      ...DEFAULT_MODAL_SETTINGS,
      size: "md",
      title: (
        <span className="flex items-center gap-2 text-sm font-bold text-white">
          <MdOutlineWorkspaces size={16} className="text-primary" />
          {t("ocoDetails")}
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
        <OcoDetailsContent ocoId={ocoId} onClose={() => modals.closeAll()} />
      ),
    });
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
        <MdOutlineWorkspaces size={28} className="text-white/15" />
        <span className="text-xs text-white/40">{t("noOcoOrders")}</span>
      </div>
    );
  }

  if (mobile) {
    return (
      <div className="flex flex-col divide-y divide-white/[0.04]">
        {filtered.map((oco, index) => (
          <button
            key={oco.id || index}
            type="button"
            onClick={() => openDetails(oco.id)}
            className="flex flex-col gap-2 px-4 py-3 text-left transition-colors active:bg-white/[0.03]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">{oco.pair}</span>
                <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-2xs capitalize text-white/50">
                  {oco.status || t("oco")}
                </span>
              </div>
              <MdChevronRight size={16} className="text-white/30" />
            </div>
            {oco.id && (
              <span className="font-mono text-2xs text-white/35">
                ID: {oco.id.length > 14 ? `${oco.id.slice(0, 6)}…${oco.id.slice(-4)}` : oco.id}
              </span>
            )}
            <div className="grid grid-cols-3 gap-2 text-2xs">
              <span className="flex flex-col">
                <span className="text-white/35">{t("quantity")}</span>
                <span className="font-mono text-white/80">{fmt(oco.quantity)}</span>
              </span>
              <span className="flex flex-col">
                <span className="text-white/35">{t("takeProfit")}</span>
                <span className="font-mono text-success-6">{fmt(oco.takeProfit)}</span>
              </span>
              <span className="flex flex-col">
                <span className="text-white/35">{t("stopLoss")}</span>
                <span className="font-mono text-error-1">{fmt(oco.stopLoss)}</span>
              </span>
            </div>
          </button>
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
            <th className="px-3 py-2 text-left font-medium text-white/40">{t("quantity")}</th>
            <th className="px-3 py-2 text-left font-medium text-white/40">{t("takeProfit")}</th>
            <th className="px-3 py-2 text-left font-medium text-white/40">{t("stopLoss")}</th>
            <th className="px-3 py-2 text-left font-medium text-white/40">{t("status")}</th>
            <th className="px-3 py-2 text-left font-medium text-white/40">{t("orderId")}</th>
            <th className="px-3 py-2 text-left font-medium text-white/40">{t("orderTime")}</th>
            <th className="px-3 py-2 text-right font-medium text-white/40">{t("action")}</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((oco, index) => (
            <tr
              key={oco.id || index}
              onClick={() => openDetails(oco.id)}
              className="cursor-pointer border-b border-white/[0.02] transition-colors hover:bg-white/[0.02]"
            >
              <td className="px-3 py-2.5 font-semibold text-white/90">{oco.pair}</td>
              <td className="px-3 py-2.5">
                <span
                  className={clsx(
                    "font-bold uppercase",
                    /sell|short/i.test(oco.side) ? "text-error-1" : "text-success-6"
                  )}
                >
                  {oco.side || "—"}
                </span>
              </td>
              <td className="px-3 py-2.5 font-mono text-white/80">{fmt(oco.quantity)}</td>
              <td className="px-3 py-2.5 font-mono text-success-6">{fmt(oco.takeProfit)}</td>
              <td className="px-3 py-2.5 font-mono text-error-1">{fmt(oco.stopLoss)}</td>
              <td className="px-3 py-2.5 capitalize text-white/60">{oco.status || "—"}</td>
              <td className="px-3 py-2.5 font-mono text-white/50">
                {oco.id ? (oco.id.length > 14 ? `${oco.id.slice(0, 6)}…${oco.id.slice(-4)}` : oco.id) : "—"}
              </td>
              <td className="px-3 py-2.5 font-mono text-white/50">{fmtDate(oco.createdAt)}</td>
              <td className="px-3 py-2.5 text-right">
                <span className="inline-flex items-center gap-1 text-2xs font-semibold text-primary">
                  {t("viewOco")}
                  <MdChevronRight size={12} />
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
