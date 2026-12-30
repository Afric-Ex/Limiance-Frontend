export type MarginBorrowRow = {
  id?: string;
  createdAt?: string | number | null;
  asset: string;
  principal: number;
  interest: number;
  status: string;
};

export type MarginRepaymentAllocation = {
  row: MarginBorrowRow;
  appliedInterest: number;
  appliedPrincipal: number;
  appliedTotal: number;
  remainingPrincipal: number;
  remainingInterest: number;
  cleared: boolean;
};

export type MarginRepaymentSummary = {
  rows: MarginRepaymentAllocation[];
  appliedInterest: number;
  appliedPrincipal: number;
  appliedTotal: number;
  remainingDebt: number;
  requested: number;
};

const toNum = (value: unknown) => {
  if (value === null || value === undefined || value === "") return 0;
  const n = Number(String(value).replace(/,/g, ""));
  return Number.isFinite(n) ? n : 0;
};

const round8 = (value: number) => Math.round((value + Number.EPSILON) * 1e8) / 1e8;

const toTime = (value: unknown) => {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const t = Date.parse(value);
    return Number.isNaN(t) ? 0 : t;
  }
  return 0;
};

const rowAsset = (row: any) =>
  String(row?.asset ?? row?.coin ?? row?.base ?? row?.currency ?? "").toUpperCase();

const rowStatus = (row: any) => String(row?.status ?? row?.state ?? "").toLowerCase();

export const normalizeBorrowRows = (records: unknown, asset: string): MarginBorrowRow[] => {
  const wanted = asset.toUpperCase();
  const list = Array.isArray(records) ? records : [];
  return list
    .map((row: any, index) => {
      const principal = Math.max(0, toNum(row?.borrowAmount ?? row?.amount ?? row?.quantity ?? row?.borrowed ?? row?.principal));
      const interest = Math.max(0, toNum(row?.interest ?? row?.interestAccrued ?? row?.accruedInterest));
      return {
        id: row?.id != null ? String(row.id) : undefined,
        createdAt: row?.createdAt ?? row?.created_at ?? row?.time ?? row?.updatedAt ?? null,
        asset: rowAsset(row),
        principal: round8(principal),
        interest: round8(interest),
        status: rowStatus(row),
        _index: index,
      } as MarginBorrowRow & { _index: number };
    })
    .filter((row) => row.asset === wanted)
    .filter((row) => {
      const status = row.status;
      const closed = status === "repaid" || status === "completed" || status === "closed" || status === "paid";
      return !closed && row.principal + row.interest > 0;
    })
    .sort((a, b) => {
      const ta = toTime(a.createdAt);
      const tb = toTime(b.createdAt);
      if (ta !== tb) return ta - tb;
      return a._index - b._index;
    })
    .map(({ _index, ...row }) => row);
};

export const allocateRepayment = (
  rows: MarginBorrowRow[],
  requestedAmount: number
): MarginRepaymentSummary => {
  const requested = Math.max(0, toNum(requestedAmount));
  let remaining = requested;
  const allocations: MarginRepaymentAllocation[] = [];

  for (const row of rows) {
    let rowInterest = Math.max(0, row.interest);
    let rowPrincipal = Math.max(0, row.principal);
    let appliedInterest = 0;
    let appliedPrincipal = 0;

    if (remaining > 0 && rowInterest > 0) {
      appliedInterest = round8(Math.min(remaining, rowInterest));
      rowInterest = round8(Math.max(0, rowInterest - appliedInterest));
      remaining = round8(Math.max(0, remaining - appliedInterest));
    }
    if (remaining > 0 && rowPrincipal > 0) {
      appliedPrincipal = round8(Math.min(remaining, rowPrincipal));
      rowPrincipal = round8(Math.max(0, rowPrincipal - appliedPrincipal));
      remaining = round8(Math.max(0, remaining - appliedPrincipal));
    }

    allocations.push({
      row,
      appliedInterest,
      appliedPrincipal,
      appliedTotal: round8(appliedInterest + appliedPrincipal),
      remainingPrincipal: rowPrincipal,
      remainingInterest: rowInterest,
      cleared: rowInterest + rowPrincipal <= 0.00000001,
    });
  }

  const appliedInterest = round8(allocations.reduce((sum, r) => sum + r.appliedInterest, 0));
  const appliedPrincipal = round8(allocations.reduce((sum, r) => sum + r.appliedPrincipal, 0));
  const remainingDebt = round8(allocations.reduce((sum, r) => sum + r.remainingPrincipal + r.remainingInterest, 0));

  return {
    rows: allocations,
    appliedInterest,
    appliedPrincipal,
    appliedTotal: round8(appliedInterest + appliedPrincipal),
    remainingDebt,
    requested,
  };
};

export const summarizeRepayment = (rows: MarginBorrowRow[], requestedAmount: number) => {
  const summary = allocateRepayment(rows, requestedAmount);
  const currentDebt = round8(rows.reduce((sum, row) => sum + row.principal + row.interest, 0));
  return {
    ...summary,
    currentDebt,
    projectedDebt: round8(Math.max(0, currentDebt - summary.appliedTotal)),
  };
};
