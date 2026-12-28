"use client";

import { useState } from "react";
import { Button, NumberInput, Select, TextInput } from "@mantine/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { modals } from "@mantine/modals";
import { fiatKeys, fiatService } from "@/src/services/fiat";
import { unwrapObject } from "@/src/lib/api-response";
import { useUserStore } from "@/src/stores/user-store";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { successNotification } from "@/src/lib/notification-handler";
import { AuthenticatorVerificationModal } from "@/src/components/transactions/authenticator-verify-modal";
import { DEFAULT_MODAL_SETTINGS } from "@/src/utils/constants";

function rows(response: any, key: string): any[] {
  const data = response?.data ?? response;
  return Array.isArray(data) ? data : Array.isArray(data?.[key]) ? data[key] : [];
}

import { usePortfolioWs } from "@/src/hooks/use-portfolio-ws";

export function FiatCngnWithdrawal() {
  const [bank, setBank] = useState<string | null>(null);
  const [account, setAccount] = useState("");
  const [amount, setAmount] = useState<string | number>("");
  const [network, setNetwork] = useState<string | null>(null);
  const user = useUserStore((state) => state.user);
  const queryClient = useQueryClient();
  const { coins: portfolio } = usePortfolioWs({ coins: true });
  const cngnBalance = Number(
    portfolio?.find((p: any) => String(p.symbol ?? "").toUpperCase() === "CNGN")?.fundingBalance ?? "0"
  );
  const banks = useQuery({ queryKey: fiatKeys.cngnBanks, queryFn: fiatService.getCngnBanks, select: (r) => rows(r, "banks") });
  const networks = useQuery({ queryKey: fiatKeys.cngnNetworks, queryFn: fiatService.getCngnNetworks, select: (r) => rows(r, "networks") });
  const verified = useQuery({
    queryKey: ["cngn-account", bank, account],
    enabled: !!bank && /^\d{10}$/.test(account),
    retry: false,
    queryFn: async () => {
      const response = await fiatService.verifyCngnAccount({ bankCode: bank!, accountNumber: account });
      if (response?.success === false || response?.error) throw new Error(response.error || "Account verification failed");
      return unwrapObject<{ accountName?: string }>(response)?.accountName ?? "";
    },
  });
  const withdraw = useMutation({
    mutationFn: async (totpCode?: string) => {
      if (!bank || !verified.data || !/^\d{10}$/.test(account) || Number(amount) <= 0) throw new Error("Verify the bank account and enter an amount.");
      if (Number(amount) > cngnBalance) throw new Error(`Insufficient cNGN balance (available: ${cngnBalance.toLocaleString()} cNGN).`);
      const response = await fiatService.withdrawCngn({
        amount, bankCode: bank, accountNumber: account, accountName: verified.data,
        ...(network ? { networkId: network } : {}), totpCode,
      });
      if (response?.success === false || response?.error) throw new Error(response.error || "Withdrawal failed");
      return response;
    },
    onSuccess: () => {
      modals.closeAll();
      successNotification("cNGN withdrawal submitted.");
      setAccount(""); setAmount(""); setBank(null);
      void queryClient.invalidateQueries({ queryKey: fiatKeys.historyRoot });
      void queryClient.invalidateQueries({ queryKey: fiatKeys.cngnBalance });
    },
    onError: errorMessageHandler,
  });
  const submit = () => {
    if (!user?.twoFaEnabled) { withdraw.mutate(undefined); return; }
    modals.open({
      ...DEFAULT_MODAL_SETTINGS,
      children: <AuthenticatorVerificationModal email={user.email ?? ""}
        intitiateWithdrawal={(_otp, totp) => { if (totp) withdraw.mutate(totp); }}
        onFallback={() => { modals.closeAll(); withdraw.mutate(undefined); }} />,
    });
  };
  return (
    <section className="flex min-w-0 flex-col gap-4 rounded-2xl border border-white/[0.06] bg-surface p-4 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-white">Withdraw cNGN to bank</h2>
        <span className="text-xs text-white/50">
          Available: <span className="font-semibold text-primary">{cngnBalance.toLocaleString(undefined, { maximumFractionDigits: 4 })} cNGN</span>
        </span>
      </div>
      {(banks.isError || networks.isError) && (
        <p className="rounded-lg border border-error-1/30 bg-error-1/10 px-3 py-2 text-xs text-error-1">
          cNGN service is currently unavailable. Please try again later or contact support.
        </p>
      )}
      <Select label="Bank" searchable placeholder="Search banks" data={(banks.data ?? []).map((b) => ({ value: String(b.code ?? b.bankCode), label: String(b.name ?? b.bankName) }))}
        value={bank} onChange={setBank} disabled={banks.isLoading} nothingFoundMessage="No matching banks" />
      <TextInput label="Account number" inputMode="numeric" maxLength={10} value={account}
        onChange={(e) => setAccount(e.currentTarget.value.replace(/\D/g, ""))} />
      <TextInput label="Account name" value={verified.data ?? ""} readOnly
        placeholder={verified.isFetching ? "Verifying account…" : "Verified name appears here"}
        error={verified.isError ? "Unable to verify this account" : undefined} />
      <Select label="Network" placeholder="Default network" value={network} onChange={setNetwork} clearable
        data={(networks.data ?? []).map((n) => ({ value: String(n.id ?? n.networkId), label: String(n.name ?? n.symbol) }))} />
      <NumberInput label="Amount (cNGN)" min={0} hideControls thousandSeparator value={amount} onChange={setAmount} />
      <Button fullWidth loading={withdraw.isPending} disabled={!bank || !verified.data || verified.isFetching || Number(amount) <= 0}
        onClick={submit}>Confirm cNGN withdrawal</Button>
    </section>
  );
}
