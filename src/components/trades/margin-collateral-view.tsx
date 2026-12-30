"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import clsx from "clsx";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { readList } from "@/src/lib/api-response";
import { usePortfolioWs } from "@/src/hooks/use-portfolio-ws";
import { useBalanceCloakStore } from "@/src/stores/balance-cloak-store";
import { useUserStore } from "@/src/stores/user-store";
import { Skeleton } from "@/src/components/shared/skeleton";

const MIN_MARGIN_LEVEL = 1.3;

const num = (value: unknown): number => {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number(String(value).replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
};

const fmt = (value: number, maxDigits = 6) =>
  value.toLocaleString("en-US", { maximumFractionDigits: maxDigits });

interface CollateralRow {
  asset: string;
  netBalance: number;
  weight: string;
  usdValue: number;
  borrowableLimit: number;
}

export function MarginCollateralView({
  compact = false,
  pair,
}: {
  compact?: boolean;
  pair?: string;
}) {
  const t = useTranslations("Trading");
  const baseAsset = pair ? pair.split(/[\/_-]/)[0]?.toUpperCase() : undefined;
  const cloakEnabled = useBalanceCloakStore((s) => s.enabled);
  const legacyHide = useUserStore((s) => s.hideBalance);
  const hideBalances = cloakEnabled || legacyHide;

  const {
    coins: portfolio,
    marginAccount,
    balances,
    isLoading: portfolioLoading,
  } = usePortfolioWs({ coins: true, margin: true });

  const {
    data: collateralRows = [],
    isLoading: collateralLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: tradingKeys.marginCollateral,
    queryFn: () => tradingService.marginCollateral(),
    select: (res: any) => {
      const payload = res?.data ?? res;
      if (Array.isArray(payload?.assets)) return payload.assets as Record<string, any>[];
      if (Array.isArray(res?.assets)) return res.assets as Record<string, any>[];
      return readList<Record<string, any>>(res);
    },
    retry: false,
    throwOnError: false,
  });

  const totalAssetsUsd =
    num(marginAccount?.total_assets_usd ?? marginAccount?.totalAssetsUsd) ||
    num(balances?.margin?.inUsd);
  const totalLiabilitiesUsd = num(
    marginAccount?.total_liability_usd ??
      marginAccount?.totalLiabilitiesUsd ??
      marginAccount?.totalLiabilityUsd
  );
  const equityUsd =
    num(marginAccount?.equity_usd ?? marginAccount?.equityUsd ?? marginAccount?.equity) ||
    totalAssetsUsd;
  const maxLeverage =
    num(marginAccount?.max_leverage ?? marginAccount?.maxLeverage) || 3;

  const maxBorrowUsdFloor = Math.max(
    0,
    (totalAssetsUsd - MIN_MARGIN_LEVEL * totalLiabilitiesUsd) / (MIN_MARGIN_LEVEL - 1)
  );
  const maxBorrowUsdLeverage = Math.max(
    0,
    equityUsd * (maxLeverage - 1) - totalLiabilitiesUsd
  );
  const maxBorrowUsd = Math.min(maxBorrowUsdFloor, maxBorrowUsdLeverage);

  const rows = useMemo<CollateralRow[]>(() => {
    const collateralByAsset = new Map<string, Record<string, any>>();
    collateralRows.forEach((row) => {
      const name = String(row.asset ?? row.coin ?? row.symbol ?? "").toUpperCase();
      if (name) collateralByAsset.set(name, row);
    });

    const marginAssets = Array.isArray(marginAccount?.assets) ? marginAccount.assets : [];
    const marginByAsset = new Map<string, any>();
    marginAssets.forEach((asset) => {
      const name = String(asset.asset ?? "").toUpperCase();
      if (name) marginByAsset.set(name, asset);
    });

    const coinBySymbol = new Map<string, any>();
    (portfolio ?? []).forEach((coin: any) => {
      const name = String(coin.symbol ?? "").toUpperCase();
      if (name) coinBySymbol.set(name, coin);
    });

    const names = new Set<string>([
      ...marginByAsset.keys(),
      ...collateralByAsset.keys(),
    ]);

    return Array.from(names)
      .filter(Boolean)
      .map((name) => {
        const c = collateralByAsset.get(name);
        const marginAsset = marginByAsset.get(name);
        const coin = coinBySymbol.get(name);
        const price =
          num(c?.index_price) ||
          num(coin?.currencyPrice) ||
          num(coin?.usdPrice) ||
          num(coin?.price);
        const free = num(marginAsset?.free);
        const locked = num(marginAsset?.locked);
        const netBalance =
          c?.net_balance !== undefined
            ? num(c.net_balance)
            : num(marginAsset?.net_balance) || free + locked;
        const usdValue =
          c?.usd_value !== undefined
            ? num(c.usd_value)
            : c?.net_balance_usd !== undefined
              ? num(c.net_balance_usd)
              : netBalance * price;
        const weightRaw = c?.collateral_weight ?? c?.weight ?? marginAsset?.collateral_weight;
        return {
          asset: String(c?.asset ?? marginAsset?.asset ?? name),
          netBalance,
          weight: weightRaw !== undefined && weightRaw !== null && weightRaw !== "" ? String(weightRaw) : "—",
          usdValue,
          borrowableLimit: price > 0 ? maxBorrowUsd / price : 0,
        };
      });
  }, [collateralRows, marginAccount, portfolio, maxBorrowUsd]);

  const totalCollateralUsd = rows.reduce((sum, row) => sum + row.usdValue, 0) || totalAssetsUsd;
  const supportedAssets = useMemo(
    () =>
      (Array.isArray(marginAccount?.assets) ? marginAccount.assets : [])
        .map((asset: any) => String(asset?.asset ?? "").toUpperCase())
        .filter(Boolean),
    [marginAccount]
  );

  const loading = collateralLoading || portfolioLoading;

  if (loading) {
    return (
      <div className="flex flex-col gap-3">
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
          <Skeleton variant="text" width="120px" height="16px" />
          <Skeleton variant="text" width="90px" height="24px" />
        </div>
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
          <Skeleton variant="table-row" count={3} columns={5} className="w-full" />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-8 text-center">
        <p className="text-xs text-error-1">{t("collateralLoadFailed")}</p>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="rounded-lg border border-white/[0.08] px-3 py-1.5 text-2xs font-semibold text-white/80 transition-colors hover:bg-white/[0.05] disabled:opacity-40"
        >
          {t("retry")}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-3">
        <span className="text-2xs font-medium uppercase tracking-wide text-white/45">
          {t("totalCollateral")}
        </span>
        <span className="font-mono text-base font-bold tabular-nums text-white">
          {hideBalances ? "****" : `$${totalCollateralUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
        </span>
      </div>

      {supportedAssets.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-2xs font-medium uppercase tracking-wide text-white/40">
            {t("supportedAssets")}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {supportedAssets.map((asset) => (
              <span
                key={asset}
                className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-2xs font-semibold text-white/75"
              >
                {asset}
              </span>
            ))}
          </div>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-8 text-center">
          <p className="text-xs text-white/40">{t("noCollateralFound")}</p>
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="rounded-lg border border-white/[0.08] px-3 py-1.5 text-2xs font-semibold text-white/80 transition-colors hover:bg-white/[0.05] disabled:opacity-40"
          >
            {t("retry")}
          </button>
        </div>
      ) : (
        <div
          className={clsx(
            "overflow-x-auto rounded-xl border border-white/[0.06] bg-white/[0.02]",
            compact && "border-0 bg-transparent"
          )}
        >
          <table className={clsx("w-full border-collapse", compact ? "min-w-[420px] text-2xs" : "min-w-[560px] text-xs")}>
            <thead>
              <tr className="border-b border-white/[0.06] text-left text-white/40">
                <th className="px-3 py-2 font-medium">{t("asset")}</th>
                <th className="px-3 py-2 text-right font-medium">{t("netBalance")}</th>
                <th className="px-3 py-2 text-right font-medium">{t("haircutWeight")}</th>
                <th className="px-3 py-2 text-right font-medium">{t("collateralUsd")}</th>
                <th className="px-3 py-2 text-right font-medium">{t("borrowableLimit")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.asset}
                  className={clsx(
                    "border-b border-white/[0.04] last:border-0",
                    baseAsset && row.asset.toUpperCase() === baseAsset && "bg-primary/[0.06]"
                  )}
                >
                  <td className="px-3 py-2.5 font-semibold text-white">{row.asset}</td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-white/85">
                    {hideBalances ? "****" : fmt(row.netBalance)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-white/65">
                    {row.weight}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-white/85">
                    {hideBalances
                      ? "****"
                      : `$${row.usdValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums text-primary">
                    {hideBalances ? "****" : fmt(row.borrowableLimit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
