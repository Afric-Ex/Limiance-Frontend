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
  sideTone,
  StatusPill,
  TableCard,
  tableClassNames,
  ChipToggle,
  ResponsiveFilters,
} from "./orders-shared";

export const MarginRecords = () => {
  const t = useTranslations("Orders");
  const [filter, setFilter] = useState("Cross");
  const [pair, setPair] = useState("");
  const [selectedTransaction, setSelectedTransaction] = useState<any | null>(null);

  const { data: records, isLoading } = useQuery({
    queryKey: tradingKeys.marginTransactions(1),
    queryFn: () => tradingService.marginTransactions({ page: 1, limit: 50 }),
    select: (res) => res?.data ?? [],
  });

  const allRecords: any[] = Array.isArray(records) ? records : [];
  const filtered = pair
    ? allRecords.filter((r) => String(getPair(r)).toUpperCase().includes(pair.toUpperCase()))
    : allRecords;

  return (
    <div className="flex flex-col gap-6">
      <TransactionDetailsModal
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />
      <div className="orders-filter">
        <ResponsiveFilters>
          <ChipToggle value={filter} options={["Cross", "Isolated"]} onChange={setFilter} labels={{ Cross: t("cross"), Isolated: t("isolated") }} />
        </ResponsiveFilters>
        <div className="flex items-center gap-4">
          <TextInput
            classNames={searchInputClass}
            placeholder={t("searchPair")}
            leftSection={<Search width={16} height={16} fill="white" className="opacity-40" />}
            onChange={(e) => setPair(e.currentTarget.value)}
          />
          <button
            className="text-sm font-semibold text-white/40 hover:text-white transition-colors cursor-pointer px-2"
            onClick={() => setPair("")}
          >
            {t("reset")}
          </button>
        </div>
      </div>

      <TableCard loading={isLoading} hasData={filtered.length > 0} emptyTitle={t("emptyMarginRecords")}>
        <Table classNames={tableClassNames}>
          <TableThead>
            <TableTr>
              <TableTh className="pl-5">{t("pair")}</TableTh>
              <TableTh>{t("side")}</TableTh>
              <TableTh>{t("time")}</TableTh>
              <TableTh>{t("price")}</TableTh>
              <TableTh>{t("quantity")}</TableTh>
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
                <TableTd className="pl-5 !text-white !font-bold">{getPair(rec)}</TableTd>
                <TableTd className={sideTone(rec.side)}>{rec.side ?? "—"}</TableTd>
                <TableTd className="text-white/50">{fmtDateTime(rec.createdAt)}</TableTd>
                <TableTd className="tabular-nums">{fmtNum(rec.price)}</TableTd>
                <TableTd className="tabular-nums">{fmtNum(rec.quantity ?? rec.amount)}</TableTd>
                <TableTd><StatusPill status={rec.status} /></TableTd>
              </TableTr>
            ))}
          </TableTbody>
        </Table>
      </TableCard>
    </div>
  );
};