"use client";

import { Select, Table, TableTbody, TableTd, TableTh, TableThead, TableTr, TextInput } from "@mantine/core";
import React, { useState } from "react";
import { Search } from "../icons/search";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { tradingKeys, tradingService } from "@/src/services/trading";
import {
  fmtDate,
  fmtNum,
  getAmount,
  getPair,
  selectStyles,
  searchInputClass,
  sideTone,
  StatusPill,
  TableCard,
  tableClassNames,
  ChipToggle,
  ResponsiveFilters,
} from "./orders-shared";
import { TransactionDetailsModal } from "@/src/components/transactions/transaction-details-modal";
import { openOrderDetailModal } from "@/src/components/trades/fee-risk-banner";

export const MarginOrderDetails = () => {
  const t = useTranslations("Orders");
  const [filter, setFilter] = useState("Cross");
  const [pair, setPair] = useState("");
  const [orderType, setOrderType] = useState("All");
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null);

  const { data: records, isLoading } = useQuery({
    queryKey: tradingKeys.marginOrderHistory,
    queryFn: () => tradingService.marginOrderHistory(),
    select: (res) => res?.data ?? [],
  });

  const allRecords: any[] = Array.isArray(records) ? records : [];
  const filtered = allRecords.filter((r) => {
    if (pair && !String(getPair(r)).toUpperCase().includes(pair.toUpperCase())) return false;
    if (orderType !== "All") {
      const type = String(r.type ?? r.orderType ?? r.order_type ?? "").toLowerCase();
      if (!type.includes(orderType.toLowerCase())) return false;
    }
    const mode = String(r.marginMode ?? r.margin_mode ?? r.tradeMode ?? "").toLowerCase();
    if (mode && mode !== filter.toLowerCase()) return false;
    return true;
  });

  const openOrder = (record: any) => {
    const id = record?.id ?? record?.orderId ?? record?.order_id;
    if (id !== undefined && id !== null && String(id) !== "") {
      openOrderDetailModal(String(id), "margin");
      return;
    }
    setSelectedRecord(record);
  };

  const fee = (r: any) =>
    [
      r.cumExecFee,
      r.cumulative_fee,
      r.cumulativeFee,
      r.feeTotal,
      r.fee_total,
      r.feeAmount,
      r.fee_amount,
      r.fillFee,
      r.fill_fee,
      r.execFee,
      r.exec_fee,
      r.tradingFee,
      r.trading_fee,
      r.fee,
      r.commission,
    ].find((value) => value !== null && value !== undefined && value !== "" && Number(value) > 0);
  const filled = (r: any) =>
    [r.cumExecQty, r.filled, r.filledQuantity].find(
      (value) => value !== null && value !== undefined && value !== ""
    );
  const total = (r: any) =>
    [r.cumExecValue, r.total].find(
      (value) => value !== null && value !== undefined && value !== ""
    ) ?? (r.price && r.quantity ? r.price * r.quantity : null);

  return (
    <>
    <TransactionDetailsModal
      transaction={selectedRecord}
      onClose={() => setSelectedRecord(null)}
    />
    <div className="flex flex-col gap-6">
      <div className="orders-filter">
        <ResponsiveFilters>
          <Select
            label={t("orderType")}
            data={[
              { value: "All", label: t("all") },
              { value: "Limit", label: t("limit") },
              { value: "Market", label: t("market") },
            ]}
            value={orderType}
            onChange={(value) => setOrderType(value ?? "All")}
            classNames={selectStyles}
            className="w-[150px]"
          />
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
            onClick={() => {
              setPair("");
              setOrderType("All");
              setFilter("Cross");
            }}
          >
            {t("reset")}
          </button>
        </div>
      </div>

      <TableCard loading={isLoading} hasData={filtered.length > 0} emptyTitle={t("emptyMarginTradeRecords")}>
        <Table classNames={tableClassNames}>
          <TableThead>
            <TableTr>
              <TableTh className="pl-5">{t("date")}</TableTh>
              <TableTh className="w-[14%]">{t("tradingPair")}</TableTh>
              <TableTh className="w-[9%]">{t("side")}</TableTh>
              <TableTh className="text-right">{t("price")}</TableTh>
              <TableTh className="text-right">{t("filledAmount")}</TableTh>
              <TableTh className="text-right">{t("fee")}</TableTh>
              <TableTh className="text-right">{t("total")}</TableTh>
              <TableTh className="w-[9%]">{t("status")}</TableTh>
            </TableTr>
          </TableThead>
          <TableTbody>
            {filtered.map((r: any) => (
              <TableTr
                key={r.id ?? r.orderId ?? r.order_id}
                onClick={() => openOrder(r)}
                className="cursor-pointer"
              >
                <TableTd className="pl-5 text-white/50">{fmtDate(r.createdAt)}</TableTd>
                <TableTd className="!text-white !font-bold">{getPair(r)}</TableTd>
                <TableTd className={sideTone(r.side)}>{String(r.side ?? "—").toUpperCase()}</TableTd>
                <TableTd className="whitespace-nowrap text-right font-mono tabular-nums">{fmtNum(r.price)}</TableTd>
                <TableTd className="whitespace-nowrap text-right font-mono tabular-nums">{fmtNum(filled(r) ?? getAmount(r))}</TableTd>
                <TableTd className="whitespace-nowrap text-right font-mono tabular-nums">
                  {fmtNum(fee(r))} <span className="text-white/40">{r.feeCurrency || r.fee_currency || r.feeAsset || r.fee_asset || r.quote || ""}</span>
                </TableTd>
                <TableTd className="whitespace-nowrap text-right font-mono tabular-nums">{fmtNum(total(r))}</TableTd>
                <TableTd><StatusPill status={r.orderStatus ?? r.status} /></TableTd>
              </TableTr>
            ))}
          </TableTbody>
        </Table>
      </TableCard>
    </div>
    </>
  );
};
