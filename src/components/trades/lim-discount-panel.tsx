"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader } from "@mantine/core";
import { modals } from "@mantine/modals";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  MdLocalFireDepartment,
  MdCheck,
  MdOutlineSavings,
} from "react-icons/md";
import { userKeys, userService } from "@/src/services/user";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { buildSettingsPayload } from "@/src/lib/user-settings";
import { useLimWallet } from "@/src/hooks/use-lim-wallet";
import { successNotification } from "@/src/lib/notification-handler";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { DEFAULT_MODAL_SETTINGS } from "@/src/utils/constants";
import type {
  LimDiscountMarket,
  LimDiscountPairSelection,
} from "@/src/types/settings";

const MARKETS: { key: LimDiscountMarket; label: string }[] = [
  { key: "spot", label: "Spot" },
  { key: "margin", label: "Margin" },
  { key: "futures", label: "Futures" },
];

const MASTER_KEY: Record<LimDiscountMarket, string> = {
  spot: "useLIMToPayFees",
  margin: "useLIMToPayMarginFees",
  futures: "useLIMToPayFuturesFees",
};

const EMPTY_SELECTION: LimDiscountPairSelection = {
  spot: [],
  margin: [],
  futures: [],
};

const toList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];

const normalizeSelection = (raw: unknown): LimDiscountPairSelection => {
  const source = (raw ?? {}) as Record<string, unknown>;
  return {
    spot: toList(source.spot),
    margin: toList(source.margin),
    futures: toList(source.futures),
  };
};

// lim_discount_pct arrives as a fraction ("0.1" = 10%). Values above 1 are
// already treated as a percentage so both shapes render sensibly.
const formatDiscount = (raw: unknown): string | null => {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return null;
  const pct = n <= 1 ? n * 100 : n;
  return `${Number(pct.toFixed(2))}%`;
};

const formatBalance = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: 4 });

function Toggle({
  checked,
  disabled,
  onChange,
  ariaLabel,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
        checked ? "bg-primary-strong" : "bg-white/[0.12]"
      } ${disabled ? "cursor-not-allowed opacity-40" : ""}`}
    >
      <span
        className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform duration-200 ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/[0.08] bg-black/20 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wide text-white/40">{label}</div>
      <div className="mt-0.5 font-mono text-sm font-bold text-white">{value}</div>
    </div>
  );
}

export function LimDiscountPanel({
  defaultMarket = "spot",
}: {
  defaultMarket?: LimDiscountMarket;
}) {
  const queryClient = useQueryClient();
  const [activeMarket, setActiveMarket] = useState<LimDiscountMarket>(defaultMarket);
  const [masters, setMasters] =
    useState<Record<LimDiscountMarket, boolean>>({ spot: false, margin: false, futures: false });
  const [selection, setSelection] = useState<LimDiscountPairSelection>(EMPTY_SELECTION);
  const [pending, setPending] = useState(false);

  const { data: pairSettings, isLoading: pairsLoading } = useQuery({
    queryKey: userKeys.limDiscountPairs,
    queryFn: () => userService.getLimDiscountPairs(),
    select: (res: any) => res.data ?? res,
    retry: false,
  });

  const { data: settingsData, isLoading: settingsLoading } = useQuery({
    queryKey: userKeys.settings,
    queryFn: () => userService.getSettings(),
    select: (res: any) => res.data ?? res,
    retry: false,
  });

  const { data: feeTier } = useQuery({
    queryKey: tradingKeys.userFeeTier,
    queryFn: () => tradingService.userFeeTier(),
    select: (res: any) => res?.data ?? res,
    staleTime: 60_000,
    retry: false,
    throwOnError: false,
  });

  const lim = useLimWallet();

  useEffect(() => {
    if (!pairSettings) return;
    setMasters({
      spot: Boolean(pairSettings.useLIMToPayFees),
      margin: Boolean(pairSettings.useLIMToPayMarginFees),
      futures: Boolean(pairSettings.useLIMToPayFuturesFees),
    });
    setSelection(normalizeSelection(pairSettings.limDiscountPairs));
  }, [pairSettings]);

  const availableByMarket = useMemo<Record<LimDiscountMarket, any[]>>(() => {
    const src = pairSettings?.availablePairs ?? {};
    return {
      spot: Array.isArray(src.spot) ? src.spot : [],
      margin: Array.isArray(src.margin) ? src.margin : [],
      futures: Array.isArray(src.futures) ? src.futures : [],
    };
  }, [pairSettings]);

  const eligibleSymbols = (m: LimDiscountMarket): string[] =>
    availableByMarket[m]
      .filter((p) => p.lim_discount_enabled !== false)
      .map((p) => String(p.symbol));

  const totalSelected =
    selection.spot.length + selection.margin.length + selection.futures.length;

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: userKeys.limDiscountPairs });
    queryClient.invalidateQueries({ queryKey: userKeys.settings });
    queryClient.invalidateQueries({ queryKey: tradingKeys.userFeeTier });
  };

  const run = async (fn: () => Promise<unknown>) => {
    setPending(true);
    try {
      await fn();
    } catch (e) {
      errorMessageHandler(e);
    } finally {
      invalidate();
      setPending(false);
    }
  };

  const saveMasterFlags = (patch: Partial<Record<LimDiscountMarket, boolean>>) => {
    const tradePatch: Record<string, boolean> = {};
    (Object.keys(patch) as LimDiscountMarket[]).forEach((m) => {
      tradePatch[MASTER_KEY[m]] = Boolean(patch[m]);
    });
    return userService.updateSettings(
      buildSettingsPayload(settingsData, { tradeFeeDeductions: tradePatch as any })
    );
  };

  const handleToggleMaster = (m: LimDiscountMarket, next: boolean) => {
    if (!settingsData) return;
    setMasters((prev) => ({ ...prev, [m]: next }));
    // Enabling a market with nothing chosen yet should also pick all its
    // eligible pairs, so the switch visibly does something.
    const all = eligibleSymbols(m);
    if (next && selection[m].length === 0 && all.length > 0) {
      setSelection((prev) => ({ ...prev, [m]: all }));
      void run(async () => {
        await Promise.all([
          saveMasterFlags({ [m]: true }),
          userService.updateLimDiscountPairs({ marketType: m, pairs: all }),
        ]);
        successNotification(`LIM discount enabled for ${m} pairs`);
      });
      return;
    }
    void run(() => saveMasterFlags({ [m]: next }));
  };

  const handleTogglePair = (m: LimDiscountMarket, symbol: string, next: boolean) => {
    setSelection((prev) => {
      const current = prev[m];
      const exists = current.includes(symbol);
      if (next && !exists) return { ...prev, [m]: [...current, symbol] };
      if (!next && exists) return { ...prev, [m]: current.filter((s) => s !== symbol) };
      return prev;
    });
    void run(() =>
      userService.updateLimDiscountPairs({ marketType: m, pair: symbol, enabled: next })
    );
  };

  const handleSelectAll = (m: LimDiscountMarket) => {
    const pairs = eligibleSymbols(m);
    setSelection((prev) => ({ ...prev, [m]: pairs }));
    void run(() => userService.updateLimDiscountPairs({ marketType: m, pairs }));
  };

  const handleClear = (m: LimDiscountMarket) => {
    setSelection((prev) => ({ ...prev, [m]: [] }));
    void run(() => userService.updateLimDiscountPairs({ marketType: m, pairs: [] }));
  };

  const handleEnableAll = () => {
    if (!settingsData) return;
    const all = {
      spot: eligibleSymbols("spot"),
      margin: eligibleSymbols("margin"),
      futures: eligibleSymbols("futures"),
    };
    setMasters({ spot: true, margin: true, futures: true });
    setSelection(all);
    void run(async () => {
      await Promise.all([
        saveMasterFlags({ spot: true, margin: true, futures: true }),
        userService.updateLimDiscountPairs(all),
      ]);
      successNotification("LIM fee discount enabled across all markets");
    });
  };

  const handleDisableAll = () => {
    if (!settingsData) return;
    setMasters({ spot: false, margin: false, futures: false });
    setSelection(EMPTY_SELECTION);
    void run(async () => {
      await Promise.all([
        saveMasterFlags({ spot: false, margin: false, futures: false }),
        userService.updateLimDiscountPairs({ spot: [], margin: [], futures: [] }),
      ]);
      successNotification("LIM fee discount disabled");
    });
  };

  if (pairsLoading || settingsLoading) {
    return (
      <div className="flex min-h-[320px] items-center justify-center">
        <Loader color="blue" />
      </div>
    );
  }

  const activePairs = availableByMarket[activeMarket];
  const activeSelection = selection[activeMarket];
  const tier = feeTier?.tier ?? 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/25 via-primary/[0.08] to-transparent p-4">
        <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-primary/25 blur-2xl" />
        <div className="relative flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/20 text-primary">
            <MdLocalFireDepartment size={22} />
          </div>
          <div className="min-w-0">
            <h4 className="text-base font-bold text-white">Save on fees with LIM</h4>
            <p className="mt-0.5 text-xs leading-snug text-white/60">
              Pay trading fees in LIM and get a discount on every eligible pair you
              choose. Manage it right here or for the whole market in one tap.
            </p>
          </div>
        </div>

        <div className="relative mt-3 flex flex-col gap-2 sm:grid sm:grid-cols-3">
          <StatCard label="LIM Balance" value={formatBalance(lim.available)} />
          <StatCard label="Active Pairs" value={String(totalSelected)} />
          <StatCard label="VIP Tier" value={`VIP ${tier}`} />
        </div>

        <div className="relative mt-3 flex gap-2">
          <button
            type="button"
            onClick={handleEnableAll}
            disabled={pending || !settingsData}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary-strong px-3 py-2 text-xs font-bold text-white transition-all hover:bg-primary active:scale-[0.98] disabled:opacity-50"
          >
            Enable All Markets
          </button>
          <button
            type="button"
            onClick={handleDisableAll}
            disabled={pending || !settingsData}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/[0.10] bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white/80 transition-all hover:bg-white/[0.08] active:scale-[0.98] disabled:opacity-50"
          >
            Disable All
          </button>
        </div>
      </div>

      {/* Market tabs */}
      <div className="flex items-center gap-1.5 rounded-xl border border-white/[0.06] bg-white/[0.02] p-1">
        {MARKETS.map(({ key, label }) => {
          const isActive = activeMarket === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setActiveMarket(key)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                isActive
                  ? "bg-primary-strong text-white"
                  : "text-white/55 hover:bg-white/[0.05] hover:text-white"
              }`}
            >
              {label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  isActive ? "bg-white/20 text-white" : "bg-white/[0.08] text-white/60"
                }`}
              >
                {selection[key].length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active market card */}
      <div className="flex flex-col gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.05] text-white/70">
              <MdOutlineSavings size={18} />
            </div>
            <div>
              <div className="text-sm font-bold text-white">
                Pay {MARKETS.find((m) => m.key === activeMarket)?.label} fees in LIM
              </div>
              <div className="text-[11px] text-white/45">
                {masters[activeMarket]
                  ? "LIM payment is on for this market"
                  : "Turn on to start earning the discount"}
              </div>
            </div>
          </div>
          <Toggle
            checked={masters[activeMarket]}
            disabled={pending || !settingsData}
            onChange={(next) => handleToggleMaster(activeMarket, next)}
            ariaLabel={`Use LIM to pay ${activeMarket} fees`}
          />
        </div>

        <div className="h-px bg-white/[0.06]" />

        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-white/40">
            Eligible Pairs
          </span>
          <div className="flex items-center gap-3 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => handleSelectAll(activeMarket)}
              disabled={pending || activePairs.length === 0}
              className="text-primary transition-colors hover:text-primary/80 disabled:opacity-40"
            >
              Select all
            </button>
            <span className="text-white/15">|</span>
            <button
              type="button"
              onClick={() => handleClear(activeMarket)}
              disabled={pending || activeSelection.length === 0}
              className="text-white/50 transition-colors hover:text-white disabled:opacity-40"
            >
              Clear
            </button>
          </div>
        </div>

        {activePairs.length === 0 ? (
          <div className="rounded-xl border border-white/[0.06] bg-black/20 px-4 py-6 text-center text-xs text-white/45">
            No {activeMarket} pairs are eligible for the LIM discount yet.
          </div>
        ) : (
          <div className="flex max-h-[240px] flex-col gap-1.5 overflow-y-auto pr-1">
            {activePairs.map((pair: any) => {
              const symbol = String(pair.symbol);
              const eligible = pair.lim_discount_enabled !== false;
              const isSelected = activeSelection.includes(symbol);
              const discount = formatDiscount(pair.lim_discount_pct);
              return (
                <div
                  key={symbol}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-all ${
                    !eligible
                      ? "border-white/[0.04] bg-white/[0.01] opacity-50"
                      : isSelected
                        ? "border-primary/40 bg-primary/[0.08]"
                        : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.14]"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                      isSelected
                        ? "border-primary-strong bg-primary-strong text-white"
                        : "border-white/[0.18] text-transparent"
                    }`}
                  >
                    <MdCheck size={13} />
                  </span>
                  <span className="flex-1 truncate text-sm font-semibold text-white/90">
                    {symbol}
                  </span>
                  {discount ? (
                    <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                      {discount} off
                    </span>
                  ) : !eligible ? (
                    <span className="shrink-0 text-[10px] text-white/35">Not eligible</span>
                  ) : null}
                  <Toggle
                    checked={isSelected}
                    disabled={!eligible || pending}
                    onChange={(next) => handleTogglePair(activeMarket, symbol, next)}
                    ariaLabel={`Apply LIM discount to ${symbol}`}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => modals.closeAll()}
          className="h-10 rounded-xl bg-white/[0.05] px-5 text-sm font-semibold text-white transition-all hover:bg-white/[0.08] active:scale-[0.98]"
        >
          Done
        </button>
      </div>
    </div>
  );
}

const MODAL_STYLES = {
  content: {
    backgroundColor: "#181a20",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "20px",
  },
  header: {
    backgroundColor: "#181a20",
    borderBottom: "1px solid rgba(255,255,255,0.06)",
    padding: "14px 20px",
  },
  body: { backgroundColor: "#181a20", padding: "16px 20px 20px" },
};

export function openLimDiscountPanel(defaultMarket?: LimDiscountMarket) {
  modals.open({
    ...DEFAULT_MODAL_SETTINGS,
    size: "md",
    centered: true,
    styles: MODAL_STYLES,
    title: (
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
          <MdLocalFireDepartment size={16} />
        </span>
        <span className="text-sm font-bold text-white">LIM Fee Discount</span>
      </div>
    ),
    children: <LimDiscountPanel defaultMarket={defaultMarket} />,
  });
}
