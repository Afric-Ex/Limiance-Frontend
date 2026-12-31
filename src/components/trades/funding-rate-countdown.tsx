"use client";

import { useEffect, useMemo, useState } from "react";

function toTimestamp(value: string | number | Date | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : null;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return null;
    return value < 1e12 ? value * 1000 : value;
  }
  const numeric = Number(value);
  if (Number.isFinite(numeric) && String(value).trim() !== "") {
    return numeric < 1e12 ? numeric * 1000 : numeric;
  }
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatCountdown(ms: number): string {
  if (!Number.isFinite(ms) || ms <= 0) return "00:00:00";
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

function formatFundingRate(rate: number | null | undefined): string {
  if (rate === null || rate === undefined || !Number.isFinite(Number(rate))) return "—";
  const value = Number(rate);
  const percent = Math.abs(value) < 1 ? value * 100 : value;
  const sign = percent > 0 ? "+" : "";
  return `${sign}${percent.toFixed(4).replace(/\.?0+$/, "")}%`;
}

export function FundingRateCountdown({
  fundingRate,
  nextFundingTime,
  compact = false,
  className,
}: {
  fundingRate?: number | null;
  nextFundingTime?: string | number | Date | null;
  compact?: boolean;
  className?: string;
}) {
  const target = useMemo(() => toTimestamp(nextFundingTime), [nextFundingTime]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    setNow(Date.now());
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [target]);

  const countdown = target ? formatCountdown(target - now) : "--:--:--";
  const rateText = formatFundingRate(fundingRate);
  const rateTone =
    Number(fundingRate) > 0
      ? "text-success-6"
      : Number(fundingRate) < 0
        ? "text-error-1"
        : "text-white/80";

  if (compact) {
    return (
      <span className={className ?? "inline-flex items-center gap-1 text-2xs text-white/50"}>
        <span className="uppercase tracking-wide">Funding</span>
        <span className={`font-semibold ${rateTone}`}>{rateText}</span>
        <span className="text-white/40">/</span>
        <span className="font-mono text-white/70">{countdown}</span>
      </span>
    );
  }

  return (
    <div className={className ?? "flex items-center gap-4"}>
      <div className="flex flex-col">
        <span className="text-[11px] text-white/40">Funding Rate</span>
        <span className={`text-xs font-semibold ${rateTone}`}>{rateText}</span>
      </div>
      <div className="flex flex-col">
        <span className="text-[11px] text-white/40">Next Funding</span>
        <span className="font-mono text-xs font-semibold text-white/85">{countdown}</span>
      </div>
    </div>
  );
}
