"use client";

import { useTranslations } from "next-intl";
import { SnapshotFrame } from "@/src/components/snapshot/snapshot-frame";
import { SnapshotTokenIcon, symbolFromPair } from "@/src/components/snapshot/token-icon";
import { useSnapshotOptions } from "@/src/components/snapshot/share-sheet";
import { SNAPSHOT_COLORS } from "@/src/lib/snapshot/brand";
import { maskAmount } from "@/src/lib/snapshot/redact";
import { getPnlEntryValue, getPnlPairDetails, type PnlHistoryRecord } from "@/src/lib/trades/pnl-history";
import type { TradingMarket } from "@/src/services/trading";

type PnlCardProps = {
  row: PnlHistoryRecord;
  market: TradingMarket;
  timestamp: Date;
  maskedUid?: string;
};

function formatValue(value: unknown, digits = 6) {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  return Number.isFinite(number)
    ? number.toLocaleString(undefined, { maximumFractionDigits: digits })
    : "—";
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 24, color: SNAPSHOT_COLORS.muted, marginBottom: 8 }}>{label}</div>
      <div style={{ fontSize: 32, fontWeight: 600, overflowWrap: "anywhere", fontVariantNumeric: "tabular-nums" }}>
        {value}
      </div>
    </div>
  );
}

export function PnlCard({ row, market, timestamp, maskedUid }: PnlCardProps) {
  const t = useTranslations("Trading");
  const { hideValues } = useSnapshotOptions();
  const { pair, base, quote } = getPnlPairDetails(row);
  const rawPnl = row.closedPnl ?? row.pnl ?? row.realizedPnl ?? row.profit;
  const parsedPnl = rawPnl === null || rawPnl === undefined || rawPnl === "" ? NaN : Number(rawPnl);
  const pnl = Number.isFinite(parsedPnl) ? parsedPnl : null;
  const side = String(row.side ?? "—").toUpperCase();
  const leverageValue = String(row.leverageValue ?? "").trim();
  const leverage = leverageValue ? `${leverageValue}x` : "";
  const feeCurrency = String(row.feeCurrency || quote || "").trim();
  const marketLabel = market === "futures" ? t("futures") : market === "margin" ? t("margin") : t("spot");
  const maskedOrFormatted = (value: unknown, digits = 6) => {
    if (value === null || value === undefined || value === "") return "—";
    if (hideValues) {
      const maskable = typeof value === "number" || typeof value === "string" ? value : null;
      return maskAmount(maskable);
    }
    return formatValue(value, digits);
  };
  const pnlText =
    pnl === null
      ? "—"
      : `${pnl >= 0 ? "+" : "-"}${hideValues ? maskAmount(Math.abs(pnl)) : formatValue(Math.abs(pnl))}${quote ? ` ${quote}` : ""}`;

  return (
    <SnapshotFrame
      title={pair}
      subtitle={[marketLabel, side, leverage].filter(Boolean).join(" · ")}
      timestamp={timestamp}
      maskedUid={maskedUid}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <SnapshotTokenIcon symbol={symbolFromPair(pair)} size={40} />
          <span style={{ fontSize: 24, fontWeight: 700, color: side === "LONG" || side === "BUY" ? SNAPSHOT_COLORS.up : SNAPSHOT_COLORS.down }}>
            {side}
          </span>
        </div>
        <div
          style={{
            marginTop: 24,
            fontSize: 88,
            fontWeight: 700,
            lineHeight: 1.05,
            color: pnl === null ? SNAPSHOT_COLORS.text : pnl >= 0 ? SNAPSHOT_COLORS.up : SNAPSHOT_COLORS.down,
            overflowWrap: "anywhere",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {pnlText}
        </div>
        <div
          style={{
            marginTop: 40,
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            columnGap: 40,
            rowGap: 32,
          }}
        >
          <Stat label={t("entryPrice")} value={maskedOrFormatted(row.avgEntryPrice ?? row.entryPrice, 2)} />
          <Stat label={t("exitPrice")} value={maskedOrFormatted(row.avgExitPrice ?? row.avgPrice ?? row.price, 2)} />
          <Stat
            label={t("closedQty")}
            value={`${maskedOrFormatted(row.closedSize ?? row.cumExecQty ?? row.quantity ?? row.amount)}${base ? ` ${base}` : ""}`}
          />
          <Stat
            label={t("entryValue")}
            value={`${maskedOrFormatted(getPnlEntryValue(row), 2)}${quote ? ` ${quote}` : ""}`}
          />
          <Stat
            label={t("exitValue")}
            value={`${maskedOrFormatted(row.cumExitValue ?? row.cumExecValue, 2)}${quote ? ` ${quote}` : ""}`}
          />
          <Stat
            label={t("fee")}
            value={`${maskedOrFormatted(row.cumExecFee ?? row.fee, 8)}${feeCurrency ? ` ${feeCurrency}` : ""}`}
          />
        </div>
      </div>
    </SnapshotFrame>
  );
}
