"use client";

import clsx from "clsx";
import { FiMaximize2, FiMinimize2 } from "react-icons/fi";

export type ChartView = "chart" | "depth" | "overview" | "data";

export const CHART_VIEWS: readonly ChartView[] = ["chart", "depth", "overview", "data"];

const LABELS: Record<ChartView, string> = {
  chart: "Chart",
  depth: "Depth",
  overview: "Overview",
  data: "Data",
};

export function ChartViewTabs({
  value,
  onChange,
  views = CHART_VIEWS,
  className,
  onZoomClick,
  isFullscreen = false,
}: {
  value: ChartView;
  onChange: (view: ChartView) => void;
  views?: readonly ChartView[];
  className?: string;
  onZoomClick?: () => void;
  isFullscreen?: boolean;
}) {
  return (
    <div className={clsx("flex shrink-0 items-center", onZoomClick && "w-full", className)}>
      {views.map((view) => (
        <button
          key={view}
          type="button"
          onClick={() => onChange(view)}
          aria-pressed={value === view}
          className={clsx(
            "relative h-10 px-3 text-sm font-semibold transition-colors",
            value === view
              ? "text-white after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary"
              : "text-white/40 hover:text-white/70"
          )}
        >
          {LABELS[view]}
        </button>
      ))}
      {onZoomClick && (
        <button
          type="button"
          onClick={onZoomClick}
          aria-label={isFullscreen ? "Exit full screen" : "Enter full screen"}
          title={isFullscreen ? "Exit full screen" : "Enter full screen"}
          className="ml-auto inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-white/55 transition-colors hover:bg-white/[0.08] hover:text-white"
        >
          {isFullscreen ? <FiMinimize2 size={15} /> : <FiMaximize2 size={15} />}
        </button>
      )}
    </div>
  );
}
