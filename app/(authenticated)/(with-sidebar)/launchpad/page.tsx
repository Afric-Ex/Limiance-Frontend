"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import clsx from "clsx";
import { RiRocketLine, RiRefreshLine, RiSearchLine } from "react-icons/ri";
import { TextInput } from "@mantine/core";
import { launchpadService, launchpadKeys, LaunchpadProject } from "@/src/services/launchpad";
import { AccountPageHeader } from "@/src/components/settings/account-page-header";
import { EmptyState } from "@/src/components/ui/empty-state";
import { LaunchpadStatusBadge } from "@/src/components/launchpad/status-badge";

const STATUS_FILTERS = [
  { key: "", label: "All" },
  { key: "UPCOMING", label: "Upcoming" },
  { key: "ACTIVE", label: "Live" },
  { key: "ENDED", label: "Ended" },
  { key: "SUCCESS", label: "Success" },
] as const;

function formatDate(value: string): string {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isFinite(d.getTime())
    ? d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
    : "—";
}

export function LaunchpadCard({ project }: { project: LaunchpadProject }) {
  return (
    <Link
      href={`/launchpad/${encodeURIComponent(project.slug || project.id)}`}
      className="group flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-surface p-5 transition-colors hover:border-primary/30 hover:bg-white/[0.035]"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/[0.08] bg-black/25 text-primary">
          {project.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={project.logo_url} alt={project.name} className="h-full w-full object-cover" />
          ) : (
            <RiRocketLine size={22} />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-white">{project.name}</h3>
            {project.is_featured && (
              <span className="shrink-0 rounded-full bg-amber-400/10 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-400">
                Featured
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-white/40">
            {project.symbol} · {project.sale_type}
          </p>
        </div>
        <LaunchpadStatusBadge status={project.status} />
      </div>

      <p className="line-clamp-2 min-h-[2.5rem] text-xs leading-5 text-white/50">
        {project.summary || "No summary provided."}
      </p>

      <div className="grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-3 text-center">
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-wider text-white/35">Starts</p>
          <p className="mt-1 truncate text-[11px] font-medium text-white/70">{formatDate(project.start_time)}</p>
        </div>
        <div className="border-x border-white/[0.06]">
          <p className="text-[9px] font-semibold uppercase tracking-wider text-white/35">Hard cap</p>
          <p className="mt-1 truncate text-[11px] font-medium text-white/70">{project.hard_cap || "—"}</p>
        </div>
        <div>
          <p className="text-[9px] font-semibold uppercase tracking-wider text-white/35">Ends</p>
          <p className="mt-1 truncate text-[11px] font-medium text-white/70">{formatDate(project.end_time)}</p>
        </div>
      </div>
    </Link>
  );
}

export default function LaunchpadListPage() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");

  const query = useMemo(
    () => ({ status: status || undefined, query: search.trim() || undefined, limit: 24 }),
    [status, search],
  );

  const { data, isLoading, isError, refetch, isFetching } = useQuery({
    queryKey: launchpadKeys.list({ status: query.status, query: query.query }),
    queryFn: () => launchpadService.listProjects(query),
    staleTime: 60_000,
  });

  const projects = data?.projects ?? [];

  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-col gap-5 pb-8 page-enter">
      <AccountPageHeader
        compact
        title="Launchpad"
        description="Discover and participate in new token sales on Limiance."
        icon={<RiRocketLine size={20} />}
        eyebrow="Token Sales"
        action={
          <div className="flex items-center gap-2">
            <Link
              href="/launchpad/apply"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-primary/90"
            >
              <RiRocketLine size={16} />
              Apply to Launch
            </Link>
            <button
              type="button"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 text-sm font-semibold text-white/70 transition-colors hover:bg-white/[0.07] hover:text-white disabled:opacity-50"
            >
              <RiRefreshLine size={16} className={isFetching ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key || "all"}
              type="button"
              onClick={() => setStatus(f.key)}
              className={clsx(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                status === f.key
                  ? "bg-primary/15 text-primary"
                  : "text-white/45 hover:bg-white/[0.05] hover:text-white/75",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <TextInput
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          placeholder="Search projects"
          leftSection={<RiSearchLine size={15} />}
          classNames={{
            input:
              "!min-h-10 !rounded-xl !border-white/[0.07] !bg-black/15 !pl-10 !text-sm !text-white placeholder:!text-white/30 focus:!border-primary/50",
            section: "!text-white/35",
          }}
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[220px] animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState
          icon={<RiRefreshLine size={32} />}
          caption={
            <>
              Couldn&apos;t load projects.
              <button type="button" onClick={() => void refetch()} className="mt-2 block text-xs text-primary underline">
                Try again
              </button>
            </>
          }
        />
      ) : projects.length === 0 ? (
        <EmptyState icon={<RiRocketLine size={32} />} caption="No launchpad projects yet. New sales appear here." />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => (
            <LaunchpadCard key={p.id || p.slug} project={p} />
          ))}
        </div>
      )}
    </main>
  );
}
