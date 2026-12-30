"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsList, TabsTab, Button, Select } from "@mantine/core";
import { useTranslations } from "next-intl";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { normalizeBorrowRows, summarizeRepayment } from "@/src/lib/margin-repay";
import { successNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { readList } from "@/src/lib/api-response";
import { MdWarning, MdInfoOutline } from "react-icons/md";
import clsx from "clsx";
import { usePortfolioWs } from "@/src/hooks/use-portfolio-ws";
import { openTradeOrderConfirmation } from "./trade-order-confirmation-modal";
import { useTradeConfirmations } from "@/src/hooks/use-trade-confirmations";

// Mirror of the backend constant: minBorrowMarginLevel = 1.3
const MIN_MARGIN_LEVEL = 1.3;

// Debt amounts can be arbitrarily small (accrued interest), so never quantize
// the repayable cap to a coarse precision that could round it down to zero.
const AMOUNT_DISPLAY_DECIMALS = 8;

const floorTo = (value: number, decimals = AMOUNT_DISPLAY_DECIMALS) => {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.floor(value * factor) / factor;
};

// Round UP to favor the protocol so displayed debt/repay caps never fall short
// of the higher-precision backend debt when the user enters the full amount.
const ceilTo = (value: number, decimals = AMOUNT_DISPLAY_DECIMALS) => {
  if (!Number.isFinite(value) || value <= 0) return 0;
  const factor = 10 ** decimals;
  return Math.ceil(value * factor - 1e-12) / factor;
};

// Render a number as a plain decimal string (no exponent) for the input/MAX.
const toPlainAmount = (value: number) => {
  if (!Number.isFinite(value) || value <= 0) return "";
  const str = String(value);
  if (!/[eE]/.test(str)) return str;
  return value.toFixed(20).replace(/0+$/, "").replace(/\.$/, "");
};

export const MarginBorrowRepayModal = ({ pair, tradeMode = "isolated", onClose, initialTab = "borrow", initialAsset }: { pair: string; tradeMode?: "cross" | "isolated"; onClose: () => void; initialTab?: "borrow" | "repay"; initialAsset?: string }) => {
  const t = useTranslations("Trading");
  const [activeTab, setActiveTab] = useState(initialTab);
  const [amount, setAmount] = useState<string>("");
  
  // Handle both "BTC/USDT" and "BTC_USDT" formats
  const delimiter = pair.includes("/") ? "/" : "_";
  const [base, quote] = pair.split(delimiter);
  
  const [selectedAsset, setSelectedAsset] = useState<string>(initialAsset ?? quote);

  const queryClient = useQueryClient();
  const { isEnabled: isConfirmationEnabled } = useTradeConfirmations();

  // Margin screens need the per-coin holdings (asset price + margin balance),
  // the margin account (borrowed/equity/leverage caps) and the derived margin
  // balance. This is the only surface that asks for all three.
  const { coins: portfolioResponse, refreshBalances, marginAccount, balances } = usePortfolioWs({
    coins: true,
    margin: true,
  });

  const parseNum = (val: any) => {
    if (!val) return 0;
    const num = parseFloat(String(val).replace(/,/g, ""));
    return isNaN(num) ? 0 : num;
  };

  const selectedAssetData = portfolioResponse?.find((a: any) => a.symbol === selectedAsset);
  const assetPrice = selectedAssetData ? parseNum(selectedAssetData.currencyPrice) || 1 : 1;
  const marginBalance = selectedAssetData ? parseNum(selectedAssetData.marginBalance) : 0;

  const marginAssetData = marginAccount?.assets?.find(
    (a) => String(a.asset).toUpperCase() === selectedAsset.toUpperCase()
  );
  const accountDebt = marginAssetData
    ? parseNum(marginAssetData.borrowed) + parseNum(marginAssetData.interest)
    : 0;

  // The margin account response does not always carry isolated/funded debt
  // (e.g. isolated USDT borrow against BTC/USDT can report borrowed=0), so
  // fall back to active borrow records from the borrow history endpoint.
  const { data: borrowHistory = [] } = useQuery({
    queryKey: tradingKeys.marginBorrowHistory,
    queryFn: () => tradingService.marginBorrowHistory(),
    select: (res: unknown) => readList<Record<string, any>>(res),
    retry: false,
    throwOnError: false,
  });

  const normalizePair = (value: unknown) =>
    String(value ?? "").replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const terminalStatuses = new Set([
    "REPAID",
    "DONE",
    "COMPLETED",
    "PAID",
    "CANCELLED",
    "CANCELED",
    "CLOSED",
    "FAILED",
  ]);

  const relevantBorrowHistory = borrowHistory.filter((record) => {
    const type = String(record.type ?? record.category ?? "").toLowerCase();
    if (type.includes("repay") || type.includes("interest")) return false;

    const statuses = [record.status, record.orderStatus, record.order_status]
      .map((s) => String(s ?? "").trim().toUpperCase())
      .filter(Boolean);
    if (statuses.some((s) => terminalStatuses.has(s))) return false;

    const recordMode = String(record.mode ?? "").toLowerCase();
    if (recordMode) {
      if (tradeMode === "isolated" && recordMode !== "isolated") return false;
      if (tradeMode === "cross" && recordMode === "isolated") return false;
    }

    if (tradeMode === "isolated") {
      const recordPair = record.pair ?? record.symbol;
      if (recordPair && normalizePair(recordPair) !== normalizePair(pair)) return false;
    }

    const assetCandidates = [
      record.asset,
      record.coin,
      record.borrowAsset,
      record.borrow_asset,
      record.base,
    ]
      .filter(Boolean)
      .map((value) => String(value).toUpperCase());
    if (
      assetCandidates.length > 0 &&
      !assetCandidates.includes(selectedAsset.toUpperCase())
    ) {
      return false;
    }

    return true;
  });

  const historyDebt = relevantBorrowHistory.reduce((sum, record) => {
    const outstanding =
      parseNum(record.outstandingAmount ?? record.outstanding_amount) ||
      parseNum(record.borrowAmount ?? record.borrow_amount ?? record.amount ?? record.quantity) +
        parseNum(record.interestAccrued ?? record.interest_accrued ?? record.interest);
    return sum + (outstanding > 0 ? outstanding : 0);
  }, 0);

  const currentBorrowed =
    tradeMode === "isolated"
      ? historyDebt > 0
        ? historyDebt
        : accountDebt
      : accountDebt > 0
        ? accountDebt
        : historyDebt;
  const currentPrincipal = marginAssetData ? parseNum(marginAssetData.borrowed) : 0;
  const currentInterest = marginAssetData ? parseNum(marginAssetData.interest) : 0;
  
  // Real-time backend constraints
  const fallbackTotalUsd = parseNum(balances?.margin?.inUsd ?? "0");
  const totalAssetsUsd = marginAccount && parseNum(marginAccount.total_assets_usd ?? marginAccount.totalAssetsUsd) > 0 ? parseNum(marginAccount.total_assets_usd ?? marginAccount.totalAssetsUsd) : fallbackTotalUsd;
  const totalLiabilitiesUsd = marginAccount ? parseNum(marginAccount.total_liability_usd ?? marginAccount.totalLiabilitiesUsd ?? marginAccount.totalLiabilityUsd) : 0;
  const equityUsd = marginAccount && parseNum(marginAccount.equity_usd ?? marginAccount.equityUsd ?? marginAccount.equity) > 0 ? parseNum(marginAccount.equity_usd ?? marginAccount.equityUsd ?? marginAccount.equity) : fallbackTotalUsd;
  const maxLeverage = marginAccount && parseNum(marginAccount.max_leverage ?? marginAccount.maxLeverage) > 0 ? parseNum(marginAccount.max_leverage ?? marginAccount.maxLeverage) : 3;

  // 1. Margin Level Floor Cap (1.3)
  // Projected Level = (TotalAssets + borrow) / (TotalLiabilities + borrow) >= 1.3
  // borrow <= (TotalAssets - 1.3 * TotalLiabilities) / 0.3
  const maxBorrowUsdMarginFloor = Math.max(0, (totalAssetsUsd - MIN_MARGIN_LEVEL * totalLiabilitiesUsd) / (MIN_MARGIN_LEVEL - 1));

  // 2. Leverage Cap
  // maxBorrow = equity * (maxLeverage - 1)
  // borrow <= maxBorrow - TotalLiabilities
  const maxBorrowUsdLeverage = Math.max(0, equityUsd * (maxLeverage - 1) - totalLiabilitiesUsd);

  // Take the most restrictive cap in USD, convert back to Asset
  const maxBorrowUsd = Math.min(maxBorrowUsdMarginFloor, maxBorrowUsdLeverage);
  const maxBorrowable = Math.floor((maxBorrowUsd / assetPrice) * 1e6) / 1e6;

  // Max repayable is the smaller of: free balance vs total debt rounded UP to
  // display precision so entering the shown Current Debt clears the full balance
  // in one shot (the backend caps actual debit at total_owed).
  const repayableDebtCap = ceilTo(currentBorrowed);
  const maxRepayable = Math.min(marginBalance, repayableDebtCap);

  // Floor free balance so the user cannot enter more than they hold; ceil debt
  // so displayed debt >= true backend debt.
  const formatAssetAmount = (value: number) =>
    floorTo(value).toLocaleString("en-US", { maximumFractionDigits: AMOUNT_DISPLAY_DECIMALS });
  const formatDebtAmount = (value: number) =>
    ceilTo(value).toLocaleString("en-US", { maximumFractionDigits: AMOUNT_DISPLAY_DECIMALS });

  const enteredAmount = parseNum(amount);

  // Projected margin level after borrow
  const borrowValueUSD = enteredAmount * assetPrice;
  const projectedAssets = totalAssetsUsd + borrowValueUSD;
  const projectedLiabilities = totalLiabilitiesUsd + borrowValueUSD;
  const projectedMarginLevel = projectedLiabilities > 0 ? projectedAssets / projectedLiabilities : null;

  const isBorrowTab = activeTab === "borrow";

  // Check if we have no collateral, or if margin level is below minimum
  const borrowRows = !isBorrowTab ? normalizeBorrowRows(relevantBorrowHistory, selectedAsset) : [];
  const repaySummary = !isBorrowTab
    ? summarizeRepayment(
        borrowRows.length > 0
          ? borrowRows
          : currentBorrowed > 0
            ? [{ asset: selectedAsset, principal: currentPrincipal, interest: currentInterest, status: "open" }]
            : [],
        Math.min(Math.max(enteredAmount, 0), maxRepayable)
      )
    : null;
  const noCollateral = isBorrowTab && totalAssetsUsd === 0 && marginBalance === 0;
  const exceedsMax    = isBorrowTab ? enteredAmount > maxBorrowable : enteredAmount > maxRepayable;
  const borrowInvalid = noCollateral || exceedsMax || !enteredAmount || enteredAmount <= 0;
  const repayInvalid  = !isBorrowTab && (!enteredAmount || enteredAmount <= 0 || enteredAmount > maxRepayable);

  const invalidateMarginCaches = () => {
    refreshBalances();
    queryClient.invalidateQueries({ queryKey: ["portfolio"] });
    queryClient.invalidateQueries({ queryKey: ["margin-balance"] });
    queryClient.invalidateQueries({ queryKey: ["balance"] });
    queryClient.invalidateQueries({ queryKey: ["margin-account"] });
    queryClient.invalidateQueries({ queryKey: ["margin-positions"] });
    queryClient.invalidateQueries({ queryKey: tradingKeys.marginBorrowHistory });
    queryClient.invalidateQueries({ queryKey: tradingKeys.marginCollateral });
    queryClient.invalidateQueries({ queryKey: tradingKeys.marginSettings });
    queryClient.invalidateQueries({ queryKey: ["margin-transactions"] });
    queryClient.invalidateQueries({ queryKey: ["margin-capital-flow"] });
  };

  const { mutate: handleBorrow, isPending: borrowLoading } = useMutation({
    mutationFn: async () => {
      const res = await tradingService.borrowMargin({
        asset: selectedAsset,
        amount: enteredAmount,
        symbol: `${base}/${quote}`.toUpperCase(),
      });
      // Some backends return 200 but with a non-success status/message in the body
      if (res?.status === false || res?.success === false) {
        const errorMsg = res?.error || res?.message || res?.data?.message || res?.data?.error || t("borrowFailed");
        throw new Error(errorMsg);
      }
      return res;
    },
    onSuccess: (_res) => {
      successNotification(t("borrowedSuccessfully", { amount, asset: selectedAsset }));
      // Immediate refresh
      invalidateMarginCaches();
      // Delayed refresh to catch async backend processing
      setTimeout(() => {
        invalidateMarginCaches();
      }, 2000);
      setAmount("");
      onClose();
    },
    onError: (e) => errorMessageHandler(e),
  });

  const { mutate: handleRepay, isPending: repayLoading } = useMutation({
    mutationFn: async () => {
      const res = await tradingService.repayMargin({
        asset: selectedAsset,
        amount: enteredAmount,
        symbol: `${base}/${quote}`.toUpperCase(),
      });
      if (res?.status === false || res?.success === false) {
        const errorMsg = res?.error || res?.message || res?.data?.message || res?.data?.error || t("repayFailed");
        throw new Error(errorMsg);
      }
      return res;
    },
    onSuccess: (_res) => {
      successNotification(t("repaidSuccessfully", { amount, asset: selectedAsset }));
      invalidateMarginCaches();
      setTimeout(() => {
        invalidateMarginCaches();
      }, 2000);
      setAmount("");
      onClose();
    },
    onError: (e) => errorMessageHandler(e),
  });

  const submit = () => {
    if (isBorrowTab) handleBorrow();
    else handleRepay();
  };

  const requestConfirm = () => {
    if (!isConfirmationEnabled("autoBorrowRepayMargin")) {
      submit();
      return;
    }

    openTradeOrderConfirmation({
      title: isBorrowTab ? t("confirmBorrow") : t("confirmRepay"),
      description: isBorrowTab
        ? t("reviewAmountBeforeBorrowing")
        : t("reviewAmountBeforeRepaying"),
      rows: [
        { label: t("account"), value: tradeMode === "cross" ? t("crossMargin") : t("isolatedMargin") },
        { label: t("asset"), value: selectedAsset },
        { label: t("action"), value: isBorrowTab ? t("borrow") : t("repay") },
        {
          label: t("amount"),
          value: `${enteredAmount.toLocaleString("en-US", { maximumFractionDigits: 6 })} ${selectedAsset}`,
        },
        ...(!isBorrowTab && repaySummary ? [
          { label: t("appliedToInterest"), value: `${repaySummary.appliedInterest.toLocaleString("en-US", { maximumFractionDigits: 8 })} ${selectedAsset}` },
          { label: t("appliedToPrincipal"), value: `${repaySummary.appliedPrincipal.toLocaleString("en-US", { maximumFractionDigits: 8 })} ${selectedAsset}` },
          { label: t("projectedRemainingDebt"), value: `${repaySummary.projectedDebt.toLocaleString("en-US", { maximumFractionDigits: 8 })} ${selectedAsset}` },
        ] : []),      ],
      warning: isBorrowTab
        ? t("borrowedFundsAccrueInterest")
        : undefined,
      confirmLabel: isBorrowTab ? t("confirmBorrowAction") : t("confirmRepayAction"),
      onConfirm: submit,
    });
  };

  const isPending = borrowLoading || repayLoading;

  return (
    <div className="flex flex-col gap-4">
      <Tabs
        value={activeTab}
        onChange={(v) => { setActiveTab((v as "borrow" | "repay") ?? "borrow"); setAmount(""); }}
        classNames={{
          tab: "text-sm font-semibold !text-white/40 data-[active]:!text-primary !border-0",
          list: "flex items-center gap-4 border-b border-white/[0.06] mb-2 pb-2",
        }}
      >
        <TabsList>
          <TabsTab value="borrow">{t("borrow")}</TabsTab>
          <TabsTab value="repay">{t("repay")}</TabsTab>
        </TabsList>
      </Tabs>

      {/* Asset Selector */}
      <div className="flex flex-col gap-1.5">
        <label className="text-xs text-white/50">{t("asset")}</label>
        {tradeMode === "isolated" ? (
          <div className="flex bg-white/[0.03] border border-white/[0.06] rounded-lg p-1">
            <button
              onClick={() => { setSelectedAsset(quote); setAmount(""); }}
              className={clsx(
                "flex-1 text-sm font-semibold py-2 rounded-md transition-all",
                selectedAsset === quote ? "bg-white/10 text-white" : "text-white/40 hover:text-white/70"
              )}
            >
              {quote}
            </button>
            <button
              onClick={() => { setSelectedAsset(base); setAmount(""); }}
              className={clsx(
                "flex-1 text-sm font-semibold py-2 rounded-md transition-all",
                selectedAsset === base ? "bg-white/10 text-white" : "text-white/40 hover:text-white/70"
              )}
            >
              {base}
            </button>
          </div>
        ) : (
          <Select
            data={Array.from(new Set(portfolioResponse?.map((c: any) => c.symbol) || [])).map((sym) => ({
              value: String(sym),
              label: String(sym),
            }))}
            value={selectedAsset}
            onChange={(val) => {
              if (val) {
                setSelectedAsset(val);
                setAmount("");
              }
            }}
            searchable
            classNames={{
              input: "bg-white/[0.03] border-white/[0.06] text-white hover:border-white/[0.12] focus:border-primary/50 text-sm font-semibold h-11",
              dropdown: "bg-[#13151c] border-white/[0.06]",
              option: "hover:bg-white/[0.04] text-white text-sm data-[checked]:bg-primary/20 data-[checked]:text-primary",
            }}
          />
        )}
      </div>

      {/* No-collateral warning (borrow tab only) */}
      {noCollateral && (
        <div className="flex items-start gap-2 bg-[#f3ba2f]/10 border border-[#f3ba2f]/20 rounded-lg px-3 py-2.5">
          <MdWarning className="text-[#f3ba2f] mt-0.5 shrink-0" size={15} />
          <p className="text-micro text-[#f3ba2f]/90 leading-relaxed">
            {t("noCollateralInMarginWallet")} <strong>{t("transfer")}</strong> {t("moveFundsFromSpotWallet")}
          </p>
        </div>
      )}

      {/* Info row: collateral & max borrow (borrow tab only, has collateral) */}
      {isBorrowTab && totalAssetsUsd > 0 && (
        <div className="flex flex-col gap-1 bg-white/[0.02] border border-white/[0.05] rounded-lg px-3 py-2.5">
          <div className="flex justify-between text-micro">
            <span className="text-white/40">{t("totalMarginCollateral")}</span>
            <span className="font-mono text-white/80">${totalAssetsUsd.toLocaleString("en-US", { maximumFractionDigits: 2 })}</span>
          </div>
          <div className="flex justify-between text-micro">
            <span className="text-white/40 flex items-center gap-1">
              {t("maxBorrowable")}
              <MdInfoOutline size={11} className="opacity-50" title={t("maxBorrowableHint", { leverage: maxLeverage })} />
            </span>
            <span className="font-mono text-primary font-semibold">
              {maxBorrowable > 0 ? maxBorrowable.toLocaleString("en-US", { maximumFractionDigits: 6 }) : "0.00"} {selectedAsset}
            </span>
          </div>
        </div>
      )}

      {/* Info row: current debt & max repay (repay tab only) */}
      {!isBorrowTab && (
        <div className="flex flex-col gap-1 bg-white/[0.02] border border-white/[0.05] rounded-lg px-3 py-2.5">
          <div className="flex justify-between text-micro">
            <span className="text-white/40">{t("currentDebt")}</span>
            <span className="font-mono text-white/80">{formatDebtAmount(currentBorrowed)} {selectedAsset}</span>
          </div>
          <div className="flex justify-between text-micro">
            <span className="text-white/40">{t("freeBalance")}</span>
            <span className="font-mono text-white/80">{formatAssetAmount(marginBalance)} {selectedAsset}</span>
          </div>
        </div>
      )}

      {/* Amount Input */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs text-white/50">{t("amount")}</label>
          {!isBorrowTab && (
            <span className="text-2xs text-white/40">
              {t("balanceLabel", { balance: formatAssetAmount(marginBalance), asset: selectedAsset })}
            </span>
          )}
        </div>
        <div className={clsx(
          "flex items-center bg-white/[0.03] border rounded-lg px-3 h-12 transition-colors",
          exceedsMax ? "border-red-500/50" : "border-white/[0.06] focus-within:border-primary/50"
        )}>
          <input
            type="number"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            min={0}
            max={isBorrowTab ? maxBorrowable : maxRepayable}
            disabled={noCollateral && isBorrowTab}
            className="flex-1 bg-transparent border-none outline-none text-white text-sm font-mono disabled:opacity-40"
          />
          <div className="flex items-center gap-2">
            <button
              onClick={() => setAmount(toPlainAmount(isBorrowTab ? maxBorrowable : maxRepayable))}
              disabled={(isBorrowTab && noCollateral) || (isBorrowTab && maxBorrowable === 0) || (!isBorrowTab && maxRepayable === 0)}
              className="text-2xs text-primary font-bold hover:text-primary/80 disabled:opacity-30"
            >
              MAX
            </button>
            <span className="text-xs text-white/40 font-semibold">{selectedAsset}</span>
          </div>
        </div>

        {/* Validation messages */}
        {exceedsMax && (
          <p className="text-micro text-red-400 px-1 flex items-center gap-1">
            <MdWarning size={12} />
            {isBorrowTab
              ? t("exceedsMaxBorrowable", { amount: maxBorrowable.toLocaleString("en-US", { maximumFractionDigits: 6 }), asset: selectedAsset })
              : t("exceedsMaxRepayable", { amount: formatAssetAmount(maxRepayable), asset: selectedAsset })}
          </p>
        )}
      </div>

      {/* Projected Margin Level (borrow tab, valid amount, has collateral) */}
      {isBorrowTab && projectedMarginLevel !== null && enteredAmount > 0 && !exceedsMax && totalAssetsUsd > 0 && (
        <div className="flex justify-between items-center px-3 py-2 bg-white/[0.02] rounded-lg border border-white/[0.05] text-micro">
          <span className="text-white/40">{t("projectedMarginLevel")}</span>
          <span className={clsx(
            "font-mono font-semibold",
            projectedMarginLevel >= 2 ? "text-green-400" :
            projectedMarginLevel >= 1.5 ? "text-[#f3ba2f]" : "text-red-400"
          )}>
            {projectedMarginLevel.toFixed(2)}x
            {projectedMarginLevel >= 2 ? ` ✓ ${t("safe")}` :
             projectedMarginLevel >= 1.5 ? ` ⚠ ${t("caution")}` : ` ✗ ${t("risky")}`}
          </span>
        </div>
      )}

        <div className="flex gap-3 pt-2">
        <Button variant="default" fullWidth onClick={onClose} size="md" className="border-white/10 hover:bg-white/5 font-semibold">
          {t("cancel")}
        </Button>
        <Button
          fullWidth
          size="md"
          className="bg-primary hover:bg-primary/90 text-black font-semibold"
          disabled={isBorrowTab ? borrowInvalid : repayInvalid}
          loading={isPending}
          onClick={requestConfirm}
        >
          {isBorrowTab ? t("confirmBorrowAction") : t("confirmRepayAction")}
        </Button>
      </div> 
      {noCollateral && (
        <p className="text-center text-micro text-white/30">
          {t("closeModalAndClick")} <span className="text-primary font-semibold">{t("transfer")}</span> {t("toAddCollateral")}
        </p>
      )}
    </div>
  );
};
