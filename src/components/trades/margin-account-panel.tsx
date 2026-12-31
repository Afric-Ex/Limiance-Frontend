"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { modals } from "@mantine/modals";
import { Checkbox, Switch, Table, TableTh, TableTr, TableTd } from "@mantine/core";
import { useTranslations } from "next-intl";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { readList } from "@/src/lib/api-response";
import { successNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { openUnifiedAccountModal, isUnifiedCollateralEnabled } from "./fee-risk-banner";
import { DEFAULT_MODAL_SETTINGS } from "@/src/utils/constants";
import { MarginBorrowRepayModal } from "./margin-borrow-repay-modal";
import { MarginTransferModal } from "./margin-transfer-modal";
import { MarginCollateralView } from "./margin-collateral-view";
import { SegmentedControl } from "@/src/components/ui/segmented-control";
import { fmtDate } from "@/src/components/orders/orders-shared";
import { BalanceRevealControl } from "@/src/components/shared/balance-reveal-control";
import { BalanceNotice } from "@/src/components/shared/balance-notice";
import { useBalanceCloakStore } from "@/src/stores/balance-cloak-store";
import { useUserStore } from "@/src/stores/user-store";
import { MdRefresh, MdSearch } from "react-icons/md";
import clsx from "clsx";
import { Skeleton } from "@/src/components/shared/skeleton";
import { usePortfolioWs } from "@/src/hooks/use-portfolio-ws";
import { useTokenIconMap } from "@/src/hooks/use-token-icons";

interface Props {
  pair?: string;
  tradeMode: "cross" | "isolated";
  onTradeModeChange: (m: "cross" | "isolated") => void;
}

const modalStyles = {
  content: { backgroundColor: "#181a20", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "16px" },
  header: { backgroundColor: "transparent", padding: "16px 20px" },
  body:   { padding: "0 20px 20px" },
};

const tableClassNames = {
  table: "min-w-max",
  th: "!py-3 !px-3 first:!pl-5 !whitespace-nowrap !text-micro !font-medium !uppercase !tracking-wider !text-white/40 !border-b !border-white/[0.06] !bg-transparent",
  tr: "!border-b !border-white/[0.06] last:!border-0 hover:!bg-white/[0.02] !transition-colors",
  td: "!py-4 !px-3 first:!pl-5 !text-sm",
};

// Pair label for rows where the backend only carries one side of the symbol
// (liquidation history returns `base` = the isolated pair symbol, or nothing at
// all for cross-margin liquidations).
function pairLabel(row: any) {
  const raw = [row?.pair, row?.symbol, row?.base, row?.coin, row?.asset]
    .map((v) => String(v ?? "").trim())
    .find(Boolean);
  return raw || "—";
}

export function MarginAccountPanel({ pair = "BTC_USDT", tradeMode, onTradeModeChange }: Props) {
  const t = useTranslations("Trading");
  const [hideZero, setHideZero]     = useState(false);
  const [assetSearch, setAssetSearch] = useState("");
  const [panelTab, setPanelTab]     = useState("funds");

  // Global balance cloak (shared with the rest of the app)
  const cloakEnabled = useBalanceCloakStore((s) => s.enabled);
  const legacyHide = useUserStore((s) => s.hideBalance);
  const hideBalances = cloakEnabled || legacyHide;

  const tokenIcons = useTokenIconMap();

  const getIconUrl = (symbol?: string, fallback?: string) => {
    if (!symbol) return fallback;
    return tokenIcons[symbol.toUpperCase().trim()] || fallback;
  };

  const parseNum = (v: any) => {
    if (!v) return 0;
    const n = parseFloat(String(v).replace(/,/g, ""));
    return isNaN(n) ? 0 : n;
  };

  const fmt = (v: number, dp = 4) =>
    hideBalances ? "****" : v.toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp });

  const isBuy = (side: unknown) => String(side ?? "").toUpperCase() === "BUY";

  // ── Data (WebSocket for live balance) ────────────────────────────────────
  // Margin panel: derived margin balance (from holdings) + the margin account
  // (borrowed funds, equity, leverage). No futures/allocations stream needed.
  const { balances, coins: portfolio, isLoading: portLoading, marginAccount, refreshBalances, isRefreshing, notice } = usePortfolioWs({
    coins: true,
    margin: true,
  });
  const marginBalance = balances["margin"];
  const balLoading = portLoading;

  const { data: borrowHistory, isLoading: borrowLoading } = useQuery({
    queryKey: tradingKeys.marginBorrowHistory,
    queryFn: () => tradingService.marginBorrowHistory(),
    select: (res: any) => Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []),
    retry: false,
    throwOnError: false,
  });

  const queryClient = useQueryClient();

  const { data: liquidationHistory, isLoading: liquidationLoading } = useQuery({
    queryKey: tradingKeys.marginLiquidationHistory,
    queryFn: () => tradingService.marginLiquidationHistory(),
    select: (res: any) => Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []),
    retry: false,
    throwOnError: false,
  });

  const { data: marginSettings } = useQuery({
    queryKey: tradingKeys.marginSettings,
    queryFn: () => tradingService.marginSettings(),
    select: (res: any) => res?.data ?? res,
    retry: false,
    throwOnError: false,
  });

  const { mutate: saveMarginSettings, isPending: savingSettings } = useMutation({
    mutationFn: (data: { auto_borrow_enabled: boolean; auto_repay_enabled: boolean }) =>
      tradingService.updateMarginSettings(data),
    onSuccess: () => {
      successNotification("Margin preferences updated");
      queryClient.invalidateQueries({ queryKey: tradingKeys.marginSettings });
    },
    onError: (err) => errorMessageHandler(err),
  });

  const { data: conditionalRows = [], isLoading: conditionalLoading } = useQuery({
    queryKey: tradingKeys.marginConditionalOrders,
    queryFn: () => tradingService.marginConditionalOrders(),
    select: (res: any) => readList<Record<string, any>>(res),
    enabled: panelTab === "conditional",
    refetchInterval: panelTab === "conditional" ? 5000 : false,
    retry: false,
    throwOnError: false,
  });

  const { data: positionRows = [], isLoading: positionsLoading } = useQuery({
    queryKey: ["margin-positions"],
    queryFn: () => tradingService.marginPositions(),
    select: (res: any) => (Array.isArray(res) ? res : readList<Record<string, any>>(res)),
    refetchInterval: 5000,
    retry: false,
    throwOnError: false,
  });

  const { mutate: closePosition, isPending: closingPosition } = useMutation({
    mutationFn: (pos: any) => {
      const rawPair = String(pos?.pair ?? pos?.symbol ?? "");
      const pairBase = pos?.base || rawPair.split(/[/_-]/)[0] || "";
      const pairQuote = pos?.quote || rawPair.split(/[/_-]/)[1] || "USDT";
      return tradingService.closeMarginPosition({
        base: pairBase,
        quote: pairQuote,
        side: String(pos?.side ?? ""),
        quantity: Number(pos?.quantity ?? pos?.size ?? 0),
      });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["margin-positions"] });
      queryClient.invalidateQueries({ queryKey: ["margin-account"] });
      queryClient.invalidateQueries({ queryKey: ["margin-order-history"] });
      queryClient.invalidateQueries({ queryKey: ["margin-pnl-history"] });
      queryClient.invalidateQueries({ queryKey: tradingKeys.marginConditionalOrders });
      refreshBalances();
      if (res?.flipped) {
        errorMessageHandler(new Error("Close order created an opposing margin position — please review your open positions."));
        return;
      }
      if (res?.closed === false) {
        errorMessageHandler(new Error("Close order submitted, but the margin position is still open."));
        return;
      }
      successNotification(t("positionClosed"));
    },
    onError: (err) => errorMessageHandler(err),
  });

  const { mutate: cancelConditional, isPending: cancellingConditional } = useMutation({
    mutationFn: (orderId: string) => tradingService.cancelMarginConditionalOrder(orderId),
    onSuccess: () => {
      successNotification("Conditional order cancelled");
      queryClient.invalidateQueries({ queryKey: tradingKeys.marginConditionalOrders });
      queryClient.invalidateQueries({ queryKey: ["margin-open-orders"] });
      queryClient.invalidateQueries({ queryKey: ["margin-order-history"] });
      queryClient.invalidateQueries({ queryKey: ["margin-account"] });
    },
    onError: (err) => errorMessageHandler(err),
  });

  // ── Derived numbers ────────────────────────────────────────────────────────
  const totalUsd     = parseNum(marginBalance?.inUsd);

  // Server-provided 24h P&L. pnlPercentage is a fraction → ×100 for display.
  const pnl       = parseNum(marginBalance?.pnl ?? "0");
  const pnlPct    = parseNum(marginBalance?.pnlPercentage ?? "0") * 100;
  const isPnlPos  = pnl >= 0;

  // Real-time backend margin metrics from WS (Cross + Isolated pairs)
  const fallbackTotalUsd = parseNum(balances?.margin?.inUsd ?? "0");
  const isolatedPairEntries = Object.entries(marginAccount?.isolated_pairs ?? {});
  const isoAssetsUsd = isolatedPairEntries.reduce((acc, [, p]: any) => acc + parseNum(p?.total_assets_usd), 0);
  const isoLiabilitiesUsd = isolatedPairEntries.reduce((acc, [, p]: any) => acc + parseNum(p?.total_liability_usd), 0);
  const isoEquityUsd = isolatedPairEntries.reduce((acc, [, p]: any) => acc + parseNum(p?.equity_usd), 0);

  const crossAssetsUsd = marginAccount && parseNum(marginAccount.total_assets_usd ?? marginAccount.totalAssetsUsd) > 0 ? parseNum(marginAccount.total_assets_usd ?? marginAccount.totalAssetsUsd) : fallbackTotalUsd;
  const crossLiabilitiesUsd = marginAccount ? parseNum(marginAccount.total_liability_usd ?? marginAccount.totalLiabilitiesUsd ?? marginAccount.totalLiabilityUsd) : 0;
  const crossEquityUsd = marginAccount && parseNum(marginAccount.equity_usd ?? marginAccount.equityUsd ?? marginAccount.equity) > 0 ? parseNum(marginAccount.equity_usd ?? marginAccount.equityUsd ?? marginAccount.equity) : fallbackTotalUsd;

  const isIsolatedView = tradeMode === "isolated" && isolatedPairEntries.length > 0;
  const totalAssetsUsd = isIsolatedView ? isoAssetsUsd : crossAssetsUsd;
  const totalLiabilitiesUsd = isIsolatedView ? isoLiabilitiesUsd : crossLiabilitiesUsd;
  const equityUsd = isIsolatedView ? isoEquityUsd : crossEquityUsd;

  const collateralUsd = totalUsd; // the base transfer balance

  const totalDebt    = totalLiabilitiesUsd;
  const marginLevel  = totalDebt > 0 ? totalAssetsUsd / totalDebt : 999;
  const accountEquity = equityUsd;

  const marginLevelTone =
    marginLevel >= 3     ? "success" :
    marginLevel >= 1.5   ? "warning" : "danger";

  const marginLevelColor =
    marginLevelTone === "success" ? "text-success-6" :
    marginLevelTone === "warning" ? "text-warning-1" : "text-error-1";

  const marginLevelLabel =
    marginLevel >= 999   ? "999.00" :
    marginLevel.toFixed(2);

  const marginLevelNote =
    marginLevelTone === "success" ? t("healthy") :
    marginLevelTone === "warning" ? t("underMargin") : t("liquidationRisk");

  const rawMmr = isIsolatedView
    ? isolatedPairEntries.reduce((maxMmr, [, p]: any) => Math.max(maxMmr, parseNum(p?.maintenance_margin_rate ?? p?.maintenanceMarginRate)), 0)
    : parseNum(marginAccount?.maintenance_margin_rate ?? marginAccount?.maintenanceMarginRate);
  const mmrLabel = rawMmr >= 999 ? "999.00+" : (rawMmr * 100).toFixed(2);

  // Map marginLevel onto [0, 1] across the 3 gauge zones:
  // [0, 1/3] = < 1.5x (red), [1/3, 2/3] = 1.5x..3.0x (amber), [2/3, 1] = >= 3.0x (green)
  const gaugeProgress =
    marginLevel <= 1.0
      ? 0
      : marginLevel <= 1.5
        ? ((marginLevel - 1.0) / 0.5) * (1 / 3)
        : marginLevel <= 3.0
          ? 1 / 3 + ((marginLevel - 1.5) / 1.5) * (1 / 3)
          : 2 / 3 + Math.min(1, (marginLevel - 3.0) / 3.0) * (1 / 3);
  const gaugeRad = Math.PI * (1 - gaugeProgress);
  const needleX = 80 + 46 * Math.cos(gaugeRad);
  const needleY = 78 - 46 * Math.sin(gaugeRad);
  const dotX = 80 + 60 * Math.cos(gaugeRad);
  const dotY = 78 - 60 * Math.sin(gaugeRad);
  const gaugeAccent =
    marginLevelTone === "success" ? "#22c55e" :
    marginLevelTone === "warning" ? "#f59e0b" : "#ef4444";

  // ── Filtered fund rows ─────────────────────────────────────────────────────
  // Cross assets live in marginAccount.assets; isolated assets live in marginAccount.isolated_pairs.
  const rawFundAssets: any[] = isIsolatedView
    ? isolatedPairEntries.flatMap(([pairSym, pairObj]: any) =>
        (pairObj?.assets ?? []).map((a: any) => ({ ...a, pairSymbol: pairObj?.symbol || pairSym }))
      )
    : (marginAccount?.assets ?? []);

  const fundRows = rawFundAssets.filter((a: any) => {
    const bal = parseNum(a.free);
    const locked = parseNum(a.locked);
    const borrowed = parseNum(a.borrowed);
    const total = bal + locked;

    if (hideZero && total === 0 && borrowed === 0) return false;
    if (assetSearch && !a.asset.toLowerCase().includes(assetSearch.toLowerCase())) return false;
    return true;
  });

  // ── Modal openers ─────────────────────────────────────────────────────────
  const openBorrow = (mode: "borrow" | "repay" = "borrow") => {
    modals.open({
      ...DEFAULT_MODAL_SETTINGS,
      size: "lg",
      title: <span className="font-bold text-base text-white">{t("borrowRepayMargin")}</span>,
      styles: modalStyles,
      children: <MarginBorrowRepayModal pair={pair} tradeMode={tradeMode} initialTab={mode} onClose={() => modals.closeAll()} />,
    });
  };

  const openTransfer = (targetPair?: string, targetMode?: "cross" | "isolated") =>
    modals.open({
      ...DEFAULT_MODAL_SETTINGS,
      size: "lg",
      title: <span className="font-bold text-base text-white">{t("transferAssets")}</span>,
      styles: modalStyles,
      children: (
        <MarginTransferModal
          pair={targetPair || pair}
          initialMode={targetMode || tradeMode}
          onClose={() => modals.closeAll()}
        />
      ),
    });

  return (
    <div className="flex flex-col gap-5 animate-fade-in-up" data-snapshot-hide>

      {/* ── Top Bar: Mode Tabs + Actions ─────────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <SegmentedControl
          options={[
            { value: "cross", label: t("crossMargin") },
            { value: "isolated", label: t("isolatedMargin") },
          ]}
          value={tradeMode}
          onChange={(m) => onTradeModeChange(m as "cross" | "isolated")}
        />

        <div className="flex flex-wrap items-center gap-2">
          {marginSettings && (
            <div className="flex items-center gap-3 rounded-[var(--radius-md)] border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-xs text-white/75">
              <Switch
                size="xs"
                color="yellow"
                label="Auto-Borrow"
                checked={Boolean(marginSettings.auto_borrow_enabled ?? marginSettings.autoBorrowEnabled)}
                disabled={savingSettings}
                onChange={(e) =>
                  saveMarginSettings({
                    auto_borrow_enabled: e.currentTarget.checked,
                    auto_repay_enabled: Boolean(marginSettings.auto_repay_enabled ?? marginSettings.autoRepayEnabled),
                  })
                }
              />
              <Switch
                size="xs"
                color="yellow"
                label="Auto-Repay"
                checked={Boolean(marginSettings.auto_repay_enabled ?? marginSettings.autoRepayEnabled)}
                disabled={savingSettings}
                onChange={(e) =>
                  saveMarginSettings({
                    auto_borrow_enabled: Boolean(marginSettings.auto_borrow_enabled ?? marginSettings.autoBorrowEnabled),
                    auto_repay_enabled: e.currentTarget.checked,
                  })
                }
              />
            </div>
          )}
          {isUnifiedCollateralEnabled() && (
            <button
              type="button"
              onClick={() => openUnifiedAccountModal()}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--radius-md)] border border-line bg-transparent px-3 text-xs font-semibold text-white/80 transition-all hover:bg-muted"
            >
              Unified Account
            </button>
          )}
          <button
            onClick={() => openBorrow("borrow")}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--radius-md)] bg-primary px-4 text-sm font-semibold text-white transition-all hover:bg-primary/90 active:scale-[0.98]"
          >
            {t("borrow")}
          </button>
          <button
            onClick={() => openBorrow("repay")}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--radius-md)] border border-line bg-transparent px-4 text-sm font-semibold text-[var(--color-text-primary)] transition-all hover:bg-muted active:scale-[0.98]"
          >
            {t("repay")}
          </button>
          <button
            onClick={() => openTransfer()}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[var(--radius-md)] border border-line bg-transparent px-4 text-sm font-semibold text-[var(--color-text-primary)] transition-all hover:bg-muted active:scale-[0.98]"
          >
            {t("transfer")}
          </button>
        </div>
      </div>

      <BalanceNotice notice={notice} />

      {/* ── Info Cards ────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {/* Total Balance + PnL */}
        <div className="rounded-2xl border border-white/[0.06] bg-[#181a20] p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-micro font-medium uppercase tracking-[0.08em] text-white/40">{t("totalBalance")}</span>
            <div className="flex items-center gap-2">
              <BalanceRevealControl />
              <button
                type="button"
                onClick={refreshBalances}
                aria-label={t("refreshMarginBalances")}
                title={t("refreshBalances")}
                className="text-white/40 hover:text-white transition-colors"
              >
                <MdRefresh size={16} className={isRefreshing ? "animate-spin" : ""} />
              </button>
            </div>
          </div>
          {balLoading ? (
            <Skeleton variant="text" width="120px" height="30px" />
          ) : (
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold text-white tabular-nums leading-tight">{fmt(totalUsd)}</span>
              <span className="text-xs font-medium text-white/40">USDT</span>
            </div>
          )}
          <div className="mt-auto flex items-center gap-2">
            <span className="text-micro font-medium text-white/40">{t("todaysPnl")}</span>
            {balLoading ? (
              <Skeleton variant="text" width="90px" height="14px" />
            ) : (
              <span className="flex items-center gap-1.5 text-xs">
                <span className={clsx("font-semibold", isPnlPos ? "text-success-6" : "text-error-1")}>
                  {hideBalances ? "****" : `${isPnlPos ? "+" : ""}$${Math.abs(pnl).toFixed(2)}`}
                </span>
                <span className={clsx(
                  "px-1.5 py-0.5 rounded font-semibold",
                  isPnlPos ? "bg-success-6/10 text-success-6" : "bg-error-1/10 text-error-1"
                )}>
                  {hideBalances ? "***" : `${isPnlPos ? "+" : ""}${pnlPct.toFixed(2)}%`}
                </span>
              </span>
            )}
          </div>
        </div>

        {/* Margin Level */}
        <div className="rounded-2xl border border-white/[0.06] bg-[#181a20] p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span className={clsx("w-2 h-2 rounded-full", marginLevelTone === "success" ? "bg-success-6" : marginLevelTone === "warning" ? "bg-warning-1" : "bg-error-1 animate-pulse")} />
            <span className="text-micro font-medium uppercase tracking-[0.08em] text-white/40">{t("marginLevel")}</span>
          </div>
          {balLoading ? (
            <Skeleton variant="text" width="90px" height="30px" />
          ) : (
            <div className="flex flex-col items-center">
              <svg
                viewBox="0 0 160 90"
                className="w-full max-w-[168px] overflow-visible"
                role="img"
                aria-label={`Margin level ${marginLevelLabel}x`}
              >
                {/* Red zone: < 1.5x (180deg -> 120deg) */}
                <path
                  d="M 20 78 A 60 60 0 0 1 50 26.04"
                  fill="none"
                  stroke="#ef4444"
                  strokeOpacity={marginLevelTone === "danger" ? 0.95 : 0.3}
                  strokeWidth="9"
                  strokeLinecap="round"
                />
                {/* Amber zone: 1.5x - 3.0x (120deg -> 60deg) */}
                <path
                  d="M 54 23.88 A 60 60 0 0 1 106 23.88"
                  fill="none"
                  stroke="#f59e0b"
                  strokeOpacity={marginLevelTone === "warning" ? 0.95 : 0.3}
                  strokeWidth="9"
                  strokeLinecap="round"
                />
                {/* Green zone: >= 3.0x (60deg -> 0deg) */}
                <path
                  d="M 110 26.04 A 60 60 0 0 1 140 78"
                  fill="none"
                  stroke="#22c55e"
                  strokeOpacity={marginLevelTone === "success" ? 0.95 : 0.3}
                  strokeWidth="9"
                  strokeLinecap="round"
                />
                {/* Needle */}
                <line
                  x1="80"
                  y1="78"
                  x2={needleX.toFixed(2)}
                  y2={needleY.toFixed(2)}
                  stroke={gaugeAccent}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle cx="80" cy="78" r="4" fill={gaugeAccent} />
                <circle cx={dotX.toFixed(2)} cy={dotY.toFixed(2)} r="4" fill="#ffffff" stroke={gaugeAccent} strokeWidth="2" />
              </svg>
              <div className="-mt-1 flex items-baseline gap-1">
                <span className={clsx("text-xl font-bold tabular-nums leading-tight", marginLevelColor)}>
                  {hideBalances ? "****" : marginLevelLabel}
                </span>
                <span className="text-xs font-medium text-white/40">x</span>
              </div>
            </div>
          )}
          <div className="mt-auto flex items-center justify-between gap-2 text-micro font-medium">
            <span className="text-white/30">{marginLevelNote}</span>
            <span className="text-white/50 tabular-nums" title="Maintenance Margin Rate">
              MMR: <span className="text-white/75 font-semibold">{hideBalances ? "***" : `${mmrLabel}%`}</span>
            </span>
          </div>
        </div>

        {/* Account Equity + Collateral */}
        <div className="rounded-2xl border border-white/[0.06] bg-[#181a20] p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-micro font-medium uppercase tracking-[0.08em] text-white/40">{t("accountEquity")}</span>
            <button
              type="button"
              onClick={refreshBalances}
              aria-label={t("refreshAccountEquity")}
              title={t("refreshBalances")}
              className="text-white/40 hover:text-white transition-colors"
            >
              <MdRefresh size={16} className={isRefreshing ? "animate-spin" : ""} />
            </button>
          </div>
          {balLoading ? (
            <Skeleton variant="text" width="90px" height="26px" />
          ) : (
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-bold text-white tabular-nums leading-tight">{fmt(accountEquity, 2)}</span>
              <span className="text-xs font-medium text-white/40">USDT</span>
            </div>
          )}
          <span className="mt-auto text-micro text-white/40">
            {t("collateral")} <span className="font-semibold text-white/70">{fmt(collateralUsd, 2)}</span> USDT
          </span>
        </div>

        {/* Total Debt */}
        <div className="rounded-2xl border border-white/[0.06] bg-[#181a20] p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-micro font-medium uppercase tracking-[0.08em] text-white/40">{t("totalDebt")}</span>
            <button
              type="button"
              onClick={refreshBalances}
              aria-label={t("refreshAccountDebt")}
              title={t("refreshBalances")}
              className="text-white/40 hover:text-white transition-colors"
            >
              <MdRefresh size={16} className={isRefreshing ? "animate-spin" : ""} />
            </button>
          </div>
          {balLoading ? (
            <Skeleton variant="text" width="90px" height="26px" />
          ) : (
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-bold text-white tabular-nums leading-tight">{fmt(totalDebt, 2)}</span>
              <span className="text-xs font-medium text-white/40">USDT</span>
            </div>
          )}
          <span className="mt-auto text-micro text-white/40">
            {!isIsolatedView && isoLiabilitiesUsd > 0 ? (
              <span>
                {t("outstandingBorrowAndInterest")} ·{" "}
                <span className="text-warning-1 font-semibold">Isolated: {fmt(isoLiabilitiesUsd, 2)} USDT</span>
              </span>
            ) : (
              t("outstandingBorrowAndInterest")
            )}
          </span>
        </div>
      </div>

      {/* ── Funds / Positions Tabs ────────────────────────────────────────── */}
      <div className="rounded-2xl border border-white/[0.06] bg-[#181a20] overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.06] px-2 pr-4 max-[1150px]:flex-col max-[1150px]:items-stretch">
          <div className="min-w-0 max-[1150px]:-mx-2 max-[1150px]:overflow-x-auto max-[1150px]:px-2">
            <div className="flex w-max items-center gap-1 whitespace-nowrap">
              {[
                { value: "funds", labelKey: "funds" },
                { value: "positions", labelKey: "positions" },
                { value: "collateral", label: "Collateral" },
                { value: "conditional", label: "Conditional Orders" },
                { value: "borrow_history", labelKey: "borrowHistory" },
                { value: "liquidation_history", labelKey: "liquidationHistory" },
              ].map((t2) => (
                <button
                  key={t2.value}
                  onClick={() => setPanelTab(t2.value)}
                  className={clsx(
                    "relative px-4 pt-4 pb-3 text-sm font-semibold transition-colors",
                    panelTab === t2.value
                      ? "text-white"
                      : "text-white/40 hover:text-white/70"
                  )}
                >
                  {t2.label ?? t(t2.labelKey!)}
                  {panelTab === t2.value && (
                    <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-primary" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {panelTab === "funds" && (
            <div className="flex items-center gap-3 pb-2 max-[1150px]:w-full max-[1150px]:justify-between">
              <Checkbox
                classNames={{
                  root: "!shrink-0",
                  input: "!bg-transparent !border-white/20 checked:!bg-primary checked:!border-primary",
                  label: "!whitespace-nowrap !text-xs !text-white/40",
                }}
                label={t("hideZeroBalanceAssets")}
                checked={hideZero}
                onChange={(e) => setHideZero(e.target.checked)}
              />
              <div className="relative">
                <MdSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/30" size={14} />
                <input
                  type="text"
                  value={assetSearch}
                  onChange={(e) => setAssetSearch(e.target.value)}
                  placeholder={t("search")}
                  className="bg-white/[0.04] border border-white/[0.06] rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-white/30 outline-none focus:border-primary/40 w-28 transition-colors"
                />
              </div>
            </div>
          )}
        </div>

        {/* Funds Tab */}
        {panelTab === "funds" && (
          <div className="overflow-x-auto">
            <Table classNames={tableClassNames}>
              <thead>
                <TableTr>
                  <TableTh>{t("coin")}</TableTh>
                  <TableTh>{t("totalBalance")}</TableTh>
                  <TableTh>{t("availableBalance")}</TableTh>
                  <TableTh>{t("borrowed")}</TableTh>
                  <TableTh>{t("interest")}</TableTh>
                  <TableTh>{t("action")}</TableTh>
                </TableTr>
              </thead>
              <tbody>
                {portLoading ? (
                  <TableTr>
                    <TableTd colSpan={5}>
                      <div className="py-8 flex justify-center">
                        <Skeleton variant="table-row" count={4} columns={5} className="w-full" />
                      </div>
                    </TableTd>
                  </TableTr>
                ) : fundRows.length === 0 ? (
                  <TableTr>
                    <TableTd colSpan={5}>
                      <div className="py-10 flex flex-col items-center gap-2">
                        <p className="text-xs text-white/30">{t("noAssetsInMarginWallet")}</p>
                        <button onClick={() => openTransfer()} className="text-xs text-primary hover:underline">{t("transferFundsToGetStarted")}</button>
                      </div>
                    </TableTd>
                  </TableTr>
                ) : (
                  fundRows.map((a: any) => {
                    const pCoin = portfolio?.find(c => c.symbol === a.asset);
                    const bal      = parseNum(a.free) + parseNum(a.locked);
                    const avail    = parseNum(a.free);
                    const borrowed = parseNum(a.borrowed);
                    const interest = parseNum(a.interest);
                    return (
                      <TableTr key={a.pairSymbol ? `${a.pairSymbol}:${a.asset}` : a.asset}>
                        <TableTd>
                          <div className="flex items-center gap-2.5">
                            {getIconUrl(a.asset, pCoin?.image) ? (
                              <img src={getIconUrl(a.asset, pCoin?.image)} alt={a.asset} className="w-7 h-7 rounded-full object-cover shrink-0" onError={(e) => { (e.target as any).style.display = "none"; }} />
                            ) : (
                              <span className="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-xs font-bold text-white/80 shrink-0">
                                {a.asset?.charAt(0)}
                              </span>
                            )}
                            <div>
                              <p className="font-semibold text-white text-sm leading-tight">
                                {a.asset}
                                {a.pairSymbol && (
                                  <span className="ml-1.5 rounded bg-white/[0.08] px-1.5 py-0.5 text-[10px] font-medium text-white/60">
                                    {a.pairSymbol}
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-white/40">{pCoin?.name || a.asset}</p>
                            </div>
                          </div>
                        </TableTd>
                        <TableTd>
                          <span className="text-white/90 tabular-nums">{hideBalances ? "****" : bal.toFixed(6)}</span>
                        </TableTd>
                        <TableTd>
                          <span className="text-white/90 tabular-nums">{hideBalances ? "****" : avail.toFixed(6)}</span>
                        </TableTd>
                        <TableTd>
                          <span className={borrowed > 0 ? "text-error-1 tabular-nums" : "text-white/50 tabular-nums"}>
                            {hideBalances ? "****" : borrowed.toFixed(6)}
                          </span>
                        </TableTd>
                        <TableTd>
                          <span className="text-white/50 tabular-nums">{hideBalances ? "****" : interest.toFixed(6)}</span>
                        </TableTd>
                        <TableTd>
                          <div className="flex items-center gap-3 whitespace-nowrap">
                            <button onClick={() => openTransfer(a.pairSymbol, a.pairSymbol ? "isolated" : undefined)} className="text-xs font-semibold text-primary hover:underline">{t("transfer")}</button>
                            <button onClick={() => openBorrow()} className="text-xs font-semibold text-warning-1 hover:underline">{t("borrow")}</button>
                            {borrowed > 0 && (
                              <button onClick={() => openBorrow("repay")} className="text-xs font-semibold text-success-6 hover:underline">{t("repay")}</button>
                            )}
                          </div>
                        </TableTd>
                      </TableTr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </div>
        )}

        {/* Positions Tab */}
        {panelTab === "positions" && (
          <div className="overflow-x-auto">
            <Table classNames={tableClassNames}>
              <thead>
                <TableTr>
                  <TableTh>{t("pair")}</TableTh>
                  <TableTh>{t("side")}</TableTh>
                  <TableTh>{t("size")}</TableTh>
                  <TableTh>{t("entryPrice")}</TableTh>
                  <TableTh>{t("markPrice")}</TableTh>
                  <TableTh>{t("leverage")}</TableTh>
                  <TableTh>Margin Used</TableTh>
                  <TableTh>Unrealized P&L</TableTh>
                  <TableTh>{t("action")}</TableTh>
                </TableTr>
              </thead>
              <tbody>
                {positionsLoading ? (
                  <TableTr><TableTd colSpan={9}><div className="py-8 flex justify-center"><Skeleton variant="table-row" count={3} columns={9} className="w-full" /></div></TableTd></TableTr>
                ) : !positionRows.length ? (
                  <TableTr>
                    <TableTd colSpan={9}>
                      <div className="py-10 flex items-center justify-center">
                        <p className="text-xs text-white/30">{t("noOpenMarginPositions")}</p>
                      </div>
                    </TableTd>
                  </TableTr>
                ) : (
                  positionRows.map((p: any, i: number) => {
                    const sideLabel = String(p.side ?? "");
                    const isLong = isBuy(sideLabel) || /long/i.test(sideLabel);
                    const rawPair = String(p.pair ?? p.symbol ?? "");
                    const pairText = rawPair || `${p.base ?? ""}/${p.quote ?? "USDT"}`;
                    const sizeVal = parseNum(p.quantity ?? p.size);
                    const entryPrice = parseNum(p.entryPrice ?? p.entry_price ?? p.price);
                    const markPrice = parseNum(p.markPrice ?? p.mark_price);
                    const leverageVal = parseNum(p.leverage) || 1;
                    const marginUsed = parseNum(p.marginUsed ?? p.margin_used ?? p.initialMargin ?? p.initial_margin ?? p.margin);
                    const pnlRaw = p.unrealizedPnl ?? p.unrealized_pnl ?? p.unrealized_pnl_quote ?? p.pnl;
                    const pnl = pnlRaw !== undefined && pnlRaw !== null
                      ? parseNum(pnlRaw)
                      : markPrice > 0 && entryPrice > 0 && sizeVal > 0
                        ? (isLong ? (markPrice - entryPrice) : (entryPrice - markPrice)) * sizeVal
                        : 0;
                    const id = p.id ?? p._id ?? p.position_id ?? `${pairText}-${sideLabel}-${i}`;
                    return (
                      <TableTr key={String(id)}>
                        <TableTd><span className="font-semibold text-white">{pairText}</span></TableTd>
                        <TableTd>
                          <span className={clsx("text-xs font-bold uppercase", isLong ? "text-success-6" : "text-error-1")}>
                            {sideLabel || (isLong ? "LONG" : "SHORT")}
                          </span>
                        </TableTd>
                        <TableTd><span className="text-white/90 tabular-nums">{sizeVal.toLocaleString("en-US", { maximumFractionDigits: 8 })}</span></TableTd>
                        <TableTd><span className="text-white/90 tabular-nums">{entryPrice.toLocaleString("en-US", { maximumFractionDigits: 8 })}</span></TableTd>
                        <TableTd><span className="text-white/90 tabular-nums">{markPrice > 0 ? markPrice.toLocaleString("en-US", { maximumFractionDigits: 8 }) : "—"}</span></TableTd>
                        <TableTd><span className="text-white/70">{leverageVal}x</span></TableTd>
                        <TableTd><span className="text-white/90 tabular-nums">{marginUsed > 0 ? marginUsed.toLocaleString("en-US", { maximumFractionDigits: 6 }) : "—"}</span></TableTd>
                        <TableTd>
                          <span className={clsx("tabular-nums font-semibold", pnl >= 0 ? "text-success-6" : "text-error-1")}>
                            {hideBalances ? "****" : `${pnl >= 0 ? "+" : "-"}${Math.abs(pnl).toLocaleString("en-US", { maximumFractionDigits: 4 })}`}
                          </span>
                        </TableTd>
                        <TableTd>
                          <button
                            type="button"
                            disabled={closingPosition}
                            onClick={() => closePosition(p)}
                            className="text-xs font-semibold text-error-1 hover:underline disabled:opacity-40"
                          >
                            {t("closePosition")}
                          </button>
                        </TableTd>
                      </TableTr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </div>
        )}

        {/* Borrow History Tab */}
        {panelTab === "borrow_history" && (
          <div className="overflow-x-auto">
            <Table classNames={tableClassNames}>
              <thead>
                <TableTr>
                  <TableTh>{t("asset")}</TableTh>
                  <TableTh>{t("amount")}</TableTh>
                  <TableTh>{t("interest")}</TableTh>
                  <TableTh>{t("status")}</TableTh>
                  <TableTh>{t("time")}</TableTh>
                </TableTr>
              </thead>
              <tbody>
                {borrowLoading ? (
                  <TableTr><TableTd colSpan={5}><div className="py-8 flex justify-center"><Skeleton variant="table-row" count={3} columns={5} className="w-full" /></div></TableTd></TableTr>
                ) : !borrowHistory?.length ? (
                  <TableTr>
                    <TableTd colSpan={5}>
                      <div className="py-10 flex items-center justify-center">
                        <p className="text-xs text-white/30">{t("noBorrowHistoryFound")}</p>
                      </div>
                    </TableTd>
                  </TableTr>
                ) : (
                  borrowHistory.map((o: any, i: number) => {
                    const borrowAmt = parseNum(o.principal ?? o.borrowAmount ?? o.amount ?? o.quantity ?? o.outstanding);
                    const interestAmt = parseNum(o.interest_accrued ?? o.interestAccrued ?? o.interest);
                    const statusLower = String(o.status ?? "pending").toLowerCase();
                    return (
                    <TableTr key={o.id ?? i}>
                      <TableTd><span className="font-semibold text-white">{o.base ?? o.coin ?? o.asset ?? o.symbol ?? "—"}</span></TableTd>
                      <TableTd><span className="text-white/90 tabular-nums">{hideBalances ? "****" : borrowAmt.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 8 })}</span></TableTd>
                      <TableTd><span className="text-white/70 tabular-nums">{hideBalances ? "****" : interestAmt.toLocaleString("en-US", { minimumFractionDigits: 4, maximumFractionDigits: 8 })}</span></TableTd>
                      <TableTd>
                        <span className={clsx(
                          "text-2xs font-bold px-2 py-0.5 rounded-full capitalize",
                          statusLower === "repaid" || statusLower === "completed" ? "bg-success-6/15 text-success-6" :
                                                                                    "bg-white/10 text-white/50"
                        )}>{o.status ?? "pending"}</span>
                      </TableTd>
                      <TableTd><span className="text-white/50 text-xs tabular-nums">{fmtDate(o.borrowed_at ?? o.borrowedAt ?? o.createdAt ?? o.created_at ?? o.time)}</span></TableTd>
                    </TableTr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </div>
        )}

        {/* Liquidation History Tab */}
        {panelTab === "liquidation_history" && (
          <div className="overflow-x-auto">
            <Table classNames={tableClassNames}>
              <thead>
                <TableTr>
                  <TableTh>{t("pair")}</TableTh>
                  <TableTh>{t("side")}</TableTh>
                  <TableTh>{t("size")}</TableTh>
                  <TableTh>{t("price")}</TableTh>
                  <TableTh>{t("time")}</TableTh>
                </TableTr>
              </thead>
              <tbody>
                {liquidationLoading ? (
                  <TableTr><TableTd colSpan={5}><div className="py-8 flex justify-center"><Skeleton variant="table-row" count={3} columns={5} className="w-full" /></div></TableTd></TableTr>
                ) : !liquidationHistory?.length ? (
                  <TableTr>
                    <TableTd colSpan={5}>
                      <div className="py-10 flex items-center justify-center">
                        <p className="text-xs text-white/30">{t("noLiquidationHistoryFound")}</p>
                      </div>
                    </TableTd>
                  </TableTr>
                ) : (
                  liquidationHistory.map((o: any, i: number) => {
                    const side = String(o.side ?? "").trim();
                    return (
                    <TableTr key={o.id ?? i}>
                      <TableTd><span className="font-semibold text-white">{pairLabel(o)}</span></TableTd>
                      <TableTd>
                        <span className={clsx(
                          "text-xs font-bold uppercase",
                          side ? (isBuy(o.side) || side.toLowerCase() === "long" ? "text-success-6" : "text-error-1") : "text-warning-1"
                        )}>
                          {side ? side.toUpperCase() : t("liquidated")}
                        </span>
                      </TableTd>
                      <TableTd><span className="text-white/90 tabular-nums">{hideBalances ? "****" : parseNum(o.size ?? o.amount ?? o.quantity).toLocaleString("en-US", { minimumFractionDigits: 2 })}</span></TableTd>
                      <TableTd><span className="text-white/90 tabular-nums">{parseNum(o.price).toLocaleString("en-US", { minimumFractionDigits: 2 })}</span></TableTd>
                      <TableTd><span className="text-white/50 text-xs tabular-nums">{fmtDate(o.createdAt ?? o.time)}</span></TableTd>
                    </TableTr>
                    );
                   })
                )}
              </tbody>
            </Table>
          </div>
        )}

        {/* Collateral Tab */}
        {panelTab === "collateral" && (
          <div className="p-4">
            <MarginCollateralView pair={pair} />
          </div>
        )}

        {/* Conditional Orders Tab */}
        {panelTab === "conditional" && (
          <div className="overflow-x-auto">
            <Table classNames={tableClassNames}>
              <thead>
                <TableTr>
                  <TableTh>Pair</TableTh>
                  <TableTh>Type / Side</TableTh>
                  <TableTh>Trigger Price</TableTh>
                  <TableTh>Limit Price</TableTh>
                  <TableTh>Qty</TableTh>
                  <TableTh>Status</TableTh>
                  <TableTh>{t("action")}</TableTh>
                </TableTr>
              </thead>
              <tbody>
                {conditionalLoading ? (
                  <TableTr><TableTd colSpan={7}><div className="py-8 flex justify-center"><Skeleton variant="table-row" count={3} columns={7} className="w-full" /></div></TableTd></TableTr>
                ) : conditionalRows.length === 0 ? (
                  <TableTr>
                    <TableTd colSpan={7}>
                      <div className="py-10 flex items-center justify-center">
                        <p className="text-xs text-white/30">No active margin conditional / TP-SL orders</p>
                      </div>
                    </TableTd>
                  </TableTr>
                ) : (
                  conditionalRows.map((o: any, idx: number) => {
                    const oid = String(o.id ?? o.order_id ?? o.orderId ?? "");
                    const status = String(o.status ?? "open").toLowerCase();
                    const isOpen = !["cancelled", "canceled", "triggered", "filled", "rejected", "expired", "completed", "executed"].includes(status);
                    return (
                      <TableTr key={oid || idx}>
                        <TableTd><span className="font-semibold text-white">{pairLabel(o)}</span></TableTd>
                        <TableTd>
                          <span className="text-xs font-semibold uppercase text-white/80">
                            {String(o.order_type ?? o.type ?? "TP/SL")} · {String(o.order_side ?? o.side ?? "—")}
                          </span>
                        </TableTd>
                        <TableTd><span className="font-mono text-white/90">{parseNum(o.trigger_price ?? o.triggerPrice).toLocaleString()}</span></TableTd>
                        <TableTd><span className="font-mono text-white/60">{o.limit_price ? parseNum(o.limit_price).toLocaleString() : "Market"}</span></TableTd>
                        <TableTd><span className="font-mono text-white/90">{parseNum(o.quantity).toLocaleString()}</span></TableTd>
                        <TableTd><span className="text-xs capitalize text-white/70">{o.status ? String(o.status).replace(/_/g, " ") : "open"}</span></TableTd>
                        <TableTd>
                          {isOpen ? (
                            <button
                              type="button"
                              disabled={!oid || cancellingConditional}
                              onClick={() => cancelConditional(oid)}
                              className="text-xs font-semibold text-error-1 hover:underline disabled:opacity-40"
                            >
                              Cancel
                            </button>
                          ) : (
                            <span className="text-xs text-white/30">—</span>
                          )}
                        </TableTd>
                      </TableTr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
}