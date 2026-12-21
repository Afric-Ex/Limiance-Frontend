import { api } from "../lib/axios";

/**
 * Referral commissions service.
 *
 * Backend contract (gateway, authenticated):
 *   GET trading/referral/summary
 *     → { data: { user_id, referral_code, total_referred,
 *                 total_rewards, earnings_by_asset: { USDT: "12.5", ... } } }
 *   GET trading/referral/rewards?page&limit
 *     → { data: [rows], total, page, limit }
 *   (legacy plural aliases trading/referrals/* also accepted)
 *
 * Consumers degrade to an honest unavailable state when these fail.
 */

export interface ReferralSummary {
  userId: string;
  referralCode: string;
  totalReferred: number;
  totalRewards: number;
  earningsByAsset: Record<string, string>;
}

export interface ReferralRewardRow {
  id: string;
  tradeId: string;
  marketType: string;
  symbol: string;
  currency: string;
  feeAmount: string;
  commissionRate: string;
  commissionAmount: string;
  createdAt: string;
}

const asRecord = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" ? (v as Record<string, unknown>) : {};

function toSummary(raw: unknown): ReferralSummary {
  const body = asRecord((raw as any)?.data ?? raw);
  const earningsRaw = asRecord(body.earnings_by_asset ?? body.earningsByAsset);
  const earningsByAsset: Record<string, string> = {};
  for (const [k, v] of Object.entries(earningsRaw)) earningsByAsset[k] = String(v ?? "0");
  return {
    userId: String(body.user_id ?? body.userId ?? ""),
    referralCode: String(body.referral_code ?? body.referralCode ?? ""),
    totalReferred: Number(body.total_referred ?? body.totalReferred ?? 0) || 0,
    totalRewards: Number(body.total_rewards ?? body.totalRewards ?? 0) || 0,
    earningsByAsset,
  };
}

function toRow(raw: unknown): ReferralRewardRow {
  const r = asRecord(raw);
  return {
    id: String(r.id ?? ""),
    tradeId: String(r.trade_id ?? r.tradeId ?? ""),
    marketType: String(r.market_type ?? r.marketType ?? ""),
    symbol: String(r.symbol ?? ""),
    currency: String(r.currency ?? ""),
    feeAmount: String(r.fee_amount ?? r.feeAmount ?? "0"),
    commissionRate: String(r.commission_rate ?? r.commissionRate ?? "0"),
    commissionAmount: String(r.commission_amount ?? r.commissionAmount ?? "0"),
    createdAt: String(r.created_at ?? r.createdAt ?? ""),
  };
}

export const referralKeys = {
  summary: ["referral", "summary"] as const,
  rewards: (page = 1, limit = 20) => ["referral", "rewards", page, limit] as const,
};

export const referralService = {
  getSummary: async (): Promise<ReferralSummary> => {
    const response = await api.get("trading/referral/summary");
    return toSummary(response.data);
  },

  getRewards: async (params?: { page?: number; limit?: number }) => {
    const response = await api.get("trading/referral/rewards", { params });
    const body = response.data as any;
    const rowsRaw: unknown[] = Array.isArray(body?.data)
      ? body.data
      : Array.isArray(body?.data?.data)
        ? body.data.data
        : [];
    return {
      rows: rowsRaw.map(toRow),
      total: Number(body?.total ?? rowsRaw.length) || 0,
      page: Number(body?.page ?? params?.page ?? 1) || 1,
      limit: Number(body?.limit ?? params?.limit ?? 20) || 20,
    };
  },
};
