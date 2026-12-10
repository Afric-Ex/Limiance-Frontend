export interface PnlHistoryRecord {
  [key: string]: unknown;
}

function finiteNumber(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && value.trim() === "") return null;

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function getPnlPairDetails(row: PnlHistoryRecord) {
  const rowBase = String(row.base ?? "").trim();
  const rowQuote = String(row.quote ?? "").trim();
  const pair =
    String(row.pair ?? "").trim() ||
    String(row.symbol ?? "").trim() ||
    (rowBase.includes("/")
      ? rowBase
      : rowBase && rowQuote
        ? `${rowBase}/${rowQuote}`
        : "—");
  const [pairBase = "", pairQuote = ""] = pair.split("/");

  return {
    pair,
    base: rowBase && !rowBase.includes("/") ? rowBase : pairBase,
    quote: rowQuote || pairQuote,
  };
}

export function getPnlEntryValue(row: PnlHistoryRecord): number | null {
  const reportedValue = finiteNumber(row.cumEntryValue);
  if (reportedValue !== null) return reportedValue;

  const entryPrice = finiteNumber(row.avgEntryPrice) ?? finiteNumber(row.entryPrice);
  const closedQuantity =
    finiteNumber(row.closedSize) ??
    finiteNumber(row.cumExecQty) ??
    finiteNumber(row.quantity) ??
    finiteNumber(row.amount);

  if (entryPrice === null || closedQuantity === null) return null;
  return entryPrice * closedQuantity;
}
