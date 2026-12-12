"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Table, TableTr, TableTh, TableTd, Menu } from "@mantine/core";
import { modals } from "@mantine/modals";
import { MdKeyboardArrowDown } from "react-icons/md";
import { tradingService } from "@/src/services/trading";
import { errorMessageHandler } from "@/src/lib/error-handler";
import { successNotification } from "@/src/lib/notification-handler";
import { DEFAULT_MODAL_SETTINGS } from "@/src/utils/constants";
import { isDustPositionSize } from "@/src/components/trades/positions-table";
import { InlineLoading } from "../shared/inline-loading";
import clsx from "clsx";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

const MODAL_STYLES = {
  content: { backgroundColor: "#13151c", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px" },
  header: { backgroundColor: "transparent", padding: "16px 20px" },
  body: { padding: "0 20px 20px" },
};

const isLongSide = (side: unknown) => /^(buy|long)$/i.test(String(side ?? ""));

export const MarginPositions = () => {
  const t = useTranslations("Wallet");
  const tc = useTranslations("Trading");
  const router = useRouter();
  const queryClient = useQueryClient();
  const [closingKey, setClosingKey] = useState<string | null>(null);

  const { data: rawPositions = [], isLoading, error } = useQuery({
    queryKey: ["margin-positions"],
    queryFn: () => tradingService.marginPositions(),
    staleTime: 30_000,
    throwOnError: false,
    retry: false,
  });
  useEffect(() => {
    if (error) errorMessageHandler(error as any);
  }, [error]);

  const { mutate: closePosition } = useMutation({
    mutationFn: (pos: any) => {
      const pair = pos.pair || `${pos.base}/${pos.quote}`;
      const base = pos.base || pair.split("/")[0];
      const quote = pos.quote || pair.split("/")[1] || "USDT";
      return tradingService.closeMarginPosition({
        base,
        quote,
        side: pos.side,
        quantity: Number(pos.quantity || 0),
      });
    },
    onSuccess: (res: any) => {
      queryClient.invalidateQueries({ queryKey: ["margin-positions"] });
      queryClient.invalidateQueries({ queryKey: ["portfolio"] });
      queryClient.invalidateQueries({ queryKey: ["margin-balance"] });
      queryClient.invalidateQueries({ queryKey: ["balance"] });
      if (res?.flipped) {
        errorMessageHandler(
          new Error("Close order created an opposing margin position — please review your open positions.")
        );
        return;
      }
      if (res?.closed === false) {
        errorMessageHandler(
          new Error("Close order submitted, but the margin position is still open.")
        );
        return;
      }
      successNotification(tc("positionClosed"));
    },
    onError: (e) => errorMessageHandler(e),
    onSettled: () => setClosingKey(null),
  });

  const confirmClose = (pos: any, key: string) => {
    const pair = pos.pair || `${pos.base}/${pos.quote}`;
    const base = pos.base || pair.split("/")[0];
    modals.openConfirmModal({
      ...DEFAULT_MODAL_SETTINGS,
      size: "sm",
      styles: MODAL_STYLES,
      title: <span className="text-base font-bold text-white">{tc("closePosition")}</span>,
      children: (
        <p className="text-sm text-white/70">
          {tc("closePositionConfirm", {
            direction: isLongSide(pos.side) ? tc("long") : tc("short"),
            size: Number(pos.quantity || 0).toLocaleString(undefined, { maximumFractionDigits: 6 }),
            base,
            pair,
          })}
        </p>
      ),
      labels: { confirm: tc("closeAtMarket"), cancel: tc("cancel") },
      confirmProps: { color: "red" },
      onConfirm: () => {
        setClosingKey(key);
        closePosition(pos);
      },
    });
  };

  // Normalize positions data - handle both array and object with data property, and filter dust
  const rawList = Array.isArray(rawPositions) ? rawPositions : Array.isArray((rawPositions as any)?.data) ? (rawPositions as any).data : [];
  const positions = rawList.filter((pos: any) =>
    !isDustPositionSize(
      Math.abs(Number(pos?.quantity ?? pos?.size ?? 0)),
      Number(pos?.markPrice ?? pos?.mark_price ?? pos?.price ?? 0)
    )
  );

  if (isLoading) return <InlineLoading />;

  return (
    <div className="rounded-2xl border border-white/[0.06] bg-[#181a20] overflow-hidden">
      <div className="overflow-x-auto">
        <Table
          classNames={{
            table: "min-w-[700px]",
            th: "!text-white/40 !uppercase !tracking-wider !text-2xs !font-bold !border-b !border-white/[0.06] !py-4 !bg-[#181a20]",
            td: "!text-sm !py-4 !border-b !border-white/[0.04] !font-medium",
            tr: "hover:!bg-white/[0.02] !transition-colors group",
          }}
        >
          <thead>
                <TableTr>
                  <TableTh className="!pl-6">{t("tradingPair")}</TableTh>
                  <TableTh>{t("assets")}</TableTh>
                  <TableTh>{t("size")}</TableTh>
                  <TableTh>{t("leverage")}</TableTh>
                  <TableTh>{t("marginUsed")}</TableTh>
                  <TableTh className="!pr-6 !text-right">{t("action")}</TableTh>
                </TableTr>
          </thead>
          <tbody>
            {!positions.length ? (
              <TableTr>
                <TableTd colSpan={6}>
                  <div className="flex flex-col items-center justify-center py-12 gap-3 text-white/25">
                    <svg
                      width="32"
                      height="32"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.5}
                      className="opacity-50"
                    >
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                    <span className="text-sm font-medium">{t("noMarginPositions")}</span>
                  </div>
                </TableTd>
              </TableTr>
            ) : (
              positions.map((pos: any, idx: number) => {
                const pair = pos.pair || `${pos.base}/${pos.quote}`;
                const base = pos.base || pair.split("/")[0];
                const quote = pos.quote || pair.split("/")[1] || "USDT";
                const rowKey = String(pos.id || `${pair}-${pos.side}-${idx}`);
                const isClosing = closingKey === rowKey;
                
                return (
                  <TableTr key={rowKey}>
                    <TableTd className="!pl-6">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span className="text-base font-bold text-white">
                            {pair}
                          </span>
                          <span
                            className={clsx(
                              "text-2xs font-bold uppercase px-1.5 py-0.5 rounded-md",
                              pos.side === "buy" || pos.side === "BUY"
                                ? "bg-emerald-400/10 text-emerald-400"
                                : "bg-red-400/10 text-red-400"
                            )}
                          >
                            {pos.side}
                          </span>
                        </div>
                        <span className="text-xs text-white/40">
                          {t("positionId", { id: pos.id?.slice(0, 8) })}
                        </span>
                      </div>
                    </TableTd>
                    <TableTd>
                      <div className="flex flex-col gap-1">
                        <span className="text-sm font-semibold text-white/80">{base}</span>
                        <span className="text-xs text-white/40">{quote}</span>
                      </div>
                    </TableTd>
                    <TableTd>
                      <div className="flex flex-col gap-1">
                        <span className="text-sm font-mono font-medium text-white">
                          {Number(pos.quantity || 0).toLocaleString()}
                        </span>
                        <span className="text-xs font-mono text-white/40">
                          @ ${Number(pos.price || 0).toLocaleString(undefined, { maximumFractionDigits: 6 })}
                        </span>
                      </div>
                    </TableTd>
                    <TableTd>
                      <span className="inline-flex items-center gap-1 bg-primary/10 text-primary text-xs font-bold px-2 py-1 rounded">
                        {Number(pos.leverage) > 0 ? pos.leverage : 1}x
                      </span>
                    </TableTd>
                    <TableTd>
                      <div className="flex flex-col gap-1">
                        <span className="text-sm font-mono font-medium text-white">
                          {Number(pos.marginUsed || 0).toLocaleString()}
                        </span>
                        <span className="text-xs text-white/40">{quote}</span>
                      </div>
                    </TableTd>
                    <TableTd className="!pr-6 !text-right">
                      <Menu 
                        position="bottom-end" 
                        withArrow 
                        arrowPosition="center"
                        offset={4}
                        classNames={{
                          dropdown: "!bg-[#181a20] !border !border-white/[0.06] !rounded-xl !p-1 !shadow-xl",
                          item: "!text-sm !font-semibold !text-white/70 hover:!text-white hover:!bg-white/[0.05] !rounded-lg !py-2 !px-4 !transition-colors",
                        }}
                      >
                        <Menu.Target>
                          <button className="inline-flex items-center gap-1 bg-white/[0.05] text-white/70 hover:bg-white/10 hover:text-white py-1.5 px-3 rounded-lg cursor-pointer transition-all active:scale-95 border border-white/[0.05]">
                            <span className="text-xs font-semibold">{t("manage")}</span>
                            <MdKeyboardArrowDown size={14} />
                          </button>
                        </Menu.Target>

                        <Menu.Dropdown>
                          <Menu.Item onClick={() => router.push(`/trades/spot?pair=${pair.replace('/', '_')}`)}>
                            {t("tradePair", { pair })}
                          </Menu.Item>
                          <Menu.Divider className="!border-white/[0.06]" />
                          <Menu.Item
                            disabled={isClosing}
                            onClick={() => confirmClose(pos, rowKey)}
                            className="!text-red-400 hover:!bg-red-400/10 hover:!text-red-400"
                          >
                            {isClosing ? tc("closing") : t("closePosition")}
                          </Menu.Item>
                        </Menu.Dropdown>
                      </Menu>
                    </TableTd>
                  </TableTr>
                );
              })
            )}
          </tbody>
        </Table>
      </div>
    </div>
  );
};
