"use client";

import { useState } from "react";
import dayjs from "dayjs";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/src/components/shared/skeleton";
import { referralService, referralKeys } from "@/src/services/referral";
import { successNotification, errorNotification } from "@/src/lib/notification-handler";
import { MdGroupAdd, MdContentCopy, MdCheck, MdHistory } from "react-icons/md";
import { FaGift } from "react-icons/fa6";

const RECENT_LIMIT = 5;

const formatDate = (value?: string): string | null => {
  if (!value) return null;
  const parsed = dayjs(value);
  return parsed.isValid() ? parsed.format("MMM D, YYYY · HH:mm") : null;
};

export function ReferralSection() {
  const [copied, setCopied] = useState(false);

  const summaryQuery = useQuery({
    queryKey: referralKeys.summary,
    queryFn: () => referralService.getSummary(),
    staleTime: 60_000,
    retry: false,
  });

  const rewardsQuery = useQuery({
    queryKey: referralKeys.rewards(1, RECENT_LIMIT),
    queryFn: () => referralService.getRewards({ page: 1, limit: RECENT_LIMIT }),
    staleTime: 60_000,
    retry: false,
  });

  const summary = summaryQuery.data;
  const rewards = rewardsQuery.data?.rows ?? [];
  const loading = summaryQuery.isLoading || rewardsQuery.isLoading;
  const unavailable =
    !loading && (summaryQuery.isError || rewardsQuery.isError) && !summary;

  const referralLink = summary?.referralCode
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/auth/signup?ref=${encodeURIComponent(summary.referralCode)}`
    : "";

  const copyLink = async () => {
    if (!referralLink) return;
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      successNotification("Referral link copied");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      errorNotification("Could not copy link — copy it manually");
    }
  };

  const earnings = summary ? Object.entries(summary.earningsByAsset) : [];

  return (
    <section className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.05fr)_minmax(340px,0.95fr)]">
      <article className="flex flex-col gap-5 rounded-2xl border border-white/[0.07] bg-surface p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <MdGroupAdd size={17} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">Refer &amp; earn</h2>
            <p className="text-xs text-white/45">
              Share your link and earn a commission on fees paid by traders you refer.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col gap-3">
            <Skeleton variant="text" width={160} height={14} />
            <Skeleton variant="text" width="100%" height={40} />
          </div>
        ) : unavailable ? (
          <p className="border-t border-white/[0.08] pt-4 text-sm text-white/45">
            Referral details are unavailable right now. Please try again later.
          </p>
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-white/45">
                Your referral link
              </span>
              <div className="flex items-center gap-2">
                <code className="min-w-0 flex-1 truncate rounded-xl border border-white/[0.09] bg-black/20 px-3.5 py-2.5 text-sm text-white/80">
                  {referralLink || "—"}
                </code>
                <button
                  type="button"
                  onClick={copyLink}
                  disabled={!referralLink}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {copied ? <MdCheck size={15} /> : <MdContentCopy size={15} />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
              {summary?.referralCode && (
                <p className="text-xs text-white/40">
                  Code: <span className="font-semibold text-white/60">{summary.referralCode}</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-2 rounded-xl border border-primary/15 bg-primary/[0.07] p-4">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-white/45">
                  Traders referred
                </span>
                <span className="text-lg font-bold tabular-nums text-white">
                  {summary?.totalReferred ?? 0}
                </span>
              </div>
              <div className="flex flex-col gap-2 rounded-xl border border-amber-400/15 bg-amber-400/[0.07] p-4">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-white/45">
                  Commission payouts
                </span>
                <span className="text-lg font-bold tabular-nums text-white">
                  {summary?.totalRewards ?? 0}
                </span>
              </div>
            </div>

            {earnings.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {earnings.map(([asset, amount]) => (
                  <span
                    key={asset}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-white/60"
                  >
                    <FaGift size={11} className="text-primary" />
                    <span className="font-semibold tabular-nums text-white">{amount}</span> {asset} earned
                  </span>
                ))}
              </div>
            )}
          </>
        )}
      </article>

      <aside className="flex min-h-[270px] flex-col rounded-2xl border border-white/[0.07] bg-surface p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div>
            <h2 className="text-base font-semibold text-white">Recent commissions</h2>
            <p className="mt-1 text-xs text-white/45">Latest referral payouts from referred traders&apos; fees.</p>
          </div>
          {!loading && !unavailable && rewards.length > 0 && (
            <span className="shrink-0 text-xs tabular-nums text-white/40">Last {rewards.length}</span>
          )}
        </div>

        {loading ? (
          <div className="flex flex-1 flex-col justify-center divide-y divide-white/[0.06]">
            {[0, 1, 2].map((key) => (
              <div key={key} className="flex items-center justify-between gap-4 py-4">
                <Skeleton variant="text" width={160} height={14} />
                <Skeleton variant="text" width={80} height={14} />
              </div>
            ))}
          </div>
        ) : unavailable ? (
          <p className="flex flex-1 items-center justify-center py-8 text-center text-sm text-white/45">
            Commission history is unavailable right now.
          </p>
        ) : rewards.length > 0 ? (
          <ul className="flex flex-1 flex-col divide-y divide-white/[0.06]">
            {rewards.map((reward) => {
              const date = formatDate(reward.createdAt);
              return (
                <li key={reward.id} className="flex items-center gap-3 py-3.5 first:pt-4 last:pb-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <FaGift size={12} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-white">
                      {reward.symbol || reward.marketType || "Referral commission"}
                    </p>
                    {date && <p className="mt-0.5 text-[11px] text-white/40">{date}</p>}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold tabular-nums text-white">
                      +{reward.commissionAmount}{" "}
                      <span className="text-white/45">{reward.currency}</span>
                    </p>
                    {reward.commissionRate && (
                      <p className="mt-0.5 text-[11px] tabular-nums text-white/35">
                        {reward.commissionRate} of fee
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
            <MdHistory size={22} className="mb-3 text-white/35" />
            <p className="text-sm font-medium text-white/70">No commissions yet</p>
            <p className="mt-1 max-w-xs text-xs leading-5 text-white/40">
              When traders you refer pay fees, your commission will appear here.
            </p>
          </div>
        )}
      </aside>
    </section>
  );
}
