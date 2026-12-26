import { api } from "../lib/axios";

/**
 * Launchpad service.
 *
 * Backend contract (gateway):
 *   GET  launchpad/projects?status=&sale_type=&query=&featured=&page=&limit=
 *        → { success, data: { projects, total_records, total_pages, current_page } }
 *   GET  launchpad/projects/:idOrSlug → { success, project }
 *   GET  launchpad/projects/:id/eligibility (auth) → { eligible, reason, whitelisted, max_allocation }
 *   GET  launchpad/contributions | allocations | refunds (auth, paged)
 *   POST launchpad/contribute | claim | refund (auth)
 *
 * Field names are the backend's snake_case; consumers read them directly.
 */

export interface LaunchpadPaymentAsset {
  symbol: string;
  address: string;
  decimals: number;
  rate: string;
}

export interface LaunchpadProject {
  id: string;
  slug: string;
  name: string;
  symbol: string;
  summary: string;
  description: string;
  whitepaper_url: string;
  logo_url: string;
  banner_url: string;
  website_url: string;
  twitter_url: string;
  telegram_url: string;
  team_json: string;
  tokenomics_json: string;
  chain_id: number;
  sale_token_address: string;
  treasury_address: string;
  sale_contract: string;
  claim_contract: string;
  escrow_contract: string;
  vesting_contract: string;
  staking_contract: string;
  sale_type: string;
  allocation_mode: string;
  settlement_mode?: string;
  owner_user_id?: string;
  review_status?: string;
  review_notes?: string;
  start_time: string;
  end_time: string;
  soft_cap: string;
  hard_cap: string;
  per_user_cap: string;
  min_contribution: string;
  token_price: string;
  tge_bps: number;
  vesting_cliff_days: number;
  vesting_duration_days: number;
  refund_period_days: number;
  claim_grace_days: number;
  kyc_tier_required: number;
  allowed_countries: string;
  blocked_countries: string;
  status: string;
  is_featured: boolean;
  is_published: boolean;
  created_at: string;
  updated_at: string;
  payment_assets?: LaunchpadPaymentAsset[];
}

export interface LaunchpadEligibility {
  eligible: boolean;
  reason: string;
  whitelisted: boolean;
  max_allocation: string;
}

export interface LaunchpadContribution {
  id: string;
  project_id: string;
  user_id: string;
  asset: string;
  amount: string;
  sale_amount: string;
  tx_hash: string;
  status: string;
  created_at: string;
}

export interface LaunchpadAllocation {
  id: string;
  project_id: string;
  user_id: string;
  total_sale: string;
  claimed: string;
  created_at: string;
  updated_at: string;
}

export interface LaunchpadRefund {
  id: string;
  project_id: string;
  user_id: string;
  asset: string;
  amount: string;
  tx_hash: string;
  status: string;
  created_at: string;
}

export interface LaunchpadProjectPage {
  projects: LaunchpadProject[];
  totalRecords: number;
  totalPages: number;
  currentPage: number;
}

const asArray = (v: unknown): any[] => (Array.isArray(v) ? v : []);

const normalizeProject = (raw: any): LaunchpadProject => ({
  ...raw,
  id: String(raw?.id ?? ""),
  slug: String(raw?.slug ?? ""),
  name: String(raw?.name ?? ""),
  symbol: String(raw?.symbol ?? ""),
  payment_assets: asArray(raw?.payment_assets),
});

export interface LaunchpadChain {
  chain_id: number;
  name: string;
  canonical_name: string;
  native_symbol: string;
  launchpad_factory: string;
  rpc_url: string;
}

export const launchpadKeys = {
  all: ["launchpad"] as const,
  chains: () => [...launchpadKeys.all, "chains"] as const,
  list: (filters: Record<string, string | undefined>) => [...launchpadKeys.all, "list", filters] as const,
  detail: (idOrSlug: string) => [...launchpadKeys.all, "detail", idOrSlug] as const,
  eligibility: (idOrSlug: string) => [...launchpadKeys.all, "eligibility", idOrSlug] as const,
  contributions: (projectId?: string) => [...launchpadKeys.all, "contributions", projectId ?? "all"] as const,
  allocations: (projectId?: string) => [...launchpadKeys.all, "allocations", projectId ?? "all"] as const,
  refunds: (projectId?: string) => [...launchpadKeys.all, "refunds", projectId ?? "all"] as const,
  myApplications: () => [...launchpadKeys.all, "my-applications"] as const,
};

export interface LaunchpadApplicationPayload {
  name: string;
  slug?: string;
  symbol: string;
  summary?: string;
  description?: string;
  whitepaper_url?: string;
  website_url?: string;
  twitter_url?: string;
  telegram_url?: string;
  tokenomics_json?: string;
  team_json?: string;
  settlement_mode: "CEX" | "ONCHAIN";
  chain_id?: number;
  sale_token_address?: string;
  treasury_address?: string;
  sale_type?: string;
  allocation_mode?: string;
  soft_cap?: string;
  hard_cap?: string;
  per_user_cap?: string;
  min_contribution?: string;
  token_price?: string;
  tge_bps?: number;
  vesting_cliff_days?: number;
  vesting_duration_days?: number;
}

export const launchpadService = {
  listProjects: async (params?: {
    status?: string;
    sale_type?: string;
    query?: string;
    featured?: string;
    page?: number;
    limit?: number;
  }): Promise<LaunchpadProjectPage> => {
    const response = await api.get("launchpad/projects", { params });
    if (response.data?.success === false) {
      throw new Error(String(response.data?.error ?? "Failed to load projects"));
    }
    const data = response.data?.data ?? {};
    return {
      projects: asArray(data.projects).map(normalizeProject),
      totalRecords: Number(data.total_records ?? 0) || 0,
      totalPages: Number(data.total_pages ?? 0) || 0,
      currentPage: Number(data.current_page ?? 1) || 1,
    };
  },

  getChains: async (): Promise<LaunchpadChain[]> => {
    const response = await api.get("launchpad/chains");
    return asArray(response.data?.chains) as LaunchpadChain[];
  },

  getProject: async (idOrSlug: string): Promise<LaunchpadProject> => {
    const response = await api.get(`launchpad/projects/${encodeURIComponent(idOrSlug)}`);
    const project = response.data?.project ?? response.data?.data?.project;
    if (!project) throw new Error("Project not found");
    return normalizeProject(project);
  },

  getEligibility: async (idOrSlug: string): Promise<LaunchpadEligibility> => {
    const response = await api.get(`launchpad/projects/${encodeURIComponent(idOrSlug)}/eligibility`);
    const body = response.data ?? {};
    if (body.success === false) throw new Error(String(body.error ?? "eligibility unavailable"));
    return {
      eligible: Boolean(body.eligible),
      reason: String(body.reason ?? ""),
      whitelisted: Boolean(body.whitelisted),
      max_allocation: String(body.max_allocation ?? "0"),
    };
  },

  getContributions: async (params?: { project_id?: string; page?: number; limit?: number }) => {
    const response = await api.get("launchpad/contributions", { params });
    const body = response.data ?? {};
    return {
      rows: asArray(body.contributions) as LaunchpadContribution[],
      total: Number(body.total_records ?? 0) || 0,
    };
  },

  getAllocations: async (params?: { project_id?: string; page?: number; limit?: number }) => {
    const response = await api.get("launchpad/allocations", { params });
    const body = response.data ?? {};
    return {
      rows: asArray(body.allocations) as LaunchpadAllocation[],
      total: Number(body.total_records ?? 0) || 0,
    };
  },

  getRefunds: async (params?: { project_id?: string; page?: number; limit?: number }) => {
    const response = await api.get("launchpad/refunds", { params });
    const body = response.data ?? {};
    return {
      rows: asArray(body.refunds) as LaunchpadRefund[],
      total: Number(body.total_records ?? 0) || 0,
    };
  },

  contribute: async (payload: {
    projectId: string;
    asset: string;
    amount: string;
    saleAmount?: string;
    txHash?: string;
  }) => {
    const response = await api.post("launchpad/contribute", payload);
    return response.data;
  },

  claim: async (payload: { projectId: string; amount: string; txHash?: string }) => {
    const response = await api.post("launchpad/claim", payload);
    return response.data;
  },

  refund: async (payload: { projectId: string; asset: string; amount: string; txHash?: string }) => {
    const response = await api.post("launchpad/refund", payload);
    return response.data;
  },

  submitApplication: async (payload: LaunchpadApplicationPayload) => {
    const response = await api.post("launchpad/applications", payload);
    return (response.data?.project ?? null) as LaunchpadProject | null;
  },

  getMyApplications: async () => {
    const response = await api.get("launchpad/applications/mine");
    const projects = response.data?.data?.projects;
    return (Array.isArray(projects) ? projects : []) as LaunchpadProject[];
  },

  recordDeployment: async (
    projectId: string,
    payload: {
      chain_id: number;
      sale_contract: string;
      claim_contract: string;
      escrow_contract: string;
      vesting_contract: string;
    },
  ) => {
    const response = await api.post(`launchpad/applications/${encodeURIComponent(projectId)}/deployed`, payload);
    return (response.data?.project ?? null) as LaunchpadProject | null;
  },
};
