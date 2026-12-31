"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Loader, NumberInput, Select, Switch } from "@mantine/core";
import { modals } from "@mantine/modals";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { useRiskLimits } from "@/src/hooks/use-risk-limits";
import {
  getUnifiedAccountWs,
  rebalanceUnifiedCollateralWs,
  updateUnifiedSettingsWs,
} from "@/src/lib/order-ws";
import { successNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { refreshActivePortfolioTopics } from "@/src/lib/portfolio-store";
import { DEFAULT_MODAL_SETTINGS } from "@/src/utils/constants";

export const isUnifiedCollateralEnabled = () =>
  process.env.NEXT_PUBLIC_ENABLE_UNIFIED_COLLATERAL === "true";
import { isPendingOrderId, mergeLiveOrderDetail } from "@/src/lib/trades/order-event-sync";
import {
  formatOrderNumber,
  getAvgPrice,
  getFee,
  getFilledQuantity,
  getFilledValue,
  getOrderQuantity,
  getOrderStatus,
  getOrderTotal,
  getOrderTypeLabel,
  getTriggerPrice,
} from "@/src/lib/trades/order-rows";

function formatPctRate(raw: unknown): string {
  const n = Number(raw);
  if (!Number.isFinite(n)) return "—";
  return `${(n * 100).toFixed(4).replace(/\.?0+$/, "")}%`;
}

export function FeeRiskBanner({
  market,
}: {
  market: "spot" | "margin" | "futures";
}) {
  const { data: feeTier } = useQuery({
    queryKey: tradingKeys.userFeeTier,
    queryFn: () => tradingService.userFeeTier(),
    select: (res: any) => res?.data ?? res,
    staleTime: 60_000,
    retry: false,
    throwOnError: false,
  });

  const limits = useRiskLimits(true);

  const tier = feeTier?.tier ?? 0;
  const maker = formatPctRate(feeTier?.maker_rate_effective ?? feeTier?.makerRateEffective);
  const taker = formatPctRate(feeTier?.taker_rate_effective ?? feeTier?.takerRateEffective);
  const limDiscount = Boolean(
    feeTier?.lim_discount_eligible ?? feeTier?.limDiscountEligible
  );

  const collarText =
    market === "spot" && limits.spot
      ? `Max $${Number(limits.spot.max_notional || 0).toLocaleString()} · Collar ${(Number(limits.spot.fat_finger_pct || 0) * 100).toFixed(0)}%`
      : market === "margin" && limits.margin
        ? `Liq ${limits.margin.liquidation_threshold}x · Call ${limits.margin.call_threshold}x`
        : market === "futures" && limits.exposure
          ? `Max Exp $${Number(limits.exposure.max_total_exposure_usd || 0).toLocaleString()} · Max Lev ${limits.exposure.max_leverage}x`
          : null;

  return (
    <div className="mt-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-2 text-[11px] text-white/60 flex flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5">
          <span className="rounded bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-bold text-white/85">
            VIP {tier}
          </span>
          {limDiscount && (
            <span className="rounded bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
              LIM Fee Discount
            </span>
          )}
        </span>
        <span className="font-mono tabular-nums text-white/80">
          M {maker} / T {taker}
        </span>
      </div>
      {collarText && (
        <div className="flex items-center justify-between text-[10px] text-white/40">
          <span>Risk Limits</span>
          <span className="font-mono tabular-nums">{collarText}</span>
        </div>
      )}
    </div>
  );
}

const MODAL_STYLES = {
  content: { backgroundColor: "#181a20", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px" },
  header: { backgroundColor: "#181a20", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "14px 20px" },
  body: { backgroundColor: "#181a20", padding: "16px 20px 20px" },
};

function OrderDetailContent({
  orderId,
  market,
}: {
  orderId: string;
  market: "spot" | "margin" | "futures";
}) {
  const { data: rawData, isLoading, isError } = useQuery({
    queryKey:
      market === "futures"
        ? tradingKeys.futuresOrderById(orderId)
        : market === "margin"
          ? tradingKeys.marginOrderById(orderId)
          : tradingKeys.spotOrderById(orderId),
    queryFn: () =>
      market === "futures"
        ? tradingService.fetchFuturesOrderById(orderId)
        : market === "margin"
          ? tradingService.fetchMarginOrderById(orderId)
          : tradingService.fetchSpotOrderById(orderId),
    select: (res: any) => res?.data ?? res,
    refetchInterval: (query) => {
      const status = String(
        getOrderStatus(query.state.data) ?? ""
      ).toUpperCase();
      return ["FILLED", "CANCELLED", "CANCELED", "REJECTED", "EXPIRED", "CLOSED"].includes(status)
        ? false
        : 2000;
    },
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader size="sm" color="yellow" />
      </div>
    );
  }

  const data = mergeLiveOrderDetail(rawData);

  if (isError || !data) {
    return <p className="text-xs text-white/50 py-4">Unable to load details for order {orderId}.</p>;
  }

  const pair =
    data.pair ??
    data.symbol ??
    (data.base && data.quote ? `${data.base}/${data.quote}` : "—");
  const filledQty = getFilledQuantity(data);
  const orderQty = getOrderQuantity(data);
  const avgPrice = getAvgPrice(data);
  const filledValue = getFilledValue(data);
  const orderTotal = getOrderTotal(data);
  const feeVal = getFee(data);
  const triggerPrice = getTriggerPrice(data);
  const pickValue = (...values: unknown[]) =>
    values.find((value) => value !== undefined && value !== null && value !== "");
  const borrowedRaw = pickValue(
    data.borrowedAmount,
    data.borrowed_amount,
    data.borrowAmount,
    data.borrow_amount,
    data.borrowAmt,
    data.borrow_amt,
    data.marginBorrowed,
    data.margin_borrowed
  );
  const pnlRaw = pickValue(
    data.realizedPnl,
    data.realized_pnl,
    data.closedPnl,
    data.closed_pnl,
    data.pnl,
    data.profitLoss,
    data.profit_loss
  );
  const rows: Array<[string, string]> = [
    ["Order ID", String(data.id ?? data.orderId ?? orderId)],
    ["Client Order ID", String(data.clientOrderId ?? data.client_order_id ?? "—")],
    ["Market", market.toUpperCase()],
    ["Pair", String(pair)],
    ["Side", String(data.side ?? "—").toUpperCase()],
    ["Type", getOrderTypeLabel(data) || "—"],
    ["Status", String(getOrderStatus(data) ?? "—")],
    ["Price", data.price != null ? String(data.price) : "Market"],
    ...(triggerPrice !== null ? [["Trigger Price", formatOrderNumber(triggerPrice)] as [string, string]] : []),
    ["Avg Fill Price", avgPrice ? formatOrderNumber(avgPrice) : "—"],
    ["Quantity", orderQty != null ? formatOrderNumber(orderQty) : "—"],
    ["Filled", formatOrderNumber(filledQty)],
    ["Order Value", orderTotal != null ? formatOrderNumber(orderTotal) : "—"],
    ["Filled Value", formatOrderNumber(filledValue ?? 0)],
    ["Remaining Qty", String(data.leavesQty ?? data.leaves_quantity ?? data.remainingQuantity ?? "—")],
    ["Fee", feeVal ? `${formatOrderNumber(feeVal)} ${data.feeCurrency ?? data.fee_currency ?? data.feeAsset ?? data.fee_asset ?? ""}`.trim() : "—"],
    ...(market === "margin" && borrowedRaw !== undefined
      ? [["Borrowed", formatOrderNumber(borrowedRaw)] as [string, string]]
      : []),
    ...(market === "margin" && pnlRaw !== undefined
      ? [["Realized PnL", formatOrderNumber(pnlRaw)] as [string, string]]
      : []),
    ["Time in Force", String(data.timeInForce ?? data.time_in_force ?? "GTC")],
    ["Take Profit", data.takeProfit ? String(data.takeProfit) : "—"],
    ["Stop Loss", data.stopLoss ? String(data.stopLoss) : "—"],
  ];

  return (
    <div className="flex flex-col gap-2 text-xs">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-center justify-between gap-4 border-b border-white/[0.05] pb-1.5">
          <span className="text-white/45">{label}</span>
          <span className="font-mono text-white/90 break-all text-right">{value}</span>
        </div>
      ))}
    </div>
  );
}

export function openOrderDetailModal(
  orderId: string,
  market: "spot" | "margin" | "futures"
) {
  if (!orderId || isPendingOrderId(orderId)) return;
  modals.open({
    ...DEFAULT_MODAL_SETTINGS,
    size: "md",
    centered: true,
    styles: MODAL_STYLES,
    title: <span className="text-sm font-bold text-white">Order Details</span>,
    children: <OrderDetailContent orderId={orderId} market={market} />,
  });
}

function FuturesRiskSpecsContent({ pair }: { pair: string }) {
  const { data: riskLimit, isLoading: riskLoading } = useQuery({
    queryKey: tradingKeys.futuresRiskLimit(pair),
    queryFn: () => tradingService.futuresRiskLimit(pair),
    select: (res: any) => res?.data ?? res,
    retry: false,
  });
  const { data: insurance, isLoading: insLoading } = useQuery({
    queryKey: tradingKeys.futuresInsurance("USDT"),
    queryFn: () => tradingService.futuresInsurance("USDT"),
    select: (res: any) => res?.data ?? res,
    retry: false,
  });
  const { data: adl, isLoading: adlLoading } = useQuery({
    queryKey: tradingKeys.futuresAdl,
    queryFn: () => tradingService.futuresADL(),
    select: (res: any) => res?.data ?? res,
    retry: false,
  });

  if (riskLoading || insLoading || adlLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader size="sm" color="yellow" />
      </div>
    );
  }

  const tiers = Array.isArray(riskLimit?.tiers ?? riskLimit)
    ? (riskLimit?.tiers ?? riskLimit).slice(0, 5)
    : [];

  return (
    <div className="flex flex-col gap-4 text-xs text-white">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
          <div className="text-white/40 mb-1">Insurance Fund (USDT)</div>
          <div className="text-sm font-bold font-mono text-white">
            {insurance?.balance != null
              ? `$${Number(insurance.balance).toLocaleString()}`
              : insurance?.amount != null
                ? `$${Number(insurance.amount).toLocaleString()}`
                : "Active"}
          </div>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
          <div className="text-white/40 mb-1">ADL Ranking</div>
          <div className="text-sm font-bold font-mono text-white">
            {adl?.quantile != null ? `Quantile ${adl.quantile}/5` : adl?.adl_level ?? "Low"}
          </div>
        </div>
      </div>

      <div>
        <div className="mb-2 font-semibold text-white/80">Risk Limit Tiers ({pair})</div>
        {tiers.length === 0 ? (
          <div className="rounded border border-white/[0.06] p-3 text-white/45">
            Standard tiered maintenance margin schedule applies.
          </div>
        ) : (
          <div className="overflow-x-auto rounded border border-white/[0.06]">
            <table className="w-full text-left text-[11px]">
              <thead className="border-b border-white/[0.06] text-white/40">
                <tr>
                  <th className="px-2.5 py-1.5">Tier</th>
                  <th className="px-2.5 py-1.5">Max Position</th>
                  <th className="px-2.5 py-1.5">Max Leverage</th>
                  <th className="px-2.5 py-1.5">Maint. Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {tiers.map((t: any, i: number) => (
                  <tr key={t.tier ?? i}>
                    <td className="px-2.5 py-1.5">{t.tier ?? i + 1}</td>
                    <td className="px-2.5 py-1.5 font-mono">{t.max_position_value ?? t.risk_limit ?? "—"}</td>
                    <td className="px-2.5 py-1.5 font-mono">{t.max_leverage ?? "—"}x</td>
                    <td className="px-2.5 py-1.5 font-mono">{t.maintenance_margin_rate ?? t.mmr ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export function openFuturesRiskSpecsModal(pair: string) {
  modals.open({
    ...DEFAULT_MODAL_SETTINGS,
    size: "md",
    centered: true,
    styles: MODAL_STYLES,
    title: <span className="text-sm font-bold text-white">Contract Specs, Insurance & ADL</span>,
    children: <FuturesRiskSpecsContent pair={pair} />,
  });
}

function UnifiedAccountContent() {
  const queryClient = useQueryClient();
  const [asset, setAsset] = useState("USDT");
  const [fromAccount, setFromAccount] = useState("spot_balance");
  const [toAccount, setToAccount] = useState("margin_balance");
  const [amount, setAmount] = useState<string | number>("");

  const { data: unified, isLoading } = useQuery({
    queryKey: tradingKeys.unifiedAccount,
    queryFn: async () => {
      try {
        return await getUnifiedAccountWs();
      } catch {
        return tradingService.unifiedAccount();
      }
    },
    select: (res: any) => res?.data ?? res,
    retry: false,
  });

  const unifiedEnabled = Boolean(unified?.unified_margin_enabled ?? unified?.unifiedMarginEnabled);
  const autoSweepEnabled = Boolean(unified?.auto_sweep_enabled ?? unified?.autoSweepEnabled);

  const { mutate: toggleSettings, isPending: savingSettings } = useMutation({
    mutationFn: async (next: { unifiedMarginEnabled: boolean; autoSweepEnabled: boolean }) => {
      try {
        return await updateUnifiedSettingsWs(next);
      } catch {
        return tradingService.updateUnifiedSettings({
          unified_margin_enabled: next.unifiedMarginEnabled,
          auto_sweep_enabled: next.autoSweepEnabled,
        });
      }
    },
    onSuccess: () => {
      successNotification("Unified account settings updated");
      queryClient.invalidateQueries({ queryKey: tradingKeys.unifiedAccount });
      refreshActivePortfolioTopics();
    },
    onError: (e) => errorMessageHandler(e),
  });

  const { mutate: rebalance, isPending: rebalancing } = useMutation({
    mutationFn: async () => {
      const payload = {
        asset: asset.trim().toUpperCase(),
        fromAccount,
        toAccount,
        amount: String(amount),
      };
      try {
        return await rebalanceUnifiedCollateralWs(payload);
      } catch {
        return tradingService.rebalanceUnifiedCollateral({
          asset: payload.asset,
          from_account: payload.fromAccount,
          to_account: payload.toAccount,
          amount: payload.amount,
        });
      }
    },
    onSuccess: () => {
      successNotification("Collateral rebalanced");
      setAmount("");
      queryClient.invalidateQueries({ queryKey: tradingKeys.unifiedAccount });
      refreshActivePortfolioTopics();
    },
    onError: (e) => errorMessageHandler(e),
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader size="sm" color="yellow" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 text-xs text-white">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
          <div className="text-white/40">Unified Equity</div>
          <div className="mt-1 font-mono text-sm font-bold">
            ${Number(unified?.total_equity_usd ?? unified?.totalEquityUsd ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
          <div className="text-white/40">Account Health</div>
          <div className="mt-1 font-mono text-sm font-bold text-success-6">
            {String(unified?.health_status ?? unified?.healthStatus ?? "HEALTHY")}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 rounded-lg border border-white/[0.06] p-3">
        <div className="flex items-center justify-between">
          <span>Unified Margin Mode</span>
          <Switch
            checked={unifiedEnabled}
            disabled={savingSettings}
            onChange={(e) =>
              toggleSettings({
                unifiedMarginEnabled: e.currentTarget.checked,
                autoSweepEnabled,
              })
            }
          />
        </div>
        <div className="flex items-center justify-between">
          <span>Auto Collateral Sweep</span>
          <Switch
            checked={autoSweepEnabled}
            disabled={savingSettings}
            onChange={(e) =>
              toggleSettings({
                unifiedMarginEnabled: unifiedEnabled,
                autoSweepEnabled: e.currentTarget.checked,
              })
            }
          />
        </div>
      </div>

      <div className="flex flex-col gap-2.5 rounded-lg border border-white/[0.06] p-3">
        <div className="font-semibold text-white/80">Rebalance Unified Collateral</div>
        <div className="grid grid-cols-2 gap-2">
          <Select
            label="From"
            value={fromAccount}
            onChange={(v) => v && setFromAccount(v)}
            data={[
              { value: "spot_balance", label: "Spot" },
              { value: "margin_balance", label: "Margin" },
              { value: "futures_balance", label: "Futures" },
            ]}
          />
          <Select
            label="To"
            value={toAccount}
            onChange={(v) => v && setToAccount(v)}
            data={[
              { value: "spot_balance", label: "Spot" },
              { value: "margin_balance", label: "Margin" },
              { value: "futures_balance", label: "Futures" },
            ]}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Select
            label="Asset"
            value={asset}
            onChange={(v) => v && setAsset(v)}
            data={["USDT", "BTC", "ETH", "SOL", "LIM"]}
          />
          <NumberInput
            label="Amount"
            min={0}
            hideControls
            value={amount}
            onChange={setAmount}
            placeholder="0.00"
          />
        </div>
        <Button
          size="xs"
          loading={rebalancing}
          disabled={!amount || Number(amount) <= 0 || fromAccount === toAccount}
          onClick={() => rebalance()}
          className="!bg-primary"
        >
          Rebalance Collateral
        </Button>
      </div>
    </div>
  );
}

export function openUnifiedAccountModal() {
  if (!isUnifiedCollateralEnabled()) {
    errorMessageHandler(new Error("Unified collateral is not enabled on this deployment."));
    return;
  }
  modals.open({
    ...DEFAULT_MODAL_SETTINGS,
    size: "md",
    centered: true,
    styles: MODAL_STYLES,
    title: <span className="text-sm font-bold text-white">Unified Collateral Account</span>,
    children: <UnifiedAccountContent />,
  });
}

function TradingPerformanceContent({ market }: { market: "spot" | "margin" | "futures" }) {
  const { data: pnlRows = [], isLoading } = useQuery({
    queryKey:
      market === "futures"
        ? tradingKeys.futuresPnlHistory(undefined)
        : market === "margin"
          ? tradingKeys.marginPnlHistory(undefined)
          : tradingKeys.spotPnlHistory(undefined),
    queryFn: () =>
      market === "futures"
        ? tradingService.futuresPnlHistory({ limit: 100 })
        : market === "margin"
          ? tradingService.marginPnlHistory({ limit: 100 })
          : tradingService.spotPnlHistory({ limit: 100 }),
    select: (res: any) => {
      const list = res?.data ?? res ?? [];
      return Array.isArray(list) ? list : [];
    },
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader size="sm" color="yellow" />
      </div>
    );
  }

  let realized = 0;
  let totalFees = 0;
  let wins = 0;
  let closed = 0;
  for (const r of pnlRows) {
    const p = Number(r.closedPnl ?? r.pnl ?? r.realizedPnl ?? r.profit ?? 0);
    const f = Number(r.cumExecFee ?? r.fee ?? 0);
    if (Number.isFinite(p)) {
      realized += p;
      closed += 1;
      if (p > 0) wins += 1;
    }
    if (Number.isFinite(f)) totalFees += f;
  }
  const winRate = closed > 0 ? (wins / closed) * 100 : 0;

  return (
    <div className="flex flex-col gap-3 text-xs text-white">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
          <div className="text-white/40">Realized PnL ({market.toUpperCase()})</div>
          <div className={`mt-1 font-mono text-base font-bold ${realized >= 0 ? "text-success-6" : "text-error-1"}`}>
            {realized >= 0 ? "+" : ""}${realized.toFixed(2)}
          </div>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
          <div className="text-white/40">Win Rate</div>
          <div className="mt-1 font-mono text-base font-bold text-white">
            {winRate.toFixed(1)}% ({wins}/{closed})
          </div>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
          <div className="text-white/40">Total Fees</div>
          <div className="mt-1 font-mono text-sm font-bold text-white/85">
            ${totalFees.toFixed(4)}
          </div>
        </div>
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
          <div className="text-white/40">Closed Trades</div>
          <div className="mt-1 font-mono text-sm font-bold text-white/85">{closed}</div>
        </div>
      </div>
    </div>
  );
}

export function openTradingPerformanceModal(market: "spot" | "margin" | "futures") {
  modals.open({
    ...DEFAULT_MODAL_SETTINGS,
    size: "sm",
    centered: true,
    styles: MODAL_STYLES,
    title: <span className="text-sm font-bold text-white">Trading Performance</span>,
    children: <TradingPerformanceContent market={market} />,
  });
}
