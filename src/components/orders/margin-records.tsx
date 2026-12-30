"use client";

import { detailRowProps } from "./detail-row";

import { Table, TableTbody, TableTd, TableTh, TableThead, TableTr, TextInput } from "@mantine/core";
import React, { useState } from "react";
import { Search } from "../icons/search";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { TransactionDetailsModal } from "@/src/components/transactions/transaction-details-modal";
import {
  fmtDateTime,
  fmtNum,
  getPair,
  searchInputClass,
  StatusPill,
  TableCard,
  tableClassNames,
  ChipToggle,
  ResponsiveFilters,
} from "./orders-shared";

export const MarginRecords = () => {
  const t = useTranslations("Orders");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedTransaction, setSelectedTransaction] = useState<any | null>(null);

  const { data: records, isLoading } = useQuery({
    queryKey: tradingKeys.marginTransactions(1),
    queryFn: () => tradingService.marginTransactions({ page: 1, limit: 50 }),
    select: (res) => res?.data ?? [],
  });

  const allRecords: any[] = Array.isArray(records) ? records : [];

  const assetOf = (r: any) => r.asset ?? r.coin ?? r.base ?? r.currency ?? getPair(r);
  const principalOf = (r: any) => r.principal ?? r.borrowAmount ?? r.amount ?? r.quantity ?? r.borrowed ?? 0;
  const interestOf = (r: any) => r.interest ?? r.interestAccrued ?? r.accruedInterest ?? 0;
  const totalOf = (r: any) => r.total ?? r.totalAmount ?? (Number(principalOf(r)) || 0) + (Number(interestOf(r)) || 0);
  const typeRaw = (r: any) =>
    String(r.type ?? r.transactionType ?? r.category ?? (r.isRepay ? "repayment" : "borrow")).toLowerCase();
  const typeLabel = (r: any) => {
    const raw = typeRaw(r);
    if (raw.includes("repay")) return t("repayment");
    if (raw.includes("borrow") || raw.includes("loan") || raw.includes("debt")) return t("borrow");
    if (raw.includes("interest")) return t("interest");
    return raw ? raw.replace(/_/g, " ") : "—";
  };

  const filtered = allRecords.filter((r) => {
    const q = search.trim().toLowerCase();
    if (q) {
      const hay = `${assetOf(r)} ${getPair(r)}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    const raw = typeRaw(r);
    if (filter === "Repayment") return raw.includes("repay");
    if (filter === "Borrow") return raw.includes("borrow") || raw.includes("loan");
    if (filter === "Interest") return raw.includes("interest");
    return true;
  });

  return (
    <div className="flex flex-col gap-6">
      <TransactionDetailsModal
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />
      <div className="orders-filter">
        <ResponsiveFilters>
          <ChipToggle
            value={filter}
            options={["All", "Borrow", "Repayment", "Interest"]}
            onChange={setFilter}
            labels={{ All: t("all"), Borrow: t("borrow"), Repayment: t("repayment"), Interest: t("interest") }}
          />
        </ResponsiveFilters>
        <div className="flex items-center gap-4">
          <TextInput
            classNames={searchInputClass}
            placeholder={t("search")}
            leftSection={<Search width={16} height={16} fill="white" className="opacity-40" />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
          />
          <button
            className="text-sm font-semibold text-white/40 hover:text-white transition-colors cursor-pointer px-2"
            onClick={() => { setSearch(""); setFilter("All"); }}
          >
            {t("reset")}
          </button>
        </div>
      </div>

      <TableCard loading={isLoading} hasData={filtered.length > 0} emptyTitle={t("emptyMarginRecords")}>
        <Table classNames={tableClassNames}>
          <TableThead>
            <TableTr>
              <TableTh className="pl-5">{t("time")}</TableTh>
              <TableTh>{t("type")}</TableTh>
              <TableTh>{t("coin")}</TableTh>
              <TableTh>{t("principal")}</TableTh>
              <TableTh>{t("interest")}</TableTh>
              <TableTh>{t("total")}</TableTh>
              <TableTh>{t("status")}</TableTh>
            </TableTr>
          </TableThead>
          <TableTbody>
            {filtered.map((rec: any, idx: number) => (
              <TableTr
                key={rec.id ?? idx}
                {...detailRowProps(() => setSelectedTransaction(rec))}
                className="cursor-pointer hover:!bg-white/[0.03] focus-visible:!outline focus-visible:!outline-primary"
              >
                <TableTd className="pl-5 text-white/50">{fmtDateTime(rec.createdAt ?? rec.time ?? rec.updatedAt)}</TableTd>
                <TableTd className="capitalize">{typeLabel(rec)}</TableTd>
                <TableTd className="!text-white !font-bold">{assetOf(rec) ?? "—"}</TableTd>
                <TableTd className="tabular-nums">{fmtNum(principalOf(rec))}</TableTd>
                <TableTd className="tabular-nums">{fmtNum(interestOf(rec))}</TableTd>
                <TableTd className="!text-white tabular-nums">{fmtNum(totalOf(rec))}</TableTd>
                <TableTd><StatusPill status={rec.status} /></TableTd>
              </TableTr>
            ))}
          </TableTbody>
        </Table>
      </TableCard>
    </div>
  );
};
