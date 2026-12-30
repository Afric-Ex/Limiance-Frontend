export const MIN_MARGIN_LEVEL = 1.3;

export interface MarginCapacityTotals {
  totalAssetsUsd: number;
  totalLiabilitiesUsd: number;
  equityUsd: number;
  maxLeverage?: number;
}

const finiteOr = (value: number, fallback: number) =>
  Number.isFinite(value) ? value : fallback;

export function computeMaxBorrowUsd({
  totalAssetsUsd,
  totalLiabilitiesUsd,
  equityUsd,
  maxLeverage = 3,
}: MarginCapacityTotals): number {
  const assets = Math.max(0, finiteOr(totalAssetsUsd, 0));
  const liabilities = Math.max(0, finiteOr(totalLiabilitiesUsd, 0));
  const equity = Math.max(0, finiteOr(equityUsd, assets) || assets);
  const leverage = Math.max(1, finiteOr(maxLeverage, 3) || 3);

  const marginFloorCap = Math.max(
    0,
    (assets - MIN_MARGIN_LEVEL * liabilities) / (MIN_MARGIN_LEVEL - 1)
  );
  const leverageCap = Math.max(
    0,
    equity * (leverage - 1) - liabilities
  );

  return Math.min(marginFloorCap, leverageCap);
}

export interface MarginOrderCapacityInput extends MarginCapacityTotals {
  freeQuote: number;
  freeBase: number;
  quotePrice: number;
  basePrice: number;
  autoBorrow: boolean;
}

export interface MarginOrderCapacity {
  maxBuyQuote: number;
  maxSellBase: number;
  maxBorrowUsd: number;
  maxBorrowQuote: number;
  maxBorrowBase: number;
}

export function computeMarginOrderCapacity({
  freeQuote,
  freeBase,
  quotePrice,
  basePrice,
  autoBorrow,
  ...totals
}: MarginOrderCapacityInput): MarginOrderCapacity {
  const freeQ = Math.max(0, finiteOr(freeQuote, 0));
  const freeB = Math.max(0, finiteOr(freeBase, 0));
  const quotePx = finiteOr(quotePrice, 1) > 0 ? finiteOr(quotePrice, 1) : 1;
  const basePx = Math.max(0, finiteOr(basePrice, 0));
  const maxBorrowUsd = autoBorrow ? computeMaxBorrowUsd(totals) : 0;
  const maxBorrowQuote = maxBorrowUsd / quotePx;
  const maxBorrowBase = basePx > 0 ? maxBorrowUsd / basePx : 0;

  return {
    maxBuyQuote: freeQ + maxBorrowQuote,
    maxSellBase: freeB + maxBorrowBase,
    maxBorrowUsd,
    maxBorrowQuote,
    maxBorrowBase,
  };
}
