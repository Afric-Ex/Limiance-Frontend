export function normalizePair(input: string | null | undefined): string {
  if (!input) return "BTC/USDT";
  let raw = String(input).trim().replace(/_/g, "-");
  raw = raw.toUpperCase();
  if (raw.includes("/")) {
    const parts = raw.split("/").filter(Boolean);
    if (parts.length === 2) return parts[0] + "/" + parts[1];
  }
  if (raw.includes("-")) {
    const parts = raw.split("-").filter(Boolean);
    if (parts.length === 2) return parts[0] + "/" + parts[1];
  }
  const quotes = ["USDT", "USDC", "BTC", "ETH", "BNB", "BUSD", "FDUSD", "DAI", "USD", "TRY", "EUR", "GBP", "NGN", "BRL"];
  for (let i = 0; i < quotes.length; i++) {
    const q = quotes[i];
    if (raw.endsWith(q) && raw.length > q.length) {
      return raw.slice(0, raw.length - q.length) + "/" + q;
    }
  }
  return raw.includes("/") ? raw : "BTC/USDT";
}

export function splitPair(pair: string | null | undefined): [string, string] {
  const normalized = normalizePair(pair);
  const parts = normalized.split("/");
  return [parts[0] || "", parts[1] || ""];
}

const compactPair = (value: unknown) =>
  String(value ?? "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");

/**
 * Separator-insensitive pair search: "btc/usdt", "BTC-USDT" and "btcusdt"
 * all match a market whose symbol is "BTCUSDT" or pair is "BTC/USDT".
 */
export function matchesPairSearch(
  market: Record<string, unknown> | null | undefined,
  query: string
): boolean {
  const needle = compactPair(query);
  if (!needle) return true;
  if (!market) return false;
  const base = market.base ?? market.baseAsset;
  const quote = market.quote ?? market.quoteAsset;
  const candidates = [
    market.symbol,
    market.pair,
    market.tradingPair,
    market.trading_pair,
    base && quote ? `${base}${quote}` : undefined,
    base,
    quote,
  ];
  return candidates.some((candidate) => {
    const haystack = compactPair(candidate);
    return haystack.length > 0 && haystack.includes(needle);
  });
}
