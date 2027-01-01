"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Copy } from "@/src/components/shared/copy";
import {
  Accordion,
  AccordionControl,
  AccordionItem,
  AccordionPanel,
  Button,
  LoadingOverlay,
  NumberInput,
  Popover,
  PopoverDropdown,
  PopoverTarget,
  Table,
  TableTbody,
  TableTd,
  TableTh,
  TableThead,
  TableTr,
  Skeleton as MantineSkeleton,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { MdKeyboardArrowRight, MdKeyboardArrowDown, MdOutlineHelp, MdOutlineSendToMobile } from "react-icons/md";
import { FaAddressBook } from "react-icons/fa6";
import { TokenNetworkModal } from "@/src/components/transactions/token-network-modal";
import { TransactionDetailsModal } from "@/src/components/transactions/transaction-details-modal";
import { WhitelistedAddressPickerModal } from "@/src/components/transactions/whitelisted-address-picker-modal";
import { MethodSelectModal } from "@/src/components/shared/method-select-modal";
import { Send } from "@/src/components/icons/send";
import { Transfer } from "@/src/components/icons/transfer";
import { useWithdrawal } from "@/src/hooks/use-withdrawal";
import { useDisclosure } from "@mantine/hooks";
import { InlineLoading } from "@/src/components/shared/inline-loading";
import { BalanceNotice } from "@/src/components/shared/balance-notice";
import { WalletDropdown } from "@/src/components/assets/wallet-dropdown";
import { assetKeys, asset } from "@/src/services/asset";
import { usePortfolioWs } from "@/src/hooks/use-portfolio-ws";
import { isAssetRestricted } from "@/src/lib/account-restrictions";
import { useQuery } from "@tanstack/react-query";
import { truncateCryptoAddress, isZeroAddress } from "@/src/utils/truncate-address";
import { useInfiniteList } from "@/src/hooks/use-infinite-list";
import { InfiniteScrollTrigger } from "@/src/components/shared/infinite-scroll-trigger";
import { IoMdInformationCircleOutline } from "react-icons/io";
import { PageSuspense } from "@/src/components/shared/page-suspense";
import { WithdrawalSkeleton } from "@/src/components/skeletons/orders";
import {
  parseWhitelistAddresses,
  truncateWhitelistAddress,
  validateWhitelistAddress,
} from "@/src/lib/whitelist";
import { fmtDate, parseDate } from "@/src/components/orders/orders-shared";

const faqs = [
  {
    question: "How long does a withdrawal take?",
    answer: "Withdrawals are typically processed within 1–5 minutes, depending on network congestion and verification requirements.",
  },
  {
    question: "What are the fees for withdrawing assets?",
    answer: "Network fees vary by asset and chain. The exact fee is displayed before you confirm the withdrawal. Fees are deducted from the withdrawn amount.",
  },
  {
    question: "Why is my withdrawal request under review or delayed?",
    answer: "Large or unusual withdrawals may trigger additional security checks. This is to protect your account. Please allow up to 24 hours for review.",
  },
  {
    question: "Can I cancel a withdrawal?",
    answer: "Withdrawals that are already submitted to the blockchain cannot be cancelled. If your withdrawal is still in 'Pending' status due to review, please contact support.",
  },
  {
    question: "What if my withdrawal isn't credited?",
    answer: "Ensure you provided the correct address and network. If the transaction hash is confirmed on the blockchain but not credited by the recipient, please contact the relevant platform's support.",
  },
];

const StepBadge = ({ num }: { num: number }) => (
  <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-white text-xs font-bold shrink-0 shadow-[0_0_10px_rgba(77,119,240,0.4)]">
    {num}
  </div>
);

const InfoTooltip = ({ label }: { label: string }) => (
  <Tooltip withArrow multiline w={220} arrowSize={8} color="#181a20" label={label}
    classNames={{ tooltip: "!text-xs !font-medium !border !border-white/[0.08]" }}>
    <span className="cursor-help text-white/30 hover:text-white/60 transition-colors">
      <IoMdInformationCircleOutline size={14} />
    </span>
  </Tooltip>
);

const StatusBadge = ({ status }: { status: string }) => {
  const styles: Record<string, string> = {
    completed: "text-success-6 bg-success-6/10",
    pending: "text-warning-1 bg-warning-1/10",
    failed: "text-error-1 bg-error-1/10",
  };
  const key = status?.toLowerCase();
  return (
    <span className={`px-2 py-1 w-fit text-xs font-bold rounded-md uppercase tracking-wider ${styles[key] ?? "text-white/50 bg-white/[0.04]"}`}>
      {status}
    </span>
  );
};

const inputClass =
  "!bg-white/[0.03] !border !border-white/[0.08] hover:!border-white/[0.18] focus:!border-primary/60 focus:!shadow-[0_0_10px_rgba(77,119,240,0.12)] !rounded-xl !h-[56px] !text-white !text-sm !transition-all !duration-200 placeholder:!text-white/20";

function WithdrawalInner() {
  const t = useTranslations("Transactions");
  const {
    selectedCoin,
    form,
    selectedNetwork,
    setSelectedCoin,
    setSelectedNetwork,
    handleWithdrawal,
    emailVerificationLoading,
    withdrawalPending,
    withdrawableAmountAfterNetworkFee,
    networkFee,
    withdrawalFee,
    withdrawalFeeUsd,
    gasFee,
    gasFeeUsd,
    platformNetworkFee,
    networkFeeKnown,
    networkFeeLoading,
    minimumWithdrawal,
    minimumWithdrawalUsd,
    maxWithdrawal,
    maxWithdrawalUsd,
    withdrawalLimits,
    withdrawalLimitsLoading,
    walletType,
    setWalletType,
    sourceWallet,
    setSourceWallet,
    withdrawalWalletLoading,
    resolvedWalletId,
  } = useWithdrawal();

  const { coins: portfolio, isLoading: portfolioLoading, notice: portfolioNotice } = usePortfolioWs({ coins: true });

  // Per-asset balance for the selected coin, in coin units
  const coinPortfolio = selectedCoin?.symbol
    ? portfolio?.find((p: any) => p.symbol?.toUpperCase() === selectedCoin.symbol?.toUpperCase())
    : undefined;
  const assetBalance = sourceWallet === "spot"
    ? parseFloat(coinPortfolio?.spotBalance ?? "0")
    : parseFloat(coinPortfolio?.fundingBalance ?? "0");
  const assetBalanceLoading = portfolioLoading;
  const assetRestricted = isAssetRestricted(coinPortfolio);

  const limit = 30;
  const transactionType = "withdrawal" as const;

  const { data: supportedTokens } = useQuery({
    queryKey: assetKeys.supportedTokensKey(""),
    queryFn: () => asset.fetchSupportedTokens(),
    select: (res: any) => Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []), // GUARANTEE ARRAY
  });

  const {
    items: history,
    isPending: historyLoading,
    isFetchingNextPage,
    hasNextPage,
    loadedCount,
    isError: historyError,
    refetch: refetchHistory,
    fetchNextPage,
  } = useInfiniteList({
    queryKey: assetKeys.transactionHistoryList({ transactionType }),
    limit,
    filters: { transaction_type: transactionType },
    fetchPage: (params) => asset.transactionHistory(params),
  });

  const [picker, setPicker] = useState<"coin" | "network" | null>(null);
  const [selectedTransaction, setSelectedTransaction] = useState<any | null>(null);
  // Withdrawal method picked right after coin + network, before the address step.
  const [withdrawMethod, setWithdrawMethod] = useState<"onchain" | null>(null);
  const [methodModalOpened, { open: openMethodModal, close: closeMethodModal }] = useDisclosure(false);
  const [whitelistModalOpened, { open: openWhitelistModal, close: closeWhitelistModal }] = useDisclosure(false);
  const router = useRouter();
  const selectedWhitelistChain =
    selectedNetwork?.blockchain || selectedNetwork?.symbol || "";

  const {
    data: whitelistedAddresses = [],
    isLoading: whitelistLoading,
    isError: whitelistError,
    refetch: refetchWhitelist,
  } = useQuery({
    queryKey: assetKeys.whitelistedWithdrawalAddresses(selectedWhitelistChain),
    queryFn: async () => {
      const response = await asset.whitelistedWithdrawalAddresses(selectedWhitelistChain);
      if (
        response &&
        typeof response === "object" &&
        (("error" in response && response.error) ||
          ("success" in response && response.success === false))
      ) {
        throw new Error(
          "error" in response && response.error
            ? String(response.error)
            : "Unable to load whitelisted withdrawal addresses."
        );
      }
      return parseWhitelistAddresses(response);
    },
    enabled: !!selectedWhitelistChain,
  });

  const selectedChainNames = [
    selectedNetwork?.blockchain,
    selectedNetwork?.symbol,
    selectedNetwork?.name,
  ]
    .filter(Boolean)
    .map((chain) => String(chain).toLowerCase());

  // Whitelisted addresses sit in a cooling period after being added: the
  // backend sends isActive: false with a future activatesAt. Show those too
  // (disabled, with their activation time) — hiding them made a second SOL
  // address look like it was missing.
  const now = Date.now();
  const addressesForNetwork = whitelistedAddresses
    .filter(
      ({ chain }) => !chain || selectedChainNames.includes(chain.toLowerCase())
    )
    .map((entry) => {
      const activationTime = entry.activatesAt ? Date.parse(entry.activatesAt) : NaN;
      const pending =
        entry.isActive === false &&
        (!Number.isFinite(activationTime) || activationTime > now);
      return {
        ...entry,
        pending,
        pendingLabel: Number.isFinite(activationTime)
          ? `Activates ${new Date(activationTime).toLocaleString(undefined, {
              month: "short",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}`
          : "Pending activation",
      };
    });
  const selectedWhitelistedEntry = addressesForNetwork.find(
    ({ address }) =>
      form.values.address &&
      address.toLowerCase() === form.values.address.toLowerCase()
  );

  const pendingEntry = addressesForNetwork.find(
    ({ address, pending }) =>
      pending &&
      form.values.address &&
      address.toLowerCase() === form.values.address.toLowerCase()
  );

  const trimmedAddress = form.values.address.trim();
  const addressError = !trimmedAddress
    ? "Recipient address is required"
    : selectedNetwork?.symbol
      ? pendingEntry
        ? "This address is still within its activation window"
        : isZeroAddress(trimmedAddress)
          ? "Recipient address is invalid"
          : validateWhitelistAddress(trimmedAddress, selectedNetwork.symbol)
      : null;

  const amountError =
    +form.values.amount > assetBalance
      ? "Amount exceeds your available balance"
      : minimumWithdrawal > 0 && +form.values.amount < minimumWithdrawal
      ? `Minimum withdrawal is ${minimumWithdrawal.toFixed(6)} ${selectedCoin?.symbol}`
      : null;

  return (
    <div className="flex flex-col gap-10 relative max-[1150px]:px-4 max-[1150px]:pb-[90px] page-enter max-[1150px]:gap-6">
      <LoadingOverlay visible={withdrawalPending} />

      <TokenNetworkModal
        opened={picker !== null}
        selection={picker ?? undefined}
        coin={selectedCoin}
        onClose={() => setPicker(null)}
        onCoinSelect={(coin) => {
          setSelectedCoin(coin);
          setSelectedNetwork({ name: "", symbol: "", blockchain: "" });
          setWithdrawMethod(null);
          form.reset();
        }}
        onSelect={(coin, network) => {
          setSelectedCoin(coin);
          setSelectedNetwork(network);
          form.reset();
          // Ask for the withdrawal method before the address step.
          setWithdrawMethod(null);
          openMethodModal();
        }}
      />

      <TransactionDetailsModal
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />

      <MethodSelectModal
        opened={methodModalOpened}
        onClose={closeMethodModal}
        title="Withdraw"
        subtitle="Choose how you want to withdraw"
        options={[
          {
            icon: <Send />,
            title: "On-Chain",
            description: "Withdrawal to an on-chain address",
            onSelect: () => {
              setWithdrawMethod("onchain");
              closeMethodModal();
            },
          },
          {
            icon: <Transfer />,
            title: "Internal Transfer",
            description: "Send to a Limiance user ID or email — no network fee",
            onSelect: () => {
              closeMethodModal();
              router.push("/transactions/internal-transfer");
            },
          },
        ]}
      />

      <WhitelistedAddressPickerModal
        opened={whitelistModalOpened}
        onClose={closeWhitelistModal}
        entries={addressesForNetwork}
        loading={whitelistLoading}
        isError={whitelistError}
        onRetry={() => void refetchWhitelist()}
        selectedAddress={form.values.address}
        onSelect={(address) => {
          form.setFieldValue("address", address);
          closeWhitelistModal();
        }}
      />

      {/* Main Grid */}
      <div className="grid grid-cols-1 min-[1151px]:grid-cols-[minmax(0,1fr)_380px] gap-6 max-[1150px]:gap-4 items-start">

        {/* Left: Steps */}
        <div className="flex w-full min-w-0 flex-col gap-4">

          <div className="flex w-full min-w-0 flex-col gap-6 rounded-2xl border border-white/[0.06] bg-[#181a20] p-6 max-[1150px]:rounded-xl max-[1150px]:p-4">
            <section className="flex min-w-0 gap-3">
              <StepBadge num={1} />
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <h2 className="pt-1 text-base font-bold text-white">{t("selectCoin")}</h2>
                <button type="button" onClick={() => setPicker("coin")}
                  className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-white/[0.1] bg-white/[0.035] px-4 text-left hover:border-primary/50">
                  {selectedCoin.image && <img src={selectedCoin.image} alt="" width={28} height={28} className="shrink-0 rounded-full" />}
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">
                    {selectedCoin.symbol ? `${selectedCoin.symbol} · ${selectedCoin.name}` : t("selectCoin")}
                  </span>
                  <MdKeyboardArrowDown size={20} className="shrink-0 text-white/50" />
                </button>
              </div>
            </section>
            <section className="flex min-w-0 gap-3">
              <StepBadge num={2} />
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <h2 className="pt-1 text-base font-bold text-white">{t("selectNetwork")}</h2>
                <button type="button" disabled={!selectedCoin.symbol} onClick={() => setPicker("network")}
                  className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-white/[0.1] bg-white/[0.035] px-4 text-left enabled:hover:border-primary/50 disabled:cursor-not-allowed disabled:opacity-45">
                  {selectedNetwork.image && <img src={selectedNetwork.image} alt="" width={28} height={28} className="shrink-0 rounded-full" />}
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">
                    {selectedNetwork.name || t("selectNetwork")}
                  </span>
                  <MdKeyboardArrowDown size={20} className="shrink-0 text-white/50" />
                </button>
              </div>
            </section>
          </div>

          {/* Step 3: Withdrawal Details */}
          <div className={`w-full min-w-0 bg-[#181a20] border rounded-2xl p-6 max-[1150px]:p-4 max-[1150px]:rounded-xl flex flex-col gap-6 max-[1150px]:gap-4 transition-all ${selectedWhitelistChain ? "border-white/[0.06]" : "border-white/[0.03] opacity-60 pointer-events-none"}`}>
            <div className="flex items-center gap-3">
              <StepBadge num={3} />
              <h2 className="text-base font-bold text-white">Withdrawal Details</h2>
            </div>
            {assetRestricted && <p role="alert" className="text-sm text-warning-1">Withdrawals for this asset are suspended.</p>}

            {!selectedWhitelistChain ? (
              <p className="text-sm text-white/40">Select a chain above</p>
            ) : withdrawMethod == null ? (
              <Button fullWidth onClick={openMethodModal}>
                Choose withdrawal method
              </Button>
            ) : (
              <>
            {/* Address */}
            <div className="flex flex-col gap-2.5">
              <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">Recipient Address</label>

              <TextInput
                placeholder="Paste recipient address"
                classNames={{ input: inputClass, section: "!w-fit !right-3" }}
                rightSection={
                  <Tooltip
                    label="Choose from whitelisted addresses"
                    withArrow
                    color="#181a20"
                    classNames={{ tooltip: "!text-xs !font-medium !border !border-white/[0.08]" }}
                  >
                    <button
                      type="button"
                      onClick={openWhitelistModal}
                      aria-label="Choose from whitelisted addresses"
                      className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/[0.04] hover:bg-primary/15 text-white/50 hover:text-primary transition-colors"
                    >
                      <FaAddressBook size={15} />
                    </button>
                  </Tooltip>
                }
                {...form.getInputProps("address")}
                error={addressError}
              />
              {selectedWhitelistedEntry ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-xs font-semibold text-white/80">
                      {selectedWhitelistedEntry.name || "Whitelisted address"}
                    </span>
                    <span className="break-all font-mono text-xs text-white/50">
                      {truncateWhitelistAddress(selectedWhitelistedEntry.address)}
                    </span>
                  </div>
                  <Copy text={selectedWhitelistedEntry.address} />
                </div>
              ) : null}
            </div>

            <div className="h-px w-full bg-white/[0.06]" />

            {/* Amount */}
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap justify-between items-center gap-1">
                <label className="text-xs font-semibold text-white/40 uppercase tracking-wider">Amount</label>
                {selectedCoin?.symbol && (
                  <span className="text-xs font-medium text-white/40">
                    Available:{" "}
                    <span className="text-primary font-bold">
                      {assetBalanceLoading ? "..." : assetBalance.toFixed(6)}{" "}
                      <span className="text-white/40">{selectedCoin.symbol}</span>
                    </span>
                  </span>
                )}
              </div>
              <NumberInput
                thousandSeparator=","
                hideControls
                classNames={{
                  input: inputClass,
                  section: "!w-fit !right-3",
                }}
                placeholder="0.00"
                rightSection={
                  selectedCoin?.name ? (
                    <span className="flex items-center gap-2 pr-1">
                      <span className="flex items-center gap-1.5">
                        {selectedCoin?.image && (
                          <img src={selectedCoin?.image} width={16} height={16} alt={selectedCoin?.symbol} className="rounded-full" />
                        )}
                        <span className="text-xs font-bold text-white">{selectedCoin?.symbol}</span>
                      </span>
                      <button
                        onClick={() => form.setFieldValue("amount", String(assetBalance))}
                        className="px-2 py-1 bg-primary/15 hover:bg-primary/30 rounded-md text-xs text-primary font-bold transition-colors"
                      >
                        MAX
                      </button>
                    </span>
                  ) : null
                }
                error={amountError}
                {...form.getInputProps("amount")}
              />
            </div>

            {/* Details Rows */}
            {true && (
              <div className="flex flex-col gap-0 bg-white/[0.02] border border-white/[0.04] rounded-xl overflow-hidden">
                {false ? (
                  <div className="p-4 flex justify-center"><InlineLoading /></div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-white/[0.04]">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-white/50">Source Account</span>
                        <InfoTooltip label="Choose which account to debit for this withdrawal." />
                      </div>
                      <div className="flex items-center gap-1 bg-white/[0.04] rounded-lg p-1">
                        {(["funding", "spot"] as const).map((w) => (
                          <button
                            key={w}
                            onClick={() => setSourceWallet(w)}
                            className={`px-3 py-1 rounded-md text-xs font-bold transition-all capitalize ${
                              sourceWallet === w
                                ? "bg-primary text-white shadow-[0_0_8px_rgba(77,119,240,0.4)]"
                                : "text-white/40 hover:text-white/70"
                            }`}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.04]">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-white/50 capitalize">{sourceWallet} Balance</span>
                        <InfoTooltip label={`Withdrawals will be debited from your ${sourceWallet === "spot" ? "Spot" : "Funding"} Account.`} />
                      </div>
                      <span className="text-sm font-bold text-primary">
                        {assetBalanceLoading ? <InlineLoading /> : assetBalance.toFixed(6)}
                        {" "}<span className="text-white/40 font-medium text-xs">{selectedCoin?.symbol || "—"}</span>
                      </span>
                    </div>
                    <BalanceNotice notice={portfolioNotice} className="mx-4 mb-3" />
                    <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.04]">
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-white/50">Withdrawal Channel</span>
                        <InfoTooltip label="Funds will be deducted directly from the selected wallet." />
                      </div>
                      <WalletDropdown selectedWallet={walletType} setSelectedWallet={setWalletType} />
                    </div>
                    <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.04]">
                      <span className="text-sm text-white/50">Minimum Withdrawal</span>
                      <span className="text-sm font-bold text-primary">
                        {minimumWithdrawal > 0 ? minimumWithdrawal.toFixed(6) : "—"}{" "}
                        <span className="text-white/40 font-medium text-xs">
                          {selectedCoin?.symbol}
                          {minimumWithdrawalUsd > 0 ? ` ($${minimumWithdrawalUsd.toFixed(2)} USD)` : ""}
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.04]">
                      <span className="text-sm text-white/50">Maximum Withdrawal</span>
                      <span className="text-sm font-bold text-white/80">
                        {maxWithdrawal > 0
                          ? maxWithdrawal.toFixed(6)
                          : maxWithdrawalUsd > 0
                            ? `$${maxWithdrawalUsd.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
                            : "KYC Tier Cap"}{" "}
                        <span className="text-white/40 font-medium text-xs">
                          {maxWithdrawal > 0 ? selectedCoin?.symbol : ""}
                          {maxWithdrawal > 0 && maxWithdrawalUsd > 0
                            ? ` ($${maxWithdrawalUsd.toLocaleString(undefined, { maximumFractionDigits: 2 })} USD)`
                            : maxWithdrawalUsd > 0 && maxWithdrawal === 0
                              ? "USD"
                              : ""}
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.04]">
                      <span className="text-sm text-white/50">Withdrawal Fee</span>
                      <span className="text-sm font-bold text-white/70">
                        {networkFeeLoading
                          ? "Calculating..."
                          : withdrawalFee > 0
                            ? withdrawalFee.toFixed(6)
                            : networkFeeKnown
                              ? "0.000000"
                              : "—"}{" "}
                        <span className="text-white/40 font-medium text-xs">
                          {selectedCoin?.symbol}
                          {withdrawalFeeUsd > 0
                            ? ` ($${withdrawalFeeUsd < 0.01 ? withdrawalFeeUsd.toFixed(4) : withdrawalFeeUsd.toFixed(2)} USD)`
                            : ""}
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.04]">
                      <span className="text-sm text-white/50">Network Gas Fee</span>
                      <span className="text-sm font-bold text-white/70">
                        {networkFeeLoading
                          ? "Calculating..."
                          : gasFee > 0
                            ? gasFee.toFixed(6)
                            : networkFeeKnown
                              ? "0.000000"
                              : "—"}{" "}
                        <span className="text-white/40 font-medium text-xs">
                          {selectedCoin?.symbol}
                          {gasFeeUsd > 0
                            ? ` ($${gasFeeUsd < 0.01 ? gasFeeUsd.toFixed(4) : gasFeeUsd.toFixed(2)} USD)`
                            : ""}
                        </span>
                      </span>
                    </div>
                    {platformNetworkFee > 0 && (
                      <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.04]">
                        <span className="text-sm text-white/50">Network Fee</span>
                        <span className="text-sm font-bold text-white/70">
                          {platformNetworkFee.toFixed(6)}{" "}
                          <span className="text-white/40 font-medium text-xs">{selectedCoin?.symbol}</span>
                        </span>
                      </div>
                    )}
                    {selectedCoin?.symbol && (
                      <>
                        {(() => {
                          const assetLimit = Number(withdrawalLimits?.assetDailyLimitUsd ?? 0);
                          const assetUsed = Number(withdrawalLimits?.assetDailyUsedUsd ?? 0);
                          const assetPct = assetLimit > 0 ? Math.min(100, (assetUsed / assetLimit) * 100) : 0;
                          const assetBarColor =
                            assetPct >= 95 ? "bg-error-1" : assetPct >= 80 ? "bg-warning-1" : "bg-success-6";
                          return (
                            <div className="flex flex-col gap-2 px-4 py-3 border-b border-white/[0.04]">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm text-white/50">
                                    24h {selectedCoin.symbol} Limit
                                  </span>
                                  <InfoTooltip label={`24-hour rolling withdrawal cap for ${selectedCoin.symbol} in USD.`} />
                                </div>
                                <span className="text-xs font-medium text-white/70 text-right">
                                  {withdrawalLimitsLoading ? (
                                    "Loading..."
                                  ) : assetLimit > 0 ? (
                                    <>
                                      <span className="text-white/50">Used </span>
                                      <span className="font-bold text-white">
                                        ${assetUsed.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                                      </span>
                                      <span className="text-white/40"> / ${assetLimit.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                                      <span className="block text-[11px] text-success-6 font-semibold">
                                        Remaining: ${Number(withdrawalLimits?.assetDailyRemainingUsd ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} USD
                                      </span>
                                    </>
                                  ) : (
                                    <span className="text-white/50">
                                      Used ${assetUsed.toLocaleString(undefined, { maximumFractionDigits: 2 })} · Capped by KYC tier
                                    </span>
                                  )}
                                </span>
                              </div>
                              {!withdrawalLimitsLoading && assetLimit > 0 && (
                                <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${assetBarColor}`}
                                    style={{ width: `${assetPct}%` }}
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })()}
                        {(() => {
                          const kycLimit = Number(withdrawalLimits?.kycDailyLimitUsd ?? 0);
                          const kycUsed = Number(withdrawalLimits?.kycDailyUsedUsd ?? 0);
                          const kycPct = kycLimit > 0 ? Math.min(100, (kycUsed / kycLimit) * 100) : 0;
                          const kycBarColor =
                            kycPct >= 95 ? "bg-error-1" : kycPct >= 80 ? "bg-warning-1" : "bg-primary";
                          return (
                            <div className="flex flex-col gap-2 px-4 py-3 border-b border-white/[0.04]">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm text-white/50">
                                    Daily KYC Limit {withdrawalLimits?.kycTier ? `(Tier ${withdrawalLimits.kycTier})` : ""}
                                  </span>
                                  <InfoTooltip label="Your overall 24h withdrawal limit across all tokens is locked to your verified KYC tier." />
                                </div>
                                <span className="text-xs font-medium text-white/70 text-right">
                                  {withdrawalLimitsLoading ? (
                                    "Loading..."
                                  ) : withdrawalLimits?.kycUnlimited ? (
                                    <span className="text-success-6 font-semibold">Unlimited (KYC Tier {withdrawalLimits.kycTier})</span>
                                  ) : kycLimit > 0 ? (
                                    <>
                                      <span className="text-white/50">Used </span>
                                      <span className="font-bold text-white">
                                        ${kycUsed.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                                      </span>
                                      <span className="text-white/40"> / ${kycLimit.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                                      <span className="block text-[11px] text-primary font-semibold">
                                        Remaining: ${Number(withdrawalLimits?.kycDailyRemainingUsd ?? 0).toLocaleString(undefined, { maximumFractionDigits: 2 })} USD
                                      </span>
                                    </>
                                  ) : (
                                    <span className="text-warning-1 font-semibold">Complete KYC to unlock withdrawals</span>
                                  )}
                                </span>
                              </div>
                              {!withdrawalLimitsLoading && !withdrawalLimits?.kycUnlimited && kycLimit > 0 && (
                                <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${kycBarColor}`}
                                    style={{ width: `${kycPct}%` }}
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </>
                    )}
                    <div className="flex items-center justify-between px-4 py-3">
                      <span className="text-sm text-white/50 font-semibold">Amount Received</span>
                      <span className={`text-sm font-bold ${withdrawableAmountAfterNetworkFee > 0 ? "text-success-6" : "text-error-1"}`}>
                        {(withdrawableAmountAfterNetworkFee < 0 ? 0 : withdrawableAmountAfterNetworkFee).toFixed(6)}{" "}
                        <span className="text-white/40 font-medium text-xs">{selectedCoin?.symbol}</span>
                      </span>
                    </div>

                    {selectedCoin?.contractAddress && (
                      <div className="border-t border-white/[0.04] flex items-center justify-between px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-white/50">Contract Address</span>
                          <InfoTooltip label="Sending funds to a contract address may result in permanent loss of assets." />
                        </div>
                        <Popover classNames={{ dropdown: "!bg-[#181a20] !border-white/[0.08]" }}>
                          <PopoverTarget>
                            <button className="flex items-center gap-1 text-primary hover:text-primary/70 transition-colors">
                              <span className="text-xs font-medium">···{selectedCoin?.contractAddress?.slice(-6)}</span>
                              <MdKeyboardArrowRight size={14} />
                            </button>
                          </PopoverTarget>
                          <PopoverDropdown>
                            <div className="flex flex-col gap-2 w-72">
                              <span className="text-xs font-semibold text-white/40">Contract Address</span>
                              <div className="flex justify-between gap-3 bg-white/[0.04] p-3 rounded-xl items-center border border-white/[0.06]">
                                <span className="text-xs flex-1 text-white/70 font-mono break-all">{selectedCoin?.contractAddress}</span>
                                <Copy text={selectedCoin?.contractAddress} />
                              </div>
                            </div>
                          </PopoverDropdown>
                        </Popover>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Warning */}
            {selectedCoin?.name && selectedNetwork?.name && (
              <div className="bg-warning-1/[0.06] border border-warning-1/20 rounded-xl p-4 flex gap-3">
                <IoMdInformationCircleOutline size={18} className="text-warning-1 shrink-0 mt-0.5" />
                <span className="text-xs font-medium text-warning-1/80 leading-relaxed">
                  Please confirm you are withdrawing <strong>{selectedCoin?.symbol}</strong> to an address on the{" "}
                  <strong>{selectedNetwork?.name}</strong> network. Using an incorrect address or unsupported
                  network may result in the <strong>permanent loss of your assets.</strong>
                </span>
              </div>
            )}

            {/* Submit */}
            <Button
              fullWidth
              onClick={handleWithdrawal}
              className="!h-[56px] !rounded-xl !bg-primary hover:!bg-primary/90 hover:!shadow-[0_0_16px_rgba(77,119,240,0.3)] !text-white !font-bold !transition-all active:!scale-[0.98] disabled:!opacity-40"
              loading={emailVerificationLoading}
              disabled={
                assetRestricted ||
                withdrawalWalletLoading ||
                !resolvedWalletId ||
                !form.values.address.trim() ||
                withdrawableAmountAfterNetworkFee <= 0 ||
                !!addressError ||
                +form.values.amount > assetBalance ||
                (minimumWithdrawal > 0 && +form.values.amount < minimumWithdrawal)
              }
              leftSection={<MdOutlineSendToMobile size={18} />}
            >
              Confirm Withdrawal
            </Button>
              </>
            )}
          </div>
        </div>

        {/* Right: FAQ */}
        <div className="min-[1151px]:sticky min-[1151px]:top-6 bg-[#181a20] border border-white/[0.06] rounded-2xl p-6 max-[1150px]:p-4 max-[1150px]:rounded-xl flex flex-col gap-5 max-[1150px]:gap-4 w-full min-w-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white/[0.04] flex items-center justify-center text-white/50">
              <MdOutlineHelp size={18} />
            </div>
            <h3 className="text-lg font-bold text-white">Withdrawal FAQ</h3>
          </div>
          <Accordion
            classNames={{
              label: "!font-semibold !text-sm !text-white",
              chevron: "!text-primary !w-5 !h-5",
              panel: "!text-sm !text-white/50 !leading-relaxed",
              item: "data-[active]:!bg-primary/[0.04] !border !border-white/[0.06] data-[active]:!border-primary/20 !rounded-xl !mb-2",
              control: "hover:!bg-white/[0.02] !rounded-xl !transition-all",
              root: "!flex !flex-col !gap-2",
            }}
          >
            {faqs.map((item, idx) => (
              <AccordionItem key={item.question} value={item.question}>
                <AccordionControl
                  icon={
                    <span className="w-6 h-6 rounded-full bg-primary/20 text-primary text-xs font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                  }
                >
                  {item.question}
                </AccordionControl>
                <AccordionPanel>{item.answer}</AccordionPanel>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>

      {/* Withdrawal History */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3 px-1">
          <h3 className="text-lg font-bold text-white">Withdrawal History</h3>
          <div className="h-px flex-1 bg-white/[0.06]" />
        </div>

        <div className="bg-[#181a20] border border-white/[0.06] rounded-2xl max-[1150px]:rounded-xl overflow-hidden min-h-[200px]">
          <div className="overflow-x-auto">
            <Table classNames={{
              table: "min-w-[900px]",
              th: "!text-white/40 !uppercase !tracking-wider !text-xs !font-bold !border-b !border-white/[0.06] !py-4 !bg-[#181a20]",
              td: "!text-sm !py-4 !border-b !border-white/[0.04] !text-white/80 !font-medium",
              tr: "hover:!bg-white/[0.02] !transition-colors",
            }}>
              <TableThead>
                <TableTr>
                  <TableTh className="pl-6">Date & Time</TableTh>
                  <TableTh>Coin</TableTh>
                  <TableTh>Amount</TableTh>
                  <TableTh>Address</TableTh>
                  <TableTh>Network</TableTh>
                  <TableTh>Transaction ID</TableTh>
                  <TableTh className="pr-6">Status</TableTh>
                </TableTr>
              </TableThead>
              <TableTbody>
                {historyLoading &&
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableTr key={`sk-${i}`}>
                      {Array.from({ length: 7 }).map((_, j) => (
                        <TableTd key={j} className={j === 0 ? "pl-6" : j === 6 ? "pr-6" : ""}>
                          <MantineSkeleton height={16} radius="sm" className="!bg-white/[0.04]" width={j === 5 ? "80%" : "60%"} />
                        </TableTd>
                      ))}
                    </TableTr>
                  ))}

                {history?.map((item: any) => (
                  <TableTr
                    key={item.id}
                    onClick={() => setSelectedTransaction(item)}
                    className="cursor-pointer"
                  >
                    <TableTd className="pl-6 !text-white/40">{fmtDate(parseDate(item.completedAt) ? item.completedAt : item.createdAt)}</TableTd>
                    <TableTd>
                      <span className="flex items-center gap-2">
                        {(() => {
                          const token = supportedTokens?.find(
                            (t: any) => t?.symbol?.toUpperCase() === item?.asset?.toUpperCase()
                          );
                          return token?.image ? (
                            <img src={token.image} alt={item?.asset || ""} width={18} height={18} className="rounded-full" />
                          ) : (
                            <span className="w-4 h-4 rounded-full bg-primary/20 text-primary flex items-center justify-center text-2xs font-bold">
                              {item?.asset?.[0] || "?"}
                            </span>
                          );
                        })()}
                        <span className="text-xs font-bold uppercase">{item?.asset || ""}</span>
                      </span>
                    </TableTd>
                    <TableTd className="!text-white !font-bold">{item.amount}</TableTd>
                    <TableTd>
                      {(() => {
                        const addr = (item.hash && !isZeroAddress(item.hash))
                          ? item.hash
                          : (item.toBalance && !isZeroAddress(item.toBalance))
                          ? item.toBalance
                          : null;
                        return addr ? (
                          <span
                            className="flex items-center gap-2"
                            onClick={(event) => event.stopPropagation()}
                          >
                            <span className="font-mono text-xs">{truncateCryptoAddress(addr)}</span>
                            <Copy color="var(--primary)" text={addr} />
                          </span>
                        ) : (
                          <span className="text-white/30">—</span>
                        );
                      })()}
                    </TableTd>
                    <TableTd className="uppercase font-bold">{item.chain}</TableTd>
                    <TableTd>
                      <span
                        className="flex items-center gap-2"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <span className="font-mono text-xs">{truncateCryptoAddress(item.id)}</span>
                        <Copy color="var(--primary)" text={item.id} />
                      </span>
                    </TableTd>
                    <TableTd className="pr-6">
                      {item.status === "pending" ? (
                        <Tooltip multiline withArrow arrowSize={8} w={220}
                          label="Assets will be debited once the required confirmations are reached."
                          color="#181a20" classNames={{ tooltip: "!text-xs !border !border-white/[0.08]" }}>
                          <span className="cursor-help">
                            <StatusBadge status="pending" />
                          </span>
                        </Tooltip>
                      ) : (
                        <StatusBadge status={item.status} />
                      )}
                    </TableTd>
                  </TableTr>
                ))}
              </TableTbody>
            </Table>
          </div>

          {!history?.length && !historyLoading && (
            <div className="h-40 flex items-center justify-center flex-col gap-3 opacity-60">
              <MdOutlineSendToMobile size={32} className="text-white/20" />
              <span className="text-sm font-semibold text-white/30">No withdrawal transactions yet</span>
            </div>
          )}
        </div>

        <InfiniteScrollTrigger
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
          loadedCount={loadedCount}
          isError={historyError}
          onRetry={refetchHistory}
          onLoadMore={() => fetchNextPage()}
        />
      </div>
    </div>
  );
}

export default function Withdrawal() {
  return (
    <PageSuspense fallback={<WithdrawalSkeleton />}>
      <WithdrawalInner />
    </PageSuspense>
  );
}
