"use client";

import { useEffect, useState } from "react";
import { wsClient } from "@/src/lib/websocket-client";
import { tradingService } from "@/src/services/trading";
import { filterRecentTradesByPair } from "@/src/lib/recent-trades";
import type { OrderBookMarket } from "@/src/hooks/use-order-book";

export type RecentTrade = Record<string, unknown>;

const normalizePair = (pair: string) =>
  pair.replace(/[/\\\-_\s]/g, "").toUpperCase();

const WS_RECENT_TRADES_EVENT: Record<OrderBookMarket, string> = {
  spot: "get_spot_recent_trades",
  margin: "get_margin_recent_trades",
  futures: "get_futures_recent_trades",
};

function dedupeTrades(trades: RecentTrade[]): RecentTrade[] {
  const seen = new Set<string>();
  return trades
    .filter((trade) => {
      const record = trade as Record<string, unknown>;
      const id = record.id ?? record.tradeId ?? record.trade_id;
      const key = id == null
        ? `${record.timestamp ?? record.time ?? record.createdAt ?? ""}:${record.price ?? ""}:${record.quantity ?? record.qty ?? ""}:${record.side ?? record.direction ?? ""}`
        : String(id);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 100);
}

function readTrades(payload: any): RecentTrade[] {
  const values =
    payload?.trades ??
    payload?.recentTrades ??
    payload?.recent_trades ??
    payload?.data?.trades ??
    payload?.data?.recentTrades ??
    payload?.data?.recent_trades ??
    payload?.data?.data ??
    payload?.data;

  if (Array.isArray(values)) return values;
  if (values && typeof values === "object") return [values];

  // A single live `trade` frame is the trade itself (doc §6.6), not an envelope.
  const source = payload?.data && typeof payload.data === "object" ? payload.data : payload;
  if (
    source &&
    typeof source === "object" &&
    (source.price !== undefined || source.quantity !== undefined || source.id !== undefined)
  ) {
    return [source];
  }
  return [];
}

export function useRecentTrades(pair: string, market: OrderBookMarket) {
  const [trades, setTrades] = useState<RecentTrade[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    let receivedWsSnapshot = false;
    setTrades([]);
    setIsLoading(true);

    const symbol = normalizePair(pair);
    const slashParts = String(pair ?? "").trim().toUpperCase().split(/[/\-_:\s]+/).filter(Boolean);
    const slashedPair = slashParts.length === 2 ? `${slashParts[0]}/${slashParts[1]}` : pair;
    const request = {
      type: WS_RECENT_TRADES_EVENT[market] ?? "get_recent_trades",
      data: { pair: slashedPair, symbol, market, limit: "100" },
    };

    const loadRestFallback = async () => {
      try {
        const res =
          market === "futures"
            ? await tradingService.futuresRecentTrades({ symbol: slashedPair, limit: 100 })
            : market === "margin"
              ? await tradingService.marginRecentTrades({ symbol: slashedPair, limit: 100 })
              : await tradingService.spotRecentTrades({ symbol: slashedPair, limit: 100 });
        if (!active || receivedWsSnapshot) return;
        const updates = filterRecentTradesByPair(readTrades(res), pair);
        if (updates.length > 0) {
          setTrades((current) => dedupeTrades([...updates, ...current]));
        }
      } catch {
        // Silent fallback — WS or empty state handles display
      } finally {
        if (active) setIsLoading(false);
      }
    };

    const mergeIncoming = (payload: any, markSnapshot: boolean) => {
      const updates = filterRecentTradesByPair(readTrades(payload), pair);
      if (markSnapshot && Array.isArray(updates) && updates.length > 0) {
        receivedWsSnapshot = true;
      }
      if (updates.length === 0) {
        if (markSnapshot) setIsLoading(false);
        return;
      }
      setTrades((current) => {
        const combined =
          updates.length === 1 && current.length > 0
            ? [...updates, ...current]
            : markSnapshot && updates.length > 1
              ? updates
              : [...updates, ...current];
        return dedupeTrades(combined);
      });
      setIsLoading(false);
    };

    void loadRestFallback();

    const primaryUnsubscribe = wsClient.subscribe(
      "recent_trades",
      request,
      (payload) => mergeIncoming(payload, true)
    );

    const aliasUnsubscribes = ["trade", "trades"].map((topic) =>
      wsClient.subscribe(topic, null, (payload) => mergeIncoming(payload, false))
    );

    return () => {
      active = false;
      primaryUnsubscribe();
      aliasUnsubscribes.forEach((unsubscribe) => unsubscribe());
    };
  }, [pair, market]);

  return { recentTrades: trades, recentTradesLoading: isLoading };
}
