"use client";

import { useState } from "react";
import { Button, NumberInput } from "@mantine/core";
import { useMutation } from "@tanstack/react-query";
import { fiatService } from "@/src/services/fiat";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { Copy } from "../shared/copy";

const inputClass =
  "!bg-white/[0.03] !border !border-white/[0.08] hover:!border-white/[0.18] focus:!border-primary/60 !rounded-xl !h-[56px] !text-white !text-sm placeholder:!text-white/20";

export function FiatCngnDeposit() {
  const [amount, setAmount] = useState<string | number>("");
  const [account, setAccount] = useState<{
    accountNumber?: string;
    accountName?: string;
    bankName?: string;
    amount?: string | number;
    reference?: string;
  } | null>(null);

  const { mutate: createAccount, isPending } = useMutation({
    mutationFn: () => fiatService.createCngnDepositAccount({ amount, symbol: "CNGN" }),
    onSuccess: (res: any) => {
      if (res?.success === false || res?.error) {
        errorMessageHandler(new Error(res?.error || "Failed to create cNGN deposit account"));
        return;
      }
      setAccount(res?.data ?? res);
    },
    onError: (e) => errorMessageHandler(e as any),
  });

  if (account?.accountNumber) {
    return (
      <div className="flex flex-col gap-4 rounded-xl border border-white/[0.06] bg-white/[0.02] p-5">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-white">cNGN Virtual Deposit Account</span>
          <Button size="xs" variant="subtle" onClick={() => setAccount(null)}>
            New Deposit
          </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg bg-white/[0.03] p-3">
            <div className="text-xs text-white/40">Bank Name</div>
            <div className="font-semibold text-white">{account.bankName || "—"}</div>
          </div>
          <div className="rounded-lg bg-white/[0.03] p-3">
            <div className="text-xs text-white/40">Account Name</div>
            <div className="font-semibold text-white">{account.accountName || "—"}</div>
          </div>
          <div className="rounded-lg bg-white/[0.03] p-3 flex items-center justify-between">
            <div>
              <div className="text-xs text-white/40">Account Number</div>
              <div className="font-semibold text-white tabular-nums">{account.accountNumber}</div>
            </div>
            <Copy text={account.accountNumber} />
          </div>
          <div className="rounded-lg bg-white/[0.03] p-3">
            <div className="text-xs text-white/40">Amount (NGN)</div>
            <div className="font-semibold text-white tabular-nums">
              ₦{Number(account.amount ?? amount).toLocaleString()}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <label className="text-xs pl-1 font-semibold text-white/40 uppercase tracking-wider">
          Amount (NGN → cNGN)
        </label>
        <NumberInput
          value={amount}
          onChange={setAmount}
          min={100}
          placeholder="Enter amount in NGN"
          thousandSeparator=","
          hideControls
          classNames={{ input: inputClass }}
        />
      </div>
      <Button
        fullWidth
        loading={isPending}
        disabled={!Number(amount) || Number(amount) < 100}
        className="!h-[50px] !rounded-xl !bg-primary hover:!bg-primary/90 !text-white !font-bold"
        onClick={() => createAccount()}
      >
        Generate cNGN Deposit Account
      </Button>
    </div>
  );
}
