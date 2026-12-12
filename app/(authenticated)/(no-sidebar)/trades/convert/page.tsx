"use client";

import { ConvertAsset } from "@/src/components/transactions/convert-asset";
import { PageSuspense } from "@/src/components/shared/page-suspense";
import { SkeletonCard } from "@/src/components/skeletons/shared";

function TradesConvertInner() {
  return (
    <div className="flex min-h-[calc(100vh-80px)] items-start justify-center px-4 py-8 pb-[90px] page-enter">
      <ConvertAsset embedded />
    </div>
  );
}

export default function TradesConvertPage() {
  return (
    <PageSuspense fallback={<SkeletonCard className="max-w-[540px] mx-auto" />}>
      <TradesConvertInner />
    </PageSuspense>
  );
}
