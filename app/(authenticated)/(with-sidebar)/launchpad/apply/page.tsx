"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAppKit } from "@reown/appkit/react";
import { useAccount, useSwitchChain, useWriteContract } from "wagmi";
import { getPublicClient } from "@wagmi/core";
import { createPublicClient, custom, http, isAddress, keccak256, parseEventLogs, parseUnits, stringToHex, zeroAddress, type Address } from "viem";
import { RiArrowLeftLine, RiRocketLine, RiWallet3Line } from "react-icons/ri";
import {
  launchpadKeys,
  launchpadService,
  type LaunchpadApplicationPayload,
  type LaunchpadProject,
} from "@/src/services/launchpad";
import { LAUNCHPAD_FACTORY_ABI, LAUNCHPAD_FACTORY_ADDRESS_BY_CHAIN, wagmiConfig } from "@/src/lib/web3";
import { errorNotification, successNotification } from "@/src/lib/notification-handler";

const inputClass =
  "min-h-10 w-full rounded-xl border border-white/[0.09] bg-black/20 px-3 text-sm text-white placeholder:text-white/25 focus:border-primary/60 focus:outline-none";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-white/55">{label}</span>
      {children}
    </label>
  );
}

export default function LaunchpadApplyPage() {
  const qc = useQueryClient();
  const { open: openWalletModal } = useAppKit();
  const { address: walletAddress, isConnected, chainId: walletChainId } = useAccount();
  const { switchChainAsync } = useSwitchChain();
  const { writeContractAsync } = useWriteContract();
  const [deployingId, setDeployingId] = useState<string | null>(null);

  const [form, setForm] = useState<LaunchpadApplicationPayload>({
    name: "",
    slug: "",
    symbol: "",
    summary: "",
    description: "",
    whitepaper_url: "",
    website_url: "",
    twitter_url: "",
    telegram_url: "",
    settlement_mode: "CEX",
    chain_id: 5042002,
    sale_token_address: "",
    treasury_address: "",
    sale_type: "PUBLIC",
    allocation_mode: "FCFS",
    soft_cap: "0",
    hard_cap: "0",
    per_user_cap: "0",
    min_contribution: "0",
    token_price: "0",
    tge_bps: 2000,
    vesting_cliff_days: 0,
    vesting_duration_days: 90,
  });

  const set = <K extends keyof LaunchpadApplicationPayload>(
    key: K,
    value: LaunchpadApplicationPayload[K],
  ) => setForm((f) => ({ ...f, [key]: value }));

  const myAppsQuery = useQuery({
    queryKey: launchpadKeys.myApplications(),
    queryFn: () => launchpadService.getMyApplications(),
    retry: false,
  });

  const chainsQuery = useQuery({
    queryKey: launchpadKeys.chains(),
    queryFn: () => launchpadService.getChains(),
    staleTime: 60_000,
    retry: false,
  });

  const submitMutation = useMutation({
    mutationFn: () => {
      if (!form.name.trim() || !form.symbol.trim()) {
        throw new Error("Project name and token symbol are required");
      }
      return launchpadService.submitApplication({
        ...form,
        treasury_address: form.treasury_address?.trim() || walletAddress || "",
      });
    },
    onSuccess: () => {
      successNotification("Application submitted for Limiance Admin review");
      void qc.invalidateQueries({ queryKey: launchpadKeys.myApplications() });
      setForm((f) => ({ ...f, name: "", slug: "", symbol: "", summary: "", description: "" }));
    },
    onError: (err: unknown) => {
      errorNotification(err instanceof Error ? err.message : "Could not submit application");
    },
  });

  const handleOwnerDeploy = async (app: LaunchpadProject) => {
    const targetChainId = app.chain_id && app.chain_id > 0 ? app.chain_id : 5042002;
    const remoteChain = chainsQuery.data?.find((c) => c.chain_id === targetChainId);
    const factoryAddr =
      (remoteChain?.launchpad_factory && isAddress(remoteChain.launchpad_factory)
        ? (remoteChain.launchpad_factory as `0x${string}`)
        : undefined) || LAUNCHPAD_FACTORY_ADDRESS_BY_CHAIN[targetChainId];
    if (!factoryAddr) {
      errorNotification(`No LaunchpadFactory configured for chain ${targetChainId}`);
      return;
    }
    if (!isConnected || !walletAddress) {
      await openWalletModal();
      errorNotification("Connect your project wallet first");
      return;
    }
    if (!isAddress(app.sale_token_address) || !isAddress(app.treasury_address || walletAddress)) {
      errorNotification("Valid EVM sale token and treasury addresses are required");
      return;
    }
    setDeployingId(app.id);
    try {
      if (walletChainId !== targetChainId) {
        await switchChainAsync({ chainId: targetChainId });
      }
      const client =
        getPublicClient(wagmiConfig as any, { chainId: targetChainId as any }) ||
        (remoteChain?.rpc_url
          ? createPublicClient({ transport: http(remoteChain.rpc_url) })
          : typeof window !== "undefined" && (window as any).ethereum
            ? createPublicClient({ transport: custom((window as any).ethereum) })
            : undefined);
      if (!client) throw new Error(`RPC client unavailable for chain ${targetChainId}`);
      const idBytes32 = keccak256(stringToHex(app.slug || app.id));
      const nowSec = Math.floor(Date.now() / 1000);
      const startSec = app.start_time ? Math.floor(new Date(app.start_time).getTime() / 1000) : nowSec + 600;
      const endSec = app.end_time ? Math.floor(new Date(app.end_time).getTime() / 1000) : startSec + 7 * 86400;

      const hash = await writeContractAsync({
        address: factoryAddr,
        abi: LAUNCHPAD_FACTORY_ABI,
        functionName: "createProject",
        account: walletAddress,
        chain: client.chain ?? null,
        chainId: targetChainId,
        args: [
          idBytes32,
          {
            saleToken: app.sale_token_address as Address,
            treasury: (app.treasury_address || walletAddress) as Address,
            stakingAllocation: zeroAddress,
            startTime: BigInt(startSec),
            endTime: BigInt(endSec),
            softCap: parseUnits(String(app.soft_cap || "0"), 18),
            hardCap: parseUnits(String(app.hard_cap || "1"), 18),
            perUserCap: parseUnits(String(app.per_user_cap || "0"), 18),
            minContribution: parseUnits(String(app.min_contribution || "0"), 18),
            saleType: 0,
            allocationMode: app.allocation_mode === "PRO_RATA" ? 1 : 0,
            maxOversubscriptionBps: BigInt(0),
            tgeBps: Number(app.tge_bps || 0),
            vestingCliff: BigInt(Number(app.vesting_cliff_days || 0) * 86400),
            vestingDuration: BigInt(Number(app.vesting_duration_days || 0) * 86400),
            refundPeriod: BigInt(Number(app.refund_period_days || 30) * 86400),
            claimGrace: BigInt(Number(app.claim_grace_days || 365) * 86400),
          },
        ],
      });

      const receipt = await client.waitForTransactionReceipt({ hash });
      const created = parseEventLogs({
        abi: LAUNCHPAD_FACTORY_ABI,
        logs: receipt.logs,
        eventName: "ProjectCreated",
      });
      const args = created?.[0]?.args;
      if (!args) throw new Error("ProjectCreated event missing from receipt");

      await launchpadService.recordDeployment(app.id, {
        chain_id: targetChainId,
        sale_contract: args.sale,
        claim_contract: args.claim,
        escrow_contract: args.escrow,
        vesting_contract: args.vesting,
      });
      successNotification("On-chain contracts deployed and saved! Pending admin publish.");
      void qc.invalidateQueries({ queryKey: launchpadKeys.myApplications() });
    } catch (err: unknown) {
      errorNotification(err instanceof Error ? err.message : "On-chain deployment failed");
    } finally {
      setDeployingId(null);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-[1100px] flex-col gap-6 pb-10 page-enter">
      <Link href="/launchpad" className="inline-flex w-fit items-center gap-1.5 text-xs text-white/45 hover:text-white">
        <RiArrowLeftLine size={14} /> Back to Launchpad
      </Link>

      <section className="flex flex-col gap-2 rounded-2xl border border-white/[0.07] bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <RiRocketLine size={20} className="text-primary" />
            <h1 className="text-lg font-bold text-white">Apply to Launch on Limiance</h1>
          </div>
          <button
            type="button"
            onClick={() => void openWalletModal()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20"
          >
            <RiWallet3Line size={14} />
            {isConnected && walletAddress
              ? `${walletAddress.slice(0, 6)}…${walletAddress.slice(-4)}`
              : "Connect Project Wallet"}
          </button>
        </div>
        <p className="text-xs leading-5 text-white/50">
          Submit your token project for due diligence. Limiance Admin reviews applications before activating a CEX Spot Launchpad or On-Chain Web3 IDO campaign.
        </p>
      </section>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitMutation.mutate();
        }}
        className="flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-surface p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Project Name *">
            <input className={inputClass} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Arc Protocol" />
          </Field>
          <Field label="Token Symbol *">
            <input className={inputClass} value={form.symbol} onChange={(e) => set("symbol", e.target.value)} placeholder="e.g. ARC" />
          </Field>
          <Field label="Launch Model">
            <select
              className={inputClass}
              value={form.settlement_mode}
              onChange={(e) => set("settlement_mode", e.target.value as "CEX" | "ONCHAIN")}
            >
              <option value="CEX">CEX Launchpad (Spot Wallet)</option>
              <option value="ONCHAIN">Web3 / On-Chain IDO</option>
            </select>
          </Field>
          <Field label="Sale Token Contract (if deployed)">
            <input className={inputClass} value={form.sale_token_address ?? ""} onChange={(e) => set("sale_token_address", e.target.value)} placeholder="0x..." />
          </Field>
          <Field label="Project Treasury Address">
            <input
              className={inputClass}
              value={form.treasury_address || walletAddress || ""}
              onChange={(e) => set("treasury_address", e.target.value)}
              placeholder="0x..."
            />
          </Field>
          <Field label="Target Chain ID">
            <input
              type="number"
              className={inputClass}
              value={form.chain_id ?? 5042002}
              onChange={(e) => set("chain_id", Number(e.target.value))}
            />
          </Field>
          <Field label="Soft Cap">
            <input className={inputClass} value={form.soft_cap ?? "0"} onChange={(e) => set("soft_cap", e.target.value)} />
          </Field>
          <Field label="Hard Cap">
            <input className={inputClass} value={form.hard_cap ?? "0"} onChange={(e) => set("hard_cap", e.target.value)} />
          </Field>
          <Field label="Token Price">
            <input className={inputClass} value={form.token_price ?? "0"} onChange={(e) => set("token_price", e.target.value)} />
          </Field>
          <Field label="Website URL">
            <input className={inputClass} value={form.website_url ?? ""} onChange={(e) => set("website_url", e.target.value)} placeholder="https://..." />
          </Field>
          <Field label="Whitepaper URL">
            <input className={inputClass} value={form.whitepaper_url ?? ""} onChange={(e) => set("whitepaper_url", e.target.value)} placeholder="https://..." />
          </Field>
          <Field label="TGE Unlock (bps, 10000 = 100%)">
            <input type="number" className={inputClass} value={form.tge_bps ?? 0} onChange={(e) => set("tge_bps", Number(e.target.value))} />
          </Field>
        </div>

        <Field label="Short Summary">
          <input className={inputClass} value={form.summary ?? ""} onChange={(e) => set("summary", e.target.value)} placeholder="One-line pitch" />
        </Field>
        <Field label="Project Description & Tokenomics Overview">
          <textarea
            rows={4}
            className="w-full rounded-xl border border-white/[0.09] bg-black/20 p-3 text-sm text-white placeholder:text-white/25 focus:border-primary/60 focus:outline-none"
            value={form.description ?? ""}
            onChange={(e) => set("description", e.target.value)}
            placeholder="Explain your project, token utility, team, and fundraising goals..."
          />
        </Field>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitMutation.isPending}
            className="min-h-10 rounded-xl bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary/90 disabled:opacity-50"
          >
            {submitMutation.isPending ? "Submitting…" : "Submit Application"}
          </button>
        </div>
      </form>

      <section className="flex flex-col gap-3 rounded-2xl border border-white/[0.07] bg-surface p-6">
        <h2 className="text-sm font-semibold text-white">My Applications</h2>
        {myAppsQuery.isLoading ? (
          <p className="text-xs text-white/40">Loading…</p>
        ) : (myAppsQuery.data?.length ?? 0) === 0 ? (
          <p className="text-xs text-white/40">You have not submitted any launchpad applications yet.</p>
        ) : (
          <ul className="divide-y divide-white/[0.06] text-xs">
            {myAppsQuery.data!.map((app) => (
              <li key={app.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="font-semibold text-white">
                    {app.name} ({app.symbol}) · {app.settlement_mode || "CEX"}
                  </p>
                  {app.review_notes && (
                    <p className="mt-0.5 text-white/50">Admin note: {app.review_notes}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {app.review_status === "APPROVED" &&
                    (app.settlement_mode || "CEX").toUpperCase() === "ONCHAIN" &&
                    !app.sale_contract && (
                      <button
                        type="button"
                        disabled={deployingId === app.id}
                        onClick={() => void handleOwnerDeploy(app)}
                        className="rounded-lg bg-primary px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-primary/90 disabled:opacity-50"
                      >
                        {deployingId === app.id ? "Deploying…" : "Deploy On-Chain"}
                      </button>
                    )}
                  {app.sale_contract && (
                    <span className="text-[10px] text-emerald-400">Contracts deployed</span>
                  )}
                  <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/75">
                    {app.review_status || "PENDING_REVIEW"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
