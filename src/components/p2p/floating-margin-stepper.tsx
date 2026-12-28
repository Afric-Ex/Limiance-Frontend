"use client";

import React from "react";

interface FloatingMarginStepperProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  step?: number;
  marketPrice?: number | null;
  fiat?: string;
}

export function FloatingMarginStepper({
  value,
  onChange,
  min = -15,
  max = 15,
  step = 0.5,
  marketPrice,
  fiat,
}: FloatingMarginStepperProps) {
  const clamped = Math.min(max, Math.max(min, Number.isFinite(value) ? value : 0));
  const round = (n: number) => Math.round(n * 100) / 100;

  const decrement = () => onChange(Math.max(min, round(clamped - step)));
  const increment = () => onChange(Math.min(max, round(clamped + step)));

  const effectivePrice =
    marketPrice && marketPrice > 0 ? marketPrice * (1 + clamped / 100) : null;

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-white/50 uppercase tracking-wider">
        Floating Margin (Premium %)
      </span>
      <div className="flex items-center justify-between bg-white/[0.03] border border-white/[0.08] rounded-lg h-11 px-2">
        <button
          type="button"
          onClick={decrement}
          disabled={clamped <= min}
          aria-label="Decrease floating margin"
          className="w-8 h-8 rounded-md bg-white/[0.06] hover:bg-white/[0.12] disabled:opacity-30 disabled:cursor-not-allowed text-white font-bold text-base flex items-center justify-center transition-colors"
        >
          −
        </button>
        <div className="flex items-center gap-2 font-mono text-sm font-semibold text-white tabular-nums">
          <span>{clamped > 0 ? `+${clamped.toFixed(1)}%` : `${clamped.toFixed(1)}%`}</span>
          {effectivePrice !== null && fiat && (
            <span className="text-xs font-normal text-white/45">
              (≈ {effectivePrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 4 })} {fiat})
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={increment}
          disabled={clamped >= max}
          aria-label="Increase floating margin"
          className="w-8 h-8 rounded-md bg-white/[0.06] hover:bg-white/[0.12] disabled:opacity-30 disabled:cursor-not-allowed text-white font-bold text-base flex items-center justify-center transition-colors"
        >
          +
        </button>
      </div>
      <span className="text-micro text-white/40">
        Allowed range: {min}% to +{max}% of current market price (step {step}%).
      </span>
    </div>
  );
}
