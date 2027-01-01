"use client";

import React from "react";

export interface ParsedRiskTier {
  tier: number;
  maxNotional: string;
  maxLeverage: string;
  mmrPct: string;
}

export interface ParsedRiskLimit {
  symbol: string;
  maxLeverage: string;
  mmrPct: string;
  minPositionSize: string;
  maxPositionSize: string;
  tiers: ParsedRiskTier[];
}

export interface ParsedAdlItem {
  positionId: string;
  symbol: string;
  side: string;
  adlRank: number;
  adlQuantity: string;
  markPrice: string;
  unrealizedPnl: string;
}

export interface ParsedInsurance {
  quote: string;
  balance: number | null;
}

function unwrapPayload(raw: any): any {
  if (!raw || typeof raw !== "object") return raw;
  if (raw.data && typeof raw.data === "object" && !Array.isArray(raw.data)) {
    return raw.data;
  }
  return raw;
}

function formatNumber(val: unknown, maxDecimals = 2): string {
  const n = Number(val);
  if (!Number.isFinite(n)) return String(val ?? "—");
  return n.toLocaleString(undefined, { maximumFractionDigits: maxDecimals });
}

export function parseFuturesInsurance(raw: any, fallbackCoin = "USDT"): ParsedInsurance {
  const d = unwrapPayload(raw) ?? {};
  const rawBal = d.balance ?? d.amount;
  const num = rawBal != null && rawBal !== "" ? Number(rawBal) : NaN;
  return {
    quote: String(d.quote || d.coin || fallbackCoin || "USDT").toUpperCase(),
    balance: Number.isFinite(num) ? num : null,
  };
}

export function parseFuturesAdl(raw: any): ParsedAdlItem[] {
  const d = unwrapPayload(raw);
  const list = Array.isArray(d?.items) ? d.items : Array.isArray(d) ? d : [];
  return list.map((item: any) => ({
    positionId: String(item?.positionId ?? item?.position_id ?? ""),
    symbol: String(item?.symbol ?? "—"),
    side: String(item?.side ?? "").toUpperCase(),
    adlRank: Math.max(0, Math.min(5, Number(item?.adlRank ?? item?.adl_rank ?? item?.quantile ?? 0) || 0)),
    adlQuantity: String(item?.adlQuantity ?? item?.adl_quantity ?? "0"),
    markPrice: String(item?.markPrice ?? item?.mark_price ?? "0"),
    unrealizedPnl: String(item?.unrealizedPnl ?? item?.unrealized_pnl ?? "0"),
  }));
}

export function parseFuturesRiskLimit(raw: any, fallbackSymbol = ""): ParsedRiskLimit {
  const d = unwrapPayload(raw);
  const limit = Array.isArray(d?.limits) && d.limits.length > 0 ? d.limits[0] : d ?? {};
  const rawMmr = Number(limit?.maintenanceMarginRate ?? limit?.maintenance_margin_rate ?? 0);
  const defaultMmrPct = Number.isFinite(rawMmr) && rawMmr > 0 ? `${(rawMmr * 100).toFixed(2)}%` : "—";
  const rawTiers = Array.isArray(limit?.tiers) ? limit.tiers : [];
  const tiers: ParsedRiskTier[] = rawTiers.map((t: any, idx: number) => {
    const tMmr = Number(t?.maintenanceMarginRate ?? t?.maintenance_margin_rate ?? t?.mmr);
    const mmrPct =
      Number.isFinite(tMmr) && tMmr > 0 ? `${(tMmr * 100).toFixed(2)}%` : defaultMmrPct;
    return {
      tier: Number(t?.tier ?? idx + 1),
      maxNotional: String(t?.maxNotional ?? t?.max_notional ?? t?.max_position_value ?? t?.risk_limit ?? "—"),
      maxLeverage: String(t?.maxLeverage ?? t?.max_leverage ?? limit?.maxLeverage ?? "—"),
      mmrPct,
    };
  });

  return {
    symbol: String(limit?.symbol || fallbackSymbol || "—"),
    maxLeverage: String(limit?.maxLeverage ?? limit?.max_leverage ?? "—"),
    mmrPct: defaultMmrPct,
    minPositionSize: String(limit?.minPositionSize ?? limit?.min_position_size ?? "—"),
    maxPositionSize: String(limit?.maxPositionSize ?? limit?.max_position_size ?? "—"),
    tiers,
  };
}

/** Classic 5-bar CEX ADL queue priority indicator (1 = lowest risk, 5 = highest). */
export function AdlLightIndicator({ rank }: { rank: number }) {
  const clamped = Math.max(0, Math.min(5, Math.round(rank)));
  return (
    <div className="inline-flex items-center gap-0.5" title={`ADL Priority ${clamped}/5`}>
      {[1, 2, 3, 4, 5].map((bar) => {
        const active = bar <= clamped;
        const color = !active
          ? "bg-white/10"
          : bar <= 2
            ? "bg-emerald-400"
            : bar <= 3
              ? "bg-amber-400"
              : "bg-rose-500";
        return <span key={bar} className={`h-3 w-1.5 rounded-sm ${color}`} />;
      })}
    </div>
  );
}

export function FuturesAdlList({ items, compact = false }: { items: ParsedAdlItem[]; compact?: boolean }) {
  if (items.length === 0) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2 text-[11px]">
        <span className="text-white/45">No open positions</span>
        <AdlLightIndicator rank={0} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-1.5">
      {items.map((item, idx) => (
        <div
          key={item.positionId || `${item.symbol}-${idx}`}
          className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-2 text-[11px]"
        >
          <div className="flex flex-col">
            <span className="font-semibold text-white">
              {item.symbol}{" "}
              <span className={item.side === "BUY" || item.side === "LONG" ? "text-emerald-400" : "text-rose-400"}>
                {item.side || "POS"}
              </span>
            </span>
            {!compact && (
              <span className="font-mono text-[10px] text-white/45">
                Qty {formatNumber(item.adlQuantity, 4)} · Mark ${formatNumber(item.markPrice, 2)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-white/60">{item.adlRank}/5</span>
            <AdlLightIndicator rank={item.adlRank} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function FuturesRiskLimitTable({ parsed }: { parsed: ParsedRiskLimit }) {
  if (parsed.tiers.length === 0) {
    return (
      <div className="rounded border border-white/[0.06] p-3 text-[11px] text-white/45">
        Standard tiered maintenance margin schedule applies.
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="overflow-x-auto rounded border border-white/[0.06]">
        <table className="w-full text-left text-[11px]">
          <thead className="border-b border-white/[0.06] text-white/40">
            <tr>
              <th className="px-2.5 py-1.5">Tier</th>
              <th className="px-2.5 py-1.5">Max Notional</th>
              <th className="px-2.5 py-1.5">Max Lev.</th>
              <th className="px-2.5 py-1.5">MMR</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {parsed.tiers.map((t) => (
              <tr key={t.tier}>
                <td className="px-2.5 py-1.5 text-white/75">{t.tier}</td>
                <td className="px-2.5 py-1.5 font-mono text-white">≤ ${formatNumber(t.maxNotional, 0)}</td>
                <td className="px-2.5 py-1.5 font-mono text-primary">{t.maxLeverage}x</td>
                <td className="px-2.5 py-1.5 font-mono text-white/80">{t.mmrPct}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between text-[10px] text-white/45 font-mono px-0.5">
        <span>Min Qty: {parsed.minPositionSize}</span>
        <span>Max Size: {formatNumber(parsed.maxPositionSize, 0)}</span>
      </div>
    </div>
  );
}
