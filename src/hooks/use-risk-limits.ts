"use client";

import { useEffect, useState } from "react";
import { wsClient } from "@/src/lib/websocket-client";

export interface SpotRiskLimits {
  max_notional: string;
  fat_finger_pct: string;
}

export interface MarginRiskLimits {
  default_cross_leverage: string;
  warning_threshold: string;
  call_threshold: string;
  liquidation_threshold: string;
}

export interface ExposureLimits {
  max_total_exposure_usd: string;
  max_positions: number;
  max_leverage: string;
}

export interface VelocityLimits {
  max_withdrawal_usd_per_hour: string;
  max_withdrawal_txns_per_hour: number;
  max_withdrawal_usd_per_day: string;
  max_withdrawal_txns_per_day: number;
  max_orders_per_second: number;
  max_orders_per_minute: number;
  max_order_notional_per_second: string;
}

export interface RiskLimitsSnapshot {
  spot: SpotRiskLimits | null;
  margin: MarginRiskLimits | null;
  exposure: ExposureLimits | null;
  velocity: VelocityLimits | null;
}

const DEFAULT_SNAPSHOT: RiskLimitsSnapshot = {
  spot: null,
  margin: null,
  exposure: null,
  velocity: null,
};

/**
 * Subscribes to live gateway risk, exposure, and velocity limit telemetry
 * (`subscribe_risk_limits`, `get_risk_limits`, `get_exposure_limits`,
 * `get_velocity_limits` from ws_handlers/risk_limits.go).
 */
export function useRiskLimits(enabled = true) {
  const [limits, setLimits] = useState<RiskLimitsSnapshot>(DEFAULT_SNAPSHOT);

  useEffect(() => {
    if (!enabled) return;

    const applyRisk = (raw: any) => {
      const data = raw?.risk_limits ?? raw?.data ?? raw;
      if (!data) return;
      setLimits((prev) => ({
        ...prev,
        spot: data.spot ?? prev.spot,
        margin: data.margin ?? prev.margin,
        exposure: raw?.exposure_limits ?? prev.exposure,
      }));
    };

    const applyExposure = (raw: any) => {
      const data = raw?.data ?? raw;
      if (!data || data.max_total_exposure_usd === undefined) return;
      setLimits((prev) => ({
        ...prev,
        exposure: {
          max_total_exposure_usd: String(data.max_total_exposure_usd),
          max_positions: Number(data.max_positions ?? 0),
          max_leverage: String(data.max_leverage ?? "0"),
        },
      }));
    };

    const applyVelocity = (raw: any) => {
      const data = raw?.data ?? raw;
      if (!data || data.max_orders_per_second === undefined) return;
      setLimits((prev) => ({
        ...prev,
        velocity: {
          max_withdrawal_usd_per_hour: String(data.max_withdrawal_usd_per_hour ?? "0"),
          max_withdrawal_txns_per_hour: Number(data.max_withdrawal_txns_per_hour ?? 0),
          max_withdrawal_usd_per_day: String(data.max_withdrawal_usd_per_day ?? "0"),
          max_withdrawal_txns_per_day: Number(data.max_withdrawal_txns_per_day ?? 0),
          max_orders_per_second: Number(data.max_orders_per_second ?? 0),
          max_orders_per_minute: Number(data.max_orders_per_minute ?? 0),
          max_order_notional_per_second: String(data.max_order_notional_per_second ?? "0"),
        },
      }));
    };

    const unsubs = [
      wsClient.subscribe("risk_limits_subscribed", { type: "subscribe_risk_limits", data: {} }, applyRisk),
      wsClient.subscribe("risk_limits", { type: "get_risk_limits", data: {} }, applyRisk),
      wsClient.subscribe("risk_limits_updated", null, applyRisk),
      wsClient.subscribe("exposure_limits", { type: "get_exposure_limits", data: {} }, applyExposure),
      wsClient.subscribe("exposure_limits_updated", null, applyExposure),
      wsClient.subscribe("velocity_limits", { type: "get_velocity_limits", data: {} }, applyVelocity),
      wsClient.subscribe("velocity_limits_updated", null, applyVelocity),
    ];

    return () => {
      unsubs.forEach((unsub) => unsub());
    };
  }, [enabled]);

  return limits;
}
