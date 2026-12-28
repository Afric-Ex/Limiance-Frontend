export type P2PMatchCandidate = {
  id: string;
  type?: string;
  active?: boolean;
  price?: number | string;
  fixedPrice?: number | string;
  minQuantity?: number | string;
  maxQuantity?: number | string;
  availableQuantity?: number | string;
  advertiser?: { id?: string; userId?: string };
};

/** Find a listing for a fiat amount. Final limits and price are validated by the server. */
export function findBestP2PListing(
  listings: P2PMatchCandidate[],
  fiatAmount: number,
  side: "BUY" | "SELL",
  ownAdvertiserId?: string,
  userId?: string
): P2PMatchCandidate | undefined {
  if (!Number.isFinite(fiatAmount) || fiatAmount <= 0) return undefined;
  const expectedType = side === "BUY" ? "SELL" : "BUY";
  return listings.filter((ad) => {
    if (!ad.id || ad.active === false || String(ad.type).toUpperCase() !== expectedType) return false;
    if ((ownAdvertiserId && ad.advertiser?.id === ownAdvertiserId) ||
        (userId && ad.advertiser?.userId === userId)) return false;
    const price = Number(ad.price || ad.fixedPrice);
    const min = Number(ad.minQuantity);
    const max = Number(ad.maxQuantity);
    const available = Number(ad.availableQuantity);
    if (![price, min, max, available].every(Number.isFinite) || price <= 0 || available <= 0) return false;
    const quantity = fiatAmount / price;
    return quantity >= min && quantity <= max && quantity <= available;
  }).sort((a, b) => {
    const difference = Number(a.price || a.fixedPrice) - Number(b.price || b.fixedPrice);
    return side === "BUY" ? difference : -difference;
  })[0];
}
