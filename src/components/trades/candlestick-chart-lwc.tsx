"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FiBarChart2, FiChevronsRight } from "react-icons/fi";
import { FaXmark } from "react-icons/fa6";
import {
  createChart,
  createSeriesMarkers,
  CandlestickSeries,
  HistogramSeries,
  LineSeries,
  AreaSeries,
  BarSeries,
  PriceScaleMode,
  ColorType,
  CrosshairMode,
  LineStyle,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type ISeriesMarkersPluginApi,
  type MouseEventParams,
  type SeriesMarker,
  type Time,
  type UTCTimestamp,
  type CandlestickData,
  type HistogramData,
  type LineData,
  type LogicalRange,
} from "lightweight-charts";
import { intervalDurationMs, useCandleFeed } from "@/src/components/trades/use-candle-feed";
import {
  calculateBollingerBands,
  calculateEMA,
  calculateMACD,
  calculateRSI,
  calculateSMA,
  calculateSingleSMA,
} from "@/src/components/trades/indicators";
import { countDecimalPlaces } from "@/src/utils/market-precision";
import { useTranslations } from "next-intl";
import {
  CLICKS_REQUIRED,
  DrawingPrimitive,
  createDrawing,
  DRAWING_LABEL_KEYS,
  type Drawing,
  type DrawingLineWidth,
  type DrawingPick,
  type DrawingPoint,
  type DrawingStyle,
  type DrawingTool,
  type PixelPoint,
} from "@/src/components/trades/drawing-primitives";
import { DrawingToolbar, type ToolbarTool } from "@/src/components/trades/drawing-toolbar";
import type { ChartMarket } from "@/src/components/trades/use-candle-feed";
import type { KlineCandle } from "@/src/types/trading";
import type { OrderLevel } from "@/src/components/trades/candlestick-chart";

const APP_CHART_BACKGROUND = "#181a20";
const BULL_COLOR = "#16c784";
const BEAR_COLOR = "#ea3943";
const VOLUME_UP_COLOR = "rgba(37,171,66,0.35)";
const VOLUME_DOWN_COLOR = "rgba(246,70,93,0.35)";

const LEVEL_COLORS: Record<OrderLevel["color"], { line: string; axis: string }> = {
  entry: { line: "#3b82f6", axis: "#2563eb" },
  tp: { line: "#0ecb81", axis: "#059669" },
  sl: { line: "#f6465d", axis: "#dc2626" },
  fill: { line: "#ff8a00", axis: "#ff8a00" },
};

// Drawing tools reuse the existing palette rather than introducing hues: three
// of them take a level colour, and fib falls back to the white opacity scale
// already used for chart text (fill.line and fill.axis are both #ff8a00, so it
// would otherwise be indistinguishable from the rectangle).
const TOOL_COLORS: Record<DrawingTool, string> = {
  trendline: LEVEL_COLORS.entry.line,
  ray: LEVEL_COLORS.tp.line,
  extended: LEVEL_COLORS.entry.line,
  hray: LEVEL_COLORS.sl.line,
  hline: LEVEL_COLORS.sl.line,
  vline: LEVEL_COLORS.entry.line,
  rectangle: LEVEL_COLORS.fill.line,
  channel: LEVEL_COLORS.tp.line,
  fib: "rgba(255,255,255,0.70)",
  fibext: "rgba(255,255,255,0.70)",
};

/**
 * Swatches reuse the order-level palette, so a drawing colour is never a hue
 * that means something else elsewhere in the app: blue/green/red/orange line up
 * with entry/tp/sl, and white is the same opacity scale the chart text uses.
 */
const DRAWING_SWATCHES: { value: string; label: string }[] = [
  { value: LEVEL_COLORS.entry.line, label: "Blue" },
  { value: LEVEL_COLORS.tp.line, label: "Green" },
  { value: LEVEL_COLORS.sl.line, label: "Red" },
  { value: LEVEL_COLORS.fill.line, label: "Orange" },
  { value: "rgba(255,255,255,0.85)", label: "White" },
];

const DRAWING_WIDTHS: readonly DrawingLineWidth[] = [1, 2, 3, 4];

/** Gap between a drawing and its label, and the label's own padding. */
const LABEL_OFFSET_PX = 10;

/** Stable identity for symbols with no drawings, so derived effects do not churn. */
const NO_DRAWINGS: readonly Drawing[] = Object.freeze([]);
const DRAWINGS_STORAGE_PREFIX = "limiance.chart.drawings.v1";

function readStoredDrawings(market: ChartMarket): Record<string, Drawing[]> {
  if (typeof window === "undefined") return {};
  try {
    const raw = JSON.parse(
      localStorage.getItem(DRAWINGS_STORAGE_PREFIX + "." + market) ?? "{}"
    );
    if (!raw || typeof raw !== "object") return {};
    return Object.fromEntries(
      Object.entries(raw)
        .map(([symbol, value]) => [
          symbol,
          Array.isArray(value)
            ? value.filter(
                (drawing: any) =>
                  drawing &&
                  typeof drawing.id === "string" &&
                  typeof drawing.tool === "string" &&
                  Array.isArray(drawing.points) &&
                  drawing.points.every(
                    (point: any) =>
                      Number.isFinite(point?.time) && Number.isFinite(point?.price)
                  )
              )
            : [],
        ])
        .filter(([, value]) => Array.isArray(value))
    ) as Record<string, Drawing[]>;
  } catch {
    return {};
  }
}

/** Undo/redo stacks, one pair per symbol so history is not shared across pairs. */
type DrawingHistory = { past: Drawing[][]; future: Drawing[][] };

/**
 * A drag in progress. `origin`/`originPixels` are captured on mousedown rather
 * than re-read on every move: a body drag adds the pointer delta to a fixed set
 * of pixels, so reading the already-moved positions instead would compound the
 * offset and the drawing would run away from the pointer.
 */
type DrawingDrag = {
  id: string;
  part: "anchor" | "body";
  anchorIndex: number;
  startX: number;
  startY: number;
  origin: DrawingPoint[];
  originPixels: PixelPoint[];
};

type PendingDrawing = { tool: DrawingTool; points: DrawingPoint[] };

/** Grab radius of the OHLC magnet, in pane pixels. */
const MAGNET_PX = 6;

/**
 * Magnet snap: the nearest of the hovered bar's OHLC within MAGNET_PX, otherwise
 * the raw price. Thresholds are compared in pixels rather than price units
 * because the same price offset is a different visual distance at every zoom
 * level, and the pull should feel constant on screen.
 */
function snapToOhlc(
  bar: KlineCandle | undefined,
  series: ISeriesApi<"Candlestick">,
  price: number
): number {
  if (!bar) return price;
  const y = series.priceToCoordinate(price);
  if (y === null) return price;
  let best: number | null = null;
  let bestDistance = MAGNET_PX;
  for (const candidate of [bar.open, bar.high, bar.low, bar.close]) {
    if (!Number.isFinite(candidate)) continue;
    const candidateY = series.priceToCoordinate(candidate);
    if (candidateY === null) continue;
    const distance = Math.abs(candidateY - y);
    if (distance <= bestDistance) {
      bestDistance = distance;
      best = candidate;
    }
  }
  return best ?? price;
}

function chartTimeToSeconds(time: Time | null | undefined): number | null {
  if (typeof time === "number") return Number.isFinite(time) ? time : null;
  if (typeof time === "string") {
    const parsed = Date.parse(time);
    return Number.isFinite(parsed) ? Math.floor(parsed / 1000) : null;
  }
  if (time && typeof time === "object") {
    const day = time as { year?: number; month?: number; day?: number };
    if (Number.isFinite(day.year) && Number.isFinite(day.month) && Number.isFinite(day.day)) {
      return Math.floor(Date.UTC(day.year!, day.month! - 1, day.day!) / 1000);
    }
  }
  return null;
}

/**
 * Screen point → time/price. Prefers param.time, which is a real bar time of the
 * current interval, so anchors are always snapped to a bar. coordinateToTime is
 * the fallback for the whitespace to the right of the last bar.
 *
 * `bars` enables the OHLC magnet for the placements and drags that go through
 * here; it is read from a ref at call time, so the chart-build effect does not
 * have to re-register on every tick.
 */
function pointFromParam(
  chart: IChartApi,
  series: ISeriesApi<"Candlestick">,
  param: MouseEventParams<Time>,
  bars?: Map<number, KlineCandle>
): DrawingPoint | null {
  if (!param.point) return null;
  const time = chartTimeToSeconds(param.time) ?? chartTimeToSeconds(chart.timeScale().coordinateToTime(param.point.x));
  if (time === null) return null;
  const price = series.coordinateToPrice(param.point.y);
  if (price === null || !Number.isFinite(price)) return null;
  if (!bars) return { time, price };
  const snapped = snapToOhlc(bars.get(time), series, price);
  return snapped === price ? { time, price } : { time, price: snapped };
}

function styleFor(
  drawing: Drawing,
  formatPriceFn: (price: number) => string = (p) => formatPriceWithDecimals(p, 2)
): DrawingStyle {
  return {
    color: drawing.color ?? TOOL_COLORS[drawing.tool],
    background: APP_CHART_BACKGROUND,
    formatPrice: formatPriceFn,
  };
}

/**
 * While a drawing tool is active the library's drag-to-pan would swallow the
 * second click of a two-click drawing, so pressed-move panning and price-axis
 * dragging are off until the pointer tool is selected again. Wheel and pinch
 * zoom are untouched, and the pointer tool restores the original options.
 *
 * The same switch is flipped while the pointer rests on a drawing, so a press
 * there is a grab rather than a pan.
 */
function applyPanMode(chart: IChartApi, suppressed: boolean): void {
  chart.applyOptions({
    handleScroll: { pressedMouseMove: !suppressed, horzTouchDrag: true, vertTouchDrag: false },
    handleScale: { axisPressedMouseMove: !suppressed },
  });
}


export type ChartType = "candles" | "line" | "area" | "bars";

export interface ChartIndicators {
  showMa7: boolean;
  showMa25: boolean;
  showMa99: boolean;
  showEma12: boolean;
  showEma26: boolean;
  showBoll: boolean;
  showRsi: boolean;
  showMacd: boolean;
  showVolume: boolean;
  showVolumeSma: boolean;
  ma7Period: number;
  ma25Period: number;
  ma99Period: number;
  ema12Period: number;
  ema26Period: number;
  bollPeriod: number;
  bollStdDev: number;
  rsiPeriod: number;
}

export const DEFAULT_INDICATORS: ChartIndicators = {
  showMa7: true,
  showMa25: true,
  showMa99: true,
  showEma12: false,
  showEma26: false,
  showBoll: false,
  showRsi: false,
  showMacd: false,
  showVolume: true,
  showVolumeSma: true,
  ma7Period: 7,
  ma25Period: 25,
  ma99Period: 99,
  ema12Period: 12,
  ema26Period: 26,
  bollPeriod: 20,
  bollStdDev: 2,
  rsiPeriod: 14,
};

// Lightweight Charts throws on unsorted or duplicate timestamps, so the feed is
// sanitized on the way in rather than trusted.
function toCandleData(candles: KlineCandle[]) {
  const seen = new Set<number>();
  // Sorted on the numeric stamp, since CandlestickData["time"] may be a BusinessDay.
  const out: { t: number; d: CandlestickData }[] = [];
  for (const c of candles) {
    if (!Number.isFinite(c.time) || c.time <= 0) continue;
    if (![c.open, c.high, c.low, c.close].every((v) => Number.isFinite(v) && v > 0)) continue;
    const time = Math.floor(c.time / 1000) as UTCTimestamp;
    if (seen.has(time)) continue;
    seen.add(time);
    out.push({ t: time, d: { time, open: c.open, high: c.high, low: c.low, close: c.close } });
  }
  return out.sort((a, b) => a.t - b.t).map((x) => x.d);
}

function toLineData(candles: KlineCandle[]): LineData[] {
  const seen = new Set<number>();
  const out: { t: number; d: LineData }[] = [];
  for (const c of candles) {
    if (!Number.isFinite(c.time) || c.time <= 0) continue;
    if (!Number.isFinite(c.close) || c.close <= 0) continue;
    const time = Math.floor(c.time / 1000) as UTCTimestamp;
    if (seen.has(time)) continue;
    seen.add(time);
    out.push({ t: time, d: { time, value: c.close } });
  }
  return out.sort((a, b) => a.t - b.t).map((x) => x.d);
}

function toVolumeData(
  candles: KlineCandle[],
  upColor = "rgba(37,171,66,0.35)",
  downColor = "rgba(246,70,93,0.35)"
): HistogramData[] {
  const seen = new Set<number>();
  const out: { t: number; d: HistogramData }[] = [];
  for (const c of candles) {
    if (!Number.isFinite(c.time) || c.time <= 0) continue;
    if (!Number.isFinite(c.volume)) continue;
    if (![c.open, c.high, c.low, c.close].every((v) => Number.isFinite(v) && v > 0)) continue;
    const time = Math.floor(c.time / 1000) as UTCTimestamp;
    if (seen.has(time)) continue;
    seen.add(time);
    out.push({
      t: time,
      d: {
        time,
        value: c.volume,
        color: c.close >= c.open ? upColor : downColor,
      },
    });
  }
  return out.sort((a, b) => a.t - b.t).map((x) => x.d);
}

const VOLUME_SMA_PERIOD = 9;
const VOLUME_SMA_COLOR = "#3B82F6";

// Simple moving average of the volume bars, drawn as a line in the volume pane.
function toVolumeSmaData(volume: HistogramData[], period = VOLUME_SMA_PERIOD): LineData[] {
  const out: LineData[] = [];
  if (volume.length < period) return out;
  let sum = 0;
  for (let i = 0; i < volume.length; i++) {
    sum += volume[i].value;
    if (i >= period) sum -= volume[i - period].value;
    if (i >= period - 1) out.push({ time: volume[i].time, value: sum / period });
  }
  return out;
}

function toSingleVolumeSmaPoint(candles: KlineCandle[], period = VOLUME_SMA_PERIOD): LineData | null {
  if (candles.length < period) return null;
  let sum = 0;
  for (let i = candles.length - period; i < candles.length; i++) {
    const vol = Number(candles[i]?.volume ?? 0);
    if (!Number.isFinite(vol)) return null;
    sum += vol;
  }
  const lastTime = candles[candles.length - 1]?.time;
  if (!Number.isFinite(lastTime) || lastTime <= 0) return null;
  return { time: Math.floor(lastTime / 1000) as UTCTimestamp, value: sum / period };
}

const INTERVAL_LABELS: Record<string, string> = { "1d": "1D", "1w": "1W", "1M": "1M", "1mn": "1M" };

export type ChartTimezone = "UTC" | "local";

export type ChartExecutionMarker = {
  time: number;
  side: "buy" | "sell";
  price: number;
  label?: string;
};

const formatVolume = (value: number) =>
  value.toLocaleString("en-US", { maximumFractionDigits: 2 });

const formatPriceWithDecimals = (value: number, explicitDecimals?: number) => {
  if (!Number.isFinite(value)) return "--";
  const decimals =
    typeof explicitDecimals === "number" && explicitDecimals >= 0
      ? Math.min(8, Math.trunc(explicitDecimals))
      : (() => {
          const abs = Math.abs(value);
          return abs >= 1 ? 2 : abs >= 0.01 ? 4 : 6;
        })();
  return value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
};

const formatBarCountdown = (barOpenMs: number, interval: string, nowMs: number): string | null => {
  const durationMs = intervalDurationMs(interval);
  if (!Number.isFinite(barOpenMs) || barOpenMs <= 0 || durationMs <= 0) return null;
  const remainingSec = Math.max(0, Math.floor((barOpenMs + durationMs - nowMs) / 1000));
  const days = Math.floor(remainingSec / 86400);
  const hours = Math.floor((remainingSec % 86400) / 3600);
  const mins = Math.floor((remainingSec % 3600) / 60);
  const secs = remainingSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (days > 0) return `${days}d ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  if (hours > 0) return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
};

const formatStamp = (time: number, interval: string, timezone: ChartTimezone = "UTC") => {
  const d = new Date(time * 1000);
  const timeZone = timezone === "UTC" ? "UTC" : undefined;
  if (["1d", "1w", "1M", "1mn"].includes(interval)) {
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone });
  }
  return d.toLocaleString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    ...(interval === "1s" ? { second: "2-digit" } : {}),
    hour12: false,
    timeZone,
  });
};

export function LwcCandlestickChart({
  symbol,
  interval,
  market = "spot",
  orderLevels = [],
  onLastPriceChange,
  chartType = "candles",
  indicators = DEFAULT_INDICATORS,
  priceScaleMode = "normal",
  chartColor = true,
  pricePrecision,
  tickSize,
  timezone = "UTC",
  autoScaleRequestSeq = 0,
  visibleRangeRequest = null,
  recentTrades,
  executionMarkers = [],
  showOrdersOverlay = true,
  showMarkersOverlay = true,
}: {
  symbol: string;
  interval: string;
  market?: ChartMarket;
  orderLevels?: OrderLevel[];
  onLastPriceChange?: (price: number | null) => void;
  chartType?: ChartType;
  indicators?: ChartIndicators;
  priceScaleMode?: "normal" | "log" | "percent";
  /** true = green up / red down, false = red up / green down. */
  chartColor?: boolean;
  pricePrecision?: number;
  tickSize?: number;
  timezone?: ChartTimezone;
  autoScaleRequestSeq?: number;
  visibleRangeRequest?: { id: number; seconds: number } | null;
  recentTrades?: readonly Record<string, unknown>[];
  executionMarkers?: readonly ChartExecutionMarker[];
  showOrdersOverlay?: boolean;
  showMarkersOverlay?: boolean;
}) {
  const t = useTranslations("Trading");
  const effectiveDecimals = useMemo(() => {
    if (typeof tickSize === "number" && tickSize > 0) {
      return Math.min(8, Math.max(0, countDecimalPlaces(tickSize)));
    }
    if (typeof pricePrecision === "number" && Number.isFinite(pricePrecision) && pricePrecision >= 0) {
      return Math.min(8, Math.trunc(pricePrecision));
    }
    return undefined;
  }, [tickSize, pricePrecision]);
  const effectiveMinMove = useMemo(() => {
    if (typeof tickSize === "number" && tickSize > 0) return tickSize;
    if (effectiveDecimals !== undefined) return Math.pow(10, -effectiveDecimals);
    return 0.01;
  }, [tickSize, effectiveDecimals]);
  const formatPrice = useCallback(
    (value: number) => formatPriceWithDecimals(value, effectiveDecimals),
    [effectiveDecimals]
  );
  const upColor = chartColor ? BULL_COLOR : BEAR_COLOR;
  const downColor = chartColor ? BEAR_COLOR : BULL_COLOR;
  const volumeUpColor = chartColor ? VOLUME_UP_COLOR : VOLUME_DOWN_COLOR;
  const volumeDownColor = chartColor ? VOLUME_DOWN_COLOR : VOLUME_UP_COLOR;
  const areaTopColor = chartColor ? "rgba(22,199,132,0.28)" : "rgba(234,57,67,0.28)";
  const areaBottomColor = chartColor ? "rgba(22,199,132,0.01)" : "rgba(234,57,67,0.01)";
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<any> | null>(null);
  const markersPluginRef = useRef<ISeriesMarkersPluginApi<Time> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const volumeSmaSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const ma7SeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const ma25SeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const ma99SeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const ema12SeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const ema26SeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const bollUpperSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const bollMidSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const bollLowerSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const rsiSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const macdLineSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const macdSignalSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const macdHistSeriesRef = useRef<ISeriesApi<"Histogram"> | null>(null);
  const indicatorsRef = useRef<ChartIndicators>(indicators);
  indicatorsRef.current = indicators;
  const priceScaleModeRef = useRef(priceScaleMode);
  priceScaleModeRef.current = priceScaleMode;
  const formatPriceRef = useRef(formatPrice);
  formatPriceRef.current = formatPrice;
  const priceLinesRef = useRef<IPriceLine[]>([]);
  const orderLevelsRef = useRef<OrderLevel[]>(orderLevels);
  // Live primitive per drawing id, and a symbol-keyed store of drawings that the
  // chart rebuild cannot touch. Drawings live in React state, not in the chart
  // instance, so they survive the teardown/rebuild on every symbol/interval change.
  const primitivesRef = useRef(new Map<string, DrawingPrimitive>());
  const drawingsRef = useRef<Record<string, Drawing[]>>({});
  const previewRef = useRef<DrawingPrimitive | null>(null);
  // Series the preview was attached to, so a rebuild never detaches from a
  // disposed series.
  const previewSeriesRef = useRef<ISeriesApi<any> | null>(null);
  const toolRef = useRef<ToolbarTool>("pointer");
  const pendingRef = useRef<PendingDrawing | null>(null);
  const selectedIdRef = useRef<string | null>(null);
  const dragRef = useRef<DrawingDrag | null>(null);
  // True while the pointer rests on a drawing, which is also when a press has to
  // mean "grab" rather than "pan".
  const overDrawingRef = useRef(false);
  // The selected drawing's data label. Positioned by writing a transform straight
  // to the node: the label has to track its drawing through every pan, zoom and
  // tick, and routing that through React state would re-render the whole chart
  // per frame.
  const labelRef = useRef<HTMLDivElement>(null);
  const labelSizeRef = useRef({ width: 0, height: 0 });
  // Bar lookup for the magnet, rebuilt per feed change but read by handlers that
  // are registered once, so the identity churn never re-registers a listener.
  const barByTimeRef = useRef<Map<number, KlineCandle>>(new Map());
  // Last pair/interval the viewport was fitted to, so live ticks do not reset it.
  const fittedRef = useRef<string | null>(null);
  const lastCandleRef = useRef<CandlestickData | null>(null);
  const candleDataContextRef = useRef<string | null>(null);
  const candleDataSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  // Identity of the last REST history array rendered. A new identity means the
  // full dataset changed (initial load/refetch), so the incremental last-candle
  // update path is unsafe until setData has installed all of it.
  const appliedHistoryRef = useRef<KlineCandle[] | undefined>(undefined);
  const prevBarCountRef = useRef<number>(0);
  const loadingMoreRef = useRef(false);
  const hasMoreHistoryRef = useRef(true);
  const loadMoreHistoryRef = useRef<(() => Promise<number>) | undefined>(undefined);
  const [legend, setLegend] = useState<{
    o: number;
    h: number;
    l: number;
    c: number;
    v?: number;
    vsma?: number;
    ma7?: number;
    ma25?: number;
    ma99?: number;
    ema12?: number;
    ema26?: number;
    rsi?: number;
    macd?: number;
  } | null>(null);
  const [countdownNow, setCountdownNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setCountdownNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const [drawingsBySymbol, setDrawingsBySymbol] = useState<Record<string, Drawing[]>>(() =>
    readStoredDrawings(market)
  );
  const [historyBySymbol, setHistoryBySymbol] = useState<Record<string, DrawingHistory>>({});
  const [tool, setToolState] = useState<ToolbarTool>("pointer");
  const [pending, setPendingState] = useState<PendingDrawing | null>(null);
  const [selectedId, setSelectedIdState] = useState<string | null>(null);

  // TradingView-style drawings are user annotations, not transient ticks:
  // keep them per market and symbol so pair switching/remounting does not erase
  // the analysis the trader just made.
  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem(
      DRAWINGS_STORAGE_PREFIX + "." + market,
      JSON.stringify(drawingsBySymbol)
    );
  }, [drawingsBySymbol, market]);

  const drawings = drawingsBySymbol[symbol] ?? NO_DRAWINGS;
  const history = historyBySymbol[symbol];
  const canUndo = (history?.past.length ?? 0) > 0;
  const canRedo = (history?.future.length ?? 0) > 0;

  // Ref-backed setters: the chart's click/crosshair/keydown handlers are
  // registered once per chart build, so they must not close over interaction state.
  const setTool = useCallback((next: ToolbarTool) => {
    toolRef.current = next;
    setToolState(next);
  }, []);
  const setPending = useCallback((next: PendingDrawing | null) => {
    pendingRef.current = next;
    setPendingState(next);
  }, []);
  const setSelectedId = useCallback((next: string | null) => {
    selectedIdRef.current = next;
    setSelectedIdState(next);
  }, []);

  /**
   * The single write path for the drawing list, so every mutation leaves an undo
   * snapshot behind. The snapshot is taken from `drawingsRef` outside the state
   * updater on purpose: a React state updater is not allowed to have side
   * effects, and StrictMode may invoke it twice, which would double-push history.
   */
  const commitDrawings = useCallback(
    (mutate: (current: readonly Drawing[]) => Drawing[]) => {
      const current = [...(drawingsRef.current[symbol] ?? NO_DRAWINGS)];
      setHistoryBySymbol((prev) => {
        const existing = prev[symbol] ?? { past: [], future: [] };
        // A new edit invalidates the redo branch, or redo would replay a future
        // that no longer follows from the present.
        return { ...prev, [symbol]: { past: [...existing.past, current], future: [] } };
      });
      setDrawingsBySymbol((prev) => ({ ...prev, [symbol]: mutate(current) }));
    },
    [symbol]
  );

  const addDrawing = useCallback(
    (drawing: Drawing) => {
      commitDrawings((current) => [...current, drawing]);
      setSelectedId(drawing.id);
    },
    [commitDrawings, setSelectedId]
  );

  const removeDrawing = useCallback(
    (id: string) => {
      // Guarded so the trash button and the Delete key cannot push a no-op undo
      // step for an id that is not in the list (stale selection after an undo).
      if (!drawingsRef.current[symbol]?.some((d) => d.id === id)) return;
      commitDrawings((current) => current.filter((d) => d.id !== id));
      if (selectedIdRef.current === id) setSelectedId(null);
    },
    [commitDrawings, setSelectedId, symbol]
  );

  /** Commits a drag, so a moved drawing is one undo step, not a per-move one. */
  const replacePoints = useCallback(
    (id: string, points: DrawingPoint[]) => {
      commitDrawings((current) => current.map((d) => (d.id === id ? { ...d, points } : d)));
    },
    [commitDrawings]
  );

  /** Restyle a single drawing, one undo step like any other edit. */
  const updateDrawing = useCallback(
    (id: string, patch: Partial<Drawing>) => {
      commitDrawings((current) => current.map((d) => (d.id === id ? { ...d, ...patch } : d)));
    },
    [commitDrawings]
  );

  const undo = useCallback(() => {
    const existing = historyBySymbol[symbol];
    if (!existing || existing.past.length === 0) return;
    const current = [...(drawingsRef.current[symbol] ?? NO_DRAWINGS)];
    const restored = existing.past[existing.past.length - 1];
    setHistoryBySymbol((prev) => ({
      ...prev,
      [symbol]: { past: existing.past.slice(0, -1), future: [...existing.future, current] },
    }));
    setDrawingsBySymbol((prev) => ({ ...prev, [symbol]: restored }));
  }, [historyBySymbol, symbol]);

  const redo = useCallback(() => {
    const existing = historyBySymbol[symbol];
    if (!existing || existing.future.length === 0) return;
    const current = [...(drawingsRef.current[symbol] ?? NO_DRAWINGS)];
    const restored = existing.future[existing.future.length - 1];
    setHistoryBySymbol((prev) => ({
      ...prev,
      [symbol]: { past: [...existing.past, current], future: existing.future.slice(0, -1) },
    }));
    setDrawingsBySymbol((prev) => ({ ...prev, [symbol]: restored }));
  }, [historyBySymbol, symbol]);

  /**
   * Idempotent diff of the live primitives against the active drawing list.
   * Called both from the chart-build effect (so drawings are re-attached to a
   * freshly created series) and from the sync effect below (so a change to the
   * list is reflected without rebuilding the chart).
   */
  const syncPrimitives = useCallback((series: ISeriesApi<any>, list: readonly Drawing[]) => {
    const live = primitivesRef.current;
    const wanted = new Set(list.map((d) => d.id));
    for (const [id, primitive] of live) {
      if (wanted.has(id)) continue;
      series.detachPrimitive(primitive);
      live.delete(id);
    }
    for (const drawing of list) {
      const existing = live.get(drawing.id);
      if (existing) {
        existing.setDrawing(drawing, styleFor(drawing, formatPriceRef.current));
        existing.setSelected(drawing.id === selectedIdRef.current);
      } else {
        const primitive = new DrawingPrimitive(drawing, styleFor(drawing, formatPriceRef.current));
        primitive.setSelected(drawing.id === selectedIdRef.current);
        series.attachPrimitive(primitive);
        live.set(drawing.id, primitive);
      }
    }
  }, []);

  /**
   * The single authority on press-to-pan. Pan is suppressed while a drawing tool
   * owns the pointer, and while the pointer is over a drawing that a press would
   * grab. Routing both through one function is what stops the tool effect and the
   * hover effect from overwriting each other's decision.
   */
  const syncPanMode = useCallback(() => {
    const chart = chartRef.current;
    if (!chart) return;
    applyPanMode(chart, overDrawingRef.current || toolRef.current !== "pointer");
  }, []);

  /**
   * Places the selected drawing's label at that drawing's anchor.
   *
   * Writes a transform rather than setting state, and reads the node's size from
   * a ref instead of measuring, so following a drag or a pan costs one style
   * write and no layout. Hides the label when the drawing is scrolled out of the
   * pane, or when its anchor has no coordinate at all (the interval-change edge
   * where the primitive paints nothing).
   */
  const positionLabel = useCallback(() => {
    const node = labelRef.current;
    if (!node) return;
    // positionLabel runs on every pointer move, so an unchanged opacity is not
    // written back: a hidden label would otherwise invalidate style each frame.
    const setOpacity = (value: "0" | "1") => {
      if (node.style.opacity !== value) node.style.opacity = value;
    };
    const chart = chartRef.current;
    const id = selectedIdRef.current;
    const primitive = chart && id ? primitivesRef.current.get(id) : undefined;
    const anchor = primitive ? primitive.labelAnchor() : null;
    if (!chart || !anchor) {
      setOpacity("0");
      return;
    }
    const pane = chart.paneSize();
    if (anchor.x < 0 || anchor.x > pane.width || anchor.y < 0 || anchor.y > pane.height) {
      setOpacity("0");
      return;
    }
    const { width, height } = labelSizeRef.current;
    // Clamped inside the pane so a drawing at the very edge still has a usable
    // label, and placed above the anchor where there is room and below it
    // otherwise, so it never covers the line it describes.
    const left = Math.min(Math.max(anchor.x - width / 2, 0), Math.max(0, pane.width - width));
    const above = anchor.y - height - LABEL_OFFSET_PX;
    const top = above >= 0 ? above : Math.min(anchor.y + LABEL_OFFSET_PX, Math.max(0, pane.height - height));
    node.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
    setOpacity("1");
  }, []);

  const detachPreview = useCallback(() => {
    const preview = previewRef.current;
    previewRef.current = null;
    const series = previewSeriesRef.current;
    previewSeriesRef.current = null;
    if (preview && series && series === candleSeriesRef.current) series.detachPrimitive(preview);
  }, []);

  const cancelPending = useCallback(() => {
    detachPreview();
    setPending(null);
  }, [detachPreview, setPending]);

  // Picking a different tool abandons an in-progress drawing, so a second click
  // can never land on a tool other than the one the preview was drawn for.
  const selectTool = useCallback(
    (next: ToolbarTool) => {
      if (pendingRef.current) cancelPending();
      setTool(next);
    },
    [cancelPending, setTool]
  );

  // Mirror for the chart-build effect, which must not depend on the drawings state.
  useEffect(() => {
    drawingsRef.current = drawingsBySymbol;
  }, [drawingsBySymbol]);

  const {
    candles,
    historyCandles,
    isLoading,
    isError,
    historyFetched,
    wsPending,
    hasMoreHistory,
    loadMoreHistory,
  } = useCandleFeed(symbol, interval, market, recentTrades);
  hasMoreHistoryRef.current = hasMoreHistory ?? false;
  loadMoreHistoryRef.current = loadMoreHistory;
  const n = candles.length;
  const hasChartData = useMemo(() => toCandleData(candles).length > 0, [candles]);

  const lastPriceCallbackRef = useRef(onLastPriceChange);
  useEffect(() => {
    lastPriceCallbackRef.current = onLastPriceChange;
  }, [onLastPriceChange]);

  const latestClose = n > 0 ? candles[n - 1].close : null;
  useEffect(() => {
    const price = latestClose;
    lastPriceCallbackRef.current?.(
      price !== null && Number.isFinite(price) && price > 0 ? price : null
    );
  }, [latestClose]);

  const syncPriceLines = useCallback((series: ISeriesApi<any>, levels: readonly OrderLevel[]) => {
    for (const line of priceLinesRef.current) series.removePriceLine(line);
    priceLinesRef.current = levels
      .filter((level) => Number.isFinite(level.price) && level.price > 0)
      .map((level) =>
        series.createPriceLine({
          price: level.price,
          color: LEVEL_COLORS[level.color].line,
          lineWidth: 1,
          lineStyle: LineStyle.Dashed,
          axisLabelVisible: true,
          title: level.detail ? level.label + " · " + level.detail : level.label,
        })
      );
  }, []);

  // Bar lookup for the magnet, keyed on the same UTC-seconds normalisation the
  // series data uses, so a snapped price always comes from the bar under the
  // pointer rather than a near-miss neighbour.
  useEffect(() => {
    const map = new Map<number, KlineCandle>();
    for (const candle of candles) {
      if (Number.isFinite(candle.time) && candle.time > 0) map.set(Math.floor(candle.time / 1000), candle);
    }
    barByTimeRef.current = map;
  }, [candles]);

  // Chart instance. Rebuilt per pair/interval so the viewport resets to the
  // latest candles, matching the canvas engine's behaviour.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // The map is only ever mutated, never replaced, so the effect and its
    // cleanup can share this reference.
    const livePrimitives = primitivesRef.current;

    const intraday = !["1d", "1w", "1M", "1mn"].includes(interval);
    const isMobile = window.matchMedia("(max-width: 640px)").matches;
    const ind = indicatorsRef.current;
    const activeScaleMode = priceScaleModeRef.current;
    const seriesPriceFormat =
      effectiveDecimals !== undefined
        ? { type: "price" as const, precision: effectiveDecimals, minMove: effectiveMinMove }
        : undefined;
    const chart = createChart(container, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: APP_CHART_BACKGROUND },
        textColor: "rgba(255,255,255,0.45)",
        fontSize: 10,
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
        attributionLogo: true,
      },
      grid: {
        vertLines: { color: "rgba(255,255,255,0.03)" },
        horzLines: { color: "rgba(255,255,255,0.05)" },
      },
      rightPriceScale: {
        mode:
          activeScaleMode === "log"
            ? PriceScaleMode.Logarithmic
            : activeScaleMode === "percent"
            ? PriceScaleMode.Percentage
            : PriceScaleMode.Normal,
        borderColor: "rgba(255,255,255,0.06)",
        scaleMargins: { top: 0.12, bottom: 0.22 },
      },
      timeScale: {
        borderColor: "rgba(255,255,255,0.06)",
        barSpacing: isMobile ? 3.5 : 5,
        minBarSpacing: 1.5,
        timeVisible: intraday,
        secondsVisible: interval === "1s",
        rightOffset: 4,
        tickMarkFormatter: (time) => {
          const seconds = chartTimeToSeconds(time);
          return seconds === null ? null : formatStamp(seconds, interval, timezone);
        },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: "rgba(255,255,255,0.25)", labelBackgroundColor: "#3b3f4a", style: LineStyle.Dashed },
        horzLine: { color: "rgba(255,255,255,0.25)", labelBackgroundColor: "#3b3f4a", style: LineStyle.Dashed },
      },
      handleScroll: { mouseWheel: true, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
      handleScale: { mouseWheel: true, pinch: true, axisPressedMouseMove: true, axisDoubleClickReset: true },
      localization: {
        priceFormatter: (v: number) => formatPriceRef.current(v),
        timeFormatter: (t: number) => formatStamp(t, interval, timezone),
      },
    });

    let candlesSeries: ISeriesApi<any>;
    if (chartType === "bars") {
      candlesSeries = chart.addSeries(BarSeries, {
        upColor,
        downColor,
        ...(seriesPriceFormat ? { priceFormat: seriesPriceFormat } : {}),
        lastValueVisible: true,
        priceLineVisible: true,
        priceLineStyle: LineStyle.Dotted,
        priceLineWidth: 1,
      });
    } else if (chartType === "line") {
      candlesSeries = chart.addSeries(LineSeries, {
        color: upColor,
        lineWidth: 2,
        ...(seriesPriceFormat ? { priceFormat: seriesPriceFormat } : {}),
        lastValueVisible: true,
        priceLineVisible: true,
        priceLineStyle: LineStyle.Dotted,
        priceLineWidth: 1,
      });
    } else if (chartType === "area") {
      candlesSeries = chart.addSeries(AreaSeries, {
        topColor: areaTopColor,
        bottomColor: areaBottomColor,
        lineColor: upColor,
        lineWidth: 2,
        ...(seriesPriceFormat ? { priceFormat: seriesPriceFormat } : {}),
        lastValueVisible: true,
        priceLineVisible: true,
        priceLineStyle: LineStyle.Dotted,
        priceLineWidth: 1,
      });
    } else {
      candlesSeries = chart.addSeries(CandlestickSeries, {
        upColor,
        downColor,
        wickUpColor: upColor,
        wickDownColor: downColor,
        borderVisible: false,
        ...(seriesPriceFormat ? { priceFormat: seriesPriceFormat } : {}),
        lastValueVisible: true,
        priceLineVisible: true,
        priceLineStyle: LineStyle.Dotted,
        priceLineWidth: 1,
      });
    }

    chartRef.current = chart;
    candleSeriesRef.current = candlesSeries;
    markersPluginRef.current = createSeriesMarkers(candlesSeries, []);

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceScaleId: "volume",
      priceFormat: { type: "volume" },
      lastValueVisible: false,
      priceLineVisible: false,
      visible: ind.showVolume,
    });
    const volumeSmaSeries = chart.addSeries(LineSeries, {
      priceScaleId: "volume",
      color: VOLUME_SMA_COLOR,
      lineWidth: 1,
      crosshairMarkerVisible: false,
      priceLineVisible: false,
      lastValueVisible: false,
      visible: ind.showVolume && ind.showVolumeSma,
    });
    chart.priceScale("volume").applyOptions({ scaleMargins: { top: 0.8, bottom: 0 } });
    volumeSeriesRef.current = volumeSeries;
    volumeSmaSeriesRef.current = volumeSmaSeries;

    const ma7Series = chart.addSeries(LineSeries, {
      color: "#F0B90B",
      lineWidth: 1,
      crosshairMarkerVisible: false,
      priceLineVisible: false,
      lastValueVisible: false,
      visible: ind.showMa7,
    });
    const ma25Series = chart.addSeries(LineSeries, {
      color: "#E040FB",
      lineWidth: 1,
      crosshairMarkerVisible: false,
      priceLineVisible: false,
      lastValueVisible: false,
      visible: ind.showMa25,
    });
    const ma99Series = chart.addSeries(LineSeries, {
      color: "#00BCD4",
      lineWidth: 1,
      crosshairMarkerVisible: false,
      priceLineVisible: false,
      lastValueVisible: false,
      visible: ind.showMa99,
    });
    const ema12Series = chart.addSeries(LineSeries, {
      color: "#FB923C",
      lineWidth: 1,
      crosshairMarkerVisible: false,
      priceLineVisible: false,
      lastValueVisible: false,
      visible: ind.showEma12,
    });
    const ema26Series = chart.addSeries(LineSeries, {
      color: "#38BDF8",
      lineWidth: 1,
      crosshairMarkerVisible: false,
      priceLineVisible: false,
      lastValueVisible: false,
      visible: ind.showEma26,
    });
    const bollUpperSeries = chart.addSeries(LineSeries, {
      color: "rgba(168,85,247,0.75)",
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      crosshairMarkerVisible: false,
      priceLineVisible: false,
      lastValueVisible: false,
      visible: ind.showBoll,
    });
    const bollMidSeries = chart.addSeries(LineSeries, {
      color: "rgba(168,85,247,0.9)",
      lineWidth: 1,
      crosshairMarkerVisible: false,
      priceLineVisible: false,
      lastValueVisible: false,
      visible: ind.showBoll,
    });
    const bollLowerSeries = chart.addSeries(LineSeries, {
      color: "rgba(168,85,247,0.75)",
      lineWidth: 1,
      lineStyle: LineStyle.Dashed,
      crosshairMarkerVisible: false,
      priceLineVisible: false,
      lastValueVisible: false,
      visible: ind.showBoll,
    });
    ma7SeriesRef.current = ma7Series;
    ma25SeriesRef.current = ma25Series;
    ma99SeriesRef.current = ma99Series;
    ema12SeriesRef.current = ema12Series;
    ema26SeriesRef.current = ema26Series;
    bollUpperSeriesRef.current = bollUpperSeries;
    bollMidSeriesRef.current = bollMidSeries;
    bollLowerSeriesRef.current = bollLowerSeries;

    let nextPane = 1;
    let rsiSeries: ISeriesApi<"Line"> | null = null;
    if (indicators.showRsi) {
      const rsiPane = nextPane++;
      rsiSeries = chart.addSeries(
        LineSeries,
        {
          color: "#A855F7",
          lineWidth: 1,
          priceLineVisible: false,
          lastValueVisible: true,
        },
        rsiPane
      );
      rsiSeries.createPriceLine({ price: 70, color: "rgba(246,70,93,0.4)", lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false, title: "" });
      rsiSeries.createPriceLine({ price: 30, color: "rgba(37,171,66,0.4)", lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: false, title: "" });
      chart.panes()[rsiPane]?.setHeight(92);
    }
    rsiSeriesRef.current = rsiSeries;

    let macdLineSeries: ISeriesApi<"Line"> | null = null;
    let macdSignalSeries: ISeriesApi<"Line"> | null = null;
    let macdHistSeries: ISeriesApi<"Histogram"> | null = null;
    if (indicators.showMacd) {
      const macdPane = nextPane++;
      macdHistSeries = chart.addSeries(
        HistogramSeries,
        { priceLineVisible: false, lastValueVisible: false },
        macdPane
      );
      macdLineSeries = chart.addSeries(
        LineSeries,
        { color: "#3B82F6", lineWidth: 1, priceLineVisible: false, lastValueVisible: true },
        macdPane
      );
      macdSignalSeries = chart.addSeries(
        LineSeries,
        { color: "#F59E0B", lineWidth: 1, priceLineVisible: false, lastValueVisible: true },
        macdPane
      );
      chart.panes()[macdPane]?.setHeight(96);
    }
    macdLineSeriesRef.current = macdLineSeries;
    macdSignalSeriesRef.current = macdSignalSeries;
    macdHistSeriesRef.current = macdHistSeries;

    priceLinesRef.current = [];
    if (showOrdersOverlay) {
      syncPriceLines(candlesSeries, orderLevelsRef.current);
    }

    // Drawings are keyed by symbol in React state, so the rebuild re-attaches
    // them to the new series rather than inheriting anything from the old chart.
    livePrimitives.clear();
    syncPrimitives(candlesSeries, drawingsRef.current[symbol] ?? NO_DRAWINGS);
    syncPanMode();

    const onCrosshair = (param: MouseEventParams<Time>) => {
      // Live preview of a drawing whose first point is already placed. The
      // primitive is left with a single point when the pointer leaves the pane,
      // which paints nothing rather than a stale segment.
      const pendingDrawing = pendingRef.current;
      if (pendingDrawing) {
        const cursor = pointFromParam(chart, candlesSeries, param, barByTimeRef.current);
        previewRef.current?.setPoints(
          cursor ? [...pendingDrawing.points, cursor] : pendingDrawing.points
        );
      }

      if (!param.time || !param.point) {
        setLegend(null);
        return;
      }
      const raw = param.seriesData.get(candlesSeries);
      if (!raw) {
        setLegend(null);
        return;
      }

      let bar: { open: number; high: number; low: number; close: number };
      if (chartType === "line" || chartType === "area") {
        const value = (raw as LineData).value;
        if (!Number.isFinite(value)) {
          setLegend(null);
          return;
        }
        bar = { open: value, high: value, low: value, close: value };
      } else {
        const candle = raw as CandlestickData;
        if (![candle.open, candle.high, candle.low, candle.close].every((v) => Number.isFinite(v))) {
          setLegend(null);
          return;
        }
        bar = { open: candle.open, high: candle.high, low: candle.low, close: candle.close };
      }
      const volBar = param.seriesData.get(volumeSeries) as { value?: number } | undefined;
      const volSmaBar = param.seriesData.get(volumeSmaSeries) as { value?: number } | undefined;
      const ma7Bar = param.seriesData.get(ma7Series) as { value?: number } | undefined;
      const ma25Bar = param.seriesData.get(ma25Series) as { value?: number } | undefined;
      const ma99Bar = param.seriesData.get(ma99Series) as { value?: number } | undefined;
      const ema12Bar = param.seriesData.get(ema12Series) as { value?: number } | undefined;
      const ema26Bar = param.seriesData.get(ema26Series) as { value?: number } | undefined;
      const rsiBar = rsiSeries ? (param.seriesData.get(rsiSeries) as { value?: number } | undefined) : undefined;
      const macdBar = macdLineSeries ? (param.seriesData.get(macdLineSeries) as { value?: number } | undefined) : undefined;
      setLegend({
        o: bar.open, h: bar.high, l: bar.low, c: bar.close,
        v: volBar?.value,
        vsma: volSmaBar?.value,
        ma7: ma7Bar?.value,
        ma25: ma25Bar?.value,
        ma99: ma99Bar?.value,
        ema12: ema12Bar?.value,
        ema26: ema26Bar?.value,
        rsi: rsiBar?.value,
        macd: macdBar?.value,
      });
    };
    chart.subscribeCrosshairMove(onCrosshair);

    const onChartClick = (param: MouseEventParams<Time>) => {
      const point = pointFromParam(chart, candlesSeries, param, barByTimeRef.current);
      if (!point) return;
      const activeTool = toolRef.current;

      if (activeTool === "pointer") {
        const hovered = param.hoveredInfo;
        const id =
          hovered && hovered.sourceKind === "series-primitive" && typeof hovered.objectId === "string"
            ? hovered.objectId
            : typeof param.hoveredObjectId === "string"
              ? param.hoveredObjectId
              : null;
        setSelectedId(id && primitivesRef.current.has(id) ? id : null);
        return;
      }

      const pendingDrawing = pendingRef.current;
      if (!pendingDrawing) {
        // Start every multi-click tool with a live preview. The preview receives
        // the current cursor point on crosshair moves, so channels and fib
        // extensions remain understandable before the final click.
        if (CLICKS_REQUIRED[activeTool] > 1) {
          const previewDrawing = createDrawing(activeTool, symbol, [point]);
          const preview = new DrawingPrimitive(previewDrawing, styleFor(previewDrawing, formatPriceRef.current));
          preview.setCursorStyle("crosshair");
          candlesSeries.attachPrimitive(preview);
          previewRef.current = preview;
          previewSeriesRef.current = candlesSeries;
          setPending({ tool: activeTool, points: [point] });
        } else {
          addDrawing(createDrawing(activeTool, symbol, [point]));
        }
        return;
      }

      const nextPoints = [...pendingDrawing.points, point];
      const required = CLICKS_REQUIRED[pendingDrawing.tool];
      const lastPoint = pendingDrawing.points[pendingDrawing.points.length - 1];
      const isDuplicate = point.time === lastPoint.time && point.price === lastPoint.price;
      if (isDuplicate) return;

      if (nextPoints.length >= required) {
        addDrawing(createDrawing(pendingDrawing.tool, symbol, nextPoints.slice(0, required)));
        detachPreview();
        setPending(null);
      } else {
        // Multi-stage tools (channel/fib extension) keep the first anchors and
        // wait for the next semantic click instead of finalising too early.
        previewRef.current?.setPoints(nextPoints);
        setPending({ tool: pendingDrawing.tool, points: nextPoints });
      }
    };
    chart.subscribeClick(onChartClick);

    return () => {
      chart.unsubscribeCrosshairMove(onCrosshair);
      chart.unsubscribeClick(onChartClick);
      priceLinesRef.current = [];
      // The primitives die with the disposed series; only the references are dropped.
      livePrimitives.clear();
      previewRef.current = null;
      previewSeriesRef.current = null;
      // The drag targets a primitive that dies with this series, so a rebuild
      // abandons it rather than committing points onto a fresh primitive.
      dragRef.current = null;
      overDrawingRef.current = false;
      candleSeriesRef.current = null;
      markersPluginRef.current = null;
      volumeSeriesRef.current = null;
      volumeSmaSeriesRef.current = null;
      ma7SeriesRef.current = null;
      ma25SeriesRef.current = null;
      ma99SeriesRef.current = null;
      ema12SeriesRef.current = null;
      ema26SeriesRef.current = null;
      bollUpperSeriesRef.current = null;
      bollMidSeriesRef.current = null;
      bollLowerSeriesRef.current = null;
      rsiSeriesRef.current = null;
      macdLineSeriesRef.current = null;
      macdSignalSeriesRef.current = null;
      macdHistSeriesRef.current = null;
      chartRef.current = null;
      chart.remove();
    };
  }, [symbol, interval, chartType, chartColor, upColor, downColor, volumeUpColor, volumeDownColor, areaTopColor, areaBottomColor, effectiveDecimals, effectiveMinMove, timezone, indicators.showRsi, indicators.showMacd, showOrdersOverlay, addDrawing, detachPreview, setPending, setSelectedId, syncPanMode, syncPrimitives, syncPriceLines]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const mode =
      priceScaleMode === "log"
        ? PriceScaleMode.Logarithmic
        : priceScaleMode === "percent"
        ? PriceScaleMode.Percentage
        : PriceScaleMode.Normal;
    chart.priceScale("right").applyOptions({ mode });
  }, [priceScaleMode]);

  useEffect(() => {
    if (!autoScaleRequestSeq) return;
    const chart = chartRef.current;
    if (!chart) return;
    chart.priceScale("right").applyOptions({ mode: PriceScaleMode.Normal, autoScale: true });
  }, [autoScaleRequestSeq]);

  useEffect(() => {
    if (!visibleRangeRequest || candles.length === 0) return;
    const chart = chartRef.current;
    if (!chart) return;
    const firstSec = Math.floor(candles[0].time / 1000);
    const lastSec = Math.floor(candles[candles.length - 1].time / 1000);
    const barSec = Math.max(1, Math.floor(intervalDurationMs(interval) / 1000));
    const toSec = lastSec + barSec * 2;
    const fromSec = Math.max(firstSec, lastSec - visibleRangeRequest.seconds);
    if (fromSec < toSec) {
      chart.timeScale().setVisibleRange({
        from: fromSec as UTCTimestamp,
        to: toSec as UTCTimestamp,
      });
    }
  }, [visibleRangeRequest, candles, interval]);

  useEffect(() => {
    if (ma7SeriesRef.current) ma7SeriesRef.current.applyOptions({ visible: indicators.showMa7 });
    if (ma25SeriesRef.current) ma25SeriesRef.current.applyOptions({ visible: indicators.showMa25 });
    if (ma99SeriesRef.current) ma99SeriesRef.current.applyOptions({ visible: indicators.showMa99 });
    if (ema12SeriesRef.current) ema12SeriesRef.current.applyOptions({ visible: indicators.showEma12 });
    if (ema26SeriesRef.current) ema26SeriesRef.current.applyOptions({ visible: indicators.showEma26 });
    if (bollUpperSeriesRef.current) bollUpperSeriesRef.current.applyOptions({ visible: indicators.showBoll });
    if (bollMidSeriesRef.current) bollMidSeriesRef.current.applyOptions({ visible: indicators.showBoll });
    if (bollLowerSeriesRef.current) bollLowerSeriesRef.current.applyOptions({ visible: indicators.showBoll });
    if (volumeSeriesRef.current) volumeSeriesRef.current.applyOptions({ visible: indicators.showVolume });
    if (volumeSmaSeriesRef.current) volumeSmaSeriesRef.current.applyOptions({ visible: indicators.showVolume && indicators.showVolumeSma });
  }, [indicators]);

  // Full loads/history changes replace the series; live updates touch only the
  // latest bar so the current candle can move without resetting the whole chart.
  useEffect(() => {
    const candlesSeries = candleSeriesRef.current;
    const chart = chartRef.current;
    if (!candlesSeries || !chart) return;
    
    const candleData = toCandleData(candles);
    const isLineOrArea = chartType === "line" || chartType === "area";
    const mainData = isLineOrArea ? toLineData(candles) : candleData;
    const key = `${symbol}|${interval}|${chartType}`;
    const latestIndex = candleData.length - 1;
    const lastCandle = candleData[latestIndex] ?? null;
    const previousLastCandle = lastCandleRef.current;
    const lastCandleTime = lastCandle ? chartTimeToSeconds(lastCandle.time) : null;
    const previousLastCandleTime = previousLastCandle
      ? chartTimeToSeconds(previousLastCandle.time)
      : null;
    const historyChanged = appliedHistoryRef.current !== historyCandles;
    const canUpdateLastCandle =
      !historyChanged &&
      candleDataSeriesRef.current === candlesSeries &&
      candleDataContextRef.current === key &&
      previousLastCandleTime !== null &&
      lastCandle !== null &&
      lastCandleTime !== null &&
      lastCandleTime >= previousLastCandleTime;

    if (canUpdateLastCandle) {
      if (isLineOrArea) {
        if (lastCandle) candlesSeries.update({ time: lastCandle.time, value: lastCandle.close });
      } else {
        if (lastCandle) candlesSeries.update(lastCandle);
      }

      const volumeSeries = volumeSeriesRef.current;
      if (volumeSeries && indicators.showVolume) {
        const lastVolCandle = candles[candles.length - 1];
        if (
          lastVolCandle &&
          Number.isFinite(lastVolCandle.time) &&
          lastVolCandle.time > 0 &&
          Number.isFinite(lastVolCandle.volume) &&
          [lastVolCandle.open, lastVolCandle.high, lastVolCandle.low, lastVolCandle.close].every((v) => Number.isFinite(v) && v > 0)
        ) {
          volumeSeries.update({
            time: Math.floor(lastVolCandle.time / 1000) as UTCTimestamp,
            value: lastVolCandle.volume,
            color: lastVolCandle.close >= lastVolCandle.open ? volumeUpColor : volumeDownColor,
          });
        }
      }

      const ma7Series = ma7SeriesRef.current;
      const ma25Series = ma25SeriesRef.current;
      const ma99Series = ma99SeriesRef.current;
      if (ma7Series && indicators.showMa7) {
        const pt = calculateSingleSMA(candleData, indicators.ma7Period);
        if (pt) ma7Series.update(pt);
      }
      if (ma25Series && indicators.showMa25) {
        const pt = calculateSingleSMA(candleData, indicators.ma25Period);
        if (pt) ma25Series.update(pt);
      }
      if (ma99Series && indicators.showMa99) {
        const pt = calculateSingleSMA(candleData, indicators.ma99Period);
        if (pt) ma99Series.update(pt);
      }
      const volumeSmaSeries = volumeSmaSeriesRef.current;
      if (volumeSmaSeries && indicators.showVolume && indicators.showVolumeSma) {
        const volSmaPt = toSingleVolumeSmaPoint(candles);
        if (volSmaPt) volumeSmaSeries.update(volSmaPt);
      }
      if (ema12SeriesRef.current && indicators.showEma12) {
        const pts = calculateEMA(candleData, indicators.ema12Period);
        if (pts.length) ema12SeriesRef.current.update(pts[pts.length - 1]);
      }
      if (ema26SeriesRef.current && indicators.showEma26) {
        const pts = calculateEMA(candleData, indicators.ema26Period);
        if (pts.length) ema26SeriesRef.current.update(pts[pts.length - 1]);
      }
      if (indicators.showBoll && bollUpperSeriesRef.current && bollMidSeriesRef.current && bollLowerSeriesRef.current) {
        const bb = calculateBollingerBands(candleData, indicators.bollPeriod, indicators.bollStdDev);
        if (bb.upper.length) {
          bollUpperSeriesRef.current.update(bb.upper[bb.upper.length - 1]);
          bollMidSeriesRef.current.update(bb.middle[bb.middle.length - 1]);
          bollLowerSeriesRef.current.update(bb.lower[bb.lower.length - 1]);
        }
      }
      if (rsiSeriesRef.current && indicators.showRsi) {
        const pts = calculateRSI(candleData, indicators.rsiPeriod);
        if (pts.length) rsiSeriesRef.current.update(pts[pts.length - 1]);
      }
      if (indicators.showMacd && macdLineSeriesRef.current && macdSignalSeriesRef.current && macdHistSeriesRef.current) {
        const m = calculateMACD(candleData);
        if (m.macd.length) macdLineSeriesRef.current.update(m.macd[m.macd.length - 1]);
        if (m.signal.length) macdSignalSeriesRef.current.update(m.signal[m.signal.length - 1]);
        if (m.histogram.length) macdHistSeriesRef.current.update(m.histogram[m.histogram.length - 1]);
      }
    } else {
      const prevTotal = prevBarCountRef.current;
      candlesSeries.setData(mainData);
      const volumeSeries = volumeSeriesRef.current;
      const volData = indicators.showVolume ? toVolumeData(candles, volumeUpColor, volumeDownColor) : [];
      if (volumeSeries) {
        volumeSeries.setData(volData);
      }
      if (volumeSmaSeriesRef.current) {
        volumeSmaSeriesRef.current.setData(
          indicators.showVolume && indicators.showVolumeSma ? toVolumeSmaData(volData) : []
        );
      }

      const ma7Series = ma7SeriesRef.current;
      const ma25Series = ma25SeriesRef.current;
      const ma99Series = ma99SeriesRef.current;
      if (ma7Series) {
        ma7Series.setData(indicators.showMa7 ? calculateSMA(candleData, indicators.ma7Period) : []);
      }
      if (ma25Series) {
        ma25Series.setData(indicators.showMa25 ? calculateSMA(candleData, indicators.ma25Period) : []);
      }
      if (ma99Series) {
        ma99Series.setData(indicators.showMa99 ? calculateSMA(candleData, indicators.ma99Period) : []);
      }
      if (ema12SeriesRef.current) {
        ema12SeriesRef.current.setData(indicators.showEma12 ? calculateEMA(candleData, indicators.ema12Period) : []);
      }
      if (ema26SeriesRef.current) {
        ema26SeriesRef.current.setData(indicators.showEma26 ? calculateEMA(candleData, indicators.ema26Period) : []);
      }
      if (bollUpperSeriesRef.current && bollMidSeriesRef.current && bollLowerSeriesRef.current) {
        if (indicators.showBoll) {
          const bb = calculateBollingerBands(candleData, indicators.bollPeriod, indicators.bollStdDev);
          bollUpperSeriesRef.current.setData(bb.upper);
          bollMidSeriesRef.current.setData(bb.middle);
          bollLowerSeriesRef.current.setData(bb.lower);
        } else {
          bollUpperSeriesRef.current.setData([]);
          bollMidSeriesRef.current.setData([]);
          bollLowerSeriesRef.current.setData([]);
        }
      }
      if (rsiSeriesRef.current) {
        rsiSeriesRef.current.setData(indicators.showRsi ? calculateRSI(candleData, indicators.rsiPeriod) : []);
      }
      if (macdLineSeriesRef.current && macdSignalSeriesRef.current && macdHistSeriesRef.current) {
        if (indicators.showMacd) {
          const m = calculateMACD(candleData);
          macdLineSeriesRef.current.setData(m.macd);
          macdSignalSeriesRef.current.setData(m.signal);
          macdHistSeriesRef.current.setData(m.histogram);
        } else {
          macdLineSeriesRef.current.setData([]);
          macdSignalSeriesRef.current.setData([]);
          macdHistSeriesRef.current.setData([]);
        }
      }

      // If older bars were prepended, shift the visible logical range so the chart view stays pinned
      if (prevTotal > 0 && candleData.length > prevTotal && fittedRef.current === key) {
        const addedBars = candleData.length - prevTotal;
        const currentRange = chart.timeScale().getVisibleLogicalRange();
        if (currentRange && currentRange.from < 50) {
          chart.timeScale().setVisibleLogicalRange({
            from: currentRange.from + addedBars,
            to: currentRange.to + addedBars,
          });
        }
      }
    }
    lastCandleRef.current = lastCandle;
    candleDataContextRef.current = key;
    candleDataSeriesRef.current = candlesSeries;
    appliedHistoryRef.current = historyCandles;
    // Only reset the viewport when the pair/interval changes. Doing this on
    // every tick would yank the view back on each WS message and make panning
    // and pinch-zoom impossible; the library already keeps the right edge
    // pinned when the user is already at it.
    if (fittedRef.current !== key) {
      fittedRef.current = key;
      const total = candleData.length;
      const initialVisibleBars = window.matchMedia("(max-width: 640px)").matches ? 150 : 130;
      chart.timeScale().setVisibleLogicalRange({
        from: Math.max(0, total - initialVisibleBars),
        to: total + 4,
      });
    }
    prevBarCountRef.current = candleData.length;
  }, [candles, historyCandles, symbol, interval, chartType, indicators, chartColor, volumeUpColor, volumeDownColor]);

  // Keep the latest levels in a ref so an interval/pair chart rebuild can
  // replay them immediately, then update the current series without rebuilding
  // the chart when an order or TP/SL changes.
  useEffect(() => {
    orderLevelsRef.current = orderLevels;
    const series = candleSeriesRef.current;
    if (!series) return;
    syncPriceLines(series, showOrdersOverlay ? orderLevels : []);
  }, [orderLevels, showOrdersOverlay, syncPriceLines]);

  useEffect(() => {
    const plugin = markersPluginRef.current;
    if (!plugin) return;
    if (!showMarkersOverlay || !executionMarkers || executionMarkers.length === 0 || candles.length === 0) {
      plugin.setMarkers([]);
      return;
    }
    const barIntervalSec = Math.max(1, Math.floor(intervalDurationMs(interval) / 1000));
    const formatted: SeriesMarker<Time>[] = executionMarkers
      .map((m) => {
        const rawSec = m.time < 1e12 ? m.time : Math.floor(m.time / 1000);
        const bucketSec = (Math.floor(rawSec / barIntervalSec) * barIntervalSec) as UTCTimestamp;
        const isBuy = m.side === "buy";
        return {
          time: bucketSec,
          position: (isBuy ? "belowBar" : "aboveBar") as "belowBar" | "aboveBar",
          color: isBuy ? upColor : downColor,
          shape: (isBuy ? "arrowUp" : "arrowDown") as "arrowUp" | "arrowDown",
          text: m.label ?? (isBuy ? "B" : "S"),
        };
      })
      .sort((a, b) => Number(a.time) - Number(b.time));
    plugin.setMarkers(formatted);
  }, [executionMarkers, showMarkersOverlay, candles.length, interval, upColor, downColor]);

  // Drawings for the active symbol. This is the second of the two attach points:
  // the chart-build effect handles the teardown/rebuild, this one handles the
  // list changing while the chart is already up. syncPrimitives is idempotent,
  // so running it from both is free.
  useEffect(() => {
    const node = labelRef.current;
    if (!node) return;
    // Measured here rather than inside positionLabel: reading offsetWidth on every
    // crosshair move would force a layout on every frame.
    const observer = new ResizeObserver(() => {
      labelSizeRef.current = { width: node.offsetWidth, height: node.offsetHeight };
      positionLabel();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [positionLabel]);

  const selectedDrawing = selectedId ? drawings.find((d) => d.id === selectedId) ?? null : null;

  // The label's content comes from state, but its position is imperative, so
  // repaint it whenever the selection, the drawing, or the viewport changes.
  useEffect(() => {
    positionLabel();
  }, [positionLabel, selectedDrawing, selectedId]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    positionLabel();
  }, [candles, positionLabel]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    // Everything that can move a drawing without changing state has to be
    // listened to, because the label's position is imperative:
    //  - window mousemove covers panning, dragging a drawing, and dragging the
    //    price scale, which has no change subscription of its own;
    //  - the visible logical range covers wheel and pinch zoom;
    //  - the container observer covers a resize (IChartApi has no size
    //    subscription, and timeScale().subscribeSizeChange misses height only).
    const onRangeChange = (newRange?: LogicalRange | null) => {
      positionLabel();
      if (!newRange || !hasMoreHistoryRef.current || loadingMoreRef.current) return;
      if (typeof newRange.from === "number" && newRange.from < 25) {
        const fetchMore = loadMoreHistoryRef.current;
        if (!fetchMore) return;
        loadingMoreRef.current = true;
        fetchMore()
          .catch(() => {})
          .finally(() => {
            loadingMoreRef.current = false;
          });
      }
    };
    const onResizeOrMove = () => positionLabel();
    const observer = new ResizeObserver(onResizeOrMove);
    observer.observe(container);
    const timeScale = chartRef.current?.timeScale();
    timeScale?.subscribeVisibleLogicalRangeChange(onRangeChange);
    window.addEventListener("mousemove", onResizeOrMove);
    return () => {
      observer.disconnect();
      timeScale?.unsubscribeVisibleLogicalRangeChange(onRangeChange);
      window.removeEventListener("mousemove", onResizeOrMove);
    };
  }, [interval, positionLabel, symbol]);

  useEffect(() => {
    const series = candleSeriesRef.current;
    if (!series) return;
    syncPrimitives(series, drawings);
    // An undo can restore a snapshot that no longer holds the selected drawing,
    // which would leave the trash button live on a selection that is not there.
    if (selectedIdRef.current && !drawings.some((d) => d.id === selectedIdRef.current)) setSelectedId(null);
    positionLabel();
  }, [drawings, symbol, setSelectedId, syncPrimitives, positionLabel]);

  /**
   * Claims the press before it becomes a pan.
   *
   * Done by flipping the library's own press-to-pan option while the pointer is
   * over a drawing, rather than by swallowing mousedown in the capture phase:
   * where the library binds its pan handler is an internal detail, and
   * applyOptions is the supported way to say "this press is not a pan". Only
   * edges crossing a drawing boundary reapply the options, so ordinary panning
   * and zooming are untouched.
   */
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const setOverDrawing = (next: boolean) => {
      if (overDrawingRef.current === next) return;
      overDrawingRef.current = next;
      syncPanMode();
    };

    const onHover = (event: MouseEvent) => {
      // A drag owns the press, and the claim it was granted still holds, so the
      // hover must not hand panning back mid-gesture.
      if (dragRef.current) return;
      if (toolRef.current !== "pointer") {
        setOverDrawing(false);
        return;
      }
      const rect = container.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      let hit = false;
      for (const primitive of primitivesRef.current.values()) {
        if (primitive.pickAt(x, y)) {
          hit = true;
          break;
        }
      }
      setOverDrawing(hit);
    };

    const onLeave = () => setOverDrawing(false);
    container.addEventListener("mousemove", onHover);
    container.addEventListener("mouseleave", onLeave);
    return () => {
      container.removeEventListener("mousemove", onHover);
      container.removeEventListener("mouseleave", onLeave);
      setOverDrawing(false);
    };
  }, [syncPanMode]);

  /**
   * Move and resize by dragging a drawing, with the pointer tool active. The
   * press is already claimed by the hover effect above, so this only has to
   * decide what is being grabbed and then track the pointer on the window, which
   * keeps a drag alive when the pointer leaves the pane.
   */
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const endDrag = () => {
      const drag = dragRef.current;
      if (!drag) return;
      dragRef.current = null;
      window.removeEventListener("mousemove", onDragMove);
      window.removeEventListener("mouseup", endDrag);
      window.removeEventListener("mouseleave", endDrag);
      // The primitive holds the live drag result, so that is what gets recorded.
      // A press that never moved the pointer is just a selection, and committing
      // it would cost a pointless undo step for the most common interaction.
      const primitive = primitivesRef.current.get(drag.id);
      if (!primitive) return;
      const points = primitive.points;
      const moved =
        points.length !== drag.origin.length ||
        points.some((p, i) => p.time !== drag.origin[i].time || p.price !== drag.origin[i].price);
      if (moved) replacePoints(drag.id, points);
    };

    const onDragMove = (event: MouseEvent) => {
      const drag = dragRef.current;
      const chart = chartRef.current;
      const series = candleSeriesRef.current;
      if (!drag || !chart || !series) return;
      const primitive = primitivesRef.current.get(drag.id);
      if (!primitive) return;
      const rect = container.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      if (drag.part === "anchor" && drag.anchorIndex >= 0) {
        const time = chart.timeScale().coordinateToTime(x);
        const price = series.coordinateToPrice(y);
        // coordinateToTime is typed as Time, which can be a BusinessDay; an
        // anchor has to be a real bar stamp, so anything else is off the grid.
        if (typeof time !== "number" || price === null) return;
        const next = drag.origin.slice();
        next[drag.anchorIndex] = { time, price: snapToOhlc(barByTimeRef.current.get(time), series, price) };
        primitive.setPoints(next);
        return;
      }

      // Body drag: the pointer delta is added in pixels, not as a price offset,
      // because equal price offsets are unequal pixel offsets on a non-linear
      // price scale and a sloped line would visibly change shape.
      const next: DrawingPoint[] = [];
      for (let i = 0; i < drag.originPixels.length; i += 1) {
        const targetX = drag.originPixels[i].x + (x - drag.startX);
        const targetY = drag.originPixels[i].y + (y - drag.startY);
        const time = chart.timeScale().coordinateToTime(targetX);
        const price = series.coordinateToPrice(targetY);
        if (typeof time !== "number" || price === null) return;
        // hray is horizontal by definition, so it tracks the dragged price and
        // keeps its bar rather than sliding sideways to one that means nothing.
        next.push(drag.origin.length === 1 ? { time: drag.origin[0].time, price } : { time, price });
      }
      primitive.setPoints(next);
    };

    const onMouseDown = (event: MouseEvent) => {
      if (event.button !== 0 || toolRef.current !== "pointer") return;
      const rect = container.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;

      // Iterating to the end without breaking, so the last primitive to report a
      // hit wins: that is the one the user sees on top, and therefore the one
      // they think they grabbed.
      let hit: { id: string; pick: NonNullable<DrawingPick> } | null = null;
      for (const [id, primitive] of primitivesRef.current) {
        const pick = primitive.pickAt(x, y);
        if (pick) hit = { id, pick };
      }
      if (!hit) return;
      const primitive = primitivesRef.current.get(hit.id);
      const originPixels = primitive?.anchorPixels();
      if (!primitive || !originPixels) return;

      // Stops the browser starting a text selection for the length of the drag.
      event.preventDefault();
      setSelectedId(hit.id);
      dragRef.current = {
        id: hit.id,
        part: hit.pick.kind,
        anchorIndex: hit.pick.kind === "anchor" ? hit.pick.index : -1,
        startX: x,
        startY: y,
        origin: primitive.points,
        originPixels,
      };
      window.addEventListener("mousemove", onDragMove);
      window.addEventListener("mouseup", endDrag);
      window.addEventListener("mouseleave", endDrag);
    };

    container.addEventListener("mousedown", onMouseDown);
    return () => {
      container.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onDragMove);
      window.removeEventListener("mouseup", endDrag);
      window.removeEventListener("mouseleave", endDrag);
    };
  }, [replacePoints, setSelectedId]);

  useEffect(() => {
    for (const [id, primitive] of primitivesRef.current) primitive.setSelected(id === selectedId);
  }, [selectedId]);

  useEffect(() => {
    syncPanMode();
    // The library writes the hovered drawing's cursor as an inline style, so a
    // primitive hit has to report crosshair while a tool owns the pointer. With
    // the pointer tool it reports "move", which is honest: a hit is draggable.
    const cursor = tool === "pointer" ? "move" : "crosshair";
    for (const primitive of primitivesRef.current.values()) primitive.setCursorStyle(cursor);
  }, [syncPanMode, tool]);

  // A tool choice or a selection belongs to the pair it was made on.
  useEffect(() => {
    setTool("pointer");
    setSelectedId(null);
    cancelPending();
  }, [symbol, interval, cancelPending, setSelectedId, setTool]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.key === "Escape") {
        if (pendingRef.current) cancelPending();
        else if (selectedIdRef.current) setSelectedId(null);
        return;
      }
      // Undo/redo before the Delete check, and only with a modifier, so plain z
      // and y stay available as type-ahead characters.
      if (event.ctrlKey || event.metaKey) {
        const key = event.key.toLowerCase();
        if (key === "z") {
          event.preventDefault();
          if (event.shiftKey) redo();
          else undo();
          return;
        }
        if (key === "y") {
          event.preventDefault();
          redo();
          return;
        }
      }
      if ((event.key === "Delete" || event.key === "Backspace") && selectedIdRef.current) {
        event.preventDefault();
        removeDrawing(selectedIdRef.current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cancelPending, redo, removeDrawing, setSelectedId, undo]);

  const last = candles[candles.length - 1];
  const lastVolumeSma = useMemo(() => {
    const pt = toSingleVolumeSmaPoint(candles);
    return pt ? pt.value : undefined;
  }, [candles]);
  const barCountdown = last ? formatBarCountdown(last.time, interval, countdownNow) : null;

  // Bybit-style legend: shows the hovered bar, or the latest bar when idle.
  const lastBar =
    last && [last.open, last.high, last.low, last.close].every((v) => Number.isFinite(v))
      ? { o: last.open, h: last.high, l: last.low, c: last.close, v: Number.isFinite(last.volume) ? last.volume : undefined }
      : null;
  const shown = legend ?? lastBar;
  const isLineChart = chartType === "line" || chartType === "area";
  const shownVolumeSma = legend ? legend.vsma : lastVolumeSma;
  const barChange = shown ? shown.c - shown.o : 0;
  const barChangePct = shown && shown.o ? (barChange / shown.o) * 100 : 0;
  const barTone =
    barChange >= 0
      ? chartColor
        ? "text-[#25AB42]"
        : "text-[#F6465D]"
      : chartColor
        ? "text-[#F6465D]"
        : "text-[#25AB42]";
  const barSign = barChange >= 0 ? "+" : "";
  const marketName = market === "futures" ? "Futures" : market === "margin" ? "Margin" : "Spot";
  const legendTitle = `${symbol.replace(/[/\-_\s]/g, "")} ${marketName} · ${INTERVAL_LABELS[interval] ?? interval} · Limiance`;

  const waitingForInitialData = !historyFetched && wsPending;
  const showSpinner = !hasChartData && (isLoading || waitingForInitialData);
  const showLoadError = isError && !hasChartData && !isLoading;
  const showEmptyState =
    !hasChartData &&
    !isLoading &&
    !isError &&
    (historyFetched || !wsPending);
  const drawing = tool !== "pointer";

  return (
    <div className="relative w-full h-full select-none min-[1150px]:flex">
      {/* Desktop: the toolbar is a docked flex column on the left; below 1150px it
          stays an absolute overlay (see drawing-toolbar.tsx). */}
      <DrawingToolbar
        tool={tool}
        onSelectTool={selectTool}
        canDelete={selectedId !== null}
        onDelete={() => selectedIdRef.current && removeDrawing(selectedIdRef.current)}
        pending={pending !== null}
        pendingHint={pending ? "Click anchor " + (pending.points.length + 1) + " of " + CLICKS_REQUIRED[pending.tool] : undefined}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={undo}
        onRedo={redo}
      />

      {/* Canvas area: every overlay below positions itself against this box. */}
      <div className="relative w-full h-full min-[1150px]:min-w-0 min-[1150px]:flex-1">
      {/* The library removes its inline cursor when nothing is hovered, so this
          covers the crosshair feedback for the empty parts of the pane. */}
      <div ref={containerRef} className={`absolute inset-0 ${drawing ? "cursor-crosshair" : ""}`} />

      {shown && (
        <div className="pointer-events-none absolute top-1 left-2 z-10 flex flex-wrap items-center gap-x-2 text-2xs font-mono">
          <span className="font-bold text-white/90">{legendTitle}</span>
          {barCountdown && (
            <span className="rounded bg-white/[0.06] px-1 py-0.5 text-[10px] text-primary">
              {barCountdown}
            </span>
          )}
          <span className="flex flex-wrap gap-x-2 text-white/50">
            {isLineChart ? (
              <span>C <span className={barTone}>{formatPrice(shown.c)}</span></span>
            ) : (
              <>
                <span>O <span className={barTone}>{formatPrice(shown.o)}</span></span>
                <span>H <span className={barTone}>{formatPrice(shown.h)}</span></span>
                <span>L <span className={barTone}>{formatPrice(shown.l)}</span></span>
                <span>C <span className={barTone}>{formatPrice(shown.c)}</span></span>
              </>
            )}
            <span className={barTone}>
              {barSign}{formatPrice(barChange)} ({barSign}{barChangePct.toFixed(2)}%)
            </span>
            {indicators.showMa7 && legend?.ma7 !== undefined && <span style={{ color: "#F0B90B" }}>MA({indicators.ma7Period}) <span className="text-white/80">{formatPrice(legend.ma7)}</span></span>}
            {indicators.showMa25 && legend?.ma25 !== undefined && <span style={{ color: "#E040FB" }}>MA({indicators.ma25Period}) <span className="text-white/80">{formatPrice(legend.ma25)}</span></span>}
            {indicators.showMa99 && legend?.ma99 !== undefined && <span style={{ color: "#00BCD4" }}>MA({indicators.ma99Period}) <span className="text-white/80">{formatPrice(legend.ma99)}</span></span>}
            {indicators.showEma12 && legend?.ema12 !== undefined && <span style={{ color: "#FB923C" }}>EMA({indicators.ema12Period}) <span className="text-white/80">{formatPrice(legend.ema12)}</span></span>}
            {indicators.showEma26 && legend?.ema26 !== undefined && <span style={{ color: "#38BDF8" }}>EMA({indicators.ema26Period}) <span className="text-white/80">{formatPrice(legend.ema26)}</span></span>}
            {indicators.showRsi && legend?.rsi !== undefined && <span style={{ color: "#A855F7" }}>RSI({indicators.rsiPeriod}) <span className="text-white/80">{legend.rsi.toFixed(2)}</span></span>}
            {indicators.showMacd && legend?.macd !== undefined && <span style={{ color: "#3B82F6" }}>MACD <span className="text-white/80">{formatPrice(legend.macd)}</span></span>}
          </span>
        </div>
      )}

      {/* Volume band label. The band is the bottom 20% of the plot area (above the
          ~26px time axis), so the label sits at 80% of that height. */}
      {indicators.showVolume && shown && (
        <div
          className="pointer-events-none absolute left-2 z-10 flex items-center gap-2 text-2xs font-mono text-white/50"
          style={{ top: "calc((100% - 26px) * 0.8 + 2px)" }}
        >
          <span>Volume {indicators.showVolumeSma ? `SMA ${VOLUME_SMA_PERIOD}` : ""}</span>
          {shown.v !== undefined && <span className={barTone}>{formatVolume(shown.v)}</span>}
          {indicators.showVolumeSma && shownVolumeSma !== undefined && <span style={{ color: VOLUME_SMA_COLOR }}>{formatVolume(shownVolumeSma)}</span>}
        </div>
      )}

      {showSpinner && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
          <div className="w-5 h-5 border-2 border-white/20 border-t-primary rounded-full animate-spin" />
          <span className="text-xs text-white/40">
            {waitingForInitialData ? "Connecting to live chart..." : "Loading chart data..."}
          </span>
        </div>
      )}

      {(showEmptyState || showLoadError) && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-4">
          <div className="flex max-w-xs flex-col items-center gap-2 text-center">
            <FiBarChart2 size={24} className="text-white/25" />
            <span className="text-sm font-semibold text-white/60">
              {showLoadError ? "Unable to load chart data" : "No chart data available"}
            </span>
            <span className="text-xs leading-relaxed text-white/35">
              {showLoadError
                ? "Please try again later."
                : `There is no candle data for ${symbol} at this interval. Try another interval.`}
            </span>
          </div>
        </div>
      )}

      {n > 0 && !isLoading && (
        <div className="absolute bottom-2 right-2 z-10 flex flex-col rounded-md overflow-hidden border border-white/10 bg-black/50">
          <button
            aria-label={t("showMostRecentCandles")}
            onClick={() => chartRef.current?.timeScale().scrollToRealTime()}
            className="flex items-center justify-center w-7 h-7 text-white/60 hover:text-white hover:bg-white/10 transition-colors"
          >
            <FiChevronsRight size={13} />
          </button>
        </div>
      )}

      {selectedDrawing && (
        <>
          {/* Data label. The wrapper ignores pointer events so a press over the
              label never reaches the chart, while the close button opts back in
              so it can actually be clicked. Position is a transform written by
              positionLabel; opacity 0 until the first successful placement. */}
          <div
            ref={labelRef}
            style={{ opacity: 0 }}
            className="pointer-events-none absolute top-0 left-0 z-20 flex items-stretch rounded border border-white/15 bg-[#181a20]/95 shadow-lg shadow-black/40"
          >
            <div className="flex min-w-0 flex-col justify-center px-1.5 py-0.5">
              <span className="text-2xs leading-tight text-white/45">{t(DRAWING_LABEL_KEYS[selectedDrawing.tool])}</span>
              <span className="whitespace-nowrap font-mono text-2xs leading-tight text-white/90">
                {selectedDrawing.points.map((p) => formatPrice(p.price)).join(" → ")}
              </span>
            </div>
            <button
              type="button"
              onClick={() => removeDrawing(selectedDrawing.id)}
              aria-label={t("deleteSelectedDrawing")}
              title={t("deleteThisDrawing")}
              className="pointer-events-auto flex w-5 items-center justify-center border-l border-white/10 text-white/40 transition-colors hover:bg-white/10 hover:text-white"
            >
              <FaXmark size={10} />
            </button>
          </div>

          {/* Style bar, bottom-left so it does not lengthen the already tall
              vertical tool column. Swatches and widths write straight to the
              drawing record, so a restyle is one undo step. */}
          <div className="absolute bottom-2 left-2 z-20 flex items-center gap-1 rounded-md border border-white/10 bg-[#181a20]/95 px-1.5 py-1">
            {DRAWING_SWATCHES.map((swatch) => {
              const active = (selectedDrawing.color ?? TOOL_COLORS[selectedDrawing.tool]) === swatch.value;
              return (
                <button
                  key={swatch.value}
                  type="button"
                  onClick={() => updateDrawing(selectedDrawing.id, { color: swatch.value })}
                  aria-label={swatch.label}
                  aria-pressed={active}
                  title={swatch.label}
                  className={`h-4 w-4 rounded-full transition-transform ${
                    active ? "scale-110 ring-1 ring-white/70" : "ring-1 ring-white/20 hover:ring-white/50"
                  }`}
                  style={{ backgroundColor: swatch.value }}
                />
              );
            })}
            <div className="mx-0.5 h-4 w-px bg-white/10" />
            {DRAWING_WIDTHS.map((width) => {
              const active = (selectedDrawing.lineWidth ?? 1) === width;
              return (
                <button
                  key={width}
                  type="button"
                  onClick={() => updateDrawing(selectedDrawing.id, { lineWidth: width })}
                  aria-label={`${width}px line`}
                  aria-pressed={active}
                  title={`${width}px`}
                  className={`flex h-4 w-4 items-center justify-center rounded transition-colors ${
                    active ? "bg-white/15 text-white" : "text-white/45 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span className="block w-3.5 rounded-full bg-current" style={{ height: width }} />
                </button>
              );
            })}
          </div>
        </>
      )}

      </div>
    </div>
  );
}