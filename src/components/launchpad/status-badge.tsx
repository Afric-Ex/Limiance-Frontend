"use client";

import clsx from "clsx";

const STATUS_STYLES: Record<string, string> = {
  DRAFT: "bg-white/10 text-white/50",
  UPCOMING: "bg-primary/10 text-primary",
  ACTIVE: "bg-success-6/10 text-success-6",
  ENDED: "bg-white/10 text-white/60",
  SUCCESS: "bg-success-6/10 text-success-6",
  FAILED: "bg-error-1/10 text-error-1",
  CANCELLED: "bg-error-1/10 text-error-1",
};

export function LaunchpadStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
        STATUS_STYLES[status] ?? STATUS_STYLES.DRAFT,
      )}
    >
      {status || "DRAFT"}
    </span>
  );
}
