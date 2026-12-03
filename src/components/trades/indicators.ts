import type { CandlestickData, HistogramData, LineData, UTCTimestamp } from "lightweight-charts";

export function calculateSMA(data: CandlestickData[], period: number): LineData[] {
  const result: LineData[] = [];
  if (period <= 0 || data.length < period) return result;

  let sum = 0;
  for (let i = 0; i < period; i++) {
    sum += data[i].close;
  }

  result.push({
    time: data[period - 1].time,
    value: sum / period,
  });

  for (let i = period; i < data.length; i++) {
    sum = sum - data[i - period].close + data[i].close;
    result.push({
      time: data[i].time,
      value: sum / period,
    });
  }

  return result;
}

export function calculateSingleSMA(
  data: CandlestickData[],
  period: number,
  index: number = data.length - 1
): LineData | null {
  if (period <= 0 || index < period - 1 || index >= data.length) return null;
  let sum = 0;
  for (let i = index - period + 1; i <= index; i++) {
    sum += data[i].close;
  }
  return {
    time: data[index].time,
    value: sum / period,
  };
}

export function calculateEMA(data: CandlestickData[], period: number): LineData[] {
  const result: LineData[] = [];
  if (period <= 0 || data.length < period) return result;

  let sum = 0;
  for (let i = 0; i < period; i++) {
    sum += data[i].close;
  }
  let ema = sum / period;
  const k = 2 / (period + 1);

  result.push({ time: data[period - 1].time, value: ema });
  for (let i = period; i < data.length; i++) {
    ema = data[i].close * k + ema * (1 - k);
    result.push({ time: data[i].time, value: ema });
  }
  return result;
}

export function calculateBollingerBands(
  data: CandlestickData[],
  period = 20,
  mult = 2
): { upper: LineData[]; middle: LineData[]; lower: LineData[] } {
  const upper: LineData[] = [];
  const middle: LineData[] = [];
  const lower: LineData[] = [];
  if (period <= 1 || data.length < period) return { upper, middle, lower };

  let sum = 0;
  let sumSq = 0;
  for (let i = 0; i < period; i++) {
    const v = data[i].close;
    sum += v;
    sumSq += v * v;
  }

  const pushBand = (idx: number) => {
    const mean = sum / period;
    const variance = Math.max(0, sumSq / period - mean * mean);
    const std = Math.sqrt(variance);
    const time = data[idx].time;
    middle.push({ time, value: mean });
    upper.push({ time, value: mean + mult * std });
    lower.push({ time, value: mean - mult * std });
  };

  pushBand(period - 1);
  for (let i = period; i < data.length; i++) {
    const prev = data[i - period].close;
    const curr = data[i].close;
    sum = sum - prev + curr;
    sumSq = sumSq - prev * prev + curr * curr;
    pushBand(i);
  }

  return { upper, middle, lower };
}

export function calculateRSI(data: CandlestickData[], period = 14): LineData[] {
  const result: LineData[] = [];
  if (period <= 0 || data.length <= period) return result;

  let gainSum = 0;
  let lossSum = 0;
  for (let i = 1; i <= period; i++) {
    const change = data[i].close - data[i - 1].close;
    if (change >= 0) gainSum += change;
    else lossSum += Math.abs(change);
  }

  let avgGain = gainSum / period;
  let avgLoss = lossSum / period;

  const toRsi = (g: number, l: number) => (l === 0 ? 100 : g === 0 ? 0 : 100 - 100 / (1 + g / l));

  result.push({ time: data[period].time, value: toRsi(avgGain, avgLoss) });

  for (let i = period + 1; i < data.length; i++) {
    const change = data[i].close - data[i - 1].close;
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? -change : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    result.push({ time: data[i].time, value: toRsi(avgGain, avgLoss) });
  }

  return result;
}

export function calculateMACD(
  data: CandlestickData[],
  fastPeriod = 12,
  slowPeriod = 26,
  signalPeriod = 9
): { macd: LineData[]; signal: LineData[]; histogram: HistogramData[] } {
  const macd: LineData[] = [];
  const signal: LineData[] = [];
  const histogram: HistogramData[] = [];
  if (data.length < slowPeriod) return { macd, signal, histogram };

  const fastEma = calculateEMA(data, fastPeriod);
  const slowEma = calculateEMA(data, slowPeriod);
  const fastByTime = new Map<number, number>(fastEma.map((p) => [Number(p.time), p.value]));

  for (const sPt of slowEma) {
    const fVal = fastByTime.get(Number(sPt.time));
    if (fVal !== undefined) {
      macd.push({ time: sPt.time, value: fVal - sPt.value });
    }
  }

  if (macd.length < signalPeriod) return { macd, signal, histogram };

  let sum = 0;
  for (let i = 0; i < signalPeriod; i++) sum += macd[i].value;
  let sig = sum / signalPeriod;
  const k = 2 / (signalPeriod + 1);

  const pushSig = (pt: LineData, sigVal: number) => {
    const diff = pt.value - sigVal;
    signal.push({ time: pt.time, value: sigVal });
    histogram.push({
      time: pt.time as UTCTimestamp,
      value: diff,
      color: diff >= 0 ? "rgba(22,199,132,0.55)" : "rgba(234,57,67,0.55)",
    });
  };

  pushSig(macd[signalPeriod - 1], sig);
  for (let i = signalPeriod; i < macd.length; i++) {
    sig = macd[i].value * k + sig * (1 - k);
    pushSig(macd[i], sig);
  }

  return { macd, signal, histogram };
}
