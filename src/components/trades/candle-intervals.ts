/**
 * Map frontend interval tokens to Go MarketManager.standardIntervals:
 * ["1s","1m","3m","5m","15m","30m","1h","4h","1d","1w","1M"].
 * Note: "1M" (1 month) MUST stay case-distinct from "1m" (1 minute).
 */
export function canonicalCandleInterval(raw: string): string {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return "15m";
  if (
    trimmed === "1M" ||
    trimmed.toLowerCase() === "1mn" ||
    trimmed.toLowerCase() === "1mo"
  ) {
    return "1M";
  }
  return trimmed.toLowerCase();
}

export function intervalDurationMs(interval: string): number {
  const canonical = canonicalCandleInterval(interval);
  const map: Record<string, number> = {
    "1s": 1_000,
    "1m": 60_000,
    "3m": 180_000,
    "5m": 300_000,
    "15m": 900_000,
    "30m": 1_800_000,
    "1h": 3_600_000,
    "4h": 14_400_000,
    "1d": 86_400_000,
    "1w": 604_800_000,
    "1M": 2_592_000_000,
  };
  return map[canonical] ?? 900_000;
}
