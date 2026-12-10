"use client";

import clsx from "clsx";
import { MdKeyboardArrowDown } from "react-icons/md";

const USD_PEGGED_QUOTES = new Set(["USDT", "USDC", "USD", "BUSD", "DAI", "FDUSD", "TUSD"]);

interface MobileMarketStatsProps {
  price: number | null;
  changePercent: number | null;
  high: number | null;
  low: number | null;
  change: number | null;
  volume: number | null;
  volumePrice: number | null;
  base: string;
  quote: string;
  priceDecimals: number;
  priceLabel?: string;
  onPriceLabelClick?: () => void;
  secondaryPrice?: number | null;
  secondaryPriceLabel?: string;
}

const formatPrice = (value: number | null, decimals: number) =>
  value === null || !Number.isFinite(value)
    ? "—"
    : value.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });

const formatVolume = (value: number | null, maximumFractionDigits: number) =>
  value === null || !Number.isFinite(value)
    ? "—"
    : value.toLocaleString("en-US", { maximumFractionDigits });

export function MobileMarketStats({
  price,
  changePercent,
  high,
  low,
  change,
  volume,
  volumePrice,
  base,
  quote,
  priceDecimals,
  priceLabel,
  onPriceLabelClick,
  secondaryPrice,
  secondaryPriceLabel,
}: MobileMarketStatsProps) {
  const isPositive = (changePercent ?? change ?? 0) >= 0;
  const changeColor = isPositive ? "text-success-6" : "text-error-1";
  const quoteVolume =
    volume !== null && volumePrice !== null ? volume * volumePrice : null;
  const formattedPrice = formatPrice(price, priceDecimals);
  const showUsdEstimate =
    !secondaryPriceLabel &&
    USD_PEGGED_QUOTES.has(quote.toUpperCase()) &&
    price !== null &&
    Number.isFinite(price);

  const stats: Array<{ label: string; value: string; valueClass?: string }> = [
    { label: "24h High", value: formatPrice(high, priceDecimals) },
    { label: "24h Low", value: formatPrice(low, priceDecimals) },
    { label: `Vol ${base}`, value: formatVolume(volume, 2) },
    { label: `Vol ${quote}`, value: formatVolume(quoteVolume, 0) },
    { label: "24h Change", value: formatPrice(change, priceDecimals), valueClass: changeColor },
  ];

  return (
    <div className="grid shrink-0 grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-2 border-b border-white/[0.06] bg-[#181a20] px-3 py-2">
      <div className="flex min-w-0 flex-col items-start gap-0.5">
        {priceLabel && (
          onPriceLabelClick ? (
            <button
              type="button"
              onClick={onPriceLabelClick}
              className="flex items-center gap-0.5 text-[9px] leading-3 text-white/50"
            >
              {priceLabel}
              <MdKeyboardArrowDown aria-hidden="true" size={13} />
            </button>
          ) : (
            <span className="text-[9px] leading-3 text-white/50">{priceLabel}</span>
          )
        )}
        <div className="flex min-w-0 items-center gap-1">
          <span className={clsx("truncate text-lg font-bold tabular-nums", changeColor)}>
            {formattedPrice}
          </span>
          <span className={clsx(
            "shrink-0 rounded px-1 py-0.5 text-[9px] font-semibold tabular-nums",
            isPositive ? "bg-success-6/10 text-success-6" : "bg-error-1/10 text-error-1"
          )}>
            {changePercent !== null
              ? `${changePercent >= 0 ? "+" : ""}${changePercent.toFixed(2)}%`
              : "—"}
          </span>
        </div>
        {secondaryPriceLabel ? (
          <span className="text-[9px] leading-3 tabular-nums text-white/50">
            {secondaryPriceLabel} {formatPrice(secondaryPrice ?? null, priceDecimals)}
          </span>
        ) : showUsdEstimate ? (
          <span className="text-[9px] leading-3 tabular-nums text-white/50">
            ≈ {formattedPrice} USD
          </span>
        ) : null}
      </div>

      <div className="grid min-w-0 grid-cols-2 content-center gap-x-1 gap-y-1">
        {stats.map((stat) => (
          <div key={stat.label} className="flex min-w-0 gap-1 text-[9px] leading-3">
            <span className="shrink-0 text-white/40">{stat.label}</span>
            <span className={clsx("truncate text-right font-semibold tabular-nums", stat.valueClass ?? "text-white/90")}>
              {stat.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
