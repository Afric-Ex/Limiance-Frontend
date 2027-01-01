import { api } from "../lib/axios";
import {
  AllWalletsResponse,
  Balance,
  DepositHistory,
  GenerateWalletResponse,
  SupportedChains,
  SupportedTokens,
} from "../types/asset";

/** Prefix shared by both transaction-history caches above/below. */
export const TRANSACTION_HISTORY_QUERY_KEY = ["transaction-history"] as const;
/** Prefix shared by every `assetKeys.allWallets(...)` variant. */
export const ALL_WALLETS_QUERY_KEY = ["all-wallets"] as const;

export const assetKeys = {
  supportedChainsKey: (q: string) => ["assets", "supported-chains", q],
  supportedTokensKey: (q: string) => ["assets", "supported-tokens", q],
  generateWalletKeys: (network: string, walletType: number) => [
    "assets",
    "generate-wallet",
    network,
    walletType,
  ],
  transactionHistory: (params?: any) => ["transaction-history", params],
  /**
   * Key for the infinite-scroll list. Deliberately excludes `page`/`limit`:
   * under `useInfiniteQuery` the page is owned by react-query, so baking it into
   * the key would give every page its own cache entry and break the chain.
   * `transactionHistory` above is kept for the single-page consumers
   * (the "recent 5" widget) that still want a fixed window.
   */
  transactionHistoryList: (filters: Record<string, unknown> = {}) => [
    "transaction-history",
    "list",
    filters,
  ],
  allWallets: (params?: any) => ["all-wallets", params],
  whitelistedWithdrawalAddresses: (chain: string) => [
    "whitelisted-withdrawal-addresses",
    chain,
  ],
  convertAsset: ["convert-asset"],
  externalTransferCode: (asset: string) => ["external-transfer-code", asset],
  walletById: (id: string) => ["wallet-by-id", id],
  walletTransactionHistory: (walletId: string, params?: any) => [
    "wallet-transaction-history",
    walletId,
    params,
  ],
  walletFees: (params?: any) => ["wallet-fees", params],
  spotBalance: ["wallet-balance", "spot"],
  futuresBalance: ["wallet-balance", "futures"],
  totalBalance: ["wallet-balance", "total"],
  depositAddress: (params?: any) => ["wallet-deposit-address", params],
  walletConversionRate: (fromAsset: string, toAsset: string) => [
    "wallet-conversion-rate",
    fromAsset,
    toAsset,
  ],
} as const;

export const asset = {
  whitelistedWithdrawalAddresses: async (chain: string) => {
    const response = await api.get("wallet/whitelist", { params: { chain } });
    return response.data;
  },
  addWhitelistedWithdrawalAddress: async (data: {
    chain: string;
    address: string;
    name: string;
    totpCode?: string;
  }) => {
    const response = await api.post(
      "wallet/whitelist",
      { chain: data.chain, address: data.address, alias: data.name },
      data.totpCode ? { headers: { "X-2FA-Code": data.totpCode } } : undefined
    );
    return response.data;
  },
  removeWhitelistedWithdrawalAddress: async (data: {
    chain: string;
    address: string;
    totpCode?: string;
  }) => {
    const response = await api.delete("wallet/whitelist", {
      data: { chain: data.chain, address: data.address },
      ...(data.totpCode ? { headers: { "X-2FA-Code": data.totpCode } } : {}),
    });
    return response.data;
  },
  internalTransfer: async (data: {
    symbol: string;
    fromBalance: string;
    toBalance: string;
    amount: string;
    totpCode?: string;
  }) => {
    const response = await api.post(`wallet/internal_transfer`, {
      symbol: data.symbol,
      amount: data.amount,
      fromBalance: data.fromBalance,
      toBalance: data.toBalance,
      sourceWallet: data.fromBalance,
      destinationWallet: data.toBalance,
      SourceWallet: data.fromBalance,
      DestinationWallet: data.toBalance,
      source_wallet: data.fromBalance,
      destination_wallet: data.toBalance,
    }, data.totpCode ? { headers: { "X-2FA-Code": data.totpCode } } : undefined);
    return response.data;
  },
  convertAsset: async (data: {
    fromAsset: string;
    toAsset: string;
    amount: string;
    sourceWallet?: string;
  }) => {
    const response = await api.post("wallet/convert_asset", {
      fromSymbol: data.fromAsset?.toUpperCase(),
      toSymbol: data.toAsset?.toUpperCase(),
      amount: data.amount,
      ...(data.sourceWallet ? { sourceWallet: data.sourceWallet } : {}),
    });
    return response.data;
  },

  initiateWithdrawal: async (data: {
    chain: string;
    destinationAddress: string;
    amount: string;
    asset: string;
    sourceWallet?: string;
    walletId?: string;
    tokenAddress?: string;
    idempotencyKey?: string;
    totpCode?: string;
  }) => {
    const response = await api.post(
      `wallet/initiate_withdrawal`,
      {
        walletId: data.walletId,
        asset: data.asset,
        chain: data.chain?.toUpperCase(),
        amount: data.amount,
        destinationAddress: data.destinationAddress,
        sourceWallet: data.sourceWallet,
        tokenAddress: data.tokenAddress,
        idempotencyKey: data.idempotencyKey,
      },
      data.totpCode ? { headers: { "X-2FA-Code": data.totpCode } } : undefined
    );
    return response.data;
  },

  confirmWithdrawal: async (data: { otpCode: string; totpCode?: string }) => {
    const response = await api.post(
      `wallet/confirm_withdrawal`,
      {
        otpCode: data.otpCode,
      },
      data.totpCode ? { headers: { "X-2FA-Code": data.totpCode } } : undefined
    );
    return response.data;
  },

  transactionHistory: async (params?: {
    page?: number;
    limit?: number;
    transaction_type?: "deposit" | "withdrawal" | "internal" | "p2p" | "conversion" | "convert" | string;
  }) => {
    try {
      const response = await api.get<DepositHistory>(
        `wallet/user/transactions_history`,
        {
          params,
        }
      );
      return response.data;
    } catch (error: any) {
      // The backend may return a usable history body with an incorrect 502 status.
      if (error?.response?.data) return error.response.data;
      throw error;
    }
  },
  allTransactionHistory: async () => {
    const response = await api.get<Balance>(`wallet/all_transaction_history`);
    return response.data;
  },
  allWallets: async (params?: { page?: number; limit?: number }) => {
    const response = await api.get<AllWalletsResponse>(`wallet/all_wallets`, {
      params,
    });
    return response.data;
  },
  fetchSupportedTokens: async (params?: {
    q?: string;
    page?: number;
    limit?: number;
  }) => {
    const response = await api.get<SupportedTokens>("trading/listed_tokens", {
      params,
    });
    return response.data;
  },
  fetchSupportedChains: async (params?: {
    q?: string;
    page?: number;
    limit?: number;
  }) => {
    const response = await api.get<SupportedChains>("trading/listed_networks", {
      params,
    });
    return response.data;
  },
  generateWallet: async (data: {
    chain: string;
    userid: string;
    walletType: number;
  }) => {
    const response = await api.post<GenerateWalletResponse>("wallet/generate", {
      ...data,
      chain: data.chain,
    });
    return response.data;
  },
  networkFee: async (params: { chain: string; token: string }) => {
    const response = await api.get("trading/platform_fees", { params: { asset: params.token, network: params.chain } });
    return response.data;
  },
  platformFees: async () => {
    const response = await api.get("trading/platform_fees");
    return response.data;
  },
  withdrawalLimits: async (params: { asset: string; network?: string }) => {
    const response = await api.get("wallet/withdrawal_limits", {
      params: { asset: params.asset, network: params.network },
    });
    return response.data;
  },
  minimumDeposit: async (params: { token: string; chain?: string }) => {
    const response = await api.get("wallet/minimum_deposit", {
      params: {
        asset: params.token,
        ...(params.chain ? { blockchain: params.chain } : {}),
      },
    });
    return response.data;
  },
  minimumWithdrawal: async (params: { token: string; chain?: string }) => {
    const response = await api.get("wallet/minimum_withdrawal", { params: { asset: params.token } });
    return response.data;
  },

  getExternalTransferCode: async (asset: string) => {
    const response = await api.get(`wallet/get_external_transfer_code/${asset}`);
    return response.data;
  },

  externalTransfer: async (data: {
    toUserId: string;
    symbol: string;
    fromBalance: string;
    toBalance: string;
    amount: string;
    releaseCode: string;
  }) => {
    const response = await api.post("wallet/external_transfer", {
      symbol: data.symbol?.toUpperCase(),
      amount: data.amount,
      releaseCode: data.releaseCode,
      toUserId: data.toUserId,
      fromBalance: data.fromBalance,
      toBalance: data.toBalance,
      recipientAccount: data.toUserId,
    });
    return response.data;
  },

  getWalletById: async (walletId: string) => {
    const response = await api.get(`wallet/${walletId}`);
    return response.data;
  },

  suspendWallet: async (walletId: string) => {
    const response = await api.post(`wallet/wallets/${walletId}/suspend`);
    return response.data;
  },

  deleteWallet: async (walletId: string) => {
    const response = await api.delete(`wallet/wallets/${walletId}`);
    return response.data;
  },

  updateWhitelistAlias: async (data: {
    chain?: string;
    address: string;
    name: string;
  }) => {
    const response = await api.put("wallet/whitelist/alias", {
      chain: data.chain,
      address: data.address,
      alias: data.name,
    });
    return response.data;
  },

  updateWhitelistAliasPatch: async (data: {
    chain?: string;
    address: string;
    name: string;
  }) => {
    const response = await api.patch("wallet/whitelist/alias", data);
    return response.data;
  },

  /** Network withdrawal/transfer fees from the wallet service. */
  walletFees: async (params?: { asset?: string; chain?: string; network?: string }) => {
    const response = await api.get("wallet/fees", { params });
    return response.data;
  },

  /** Transaction history scoped to a single wallet id. */
  walletTransactionHistory: async (
    walletId: string,
    params?: { page?: number; limit?: number; transaction_type?: string }
  ) => {
    const response = await api.get(`wallet/${walletId}/transaction_history`, { params });
    return response.data;
  },

  walletTransactionsHistory: async (
    walletId: string,
    params?: { page?: number; limit?: number; transaction_type?: string }
  ) => {
    const response = await api.get(`wallet/${walletId}/transactions_history`, { params });
    return response.data;
  },

  spotBalance: async () => {
    const response = await api.get("wallet/balance/spot");
    return response.data;
  },

  futuresBalance: async () => {
    const response = await api.get("wallet/balance/futures");
    return response.data;
  },

  totalBalance: async () => {
    const response = await api.get("wallet/balance/total");
    return response.data;
  },

  depositAddress: async (params?: { asset?: string; chain?: string; network?: string }) => {
    const response = await api.get("wallet/deposit/address", { params });
    return response.data;
  },

  walletConversionRate: async (params: { fromAsset: string; toAsset: string; amount?: string }) => {
    const response = await api.post("wallet/conversion_rate", {
      fromSymbol: params.fromAsset?.toUpperCase(),
      toSymbol: params.toAsset?.toUpperCase(),
      amount: params.amount,
    });
    return response.data;
  },
};
