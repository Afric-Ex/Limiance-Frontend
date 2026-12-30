"use client";

import { detailRowProps } from "./detail-row";
import { TransactionDetailsModal } from "@/src/components/transactions/transaction-details-modal";

import { Table, TableTbody, TableTd, TableTh, TableThead, TableTr, TextInput } from "@mantine/core";
import React, { useState } from "react";
import { Search } from "../icons/search";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { tradingKeys, tradingService } from "@/src/services/trading";
import {
  fmtDate,
  fmtNum,
  searchInputClass,
  StatusPill,
  TableCard,
  tableClassNames,
  ChipToggle,
  ResponsiveFilters,
} from "./orders-shared";

export const CapitalFlow = () => {
  const t = useTranslations("Orders");
  const [selectedRecord, setSelectedRecord] = useState<Record<string, any> | null>(null);
  const [filter, setFilter] = useState("Capital Flow");

  const [coinSearch, setCoinSearch] = useState("");
  const flowType = filter === "Transfer" ? "transfer" : "all";

  const { data: records, isLoading } = useQuery({
    queryKey: tradingKeys.marginCapitalFlow(flowType, coinSearch),
    queryFn: () =>
      tradingService.marginCapitalFlow({
        type: flowType,
        coin: coinSearch.trim() || undefined,
        limit: 50,
      }),
    select: (res) => res?.data ?? [],
  });

  const allRecords: any[] = Array.isArray(records) ? records : [];

  const coin = (r: any) => r.base ?? r.coin ?? r.asset ?? r.symbol ?? "—";
  const amount = (r: any) => r.borrowAmount ?? r.amount ?? r.quantity ?? r.borrowed ?? 0;
  const typeName = (r: any) =>
    (r.type && String(r.type).trim() !== ""
      ? r.type
      : r.transactionType && String(r.transactionType).trim() !== ""
        ? r.transactionType
        : r.isRepay
          ? "repayment"
          : "borrow");
  const typeLabel = (raw: string) => {
    const v = String(raw).toLowerCase();
    if (v.includes("repay")) return t("repayment");
    if (v.includes("borrow") || v.includes("loan")) return t("borrow");
    if (v.includes("transfer")) return t("transfer");
    if (v.includes("interest")) return t("interest");
    return raw;
  };

  return (
    <div className="flex flex-col gap-6">
      <TransactionDetailsModal transaction={selectedRecord} onClose={() => setSelectedRecord(null)} />
      <div className="orders-filter">
        <ResponsiveFilters>
          <ChipToggle
            value={filter}
            options={["Capital Flow", "Transfer"]}
            onChange={setFilter}
            labels={{ "Capital Flow": t("capitalFlow"), Transfer: t("transfer") }}
          />
        </ResponsiveFilters>
        <div className="flex items-center gap-4">
          <TextInput
            classNames={searchInputClass}
            placeholder={t("searchCoin")}
            value={coinSearch}
            onChange={(e) => setCoinSearch(e.currentTarget.value)}
            leftSection={<Search width={16} height={16} fill="white" className="opacity-40" />}
          />
          <button
            className="text-sm font-semibold text-white/40 hover:text-white transition-colors cursor-pointer px-2"
            onClick={() => {
              setFilter("Capital Flow");
              setCoinSearch("");
            }}
          >
            {t("reset")}
          </button>
        </div>
      </div>

      <TableCard loading={isLoading} hasData={allRecords.length > 0} emptyTitle={t("emptyCapitalFlow")}>
        <Table classNames={tableClassNames}>
          <TableThead>
            <TableTr>
              <TableTh className="pl-5">{t("date")}</TableTh>
              <TableTh>{t("coin")}</TableTh>
              <TableTh>{t("amount")}</TableTh>
              <TableTh>{t("type")}</TableTh>
              <TableTh>{t("status")}</TableTh>
            </TableTr>
          </TableThead>
          <TableTbody>
            {allRecords.map((r: any, idx: number) => (
              <TableTr key={r.id ?? idx} {...detailRowProps(() => setSelectedRecord(r))}>
                <TableTd className="pl-5 text-white/50">{fmtDate(r.createdAt)}</TableTd>
                <TableTd className="!text-white !font-bold">{coin(r)}</TableTd>
                <TableTd className="!text-white tabular-nums">{fmtNum(amount(r))}</TableTd>
                <TableTd className="capitalize">{typeLabel(typeName(r))}</TableTd>
                <TableTd><StatusPill status={r.status} /></TableTd>
              </TableTr>
            ))}
          </TableTbody>
        </Table>
      </TableCard>
    </div>
  );
};
