import { ReactNode } from "react";
import clsx from "clsx";

export function AccountPageHeader({
  title,
  description,
  icon,
  action,
  eyebrow = "Account center",
  compact = true,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  action?: ReactNode;
  eyebrow?: string;
  compact?: boolean;
}) {
  return (
    <header
      className={clsx(
        "relative isolate overflow-hidden border border-white/[0.08] shadow-[0_18px_48px_rgba(0,0,0,0.2)]",
        compact ? "rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4" : "rounded-3xl p-6 sm:p-7"
      )}
      style={{
        background:
          "radial-gradient(ellipse at 88% 0%, color-mix(in srgb, var(--color-primary) 20%, transparent), transparent 38%), linear-gradient(130deg, var(--color-elevated) 0%, var(--color-surface) 72%)",
      }}
    >
      <div
        className={clsx(
          "relative z-10 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:justify-between",
          compact ? "sm:items-center" : "sm:items-end sm:gap-5"
        )}
      >
        <div className={clsx("flex min-w-0 items-start", compact ? "gap-3 sm:flex-[1_1_15rem]" : "gap-4 sm:flex-[1_1_18rem]")}>
          <span
            className={clsx(
              "flex shrink-0 items-center justify-center rounded-2xl border border-primary/25 bg-primary/[0.12] text-primary",
              compact ? "h-10 w-10" : "h-12 w-12"
            )}
          >
            {icon}
          </span>
          <div className="min-w-0 break-words pt-0.5">
            <p
              className={clsx(
                "font-bold uppercase tracking-[0.17em] text-primary",
                compact ? "mb-1 text-[9px]" : "mb-1.5 text-[10px]"
              )}
            >
              {eyebrow}
            </p>
            <h1
              className={clsx(
                "font-bold leading-tight tracking-[-0.035em] text-white",
                compact
                  ? "text-xl sm:text-[22px]"
                  : "text-[26px] max-[640px]:text-[22px]"
              )}
            >
              {title}
            </h1>
            <p
              className={clsx(
                "text-white/55",
                compact
                  ? "mt-1 text-xs leading-5 max-sm:hidden"
                  : "mt-1.5 max-w-2xl text-sm leading-6"
              )}
            >
              {description}
            </p>
          </div>
        </div>
        {action && (
          <div
            className={clsx(
              "w-full min-w-0 max-w-full shrink-0 [&>button]:w-full sm:w-auto sm:[&>button]:w-auto"
            )}
          >
            {action}
          </div>
        )}
      </div>
    </header>
  );
}
