"use client";

import { detailRowProps } from "./detail-row";

import { Select, Table, TableTh, TableTr, TableTd, TableTbody, TableThead } from "@mantine/core";
import { useState } from "react";
import { DateInput } from "@mantine/dates";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { tradingKeys, tradingService } from "@/src/services/trading";
import { OrdersEmptyState, parseDate, ResponsiveFilters, TableCard, tableClassNames } from "./orders-shared";
import { TransactionDetailsModal } from "@/src/components/transactions/transaction-details-modal";

const selectStyles = {
  input: "!h-10 !rounded-lg !border !border-white/[0.09] hover:!border-white/[0.16] focus:!border-primary/50 !text-white !bg-elevated !text-sm !font-medium !transition-colors",
  label: "!text-xs !font-semibold !text-white/40 !mb-1.5",
  dropdown: "!bg-elevated !border-white/[0.08]",
  option: "hover:!bg-white/[0.04] !text-sm data-[checked]:!bg-primary/20 data-[checked]:!text-primary"
};

const dateStyles = {
  input: "!h-10 !rounded-lg !border !border-white/[0.09] hover:!border-white/[0.16] focus:!border-primary/50 !text-white !bg-elevated !text-sm !font-medium !transition-colors",
  label: "!text-xs !font-semibold !text-white/40 !mb-1.5",
  calendarHeader: "!text-white",
  day: "data-[selected]:!bg-primary hover:!bg-white/[0.04]",
};

export const SpotRecords = () => {
  const t = useTranslations("Orders");
  const [selectedTransaction, setSelectedTransaction] = useState<any | null>(null);
  const { data: records, isLoading } = useQuery({
    queryKey: tradingKeys.orderHistory(),
    queryFn: () => tradingService.spotOrderHistory(),
    select: (res) => res?.data ?? [],
  });

  return (
    <div className="flex flex-col gap-6">
      <TransactionDetailsModal
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />
      <div className="orders-filter">
        <ResponsiveFilters>
          <DateInput label={t("date")} classNames={dateStyles} className="w-[160px]" />
          <Select
            label={t("time")}
            data={[{ value: "Last 7 Days", label: t("last7Days") }, { value: "Last 30 Days", label: t("last30Days") }]}
            classNames={selectStyles}
            className="w-[140px]"
          />
          <Select
            label={t("coin")}
            data={[{ value: "All", label: t("all") }, { value: "BTC", label: "BTC" }, { value: "ETH", label: "ETH" }]}
            classNames={selectStyles}
            className="w-[120px]"
          />
          <Select
            label={t("side")}
            data={[{ value: "All", label: t("all") }, { value: "Buy", label: t("buy") }, { value: "Sell", label: t("sell") }]}
            classNames={selectStyles}
            className="w-[140px]"
          />
        </ResponsiveFilters>
      </div>
      {!isLoading && !records?.length ? (
        <OrdersEmptyState title={t("emptySpotRecords")} description={t("emptySpotRecordsDescription")} />
      ) : (
        <TableCard loading={isLoading} hasData={!!records?.length} emptyTitle={t("emptySpotRecords")}>
          <Table classNames={tableClassNames}>
            <TableThead>
              <TableTr>
                <TableTh>{t("pair")}</TableTh>
                <TableTh>{t("side")}</TableTh>
                <TableTh>{t("time")}</TableTh>
                <TableTh>{t("price")}</TableTh>
                <TableTh>{t("quantity")}</TableTh>
                <TableTh>{t("status")}</TableTh>
              </TableTr>
            </TableThead>
            <TableTbody>
              {records?.map((rec: any, idx: number) => {
                const isBuy = rec.side?.toLowerCase() === "buy";
                return (
                  <TableTr key={rec.id || idx} {...detailRowProps(() => setSelectedTransaction(rec))}
                    className="cursor-pointer focus-visible:!outline focus-visible:!outline-primary">
                    <TableTd className="!text-white !font-bold">{rec.pair || [rec.base || "", rec.quote || ""].join("/")}</TableTd>
                    <TableTd><span className={isBuy ? "text-emerald-400" : "text-red-400"}>{rec.side}</span></TableTd>
                    <TableTd>{parseDate(rec.createdAt)?.toLocaleString() ?? "—"}</TableTd>
                    <TableTd className="font-mono">{Number(rec.price || 0).toLocaleString(undefined, { maximumFractionDigits: 6 })}</TableTd>
                    <TableTd className="font-mono">{Number(rec.quantity || rec.amount || 0).toLocaleString()}</TableTd>
                    <TableTd className="capitalize">{rec.status || t("closed")}</TableTd>
                  </TableTr>
                );
              })}
            </TableTbody>
          </Table>
        </TableCard>
      )}
    </div>
  );
};
