"use client";

import { Select, Table, TableTbody, TableTd, TableTh, TableThead, TableTr, TextInput } from "@mantine/core";
import React, { useMemo, useState } from "react";
import { Search } from "../icons/search";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { TransactionDetailsModal } from "@/src/components/transactions/transaction-details-modal";
import { openOrderDetailModal } from "@/src/components/trades/fee-risk-banner";
import { MarginOrdersShare } from "@/src/components/snapshot/margin-orders-share";
import {
  fmtDate,
  fmtNum,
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

const PAGE_SIZE = 10;

const normalizeStatus = (status: string) => status.trim().toLowerCase().replace(/[\s-]+/g, "_");

const statusCategory = (order: any): "open" | "filled" | "cancelled" | "partial" | "other" => {
  const raw = normalizeStatus(String(order?.orderStatus ?? order?.status ?? ""));
  if (["open", "new", "pending", "untriggered", "live", "active"].includes(raw)) return "open";
  if (["filled", "closed", "completed", "executed"].includes(raw)) return "filled";
  if (["cancelled", "canceled", "rejected", "expired"].includes(raw)) return "cancelled";
  if (["partially_filled", "partial_filled", "partiallyfilled"].includes(raw)) return "partial";
  return "other";
};

export const MarginOrderHistory = () => {
  const t = useTranslations("Orders");
  const [filter, setFilter] = useState("Cross");
  const [status, setStatus] = useState("All");
  const [pair, setPair] = useState("");
  const [orderType, setOrderType] = useState("All");
  const [tradeSide, setTradeSide] = useState("All");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState<any | null>(null);

  const { data: history, isLoading } = useQuery({
    queryKey: [...tradingKeys.marginOrderHistory, { page: 1, limit: 200 }],
    queryFn: () => tradingService.marginOrderHistory({ page: 1, limit: 200 }),
    select: (res) => res?.data ?? [],
  });

  const filtered = useMemo(() => {
    const allHistory: any[] = Array.isArray(history) ? history : [];
    const fromTs = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const toTs = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;
    return allHistory.filter((order) => {
      const type = String(order.orderType ?? order.order_type ?? order.type ?? "").toLowerCase();
      const side = String(order.side ?? order.order_side ?? "").toLowerCase();
      const mode = String(order.marginMode ?? order.margin_mode ?? order.tradeMode ?? "").toLowerCase();
      if (pair && !String(getPair(order)).toUpperCase().includes(pair.toUpperCase())) return false;
      if (orderType !== "All" && !type.includes(orderType.toLowerCase())) return false;
      if (tradeSide !== "All" && side !== tradeSide.toLowerCase()) return false;
      if (mode && mode !== filter.toLowerCase()) return false;
      if (status !== "All") {
        const category = statusCategory(order);
        if (status === "Closed") {
          if (category === "open" || category === "other") return false;
        } else if (status === "Partially Filled" ? category !== "partial" : category !== status.toLowerCase()) {
          return false;
        }
      }
      if (fromTs !== null || toTs !== null) {
        const ts = new Date(order.createdAt ?? order.created_at ?? order.time ?? 0).getTime();
        if (!Number.isFinite(ts)) return false;
        if (fromTs !== null && ts < fromTs) return false;
        if (toTs !== null && ts > toTs) return false;
      }
      return true;
    });
  }, [history, pair, orderType, tradeSide, filter, status, dateFrom, dateTo]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageRows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const withPageReset = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  };

  const openOrder = (order: any) => {
    const id = order?.id ?? order?.orderId ?? order?.order_id;
    if (id !== undefined && id !== null && String(id) !== "") {
      openOrderDetailModal(String(id), "margin");
      return;
    }
    setSelectedOrder(order);
  };

  const resetFilters = () => {
    setPair("");
    setOrderType("All");
    setTradeSide("All");
    setStatus("All");
    setDateFrom("");
    setDateTo("");
    setFilter("Cross");
    setPage(1);
  };

  const filterControls = (
    <>
      <Select label={t("orderType")} data={[{ value: "All", label: t("all") }, { value: "Limit", label: t("limit") }, { value: "Market", label: t("market") }]} value={orderType} onChange={withPageReset((value) => setOrderType(value ?? "All"))} classNames={selectStyles} className="w-full sm:w-[150px]" />
      <Select label={t("tradeSide")} data={[{ value: "All", label: t("all") }, { value: "Buy", label: t("buy") }, { value: "Sell", label: t("sell") }]} value={tradeSide} onChange={withPageReset((value) => setTradeSide(value ?? "All"))} classNames={selectStyles} className="w-full sm:w-[140px]" />
      <Select label={t("status")} data={[{ value: "All", label: t("all") }, { value: "Open", label: t("open") }, { value: "Closed", label: t("closed") }, { value: "Filled", label: t("filled") }, { value: "Partially Filled", label: t("partiallyFilled") }, { value: "Cancelled", label: t("cancelled") }]} value={status} onChange={withPageReset((value) => setStatus(value ?? "All"))} classNames={selectStyles} className="w-full sm:w-[160px]" />
      <ChipToggle value={filter} options={["Cross", "Isolated"]} onChange={withPageReset(setFilter)} labels={{ Cross: t("cross"), Isolated: t("isolated") }} />
    </>
  );

  return (
    <>
    <TransactionDetailsModal transaction={selectedOrder} onClose={() => setSelectedOrder(null)} />
    <div className="flex flex-col gap-6">
    <div className="orders-filter">
      <ResponsiveFilters>
        {filterControls}
      </ResponsiveFilters>
        <div className="flex min-w-0 flex-1 items-end gap-3">
          <TextInput
            classNames={searchInputClass}
            placeholder={t("searchPair")}
            leftSection={<Search width={16} height={16} fill="white" className="opacity-40" />}
            value={pair}
            onChange={(e) => { setPair(e.currentTarget.value); setPage(1); }}
            className="min-w-0 flex-1"
          />
          <input
            type="date"
            aria-label="From date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            className="h-10 shrink-0 rounded-lg border border-white/[0.09] bg-elevated px-2 text-xs text-white/80 outline-none focus:border-primary/50"
          />
          <input
            type="date"
            aria-label="To date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            className="h-10 shrink-0 rounded-lg border border-white/[0.09] bg-elevated px-2 text-xs text-white/80 outline-none focus:border-primary/50"
          />
          <button
            className="h-10 shrink-0 px-2 text-sm font-semibold text-white/40 hover:text-white transition-colors"
            onClick={resetFilters}
          >
            {t("reset")}
          </button>
          <MarginOrdersShare rows={filtered} />
        </div>
      </div>

      <TableCard loading={isLoading} hasData={filtered.length > 0} emptyTitle={t("emptyMarginOrderHistory")}>
        <Table classNames={tableClassNames}>
          <TableThead>
            <TableTr>
              <TableTh className="pl-5">{t("orderTime")}</TableTh>
              <TableTh>{t("tradingPair")}</TableTh>
              <TableTh>{t("type")}</TableTh>
              <TableTh>{t("side")}</TableTh>
              <TableTh>{t("price")}</TableTh>
              <TableTh>{t("executed")}</TableTh>
              <TableTh>{t("amount")}</TableTh>
              <TableTh>{t("status")}</TableTh>
            </TableTr>
          </TableThead>
          <TableTbody>
            {pageRows.map((order: any) => (
              <TableTr key={order.id ?? order.orderId ?? order.order_id} onClick={() => openOrder(order)} className="cursor-pointer">
                <TableTd className="pl-5 text-white/50">{fmtDate(order.createdAt ?? order.created_at)}</TableTd>
                <TableTd className="!text-white !font-bold">{getPair(order)}</TableTd>
                <TableTd>{order.type ?? order.orderType ?? "—"}</TableTd>
                <TableTd className={sideTone(order.side)}>{String(order.side ?? "—").toUpperCase()}</TableTd>
                <TableTd>{fmtNum(order.price)}</TableTd>
                <TableTd>{fmtNum(order.filled ?? order.filledQuantity ?? 0)}</TableTd>
                <TableTd>{fmtNum(order.amount ?? order.quantity)}</TableTd>
                <TableTd><StatusPill status={order.orderStatus ?? order.status} /></TableTd>
              </TableTr>
            ))}
          </TableTbody>
        </Table>
      </TableCard>

      {filtered.length > PAGE_SIZE && (
        <div className="flex items-center justify-between text-xs text-white/50">
          <span>
            {(currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)} / {filtered.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-white/[0.08] px-3 py-1.5 font-semibold text-white/70 transition-colors hover:bg-white/[0.05] disabled:opacity-40"
            >
              Prev
            </button>
            <span className="text-white/70">{currentPage} / {totalPages}</span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-white/[0.08] px-3 py-1.5 font-semibold text-white/70 transition-colors hover:bg-white/[0.05] disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
    </>
  );
};
