"use client";

import { useState, type ReactNode } from "react";
import { Loader, TextInput } from "@mantine/core";
import { modals } from "@mantine/modals";
import clsx from "clsx";
import { useTranslations } from "next-intl";
import { MdEdit } from "react-icons/md";
import { DEFAULT_MODAL_SETTINGS } from "@/src/utils/constants";
import { PositionShare } from "@/src/components/snapshot/position-share";

/* ─────────────────────────────────────────────────────────────────────────────
 * Positions tab for the trading panel.
 *
 * Data comes from the two places the app already reads positions from:
 *   • futures — the `futures_positions` portfolio WebSocket topic (live)
 *   • margin  — positions from GET trading/margin/account
 * Columns that the backend does not return (e.g. Bybit's "Breakeven Price",
 * which needs fee data) are left out rather than filled with made-up values.
 * ──────────────────────────────────────────────────────────────────────────── */

export interface PositionRow {
  key: string;
  id: string;
  market: "futures" | "margin";
  pair: string;
  base: string;
  quote: string;
  isLong: boolean;
  size: number;
  entryPrice: number;
  markPrice: number | null;
  leverage: number;
  modeLabel: string;
  value: number;
  liqPrice: number | null;
  bankruptcyPrice: number | null;
  initialMargin: number | null;
  maintenanceMargin: number | null;
  pnl: number | null;
  roe: number | null;
  takeProfit: number | null;
  stopLoss: number | null;
  autoAddMargin: boolean;
}

const num = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};
const positive = (value: unknown): number | null => {
  const n = num(value);
  return n !== null && n > 0 ? n : null;
};
const firstDefined = (...values: unknown[]) => values.find((v) => v !== undefined && v !== null && v !== "");

function splitPair(raw: any): { pair: string; base: string; quote: string } {
  const text = String(raw?.pair || raw?.symbol || "");
  if (text.includes("/")) {
    const [base, quote] = text.split("/");
    return { pair: text, base, quote };
  }
  const base = String(raw?.base ?? "");
  const quote = String(raw?.quote ?? "USDT");
  return { pair: base ? `${base}/${quote}` : text || "—", base: base || text, quote };
}

function toRow(raw: any, market: "futures" | "margin", index: number): PositionRow {
  const { pair, base, quote } = splitPair(raw);
  const rawSide = String(raw?.side ?? "");
  const rawQty = num(firstDefined(raw?.quantity, raw?.size)) ?? 0;
  const isLong = rawSide ? /^(long|buy)$/i.test(rawSide) : rawQty >= 0;
  const size = Math.abs(rawQty);
  const entryPrice = num(firstDefined(raw?.entryPrice, raw?.entry_price, raw?.average_entry_price, raw?.price, raw?.entry)) ?? 0;
  const markPrice = positive(firstDefined(raw?.markPrice, raw?.mark_price));
  const leverage = positive(raw?.leverage) ?? 1;
  const priceForValue = markPrice ?? entryPrice;

  const initialMargin =
    num(firstDefined(raw?.initialMargin, raw?.initial_margin, raw?.margin, raw?.marginUsed, raw?.margin_used)) ??
    (leverage > 0 && size && entryPrice ? (size * entryPrice) / leverage : null);

  const reportedPnl = num(firstDefined(raw?.unrealizedPnl, raw?.unrealized_pnl_quote));
  const pnl =
    reportedPnl ??
    (markPrice !== null && size
      ? isLong
        ? size * (markPrice - entryPrice)
        : size * (entryPrice - markPrice)
      : null);
  const roe =
    pnl !== null && initialMargin && initialMargin > 0 ? (pnl / initialMargin) * 100 : num(raw?.unrealizedPnlPct);

  const mode = String(raw?.marginMode ?? "").toLowerCase();
  const id = String(firstDefined(raw?.id, raw?._id, raw?.position_id) ?? "");

  return {
    key: id ? `${market}-${id}` : `${market}-${pair}-${raw?.side}-${size}-${entryPrice}-${index}`,
    id,
    market,
    pair,
    base,
    quote,
    isLong,
    size,
    entryPrice,
    markPrice,
    leverage,
    modeLabel: mode === "isolated" ? "isolated" : mode === "cross" ? "cross" : "",
    value: size * priceForValue,
    liqPrice: positive(firstDefined(raw?.liquidationPrice, raw?.liquidation_price)),
    bankruptcyPrice: positive(
      firstDefined(
        raw?.bankruptcyPrice,
        raw?.bankruptcy_price,
        raw?.bankruptPrice,
        raw?.bankrupt_price,
        raw?.estimatedBankruptcyPrice,
        raw?.estimated_bankruptcy_price
      )
    ),
    initialMargin,
    maintenanceMargin: num(firstDefined(raw?.maintenanceMargin, raw?.maintenance_margin)),
    pnl,
    roe,
    takeProfit: positive(firstDefined(raw?.takeProfitPrice, raw?.take_profit_price, raw?.takeProfit, raw?.take_profit)),
    stopLoss: positive(firstDefined(raw?.stopLossPrice, raw?.stop_loss_price, raw?.stopLoss, raw?.stop_loss)),
    autoAddMargin: Boolean(firstDefined(raw?.autoAddMargin, raw?.auto_add_margin) ?? false),
  };
}

const DUST_POSITION_SIZE = 1e-6;
const DUST_POSITION_VALUE = 0.05;

export const isDustPositionSize = (size: number, price = 0): boolean =>
  !Number.isFinite(size) ||
  size <= DUST_POSITION_SIZE ||
  (Number.isFinite(price) && price > 0 && size * price < DUST_POSITION_VALUE);

/** Futures + margin positions as one list, in a stable order (so rows don't jump on live updates). */
export function buildPositionRows(futures: unknown, margin: unknown): PositionRow[] {
  const rows = [
    ...(Array.isArray(futures) ? futures : []).map((p, i) => toRow(p, "futures", i)),
    ...(Array.isArray(margin) ? margin : []).map((p, i) => toRow(p, "margin", i)),
  ].filter((row) => !isDustPositionSize(row.size, row.markPrice ?? row.entryPrice));
  return rows.sort(
    (a, b) =>
      a.pair.localeCompare(b.pair) ||
      Number(b.isLong) - Number(a.isLong) ||
      a.key.localeCompare(b.key)
  );
}

export const fmt = (value: number | null, maxDigits = 6, minDigits = 0) =>
  value === null
    ? "—"
    : value.toLocaleString(undefined, { minimumFractionDigits: minDigits, maximumFractionDigits: maxDigits });
export const fmtPrice = (value: number | null) => fmt(value, 6, 2);
export const fmtMoney = (value: number | null) => fmt(value, 2, 2);

// Same look the futures page uses for its position modals.
const MODAL_STYLES = {
  content: { backgroundColor: "#13151c", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px" },
  header: { backgroundColor: "transparent", padding: "16px 20px" },
  body: { padding: "0 20px 20px" },
};

function PartialCloseForm({ row, onSubmit }: { row: PositionRow; onSubmit: (quantity: string) => void }) {
  const t = useTranslations("Trading");
  const [quantity, setQuantity] = useState("");
  const amount = Number(quantity);
  const valid = quantity !== "" && Number.isFinite(amount) && amount > 0 && amount <= row.size;
  return (
    <div className="flex min-w-[300px] flex-col gap-3">
      <p className="text-xs text-white/60">
        {t("positionSize")} <span className="font-semibold text-white">{fmt(row.size)} {row.base}</span>
      </p>
      <TextInput
        label={t("closeQuantity")}
        placeholder={t("maxValue", { value: fmt(row.size) })}
        value={quantity}
        onChange={(e) => setQuantity(e.currentTarget.value)}
        error={quantity !== "" && !valid ? t("enterQuantityUpTo", { value: fmt(row.size) }) : undefined}
      />
      <button
        type="button"
        disabled={!valid}
        onClick={() => onSubmit(quantity)}
        className="mt-1 h-10 w-full rounded bg-primary text-sm font-semibold text-white transition-opacity disabled:opacity-40"
      >
        {t("confirmPartialClose")}
      </button>
    </div>
  );
}

function TpslForm({
  row,
  onSubmit,
}: {
  row: PositionRow;
  onSubmit: (takeProfit: string, stopLoss: string) => void;
}) {
  const t = useTranslations("Trading");
  const [takeProfit, setTakeProfit] = useState(row.takeProfit !== null ? String(row.takeProfit) : "");
  const [stopLoss, setStopLoss] = useState(row.stopLoss !== null ? String(row.stopLoss) : "");
  const isPrice = (v: string) => v === "" || (Number.isFinite(Number(v)) && Number(v) > 0);
  const tpNum = takeProfit.trim() === "" ? 0 : Number(takeProfit);
  const slNum = stopLoss.trim() === "" ? 0 : Number(stopLoss);
  const referencePrice = row.markPrice ?? row.entryPrice;
  const tpError =
    !isPrice(takeProfit)
      ? t("enterValidPrice")
      : referencePrice > 0 && tpNum > 0
        ? row.isLong
          ? tpNum <= referencePrice
            ? "Take profit must be above the entry/mark price for a long position."
            : undefined
          : tpNum >= referencePrice
            ? "Take profit must be below the entry/mark price for a short position."
            : undefined
        : undefined;
  const slError =
    !isPrice(stopLoss)
      ? t("enterValidPrice")
      : referencePrice > 0 && slNum > 0
        ? row.isLong
          ? slNum >= referencePrice
            ? "Stop loss must be below the entry/mark price for a long position."
            : undefined
          : slNum <= referencePrice
            ? "Stop loss must be above the entry/mark price for a short position."
            : undefined
        : undefined;
  const valid = !tpError && !slError;
  return (
    <div className="flex min-w-[300px] flex-col gap-3">
      <TextInput
        label={t("takeProfitPrice")}
        placeholder={t("enterTargetPrice")}
        value={takeProfit}
        onChange={(e) => setTakeProfit(e.currentTarget.value)}
        error={tpError}
      />
      <TextInput
        label={t("stopLossPrice")}
        placeholder={t("enterTriggerPrice")}
        value={stopLoss}
        onChange={(e) => setStopLoss(e.currentTarget.value)}
        error={slError}
      />
      <button
        type="button"
        disabled={!valid}
        onClick={() => onSubmit(takeProfit.trim(), stopLoss.trim())}
        className="mt-1 h-10 w-full rounded bg-primary text-sm font-semibold text-white transition-opacity disabled:opacity-40"
      >
        {t("confirmUpdate")}
      </button>
    </div>
  );
}

function ManualMarginModalContent({
  row,
  initialMode,
  onSubmit,
}: {
  row: PositionRow;
  initialMode: "add" | "remove";
  onSubmit: (amount: string) => void;
}) {
  const [mode, setMode] = useState<"add" | "remove">(initialMode);
  return (
    <ManualMarginForm
      row={row}
      mode={mode}
      onModeChange={setMode}
      onSubmit={onSubmit}
    />
  );
}

function Th({ children, align = "left" }: { children: ReactNode; align?: "left" | "right" }) {
  return (
    <th
      className={clsx(
        "whitespace-nowrap px-3 py-2 text-2xs font-medium uppercase tracking-wide text-white/40",
        align === "right" ? "text-right" : "text-left"
      )}
    >
      {children}
    </th>
  );
}

interface PositionsTableProps {
  rows: PositionRow[];
  loading: boolean;
  emptyState: ReactNode;
  closingIds: ReadonlySet<string>;
  onClose: (row: PositionRow) => void;
  onPartialClose: (positionId: string, quantity: string) => void;
  onUpdateTpsl: (positionId: string, takeProfit: string, stopLoss: string) => void;
  onAutoAddMargin?: (row: PositionRow, enabled: boolean) => void;
  onAddManualMargin?: (positionId: string, amount: string) => void;
  mobile?: boolean;
}

function ManualMarginForm({
  row,
  mode,
  onModeChange,
  onSubmit,
}: {
  row: PositionRow;
  mode: "add" | "remove";
  onModeChange: (mode: "add" | "remove") => void;
  onSubmit: (amount: string) => void;
}) {
  const [amount, setAmount] = useState("");
  const numAmount = Number(amount);
  const exceedsMargin =
    mode === "remove" &&
    row.initialMargin !== null &&
    Number.isFinite(numAmount) &&
    numAmount > row.initialMargin;
  const valid =
    amount !== "" &&
    Number.isFinite(numAmount) &&
    numAmount > 0 &&
    !exceedsMargin;
  const error = exceedsMargin
    ? `Amount cannot exceed current initial margin (${fmtMoney(row.initialMargin)} ${row.quote})`
    : amount !== "" && !valid
      ? "Enter a positive amount"
      : undefined;
  return (
    <div className="flex min-w-[300px] flex-col gap-3">
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-white/[0.06] bg-white/[0.02] p-0.5">
        {(["add", "remove"] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              onModeChange(value);
              setAmount("");
            }}
            className={clsx(
              "rounded-md py-1.5 text-xs font-semibold transition-colors",
              mode === value
                ? value === "remove"
                  ? "bg-error-1/15 text-error-1"
                  : "bg-primary/20 text-primary"
                : "text-white/50 hover:text-white/80"
            )}
          >
            {value === "add" ? "Add Margin" : "Remove Margin"}
          </button>
        ))}
      </div>
      <p className="text-xs text-white/60">
        {row.pair} · Current Initial Margin:{" "}
        <span className="font-mono font-semibold text-white">
          {fmtMoney(row.initialMargin)} {row.quote}
        </span>
      </p>
      <TextInput
        label={`${mode === "add" ? "Additional" : "Removal"} Margin (${row.quote})`}
        placeholder="e.g. 50"
        value={amount}
        onChange={(e) => setAmount(e.currentTarget.value)}
        error={error}
      />
      <button
        type="button"
        disabled={!valid}
        onClick={() => {
          const value = amount.trim();
          onSubmit(mode === "remove" ? `-${value}` : value);
          modals.closeAll();
        }}
        className={clsx(
          "mt-1 h-10 w-full rounded text-sm font-semibold text-white transition-opacity disabled:opacity-40",
          mode === "remove" ? "bg-error-1 hover:bg-error-1/80" : "bg-primary"
        )}
      >
        {mode === "add" ? "Add Margin" : "Remove Margin"}
      </button>
    </div>
  );
}

export function PositionsTable({
  rows,
  loading,
  emptyState,
  closingIds,
  onClose,
  onPartialClose,
  onUpdateTpsl,
  onAutoAddMargin,
  onAddManualMargin,
  mobile = false,
}: PositionsTableProps) {
  const t = useTranslations("Trading");
  if (loading && rows.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader size="sm" color="gray" />
      </div>
    );
  }
  if (rows.length === 0) return <>{emptyState}</>;

  const confirmClose = (row: PositionRow) =>
    modals.openConfirmModal({
      ...DEFAULT_MODAL_SETTINGS,
      size: "sm",
      styles: MODAL_STYLES,
      title: <span className="text-base font-bold text-white">{t("closePosition")}</span>,
      children: (
        <p className="text-sm text-white/70">
          {t("closePositionConfirm", {
            direction: row.isLong ? t("long") : t("short"),
            size: fmt(row.size),
            base: row.base,
            pair: row.pair,
          })}
        </p>
      ),
      labels: { confirm: t("closeAtMarket"), cancel: t("cancel") },
      confirmProps: { color: "red" },
      onConfirm: () => onClose(row),
    });

  const openPartialClose = (row: PositionRow) =>
    modals.open({
      ...DEFAULT_MODAL_SETTINGS,
      size: "sm",
      styles: MODAL_STYLES,
      title: <span className="text-base font-bold text-white">{t("partialClose", { pair: row.pair })}</span>,
      children: <PartialCloseForm row={row} onSubmit={(quantity) => onPartialClose(row.id, quantity)} />,
    });

  const openTpsl = (row: PositionRow) =>
    modals.open({
      ...DEFAULT_MODAL_SETTINGS,
      size: "sm",
      styles: MODAL_STYLES,
      title: <span className="text-base font-bold text-white">{t("tpSlFor", { pair: row.pair })}</span>,
      children: <TpslForm row={row} onSubmit={(tp, sl) => onUpdateTpsl(row.id, tp, sl)} />,
    });

  const openAddMargin = (row: PositionRow, initialMode: "add" | "remove" = "add") => {
    if (!onAddManualMargin) return;
    modals.open({
      ...DEFAULT_MODAL_SETTINGS,
      size: "sm",
      styles: MODAL_STYLES,
      title: (
        <span className="text-base font-bold text-white">
          {initialMode === "remove" ? "Remove" : "Add"} Margin ({row.pair})
        </span>
      ),
      children: (
        <ManualMarginModalContent
          row={row}
          initialMode={initialMode}
          onSubmit={(amt) => onAddManualMargin(row.id, amt)}
        />
      ),
    });
  };

  if (mobile) {
    return (
      <div className="flex flex-col divide-y divide-white/[0.04]">
        {rows.map((row) => {
          const pnlTone = (row.pnl ?? 0) >= 0 ? "text-[#25AB42]" : "text-[#F6465D]";
          const sign = (row.pnl ?? 0) >= 0 ? "+" : "";
          const closing = closingIds.has(row.key);
          const canClose = row.id !== "" || row.market === "margin";
          const canManage = row.market === "futures" && row.id !== "";
          const canManageMargin = canManage && row.modeLabel === "isolated";
          return (
            <div key={row.key} className="px-4 py-3 flex flex-col gap-2.5">
              {/* Header row */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={clsx("h-full w-0.5 rounded-full self-stretch min-h-[20px]", row.isLong ? "bg-[#25AB42]" : "bg-[#F6465D]")} />
                  <div>
                    <span className="font-bold text-sm text-white">{row.pair}</span>
                    <span className={clsx("ml-2 text-xs font-semibold", row.isLong ? "text-[#25AB42]" : "text-[#F6465D]")}>
                      {row.isLong ? t("long") : t("short")}
                    </span>
                    <span className="ml-1 text-2xs text-white/40">{row.leverage}x</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {row.pnl !== null && (
                    <div className={clsx("text-right font-semibold text-sm", pnlTone)}>
                      <div>{sign}{fmtMoney(row.pnl)} {row.quote}</div>
                      <div className="text-2xs">{row.roe === null ? "" : `${sign}${row.roe.toFixed(2)}%`}</div>
                    </div>
                  )}
                  <PositionShare row={row} />
                </div>
              </div>
              {/* Data grid */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                <div className="flex justify-between"><span className="text-white/40">{t("size")}</span><span className="text-white/90 font-mono">{fmt(row.size)} {row.base}</span></div>
                <div className="flex justify-between"><span className="text-white/40">{t("value")}</span><span className="text-white/90 font-mono">{fmtMoney(row.value)} {row.quote}</span></div>
                <div className="flex justify-between"><span className="text-white/40">{t("entry")}</span><span className="text-white/90 font-mono">{fmtPrice(row.entryPrice)}</span></div>
                <div className="flex justify-between"><span className="text-white/40">{t("mark")}</span><span className="text-white/90 font-mono">{fmtPrice(row.markPrice)}</span></div>
                <div className="flex justify-between"><span className="text-white/40">{t("liqPrice")}</span><span className="text-white/90 font-mono">{fmtPrice(row.liqPrice)}</span></div>
                <div className="flex justify-between"><span className="text-white/40">Bankruptcy Price</span><span className="text-white/90 font-mono">{fmtPrice(row.bankruptcyPrice)}</span></div>
                {row.market === "futures" && (
                  <>
                    <div className="flex justify-between"><span className="text-white/40">{t("initialMargin")}</span><span className="text-white/90 font-mono">{fmtMoney(row.initialMargin)} {row.quote}</span></div>
                    <div className="flex justify-between"><span className="text-white/40">{t("maintenanceMargin")}</span><span className="text-white/90 font-mono">{fmtMoney(row.maintenanceMargin)} {row.quote}</span></div>
                  </>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-white/40">TP/SL</span>
                  <div className="flex items-center gap-1">
                    <span className="text-[#25AB42] text-xs">{row.takeProfit !== null ? fmtPrice(row.takeProfit) : "—"}</span>
                    <span className="text-white/30">/</span>
                    <span className="text-[#F6465D] text-xs">{row.stopLoss !== null ? fmtPrice(row.stopLoss) : "—"}</span>
                    {canManage && <button onClick={() => openTpsl(row)} className="text-white/30 ml-1"><MdEdit size={12} /></button>}
                  </div>
                </div>
              </div>
              {/* Actions */}
              {canClose && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button disabled={closing} onClick={() => confirmClose(row)} className="flex-1 py-1.5 rounded-lg bg-[#F6465D]/10 text-[#F6465D] text-xs font-semibold active:opacity-70 disabled:opacity-50">
                    {closing ? t("closing") : t("marketClose")}
                  </button>
                  {canManage && (
                    <>
                      <button disabled={closing} onClick={() => openPartialClose(row)} className="flex-1 py-1.5 rounded-lg bg-white/[0.06] text-white/80 text-xs font-semibold active:opacity-70 disabled:opacity-50">
                        {t("partialCloseAction")}
                      </button>
                      {onAddManualMargin && canManageMargin && (
                        <>
                          <button onClick={() => openAddMargin(row, "add")} className="px-2.5 py-1.5 rounded-lg bg-white/[0.06] text-white/80 text-xs font-semibold active:opacity-70">
                            + Margin
                          </button>
                          <button onClick={() => openAddMargin(row, "remove")} className="px-2.5 py-1.5 rounded-lg bg-white/[0.06] text-white/80 text-xs font-semibold active:opacity-70">
                            - Margin
                          </button>
                        </>
                      )}
                      {onAutoAddMargin && canManageMargin && (
                        <button
                          onClick={() => onAutoAddMargin(row, !row.autoAddMargin)}
                          className={clsx(
                            "px-2.5 py-1.5 rounded-lg text-xs font-semibold",
                            row.autoAddMargin ? "bg-primary/20 text-primary" : "bg-white/[0.06] text-white/60"
                          )}
                        >
                          Auto-Margin {row.autoAddMargin ? "ON" : "OFF"}
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1280px] text-xs">
        <thead className="sticky top-0 z-10 bg-[#181a20]">
          <tr className="border-b border-white/[0.06]">
            <Th>{t("contracts")}</Th>
            <Th>{t("qty")}</Th>
            <Th>{t("value")}</Th>
            <Th>{t("entryPrice")}</Th>
            <Th>{t("markPrice")}</Th>
            <Th>{t("liqPrice")}</Th>
            <Th>Bankruptcy Price</Th>
            <Th>{t("initialMargin")}</Th>
            <Th>{t("maintenanceMargin")}</Th>
            <Th>{t("unrealizedPnl")}</Th>
            <Th>{t("tpSl")}</Th>
            <Th align="right">{t("closeBy")}</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const tone = row.isLong ? "text-[#25AB42]" : "text-[#F6465D]";
            const pnlTone = (row.pnl ?? 0) >= 0 ? "text-[#25AB42]" : "text-[#F6465D]";
            const sign = (row.pnl ?? 0) >= 0 ? "+" : "";
            const closing = closingIds.has(row.key);
            const canClose = row.id !== "" || row.market === "margin";
            const canManage = row.market === "futures" && row.id !== "";
            const canManageMargin = canManage && row.modeLabel === "isolated";
            const subtitle = [row.market === "futures" ? t("futures") : t("margin"), row.modeLabel ? t(row.modeLabel) : "", `${row.leverage}x`]
              .filter(Boolean)
              .join(" · ");
            return (
              <tr key={row.key} className="border-b border-white/[0.02] hover:bg-white/[0.02]">
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className={clsx("h-7 w-1 shrink-0 rounded-full", row.isLong ? "bg-[#25AB42]" : "bg-[#F6465D]")} />
                    <div className="flex flex-col gap-0.5">
                      <span className="flex items-center gap-1.5 font-semibold text-white/90">
                        {row.pair}
                        <span className={clsx("text-2xs font-bold uppercase", tone)}>{row.isLong ? t("long") : t("short")}</span>
                      </span>
                      <span className="text-2xs text-white/40">{subtitle}</span>
                    </div>
                  </div>
                </td>
                <td className={clsx("px-3 py-2.5 font-mono font-semibold", tone)}>
                  {row.isLong ? "" : "-"}
                  {fmt(row.size)} <span className="text-white/40">{row.base}</span>
                </td>
                <td className="px-3 py-2.5 font-mono text-white/90">
                  {fmtMoney(row.value)} <span className="text-white/40">{row.quote}</span>
                </td>
                <td className="px-3 py-2.5 font-mono text-white/90">{fmtPrice(row.entryPrice)}</td>
                <td className="px-3 py-2.5 font-mono text-white/90">{fmtPrice(row.markPrice)}</td>
                <td className="px-3 py-2.5 font-mono text-white/90">{fmtPrice(row.liqPrice)}</td>
                <td className="px-3 py-2.5 font-mono text-white/90">{fmtPrice(row.bankruptcyPrice)}</td>
                <td className="px-3 py-2.5 font-mono text-white/90">{fmtMoney(row.initialMargin)}</td>
                <td className="px-3 py-2.5 font-mono text-white/90">{fmtMoney(row.maintenanceMargin)}</td>
                <td className="px-3 py-2.5 font-mono">
                  {row.pnl === null ? (
                    <span className="text-white/40">—</span>
                  ) : (
                    <div className={clsx("flex flex-col gap-0.5 font-semibold", pnlTone)}>
                      <span>
                        {sign}
                        {fmtMoney(row.pnl)} {row.quote}
                      </span>
                      <span className="text-2xs">
                        {row.roe === null ? "—" : `${sign}${row.roe.toFixed(2)}%`}
                      </span>
                    </div>
                  )}
                </td>
                <td className="px-3 py-2.5 font-mono">
                  <div className="flex items-center gap-2">
                    <div className="flex flex-col gap-0.5 text-micro">
                      <span className="text-[#25AB42]">{row.takeProfit !== null ? fmtPrice(row.takeProfit) : "—"}</span>
                      <span className="text-[#F6465D]">{row.stopLoss !== null ? fmtPrice(row.stopLoss) : "—"}</span>
                    </div>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => openTpsl(row)}
                        aria-label={t("editTpSlFor", { pair: row.pair })}
                        title={t("editTpSl")}
                        className="text-white/40 transition-colors hover:text-white"
                      >
                        <MdEdit size={14} />
                      </button>
                    )}
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center justify-end gap-1.5">
                    <PositionShare row={row} />
                    {canManage && (
                      <>
                        {onAutoAddMargin && canManageMargin && (
                          <button
                            type="button"
                            onClick={() => onAutoAddMargin(row, !row.autoAddMargin)}
                            title="Toggle Auto-Add Margin"
                            className={clsx(
                              "rounded px-2 py-1 text-micro font-semibold transition-colors",
                              row.autoAddMargin
                                ? "bg-primary/20 text-primary"
                                : "bg-white/[0.06] text-white/55 hover:text-white"
                            )}
                          >
                            Auto
                          </button>
                        )}
                        {onAddManualMargin && canManageMargin && (
                          <>
                            <button
                              type="button"
                              onClick={() => openAddMargin(row, "add")}
                              title="Add Manual Margin"
                              className="rounded bg-white/[0.06] px-2 py-1 text-micro font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                            >
                              +Margin
                            </button>
                            <button
                              type="button"
                              onClick={() => openAddMargin(row, "remove")}
                              title="Remove Manual Margin"
                              className="rounded bg-white/[0.06] px-2 py-1 text-micro font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                            >
                              -Margin
                            </button>
                          </>
                        )}
                      </>
                    )}
                    {canClose && (
                      <button
                        type="button"
                        disabled={closing}
                        onClick={() => confirmClose(row)}
                        className="rounded bg-white/[0.06] px-2.5 py-1 text-micro font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
                      >
                        {closing ? t("closing") : t("market")}
                      </button>
                    )}
                    {canManage && (
                      <button
                        type="button"
                        disabled={closing}
                        onClick={() => openPartialClose(row)}
                        className="rounded bg-white/[0.06] px-2.5 py-1 text-micro font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
                      >
                        {t("partial")}
                      </button>
                    )}
                    {!canClose && (
                      <div className="text-right text-white/30" title={t("marginPositionsCannotCloseHere")}>
                        —
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
