"use client";

import { detailRowProps } from "./detail-row";
import { TransactionDetailsModal } from "@/src/components/transactions/transaction-details-modal";

import { Select, Table, TableTbody, TableTd, TableTh, TableThead, TableTr, TextInput } from "@mantine/core";
import React, { useState } from "react";
import { Search } from "../icons/search";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { tradingKeys, tradingService } from "@/src/services/trading";
import {
  fmtDate,
  fmtNum,
  getPair,
  searchInputClass,
  selectStyles,
  StatusPill,
  TableCard,
  tableClassNames,
  ChipToggle,
  ResponsiveFilters,
} from "./orders-shared";

export const DebtHistory = () => {
  const t = useTranslations("Orders");
  const [selectedRecord, setSelectedRecord] = useState<Record<string, any> | null>(null);
  const [filter, setFilter] = useState("Borrowing");

  const { data: records, isLoading } = useQuery({
    queryKey: tradingKeys.marginBorrowHistory,
    queryFn: () => tradingService.marginBorrowHistory(),
    select: (res) => res?.data ?? [],
  });

  const allRecords: any[] = Array.isArray(records) ? records : [];

  const coin = (r: any) => r.base ?? r.coin ?? r.asset ?? r.symbol ?? getPair(r);
  const borrowed = (r: any) => r.borrowAmount ?? r.amount ?? r.quantity ?? r.borrowed ?? r.principal ?? 0;
  const interest = (r: any) => (r.interest !== undefined ? r.interest : 0);
  const category = (r: any) => (r.category && String(r.category).trim() !== "" ? r.category : (r.type && String(r.type).trim() !== "" ? r.type : (r.isRepay ? "Repayment" : "Borrowing")));
  const categoryLabel = (raw: string) =>
    raw === "Repayment" ? t("repayment") : raw === "Borrowing" ? t("borrowing") : raw;

  const display = allRecords.filter((r) => {
    const cat = String(category(r)).toLowerCase();
    if (filter === "Interest") return cat.includes("interest");
    if (filter === "Repayment") return cat.includes("repay");
    return cat.includes("borrow") || cat.includes("debt") || cat.includes("loan");
  });

  return (
    <div className="flex flex-col gap-6">
      <TransactionDetailsModal transaction={selectedRecord} onClose={() => setSelectedRecord(null)} />
      <div className="orders-filter">
        <ResponsiveFilters>
          <ChipToggle value={filter} options={["Borrowing", "Repayment", "Interest"]} onChange={setFilter} labels={{ Borrowing: t("borrowing"), Repayment: t("repayment"), Interest: t("interest") }} />
          <Select
            label={t("coin")}
            data={[{ value: "All", label: t("all") }]}
            classNames={selectStyles}
            className="w-[120px]"
          />
        </ResponsiveFilters>
        <div className="flex items-center gap-4">
          <TextInput
            classNames={searchInputClass}
            placeholder={t("search")}
            leftSection={<Search width={16} height={16} fill="white" className="opacity-40" />}
          />
          <button
            className="text-sm font-semibold text-white/40 hover:text-white transition-colors cursor-pointer px-2"
            onClick={() => setFilter("Borrowing")}
          >
            {t("reset")}
          </button>
        </div>
      </div>

      <TableCard loading={isLoading} hasData={display.length > 0} emptyTitle={t("emptyDebtHistory")}>
        <Table classNames={tableClassNames}>
          <TableThead>
            <TableTr>
              <TableTh className="pl-5">{t("coin")}</TableTh>
              <TableTh>{t("date")}</TableTh>
              <TableTh>{t("borrowing")}</TableTh>
              <TableTh>{t("interest")}</TableTh>
              <TableTh>{t("sum")}</TableTh>
              <TableTh>{t("category")}</TableTh>
            </TableTr>
          </TableThead>
          <TableTbody>
            {display.map((r: any, idx: number) => {
              const principal = Number(borrowed(r)) || 0;
              const int = Number(interest(r)) || 0;
              return (
                <TableTr key={r.id ?? idx} {...detailRowProps(() => setSelectedRecord(r))}>
                  <TableTd className="pl-5 !text-white !font-bold">{coin(r)}</TableTd>
                  <TableTd className="text-white/50">{fmtDate(r.createdAt)}</TableTd>
                  <TableTd className="tabular-nums">{fmtNum(principal)}</TableTd>
                  <TableTd className="tabular-nums">{fmtNum(int)}</TableTd>
                  <TableTd className="!text-white tabular-nums">{fmtNum(principal + int)}</TableTd>
                  <TableTd><StatusPill status={categoryLabel(category(r))} /></TableTd>
                </TableTr>
              );
            })}
          </TableTbody>
        </Table>
      </TableCard>
    </div>
  );
};