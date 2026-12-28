export const FAVORITES_QUERY_KEY = ["trading-favorites"] as const;

/**
 * Normalises the favorites endpoint response into a list of raw favorite
 * identifiers. Backends have shipped this as a bare array, `symbols`, `items`
 * and as `data`-wrapped variants; every consumer must accept all of them so the
 * star state and favorites tab agree across screens.
 */
export function getFavoriteSymbols(raw: unknown): string[] {
  const response = raw as Record<string, unknown> | string[] | null | undefined;
  const data = (response && !Array.isArray(response) ? response.data : undefined) as
    | Record<string, unknown>
    | unknown[]
    | undefined;
  const dataRecord = data && !Array.isArray(data) ? data : undefined;
  const rows = Array.isArray(response)
    ? response
    : Array.isArray(response?.symbols)
      ? (response?.symbols as unknown[])
      : Array.isArray(response?.favorites)
        ? (response?.favorites as unknown[])
        : Array.isArray(response?.items)
          ? (response?.items as unknown[])
          : Array.isArray(data)
            ? data
            : Array.isArray(dataRecord?.symbols)
              ? (dataRecord?.symbols as unknown[])
              : Array.isArray(dataRecord?.favorites)
                ? (dataRecord?.favorites as unknown[])
                : Array.isArray(dataRecord?.items)
                  ? (dataRecord?.items as unknown[])
                  : [];

  return rows
    .map((item) => {
      if (typeof item === "string") return item;
      if (!item || typeof item !== "object") return "";
      const record = item as Record<string, unknown>;
      return String(record.symbol ?? record.pair ?? record.market ?? "");
    })
    .map((value) => value.trim().toUpperCase())
    .filter(Boolean);
}

export function favoritePairKey(pair: string | null | undefined): string {
  return String(pair ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

export function isFavoriteSymbol(
  favorites: readonly string[],
  pair: string | null | undefined
): boolean {
  const key = favoritePairKey(pair);
  if (!key) return false;
  return favorites.some((favorite) => favoritePairKey(favorite) === key);
}
