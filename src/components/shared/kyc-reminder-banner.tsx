"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { MdArrowForward, MdVerifiedUser } from "react-icons/md";
import { isKycApproved } from "@/src/lib/normalize-kyc-status";
import { useUserStore } from "@/src/stores/user-store";
import { userKeys, userService } from "@/src/services/user";

const REVIEW_STATUSES = new Set(["pending", "processing", "under_review"]);
const REJECTED_STATUSES = new Set(["rejected", "failed"]);

export function KycReminderBanner() {
  const router = useRouter();
  const user = useUserStore((state) => state.user);
  const hydrated = useUserStore((state) => state.hydrated);

  const { data: status, isLoading } = useQuery({
    queryKey: userKeys.kycStatus,
    queryFn: () => userService.getKycStatus(),
    select: (response) =>
      String(response?.data?.status ?? response?.status ?? "").toLowerCase(),
    staleTime: 60_000,
    retry: false,
    enabled: hydrated && Boolean(user),
  });

  if (!hydrated || !user || isLoading) return null;

  const currentStatus = status ?? String(user.kycStatus ?? "").toLowerCase();
  if (user.isIDverified || isKycApproved(currentStatus)) return null;

  const isPending = REVIEW_STATUSES.has(currentStatus);
  const isRejected = REJECTED_STATUSES.has(currentStatus);
  const message = isPending
    ? "Your identity verification is under review."
    : isRejected
      ? "Your identity verification needs attention. Please resubmit your details."
      : "Complete identity verification to unlock all account features.";
  const action = isPending
    ? "View KYC status"
    : isRejected
      ? "Resubmit KYC"
      : "Complete KYC";

  return (
    <div
      role="status"
      className="flex w-full items-center justify-between gap-3 border-b border-amber-400/20 bg-amber-400/[0.08] px-4 py-2.5 text-amber-100 min-[1150px]:px-8"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <MdVerifiedUser className="shrink-0 text-amber-300" size={18} />
        <p className="min-w-0 text-xs leading-relaxed text-amber-100/85">{message}</p>
      </div>
      <button
        type="button"
        onClick={() => router.push("/account/kyc")}
        className="flex shrink-0 items-center gap-1 rounded-md bg-amber-300 px-3 py-1.5 text-[11px] font-bold text-[#181a20] transition-colors hover:bg-amber-200"
      >
        {action}
        <MdArrowForward size={14} />
      </button>
    </div>
  );
}
