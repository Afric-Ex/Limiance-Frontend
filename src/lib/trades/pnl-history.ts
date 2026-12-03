export interface PnlHistoryRecord {
  [key: string]: unknown;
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
