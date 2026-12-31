"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { wsClient } from "@/src/lib/websocket-client";
import type { KlineCandle } from "@/src/types/trading";

export type ChartMarket = "spot" | "margin" | "futures";

// Normalize any pair spelling ("BTC/USDT", "BTC-USDT", "BTCUSDT") to one key.
const pairKey = (v: string) => String(v ?? "").replace(/[/\\\-_:\s]/g, "").toUpperCase();

const canonicalPair = (value: string) => {
  const raw = String(value ?? "").trim().toUpperCase();
  const parts = raw.split(/[/\-_:\s]+/).filter(Boolean);
  return parts.length === 2 ? `${parts[0]}/${parts[1]}` : raw;
};

import {
  canonicalCandleInterval,
  intervalDurationMs,
} from "./candle-intervals";

export { canonicalCandleInterval, intervalDurationMs };

// Backend WS candle stream request types per market.
const MARKET_CANDLE_REQUEST: Partial<Record<ChartMarket, string>> = {
  spot: "get_spot_candles",
  margin: "get_spot_candles",
  futures: "get_futures_candles",
};

const MARKET_WS_PAIR: Record<ChartMarket, (symbol: string) => string> = {
  spot: (s) => canonicalPair(s),
  margin: (s) => canonicalPair(s),
  futures: (s) => canonicalPair(s),
};

interface LiveCandle extends KlineCandle {
  symbol: string;
  interval: string;
  closed: boolean;
}

function toLiveCandle(c: any): LiveCandle | null {
  if (Array.isArray(c)) {
    const [time, open, high, low, close, volume, symbol, interval, closed] = c;
    c = { time, open, high, low, close, volume, symbol, interval, closed };
  }
  const source = c?.kline ?? c?.candle ?? c;
  if (!source || typeof source !== "object") return null;
  const rawOpen = Number(source.o ?? source.open);
  const rawHigh = Number(source.h ?? source.high);
  const rawLow = Number(source.l ?? source.low);
  const rawClose = Number(source.c ?? source.close);
  if (![rawOpen, rawHigh, rawLow, rawClose].every(Number.isFinite)) return null;
  const rawTime = Number(source.t ?? source.time ?? source.openTime ?? source.open_time ?? source.timestamp);
  if (!Number.isFinite(rawTime) || rawTime <= 0) return null;
  return {
    time: Number.isFinite(rawTime) && rawTime > 0 && rawTime < 1e12 ? rawTime * 1000 : rawTime,
    open: rawOpen,
    high: rawHigh,
    low: rawLow,
    close: rawClose,
    volume: Number(source.v ?? source.volume ?? 0),
    symbol: String(source.s ?? source.symbol ?? source.pair ?? ""),
    interval: String(source.i ?? source.interval ?? ""),
    closed: source.x === true || source.closed === true || source.isClosed === true,
  };
}

// ── Backend kline normalisation ──────────────────────────────────────────────
const SLICE_VARIANTS = ["Data", "data", "result", "payload", "kline", "candle", "klines", "candles"] as const;

function looksLikeCandleArray(value: unknown): value is unknown[] {
  return (
    Array.isArray(value) &&
    value.length >= 6 &&
    !Array.isArray(value[0]) &&
    Number.isFinite(Number(value[0])) &&
    Number.isFinite(Number(value[1]))
  );
}

function unwrapKlines(raw: any): any[] {
  if (looksLikeCandleArray(raw)) return [raw];
  let value = raw;
  for (let i = 0; i < 4; i++) {
    if (value && typeof value === "object") {
      const found = SLICE_VARIANTS.find((k) => Array.isArray(value?.[k]));
      if (found) return value[found];
      const inner = value?.data;
      if (looksLikeCandleArray(inner)) return [inner];
      if (typeof inner === "object" && inner !== null) value = inner;
      else {
        const nested = SLICE_VARIANTS.find((k) => value?.[k] && typeof value[k] === "object");
        if (nested) value = value[nested];
        else break;
      }
    }
  }
  return Array.isArray(value) ? value : [];
}

function normalizeKlines(raw: any): KlineCandle[] {
  return unwrapKlines(raw)
    .map((c: any): KlineCandle | null => {
      if (Array.isArray(c)) {
        const [time, open, high, low, close, volume] = c;
        if (typeof open === "string" && open.includes(":")) return null;
        if (!Number.isFinite(Number(open))) return null;
        return {
          time: Number(time ?? 0) * (Number(time) < 1e12 ? 1000 : 1),
          open: Number(open),
          high: Number(high),
          low: Number(low),
          close: Number(close),
          volume: Number(volume ?? 0),
        };
      }
      if (c === null || typeof c !== "object") return null;
      const source = c.kline ?? c.candle ?? c;
      const rawOpen = Number(source.open ?? source.o);
      const rawHigh = Number(source.high ?? source.h);
      const rawLow = Number(source.low ?? source.l);
      const rawClose = Number(source.close ?? source.c);
      if (![rawOpen, rawHigh, rawLow, rawClose].every(Number.isFinite)) return null;
      const rawTime = Number(source.time ?? source.t ?? source.openTime ?? source.open_time ?? source.timestamp);
      const time =
        Number.isFinite(rawTime) && rawTime > 0 && rawTime < 1e12 ? rawTime * 1000 : rawTime;
      return {
        time,
        open: rawOpen,
        high: rawHigh,
        low: rawLow,
        close: rawClose,
        volume: Number(source.volume ?? source.v ?? 0),
      };
    })
    .filter((c): c is KlineCandle => c !== null && Number.isFinite(c.time) && c.time > 0)
    .sort((a, b) => a.time - b.time);
}

function extractLiveCandles(raw: any): any[] {
  if (looksLikeCandleArray(raw)) return [raw];
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== "object") return [];
  for (const key of ["candles", "klines", "kline", "candle", "Data", "data", "result", "payload"]) {
    const value = raw[key];
    if (value === undefined) continue;
    const nested = extractLiveCandles(value);
    if (nested.length > 0) return nested;
  }
  return raw.o !== undefined || raw.open !== undefined ? [raw] : [];
}

export interface CandleFeed {
  /** History merged with live WS candles, ascending by time. */
  candles: KlineCandle[];
  /** REST history only; the identity changes whenever history is (re)loaded. */
  historyCandles?: KlineCandle[];
  isLoading: boolean;
  isError: boolean;
  historyFetched: boolean;
  /** True while the socket is up but no candle has arrived for this pair/interval. */
  wsPending: boolean;
  /** True while an older history chunk is loading. */
  isLoadingMoreHistory?: boolean;
  /** True if more historical candles can be requested. */
  hasMoreHistory?: boolean;
  /** Request older historical candles. Returns count of newly added bars. */
  loadMoreHistory?: () => Promise<number>;
}

/**
 * REST history for klines + incremental WS candle stream + live intra-bar trade tick overlay.
 */
export function useCandleFeed(
  symbol: string,
  interval: string,
  market: ChartMarket,
  recentTrades?: readonly Record<string, unknown>[]
): CandleFeed {
  const effectiveMarket: ChartMarket = market === "margin" ? "spot" : market;
  const apiInterval = canonicalCandleInterval(interval);
  const candleRequest = MARKET_CANDLE_REQUEST[effectiveMarket];

  const [wsReady, setWsReady] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);
  const [restFallback, setRestFallback] = useState(false);
  const prevConnectedRef = useRef(false);

  const {
    data: historyCandles,
    isLoading,
    isError,
    isFetched: historyFetched,
    refetch,
  } = useQuery({
    queryKey: tradingKeys.klineData(symbol, apiInterval, effectiveMarket),
    queryFn: () => tradingService.klineData({ symbol, interval: apiInterval, limit: 1000, market: effectiveMarket }),
    select: (res) => normalizeKlines(res),
    staleTime: 60_000,
    retry: 1,
    throwOnError: false,
  });

  const [liveCandles, setLiveCandles] = useState<KlineCandle[] | null>(null);
  const [prependedCandles, setPrependedCandles] = useState<KlineCandle[]>([]);
  const [hasMoreHistory, setHasMoreHistory] = useState(true);
  const [isLoadingMoreHistory, setIsLoadingMoreHistory] = useState(false);

  useEffect(() => {
    setLiveCandles(null);
    setPrependedCandles([]);
    setHasMoreHistory(true);
    setIsLoadingMoreHistory(false);
    setWsReady(false);
    setRestFallback(false);
  }, [symbol, apiInterval, market]);

  // Silent REST backfill on WebSocket reconnect (false -> true) to close missed bar gaps.
  useEffect(() => {
    return wsClient.onStatusChange((connected) => {
      setWsConnected(connected);
      if (connected && !prevConnectedRef.current) {
        void refetch();
      }
      prevConnectedRef.current = connected;
    });
  }, [refetch]);

  useEffect(() => {
    if (!candleRequest) {
      setRestFallback(true);
      return;
    }
    if (wsReady) {
      setRestFallback(false);
      return;
    }
    if (!wsConnected) {
      const graceTimer = setTimeout(() => setRestFallback(true), 4000);
      return () => clearTimeout(graceTimer);
    }
    setRestFallback(false);
    const timer = setTimeout(() => setRestFallback(true), 5000);
    return () => clearTimeout(timer);
  }, [candleRequest, wsConnected, wsReady]);

  const wsPair = MARKET_WS_PAIR[market](symbol);
  const requestedPairKey = pairKey(symbol);

  useEffect(() => {
    if (!candleRequest) return;
    const payload = { type: candleRequest, data: { pair: wsPair, interval: apiInterval } };
    const unsubCandle = wsClient.subscribe("candle", payload, (data) => {
      const rawCandles = extractLiveCandles(data);
      const incoming = rawCandles.map(toLiveCandle).filter((c): c is LiveCandle => c !== null);
      if (incoming.length === 0) return;
      // Case-sensitive compare for "1M" vs "1m" so monthly bars never collide with 1-minute bars.
      const matched = incoming.filter((c) => {
        if (c.symbol && pairKey(c.symbol) !== requestedPairKey) return false;
        if (!c.interval) return true;
        return canonicalCandleInterval(c.interval) === apiInterval;
      });
      if (matched.length === 0) return;
      setWsReady(true);
      setRestFallback(false);
      setLiveCandles((prev) => {
        const base = prev && prev.length > 0 ? prev : [];
        const next = [...base];
        for (const candle of matched) {
          const idx = next.findIndex((k) => k.time === candle.time);
          if (idx >= 0) next[idx] = candle;
          else next.push(candle);
        }
        return next.sort((a, b) => a.time - b.time);
      });
    });

    const unsubErr = wsClient.subscribe("spot_candles_error", null, () => {
      setRestFallback(true);
      void refetch();
    });

    return () => {
      unsubCandle();
      unsubErr();
    };
  }, [candleRequest, wsPair, apiInterval, symbol, requestedPairKey, refetch]);

  const combinedHistory = useMemo(() => {
    const base = historyCandles ?? [];
    if (prependedCandles.length === 0) return base;
    if (base.length === 0) return prependedCandles;
    const byTime = new Map<number, KlineCandle>();
    for (const c of prependedCandles) byTime.set(c.time, c);
    for (const c of base) byTime.set(c.time, c);
    return Array.from(byTime.values()).sort((a, b) => a.time - b.time);
  }, [historyCandles, prependedCandles]);

  const loadMoreHistory = useCallback(async (): Promise<number> => {
    if (!hasMoreHistory || isLoadingMoreHistory || isLoading) return 0;
    const all = combinedHistory;
    if (all.length === 0) return 0;

    let oldestTime = all[0].time;
    for (let i = 1; i < all.length; i++) {
      if (all[i].time < oldestTime) oldestTime = all[i].time;
    }

    setIsLoadingMoreHistory(true);
    try {
      const endTime = Math.floor(oldestTime - 1);
      const res = await tradingService.klineData({
        symbol,
        interval: apiInterval,
        limit: 500,
        endTime,
        market: effectiveMarket,
      });
      const olderKlines = normalizeKlines(res);
      const strictlyOlder = olderKlines.filter((k) => k.time < oldestTime);
      if (strictlyOlder.length === 0) {
        setHasMoreHistory(false);
        return 0;
      }

      setPrependedCandles((prev) => {
        const existing = new Set(prev.map((c) => c.time));
        const newBars = strictlyOlder.filter((c) => !existing.has(c.time));
        if (newBars.length === 0) return prev;
        return [...newBars, ...prev].sort((a, b) => a.time - b.time);
      });

      return strictlyOlder.length;
    } catch (err) {
      console.warn("Failed to load more historical candles:", err);
      return 0;
    } finally {
      setIsLoadingMoreHistory(false);
    }
  }, [hasMoreHistory, isLoadingMoreHistory, isLoading, combinedHistory, symbol, apiInterval, effectiveMarket]);

  const candles = useMemo(() => {
    const base = combinedHistory;
    let merged: KlineCandle[];
    if (!liveCandles || liveCandles.length === 0) {
      merged = base;
    } else if (base.length === 0) {
      merged = liveCandles;
    } else {
      const lastBaseTime = base[base.length - 1].time;
      const firstLiveTime = liveCandles[0].time;
      if (firstLiveTime >= lastBaseTime) {
        const sliceEnd = firstLiveTime === lastBaseTime ? base.length - 1 : base.length;
        merged = [...base.slice(0, sliceEnd), ...liveCandles];
      } else {
        const byTime = new Map(base.map((c) => [c.time, c]));
        for (const c of liveCandles) byTime.set(c.time, c);
        merged = [...byTime.values()].sort((a, b) => a.time - b.time);
      }
    }

    // Sub-second intra-bar continuity: project the latest matching trade price onto the active bar
    if (merged.length > 0 && recentTrades && recentTrades.length > 0) {
      const latestTrade = recentTrades[0];
      const tickPrice = Number(latestTrade?.price ?? 0);
      const rawTradeTs = Number(
        latestTrade?.time ??
          latestTrade?.ts ??
          latestTrade?.timestamp ??
          (typeof latestTrade?.createdAt === "string"
            ? Date.parse(latestTrade.createdAt)
            : latestTrade?.createdAt) ??
          0
      );
      const tradeMs = rawTradeTs > 0 && rawTradeTs < 1e12 ? rawTradeTs * 1000 : rawTradeTs;
      const lastBar = merged[merged.length - 1];
      const bucketMs = intervalDurationMs(apiInterval);
      if (
        Number.isFinite(tickPrice) &&
        tickPrice > 0 &&
        Number.isFinite(tradeMs) &&
        tradeMs >= lastBar.time &&
        tradeMs < lastBar.time + bucketMs
      ) {
        const updatedLast: KlineCandle = {
          ...lastBar,
          close: tickPrice,
          high: Math.max(lastBar.high, tickPrice),
          low: Math.min(lastBar.low, tickPrice),
        };
        return [...merged.slice(0, -1), updatedLast];
      }
    }

    return merged;
  }, [combinedHistory, liveCandles, recentTrades, apiInterval]);

  return {
    candles,
    historyCandles: combinedHistory,
    isLoading,
    isError,
    historyFetched,
    wsPending: !wsReady && !restFallback && !isLoading && candles.length === 0,
    isLoadingMoreHistory,
    hasMoreHistory,
    loadMoreHistory,
  };
}
