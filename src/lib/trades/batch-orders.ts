export interface BatchRowFailure {
  index: number;
  message: string;
}

export interface BatchResultSummary {
  succeededCount: number;
  failedCount: number;
  failures: BatchRowFailure[];
}

function rowErrorMessage(row: any): string | null {
  if (!row || typeof row !== "object") return null;
  const status = String(row.status ?? row.orderStatus ?? row.state ?? "").toUpperCase();
  if (
    row.success === false ||
    row.ok === false ||
    status === "REJECTED" ||
    status === "FAILED" ||
    status === "ERROR"
  ) {
    return String(row.error ?? row.errorMessage ?? row.message ?? row.reason ?? `Order ${status || "rejected"}`);
  }
  if (typeof row.error === "string" && row.error.trim()) return row.error.trim();
  return null;
}

/**
 * Inspects a batch placement response row-by-row so partial or full rejections
 * are never masked by a top-level `{ success: true }` gateway envelope.
 */
export function inspectBatchOrderResult(res: any, submittedCount: number): BatchResultSummary {
  const top = res?.data && !Array.isArray(res.data) && typeof res.data === "object" ? res.data : res;
  if (res?.success === false || top?.success === false) {
    const msg = String(top?.message ?? top?.error ?? res?.message ?? res?.error ?? "Batch submission failed");
    return {
      succeededCount: 0,
      failedCount: submittedCount,
      failures: [{ index: 0, message: msg }],
    };
  }

  const rows: any[] | null = Array.isArray(res?.results)
    ? res.results
    : Array.isArray(top?.results)
      ? top.results
      : Array.isArray(top?.orders)
        ? top.orders
        : Array.isArray(res?.orders)
          ? res.orders
          : Array.isArray(res?.data)
            ? res.data
            : Array.isArray(top?.data)
              ? top.data
              : null;

  if (!rows) {
    const failedExplicit = Array.isArray(top?.failed) ? top.failed : Array.isArray(res?.failed) ? res.failed : null;
    if (failedExplicit && failedExplicit.length > 0) {
      const failures = failedExplicit.map((item: any, idx: number) => ({
        index: Number.isInteger(item?.index) ? item.index : idx,
        message: String(item?.error ?? item?.message ?? item?.reason ?? "Order rejected"),
      }));
      return {
        succeededCount: Math.max(0, submittedCount - failures.length),
        failedCount: failures.length,
        failures,
      };
    }
    return { succeededCount: submittedCount, failedCount: 0, failures: [] };
  }

  const failures: BatchRowFailure[] = [];
  let succeededCount = 0;

  rows.forEach((row, index) => {
    const err = rowErrorMessage(row);
    if (err) failures.push({ index, message: err });
    else succeededCount += 1;
  });

  return {
    succeededCount,
    failedCount: failures.length,
    failures,
  };
}
