"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAppKit } from "@reown/appkit/react";
import { useAccount, usePublicClient, useSwitchChain, useWriteContract } from "wagmi";
import { readContract } from "wagmi/actions";
import { isAddress, parseUnits, zeroAddress, type Address } from "viem";
import clsx from "clsx";
import {
  RiArrowLeftLine,
  RiRocketLine,
  RiExternalLinkLine,
  RiShieldCheckLine,
  RiRefreshLine,
  RiWallet3Line,
} from "react-icons/ri";
import { launchpadService, launchpadKeys } from "@/src/services/launchpad";
import { LaunchpadStatusBadge } from "@/src/components/launchpad/status-badge";
import { successNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler, type ErrorType } from "@/src/lib/error-handler";
import { parseDate } from "@/src/lib/parse-date";
import { ERC20_ABI, TOKEN_CLAIM_ABI, TOKEN_SALE_ABI, wagmiConfig } from "@/src/lib/web3";

function safeJson(value: string): Record<string, unknown> | unknown[] | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function formatLaunchpadDate(value: unknown): string {
  if (value === undefined || value === null || value === "") return "TBA";
  const d = parseDate(value as string | number);
  if (!d) return String(value);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function TokenomicsSection({ raw }: { raw: string }) {
  const parsed = safeJson(raw);
  const items: Array<{ label: string; percent?: number; amount?: string }> = Array.isArray(parsed)
    ? parsed
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
        .map((x) => {
          const pctRaw = x.percent ?? x.percentage ?? x.share;
          const pct = pctRaw !== undefined && pctRaw !== null ? Number(pctRaw) : undefined;
          const amtRaw = x.amount ?? x.tokens;
          return {
            label: String(x.label ?? x.name ?? x.category ?? "Allocation"),
            percent: Number.isFinite(pct) ? pct : undefined,
            amount: amtRaw !== undefined && amtRaw !== null ? String(amtRaw) : undefined,
          };
        })
    : parsed && typeof parsed === "object"
      ? Object.entries(parsed).map(([k, v]) => ({
          label: k.replace(/_/g, " "),
          amount: typeof v === "object" && v !== null ? JSON.stringify(v) : String(v),
        }))
      : [];

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-surface p-5">
      <h2 className="text-sm font-semibold text-white">Tokenomics</h2>
      {items.length === 0 ? (
        <p className="text-xs text-white/40">Not provided.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item, i) => {
            const pct = item.percent !== undefined ? Math.max(0, Math.min(100, item.percent)) : null;
            const formattedAmt =
              item.amount !== undefined && !Number.isNaN(Number(item.amount))
                ? Number(item.amount).toLocaleString()
                : item.amount;
            return (
              <li key={i} className="flex flex-col gap-1.5 rounded-xl border border-white/[0.06] bg-black/15 p-3">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="font-medium capitalize text-white/85">{item.label}</span>
                  <div className="flex items-center gap-2.5 tabular-nums">
                    {formattedAmt && <span className="text-white/55">{formattedAmt}</span>}
                    {pct !== null && (
                      <span className="rounded-md bg-primary/15 px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                        {pct}%
                      </span>
                    )}
                  </div>
                </div>
                {pct !== null && (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function TeamSection({ raw }: { raw: string }) {
  const parsed = safeJson(raw);
  const members: Array<{ name: string; role?: string; bio?: string }> = Array.isArray(parsed)
    ? parsed
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"))
        .map((x) => ({
          name: String(x.name ?? "Team Member"),
          role: x.role || x.title ? String(x.role ?? x.title) : undefined,
          bio: x.bio || x.description ? String(x.bio ?? x.description) : undefined,
        }))
    : [];

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-surface p-5">
      <h2 className="text-sm font-semibold text-white">Team</h2>
      {members.length === 0 ? (
        <p className="text-xs text-white/40">Not provided.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {members.map((m, i) => {
            const initials = m.name
              .split(/\s+/)
              .filter(Boolean)
              .slice(0, 2)
              .map((w) => w[0]?.toUpperCase() ?? "")
              .join("");
            return (
              <div key={i} className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-black/15 p-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-primary/25 bg-primary/15 text-xs font-bold text-primary">
                  {initials || "TM"}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-white">{m.name}</p>
                  {m.role && <p className="mt-0.5 text-[11px] font-medium text-primary/90">{m.role}</p>}
                  {m.bio && <p className="mt-1.5 text-[11px] leading-4 text-white/50">{m.bio}</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-black/15 p-3">
      <p className="text-[9px] font-semibold uppercase tracking-wider text-white/35">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold tabular-nums text-white">{value || "—"}</p>
    </div>
  );
}

export default function LaunchpadDetailPage() {
  const params = useParams<{ id: string }>();
  const idOrSlug = decodeURIComponent(params?.id ?? "");
  const qc = useQueryClient();

  const [asset, setAsset] = useState("");
  const [amount, setAmount] = useState("");
  const [claimAmount, setClaimAmount] = useState("");
  const [refundAsset, setRefundAsset] = useState("");
  const [refundAmount, setRefundAmount] = useState("");

  const { open: openWalletModal } = useAppKit();
  const { address: walletAddress, isConnected, chainId: walletChainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();

  const projectQuery = useQuery({
    queryKey: launchpadKeys.detail(idOrSlug),
    queryFn: () => launchpadService.getProject(idOrSlug),
    enabled: !!idOrSlug,
    staleTime: 60_000,
  });
  const project = projectQuery.data;
  const isOnChain = (project?.settlement_mode || "CEX").toUpperCase() === "ONCHAIN";
  const targetChainId = project?.chain_id && project.chain_id > 0 ? project.chain_id : 5042002;
  const publicClient = usePublicClient({ chainId: targetChainId });

  const eligibilityQuery = useQuery({
    queryKey: launchpadKeys.eligibility(idOrSlug),
    queryFn: () => launchpadService.getEligibility(idOrSlug),
    enabled: !!idOrSlug,
    retry: false,
  });
  const eligibility = eligibilityQuery.data;

  const allocationsQuery = useQuery({
    queryKey: launchpadKeys.allocations(project?.id),
    queryFn: () => launchpadService.getAllocations({ project_id: project?.id }),
    enabled: !!project?.id,
    retry: false,
  });
  const contributionsQuery = useQuery({
    queryKey: launchpadKeys.contributions(project?.id),
    queryFn: () => launchpadService.getContributions({ project_id: project?.id }),
    enabled: !!project?.id,
    retry: false,
  });

  const assets = useMemo(() => project?.payment_assets ?? [], [project?.payment_assets]);
  const selectedAsset = useMemo(
    () => assets.find((a) => a.symbol === asset) ?? assets[0],
    [assets, asset],
  );
  const selectedRefundAsset = refundAsset || assets[0]?.symbol || "";

  const invalidateUserData = () => {
    if (!project?.id) return;
    void qc.invalidateQueries({ queryKey: launchpadKeys.allocations(project.id) });
    void qc.invalidateQueries({ queryKey: launchpadKeys.contributions(project.id) });
    void qc.invalidateQueries({ queryKey: launchpadKeys.refunds(project.id) });
  };

  const estimateSaleAmount = (): string => {
    if (!selectedAsset || !amount) return "";
    const n = Number(amount);
    const rate = Number(selectedAsset.rate);
    if (!Number.isFinite(n) || n <= 0 || !Number.isFinite(rate) || rate <= 0) return "";
    if (rate >= 1e9) {
      return String((n * rate) / 1e18);
    }
    const tokenPrice = Number(project?.token_price);
    if (Number.isFinite(tokenPrice) && tokenPrice > 0) {
      return String((n * rate) / tokenPrice);
    }
    return String(n * rate);
  };

  const ensureWalletChain = async () => {
    if (!isConnected || !walletAddress) {
      await openWalletModal();
      throw new Error("Connect your Web3 wallet first");
    }
    if (walletChainId !== targetChainId) {
      await switchChainAsync({ chainId: targetChainId });
    }
    if (!publicClient) {
      throw new Error("RPC client unavailable for target network");
    }
  };

  const contributeMutation = useMutation({
    mutationFn: async () => {
      if (!project || !selectedAsset) throw new Error("Missing project or payment asset");
      let txHash: string | undefined;
      if (isOnChain) {
        if (!isAddress(project.sale_contract)) {
          throw new Error("Sale contract address is not configured for this on-chain project");
        }
        await ensureWalletChain();
        const decimals = selectedAsset.decimals || 18;
        const parsedAmount = parseUnits(amount, decimals);
        const assetAddr = isAddress(selectedAsset.address)
          ? (selectedAsset.address as Address)
          : zeroAddress;
        const isNative = assetAddr === zeroAddress;

        if (!isNative) {
          const allowance = await readContract(wagmiConfig, {
            address: assetAddr,
            abi: ERC20_ABI,
            functionName: "allowance",
            args: [walletAddress!, project.sale_contract as Address],
            chainId: targetChainId,
            authorizationList: undefined,
          });
          if (allowance < parsedAmount) {
            const approveHash = await writeContractAsync({
              address: assetAddr,
              abi: ERC20_ABI,
              functionName: "approve",
              account: walletAddress!,
              chain: publicClient!.chain,
              args: [project.sale_contract as Address, parsedAmount],
            });
            await publicClient!.waitForTransactionReceipt({ hash: approveHash });
          }
        }

        const hash = await writeContractAsync({
          address: project.sale_contract as Address,
          abi: TOKEN_SALE_ABI,
          functionName: "contribute",
          account: walletAddress!,
          chain: publicClient!.chain,
          args: [assetAddr, parsedAmount],
          value: isNative ? parsedAmount : BigInt(0),
        });
        await publicClient!.waitForTransactionReceipt({ hash });
        txHash = hash;
      }

      return launchpadService.contribute({
        projectId: project.id,
        asset: selectedAsset.symbol,
        amount,
        saleAmount: estimateSaleAmount(),
        txHash,
      });
    },
    onSuccess: () => {
      successNotification(isOnChain ? "On-chain contribution confirmed & recorded" : "Committed from your Spot wallet");
      setAmount("");
      invalidateUserData();
    },
    onError: (err: unknown) => {
      errorMessageHandler(err as ErrorType);
    },
  });

  const claimMutation = useMutation({
    mutationFn: async () => {
      if (!project) throw new Error("Missing project");
      let txHash: string | undefined;
      if (isOnChain) {
        if (!isAddress(project.claim_contract)) {
          throw new Error("Claim contract address is not configured");
        }
        await ensureWalletChain();
        const hash = await writeContractAsync({
          address: project.claim_contract as Address,
          abi: TOKEN_CLAIM_ABI,
          functionName: "claim",
          account: walletAddress!,
          chain: publicClient!.chain,
        });
        await publicClient!.waitForTransactionReceipt({ hash });
        txHash = hash;
      }
      return launchpadService.claim({ projectId: project.id, amount: claimAmount || "0", txHash });
    },
    onSuccess: () => {
      successNotification(isOnChain ? "On-chain claim confirmed & recorded" : "Tokens credited to your Spot wallet");
      setClaimAmount("");
      invalidateUserData();
    },
    onError: (err: unknown) => {
      errorMessageHandler(err as ErrorType);
    },
  });

  const refundMutation = useMutation({
    mutationFn: async () => {
      if (!project) throw new Error("Missing project");
      let txHash: string | undefined;
      if (isOnChain) {
        if (!isAddress(project.sale_contract)) {
          throw new Error("Sale contract address is not configured");
        }
        await ensureWalletChain();
        const refundObj = assets.find((a) => a.symbol === selectedRefundAsset);
        const assetAddr = refundObj && isAddress(refundObj.address)
          ? (refundObj.address as Address)
          : zeroAddress;
        const hash = await writeContractAsync({
          address: project.sale_contract as Address,
          abi: TOKEN_SALE_ABI,
          functionName: "claimRefund",
          account: walletAddress!,
          chain: publicClient!.chain,
          args: [assetAddr],
        });
        await publicClient!.waitForTransactionReceipt({ hash });
        txHash = hash;
      }
      return launchpadService.refund({
        projectId: project.id,
        asset: selectedRefundAsset,
        amount: refundAmount || "0",
        txHash,
      });
    },
    onSuccess: () => {
      successNotification(isOnChain ? "On-chain refund confirmed & recorded" : "Refund credited to your Spot wallet");
      setRefundAmount("");
      invalidateUserData();
    },
    onError: (err: unknown) => {
      errorMessageHandler(err as ErrorType);
    },
  });

  const inputClass =
    "min-h-10 w-full rounded-xl border border-white/[0.09] bg-black/20 px-3 text-sm text-white placeholder:text-white/25 focus:border-primary/60 focus:outline-none";

  if (projectQuery.isLoading) {
    return (
      <main className="mx-auto w-full max-w-[1200px] pb-8">
        <div className="h-[420px] animate-pulse rounded-2xl bg-muted" />
      </main>
    );
  }

  if (projectQuery.isError || !project) {
    return (
      <main className="mx-auto flex w-full max-w-[1200px] flex-col items-center gap-4 py-16 text-center">
        <RiRocketLine size={36} className="text-white/30" />
        <p className="text-sm text-white/60">This project could not be loaded.</p>
        <Link href="/launchpad" className="text-xs text-primary underline">
          Back to Launchpad
        </Link>
      </main>
    );
  }

  const isLive = project.status === "ACTIVE";

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-5 pb-8 page-enter">
      <Link href="/launchpad" className="inline-flex w-fit items-center gap-1.5 text-xs text-white/45 hover:text-white">
        <RiArrowLeftLine size={14} /> Launchpad
      </Link>

      <section className="overflow-hidden rounded-2xl border border-white/[0.07] bg-surface">
        <div
          className="h-32 bg-gradient-to-r from-primary/25 via-primary/10 to-transparent sm:h-40"
          style={
            project.banner_url
              ? { backgroundImage: `url(${project.banner_url})`, backgroundSize: "cover", backgroundPosition: "center" }
              : undefined
          }
        />
        <div className="flex flex-col gap-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-start gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/[0.08] bg-black/30 text-primary">
              {project.logo_url ? (
                <img src={project.logo_url} alt={project.name} className="h-full w-full object-cover" />
              ) : (
                <RiRocketLine size={26} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold text-white">{project.name}</h1>
                <span className="text-xs text-white/40">{project.symbol}</span>
                <LaunchpadStatusBadge status={project.status} />
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/70">
                  {isOnChain ? `On-Chain · Chain ${targetChainId}` : "CEX Spot"}
                </span>
              </div>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-white/50">{project.summary}</p>
            </div>
            <div className="flex gap-2">
              {project.website_url && (
                <a href={project.website_url} target="_blank" rel="noreferrer" className="rounded-lg border border-white/[0.08] p-2 text-white/50 hover:text-white">
                  <RiExternalLinkLine size={16} />
                </a>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Sale type" value={project.sale_type} />
            <Stat label="Allocation" value={project.allocation_mode} />
            <Stat label="Soft cap" value={project.soft_cap} />
            <Stat label="Hard cap" value={project.hard_cap} />
            <Stat label="Price" value={project.token_price} />
            <Stat label="Min contribution" value={Number(project.min_contribution) > 0 ? project.min_contribution : "None"} />
            <Stat label="Per-user cap" value={Number(project.per_user_cap) > 0 ? `${project.per_user_cap} ${project.symbol}` : "Unlimited"} />
            <Stat label="KYC tier" value={project.kyc_tier_required > 0 ? `Tier ${project.kyc_tier_required}` : "None"} />
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-1 text-[11px] text-white/40">
            <span>Starts: {formatLaunchpadDate(project.start_time)}</span>
            <span>Ends: {formatLaunchpadDate(project.end_time)}</span>
            <span>
              Vesting: {project.tge_bps / 100}% TGE, {project.vesting_cliff_days}d cliff, {project.vesting_duration_days}d linear
            </span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(320px,1fr)]">
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-surface p-5">
            <h2 className="text-sm font-semibold text-white">About</h2>
            <p className="whitespace-pre-wrap text-sm leading-6 text-white/55">
              {project.description || "No description provided."}
            </p>
            {project.whitepaper_url && (
              <a href={project.whitepaper_url} target="_blank" rel="noreferrer" className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-primary hover:underline">
                Read whitepaper <RiExternalLinkLine size={13} />
              </a>
            )}
          </section>

          <TokenomicsSection raw={project.tokenomics_json} />
          <TeamSection raw={project.team_json} />

          <section className="flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-surface p-5">
            <h2 className="text-sm font-semibold text-white">My contributions</h2>
            {contributionsQuery.isError ? (
              <p className="text-xs text-white/40">Sign in to view your contributions.</p>
            ) : (contributionsQuery.data?.rows.length ?? 0) === 0 ? (
              <p className="text-xs text-white/40">No contributions yet.</p>
            ) : (
              <ul className="divide-y divide-white/[0.05] text-xs">
                {contributionsQuery.data!.rows.map((row) => (
                  <li key={row.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="text-white/55">
                      {row.amount} {row.asset} · {row.status}
                    </span>
                    <span className="tabular-nums text-white/75">+{row.sale_amount} tokens</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-3 rounded-2xl border border-primary/20 bg-primary/[0.05] p-5">
            <div className="flex items-center gap-2">
              <RiShieldCheckLine size={16} className="text-primary" />
              <h2 className="text-sm font-semibold text-white">Eligibility</h2>
            </div>
            {eligibilityQuery.isLoading ? (
              <p className="text-xs text-white/45">Checking…</p>
            ) : eligibilityQuery.isError ? (
              <p className="text-xs text-white/45">Sign in to check your eligibility.</p>
            ) : (
              <div className="flex flex-col gap-1">
                <p className={clsx("text-sm font-semibold", eligibility?.eligible ? "text-success-6" : "text-amber-400")}>
                  {eligibility?.eligible ? "You are eligible" : "Not eligible"}
                </p>
                <p className="text-xs text-white/50">{eligibility?.reason}</p>
                {eligibility?.whitelisted && (
                  <p className="text-xs text-white/50">Whitelisted · max {eligibility.max_allocation}</p>
                )}
              </div>
            )}
          </section>

          <section className="flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-white">Contribute</h2>
              {isOnChain && (
                <button
                  type="button"
                  onClick={() => void openWalletModal()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary hover:bg-primary/20"
                >
                  <RiWallet3Line size={13} />
                  {isConnected && walletAddress
                    ? `${walletAddress.slice(0, 6)}…${walletAddress.slice(-4)}`
                    : "Connect Wallet"}
                </button>
              )}
            </div>
            {assets.length === 0 ? (
              <p className="text-xs text-white/40">Payment assets have not been configured yet.</p>
            ) : (
              <>
                <select
                  value={selectedAsset?.symbol ?? ""}
                  onChange={(e) => setAsset(e.currentTarget.value)}
                  className={inputClass}
                  aria-label="Payment asset"
                >
                  {assets.map((a) => (
                    <option key={a.symbol} value={a.symbol}>
                      {a.symbol}
                    </option>
                  ))}
                </select>
                <input
                  value={amount}
                  onChange={(e) => setAmount(e.currentTarget.value)}
                  inputMode="decimal"
                  placeholder={`Amount in ${selectedAsset?.symbol ?? "asset"}`}
                  className={inputClass}
                  aria-label="Contribution amount"
                />
                {(Number(project.min_contribution) > 0 || Number(project.per_user_cap) > 0) && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/45">
                    {Number(project.min_contribution) > 0 && (
                      <span>Min: {project.min_contribution} {selectedAsset?.symbol ?? ""}</span>
                    )}
                    {Number(project.per_user_cap) > 0 && (
                      <span>Max allocation: {project.per_user_cap} {project.symbol}</span>
                    )}
                  </div>
                )}
                {Number(amount) > 0 && Number(project.min_contribution) > 0 && Number(amount) < Number(project.min_contribution) && (
                  <p className="text-[11px] text-amber-400">
                    Minimum contribution is {project.min_contribution} {selectedAsset?.symbol ?? ""}.
                  </p>
                )}
                {estimateSaleAmount() && (
                  <p className="text-[11px] text-white/40">≈ {estimateSaleAmount()} {project.symbol} tokens</p>
                )}
                <button
                  type="button"
                  disabled={!isLive || !amount || contributeMutation.isPending}
                  onClick={() => contributeMutation.mutate()}
                  className="min-h-10 rounded-xl bg-primary text-sm font-semibold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {contributeMutation.isPending
                    ? isOnChain
                      ? "Confirming on-chain…"
                      : "Committing…"
                    : isLive
                      ? isOnChain
                        ? isConnected
                          ? "Contribute via Wallet"
                          : "Connect Wallet & Contribute"
                        : "Commit from Spot wallet"
                      : "Sale not live"}
                </button>
              </>
            )}
          </section>

          <section className="flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-surface p-5">
            <h2 className="text-sm font-semibold text-white">Claim / refund</h2>
            {(allocationsQuery.data?.rows.length ?? 0) > 0 && (
              <ul className="divide-y divide-white/[0.05] text-xs">
                {allocationsQuery.data!.rows.map((row) => (
                  <li key={row.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="text-white/55">Allocated {row.total_sale}</span>
                    <span className="tabular-nums text-white/75">claimed {row.claimed}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex gap-2">
              <input
                value={claimAmount}
                onChange={(e) => setClaimAmount(e.currentTarget.value)}
                inputMode="decimal"
                placeholder="Claim amount"
                className={inputClass}
                aria-label="Claim amount"
              />
              <button
                type="button"
                disabled={(!isOnChain && !claimAmount) || claimMutation.isPending}
                onClick={() => claimMutation.mutate()}
                className="shrink-0 rounded-xl border border-white/[0.09] px-4 text-xs font-semibold text-white/75 hover:bg-white/[0.06] disabled:opacity-40"
              >
                {claimMutation.isPending ? "Claiming…" : isOnChain ? "Claim On-Chain" : "Claim"}
              </button>
            </div>
            <div className="flex gap-2">
              <select
                value={selectedRefundAsset}
                onChange={(e) => setRefundAsset(e.currentTarget.value)}
                className={inputClass}
                aria-label="Refund asset"
              >
                {assets.map((a) => (
                  <option key={a.symbol} value={a.symbol}>
                    {a.symbol}
                  </option>
                ))}
              </select>
              <input
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.currentTarget.value)}
                inputMode="decimal"
                placeholder="Refund amount"
                className={inputClass}
                aria-label="Refund amount"
              />
              <button
                type="button"
                disabled={(!isOnChain && !refundAmount) || refundMutation.isPending}
                onClick={() => refundMutation.mutate()}
                className="shrink-0 rounded-xl border border-white/[0.09] px-4 text-xs font-semibold text-white/75 hover:bg-white/[0.06] disabled:opacity-40"
              >
                {refundMutation.isPending ? "Refunding…" : isOnChain ? "Refund On-Chain" : "Refund"}
              </button>
            </div>
            <p className="text-[10px] leading-4 text-white/30">
              {isOnChain
                ? `Contributions, claims, and refunds settle directly on-chain (Chain ${targetChainId}) via your connected Web3 wallet.`
                : "Contributions, token claims, and refunds settle directly with your Limiance Spot wallet."}
            </p>
          </section>

          <section className="flex flex-col gap-2 rounded-2xl border border-white/[0.07] bg-surface p-5 text-[11px] text-white/40">
            <button type="button" onClick={() => void projectQuery.refetch()} className="inline-flex w-fit items-center gap-1.5 hover:text-white">
              <RiRefreshLine size={12} /> Refresh project
            </button>
            <span>Sale contract: {project.sale_contract || "not deployed"}</span>
            <span>Claim contract: {project.claim_contract || "not deployed"}</span>
          </section>
        </div>
      </div>
    </main>
  );
}
