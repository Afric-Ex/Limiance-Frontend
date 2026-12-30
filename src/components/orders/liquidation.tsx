"use client";

import { detailRowProps } from "./detail-row";
import { TransactionDetailsModal } from "@/src/components/transactions/transaction-details-modal";

import { Select, Table, TableTbody, TableTd, TableTh, TableThead, TableTr, TextInput } from "@mantine/core";
import React, { useMemo, useState } from "react";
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
  sideTone,
  TableCard,
  tableClassNames,
  ChipToggle,
  ResponsiveFilters,
} from "./orders-shared";

export const Liquidation = () => {
  const t = useTranslations("Orders");
  const [selectedRecord, setSelectedRecord] = useState<Record<string, any> | null>(null);
  const [filter, setFilter] = useState("Liquidation Orders");
  const [pairSearch, setPairSearch] = useState("");
  const [pairFilter, setPairFilter] = useState("All");

  const { data: records, isLoading } = useQuery({
    queryKey: tradingKeys.marginLiquidationHistory,
    queryFn: () => tradingService.marginLiquidationHistory(),
    select: (res) => res?.data ?? [],
    retry: false,
    throwOnError: false,
  });

  const allRecords = useMemo<any[]>(
    () => (Array.isArray(records) ? records : []),
    [records]
  );
  const pairOptions = useMemo(
    () =>
      Array.from(
        new Set(
          allRecords
            .map((record) => getPair(record))
            .filter((pair) => pair && pair !== "—")
        )
      ).sort(),
    [allRecords]
  );
  const filteredRecords = useMemo(
    () =>
      allRecords.filter((record) => {
        const pair = String(getPair(record)).toUpperCase();
        if (pairFilter !== "All" && pair !== pairFilter.toUpperCase()) return false;
        if (pairSearch && !pair.includes(pairSearch.toUpperCase())) return false;
        return true;
      }),
    [allRecords, pairFilter, pairSearch]
  );

  return (
    <div className="flex flex-col gap-6">
      <TransactionDetailsModal transaction={selectedRecord} onClose={() => setSelectedRecord(null)} />
      <div className="orders-filter">
        <ResponsiveFilters>
          <ChipToggle value={filter} options={["Liquidation Orders", "Liquidation History"]} onChange={setFilter} labels={{ "Liquidation Orders": t("liquidationOrders"), "Liquidation History": t("liquidationHistory") }} />
          <Select
            label={t("tradingPair")}
            data={[
              { value: "All", label: t("all") },
              ...pairOptions.map((pair) => ({ value: pair, label: pair })),
            ]}
            value={pairFilter}
            onChange={(value) => setPairFilter(value ?? "All")}
            classNames={selectStyles}
            className="w-[140px]"
          />
        </ResponsiveFilters>
        <div className="flex items-center gap-4">
          <TextInput
            classNames={searchInputClass}
            placeholder={t("searchPair")}
            leftSection={<Search width={16} height={16} fill="white" className="opacity-40" />}
            value={pairSearch}
            onChange={(event) => setPairSearch(event.currentTarget.value)}
          />
          <button
            className="text-sm font-semibold text-white/40 hover:text-white transition-colors cursor-pointer px-2"
            onClick={() => {
              setFilter("Liquidation Orders");
              setPairFilter("All");
              setPairSearch("");
            }}
          >
            {t("reset")}
          </button>
        </div>
      </div>

      <TableCard loading={isLoading} hasData={filteredRecords.length > 0} emptyTitle={t("emptyLiquidationRecords")}>
        <Table classNames={tableClassNames}>
          <TableThead>
            <TableTr>
              <TableTh className="pl-5">{t("coin")}</TableTh>
              <TableTh>{t("tradingPair")}</TableTh>
              <TableTh>{t("type")}</TableTh>
              <TableTh>{t("date")}</TableTh>
              <TableTh>{t("price")}</TableTh>
              <TableTh>{t("executed")}</TableTh>
              <TableTh>{t("amount")}</TableTh>
              <TableTh>{t("total")}</TableTh>
            </TableTr>
          </TableThead>
          <TableTbody>
            {filteredRecords.map((r: any, idx: number) => {
              const price = Number(r.price ?? r.liquidationPrice ?? 0) || 0;
              const qty = Number(r.quantity ?? r.executed ?? r.filled ?? 0) || 0;
              return (
                <TableTr key={r.id ?? idx} {...detailRowProps(() => setSelectedRecord(r))}>
                  <TableTd className="pl-5 !text-white !font-bold">{r.coin ?? r.asset ?? getPair(r)}</TableTd>
                  <TableTd>{getPair(r)}</TableTd>
                  <TableTd className={sideTone(r.side)}>{r.side ? String(r.side).toUpperCase() : t("liquidated")}</TableTd>
                  <TableTd className="text-white/50">{fmtDate(r.createdAt ?? r.time)}</TableTd>
                  <TableTd className="tabular-nums">{fmtNum(price)}</TableTd>
                  <TableTd className="tabular-nums">{fmtNum(qty)}</TableTd>
                  <TableTd className="tabular-nums">{fmtNum(r.amount ?? qty)}</TableTd>
                  <TableTd className="tabular-nums">{fmtNum(price * qty)}</TableTd>
                </TableTr>
              );
            })}
          </TableTbody>
        </Table>
      </TableCard>
    </div>
  );
};