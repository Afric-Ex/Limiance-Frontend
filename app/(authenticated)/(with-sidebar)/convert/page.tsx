"use client";

import { ConvertAsset } from "@/src/components/transactions/convert-asset";
import { PageSuspense } from "@/src/components/shared/page-suspense";
import { SkeletonCard } from "@/src/components/skeletons/shared";

function ConvertInner() {
  return (
    <div className="flex flex-col items-center justify-start py-6 max-[1150px]:px-4 max-[1150px]:pb-[90px] page-enter">
      <ConvertAsset embedded />
    </div>
  );
}

export default function ConvertPage() {
  return (
    <PageSuspense fallback={<SkeletonCard className="max-w-[540px] mx-auto" />}>
      <ConvertInner />
    </PageSuspense>
  );
}
