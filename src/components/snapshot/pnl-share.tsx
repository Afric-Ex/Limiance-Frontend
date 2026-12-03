"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { FiShare2 } from "react-icons/fi";
import { Button } from "@/src/components/ui/button";
import { useFrozenValue } from "@/src/hooks/use-frozen-value";
import { useSnapshot } from "@/src/hooks/use-snapshot";
import { snapshotFilename } from "@/src/lib/snapshot/filename";
import { maskUid } from "@/src/lib/snapshot/redact";
import { getPnlPairDetails, type PnlHistoryRecord } from "@/src/lib/trades/pnl-history";
import type { TradingMarket } from "@/src/services/trading";
import { useUserStore } from "@/src/stores/user-store";
import { PnlCard } from "./templates/pnl-card";
import { ShareSheet } from "./share-sheet";

type PnlShareProps = {
  row: PnlHistoryRecord;
  market: TradingMarket;
};

export function PnlShare({ row, market }: PnlShareProps) {
  const t = useTranslations("Snapshot");
  const [opened, setOpened] = useState(false);
  const userId = useUserStore((state) => state.user?.id);
  const { nodeRef, isBusy, error, download, copy, share } = useSnapshot();
  const { value: frozenRow, frozenAt } = useFrozenValue(row, opened);
  const capturedAt = frozenAt ?? new Date();
  const pair = getPnlPairDetails(frozenRow).pair;

  const handleSave = () =>
    download(snapshotFilename([pair, "pnl"], capturedAt)).catch(() => undefined);
  const handleCopy = () => copy().catch(() => undefined);
  const handleShare = () => share(pair).catch(() => undefined);

  return (
    <>
      <Button variant="outline" size="compact" onClick={() => setOpened(true)}>
        <FiShare2 aria-hidden />
        {t("share")}
      </Button>
      <ShareSheet
        opened={opened}
        onClose={() => setOpened(false)}
        title={t("titles.pnl")}
        nodeRef={nodeRef}
        isBusy={isBusy}
        error={error}
        onSave={handleSave}
        onCopy={handleCopy}
        onShare={handleShare}
        capturedAt={frozenAt ?? undefined}
      >
        <PnlCard
          row={frozenRow}
          market={market}
          timestamp={capturedAt}
          maskedUid={userId ? maskUid(userId) : undefined}
        />
      </ShareSheet>
    </>
  );
}
