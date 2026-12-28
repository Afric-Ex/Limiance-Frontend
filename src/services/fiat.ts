import { api } from "../lib/axios";
import {
  CardAuthResponse,
  FiatBank,
  FiatQuote,
  FiatWithdrawalResponse,
  PayWithCardResponse,
  TemporaryDepositAccount,
} from "../types/fiat";

export const fiatKeys = {
  quote: ["fiat", "quote"],
  quoteFor: (params: { depositAmount: string; symbol: string; currency: string }) => [
    "fiat",
    "quote",
    params.depositAmount,
    params.symbol,
    params.currency,
  ],
  banks: ["fiat", "banks"],
  depositAccount: (params: { symbol: string; bankCode: string; amount: string }) => [
    "fiat",
    "deposit-account",
    params.symbol,
    params.bankCode,
    params.amount,
  ],
  depositConfirm: (reference: string) => ["fiat", "deposit-confirm", reference],
  withdraw: ["fiat", "withdraw"],
  withdrawAuthorize: ["fiat", "withdraw-authorize"],
  cardPay: ["fiat", "card-pay"],
  cardAuth: (reference: string) => ["fiat", "card-auth", reference],
  history: (params?: Record<string, unknown>) => ["fiat", "history", params],
  /** Filters-only key for the infinite-scroll list; `page` is owned by react-query. */
  historyList: (filters: Record<string, unknown> = {}) => [
    "fiat",
    "history",
    "list",
    filters,
  ],
  /** Invalidation prefix — matches both `history` and `historyList` entries. */
  historyRoot: ["fiat", "history"] as const,
  cngnBanks: ["fiat", "cngn", "banks"] as const,
  cngnNetworks: ["fiat", "cngn", "networks"] as const,
  cngnBalance: ["fiat", "cngn", "balance"] as const,
} as const;

export const fiatService = {
  getQuote: async (data: {
    depositAmount: string;
    symbol: string;
    currency: string;
  }): Promise<FiatQuote> => {
    const response = await api.post("wallet/fiat/quote", data);
    return response.data;
  },

  getBanks: async (): Promise<{ banks: FiatBank[] }> => {
    const response = await api.get("wallet/fiat/banks");
    return response.data;
  },

  createDepositAccount: async (data: {
    symbol: string;
    bankCode: string;
    amount: string;
  }): Promise<TemporaryDepositAccount> => {
    const response = await api.post("wallet/fiat/deposit/account", {
      symbol: data.symbol,
      bankCode: data.bankCode,
      amount: data.amount.toString(),
    });
    return response.data;
  },

  confirmDeposit: async (
    transactionReference: string
  ): Promise<{ success?: boolean; message?: string; error?: string }> => {
    const response = await api.post(`wallet/fiat/deposit/${transactionReference}/confirm`);
    return response.data;
  },

  payCard: async (data: {
    symbol: string;
    amount: string;
    cardNumber: string;
    cardExpiryMonth: string;
    cardExpiryYear: string;
    cardPin?: string;
    cardCvv: string;
  }): Promise<PayWithCardResponse> => {
    const response = await api.post("wallet/fiat/card/pay", {
      symbol: data.symbol,
      amount: data.amount.toString(),
      cardNumber: data.cardNumber,
      cardExpiryMonth: data.cardExpiryMonth,
      cardExpiryYear: data.cardExpiryYear,
      cardPin: data.cardPin,
      cardCvv: data.cardCvv,
    });
    return response.data;
  },

  cardOtp: async (data: {
    transactionReference: string;
    tokenId: string;
    otp: string;
  }): Promise<CardAuthResponse> => {
    const response = await api.post("wallet/fiat/card/otp", {
      transactionReference: data.transactionReference,
      tokenId: data.tokenId,
      otp: data.otp,
    });
    return response.data;
  },

  card3ds: async (data: {
    transactionReference: string;
    apiKey: string;
    cardNumber: string;
    cardExpiryMonth: string;
    cardExpiryYear: string;
    cardCvv: string;
    cardPin?: string;
  }): Promise<CardAuthResponse> => {
    const response = await api.post("wallet/fiat/card/3ds", {
      transactionReference: data.transactionReference,
      apiKey: data.apiKey,
      cardNumber: data.cardNumber,
      cardExpiryMonth: Number(data.cardExpiryMonth),
      cardExpiryYear: Number(data.cardExpiryYear),
      cardCvv: Number(data.cardCvv),
      ...(data.cardPin ? { cardPin: Number(data.cardPin) } : {}),
    });
    return response.data;
  },

  resolveAccount: async (data: {
    accountNumber: string;
    bankCode: string;
  }): Promise<{ success: boolean; data?: { accountName?: string; accountNumber?: string }; error?: string }> => {
    const response = await api.post("wallet/fiat/resolve_account", {
      accountNumber: data.accountNumber,
      bankCode: data.bankCode,
    });
    return response.data;
  },

  withdraw: async (
    data: {
      symbol: string;
      amount: string | number;
      bankCode: string;
      accountNumber: string;
      accountName: string;
    },
    totpCode?: string
  ): Promise<FiatWithdrawalResponse> => {
    const response = await api.post(
      "wallet/fiat/withdraw",
      {
        symbol: data.symbol,
        amount: String(data.amount),
        bankCode: data.bankCode,
        accountNumber: data.accountNumber,
        accountName: data.accountName,
      },
      totpCode ? { headers: { "X-2FA-Code": totpCode } } : undefined
    );
    return response.data;
  },

  authorizeWithdraw: async (data: {
    reference: string;
    authorizationCode: string;
  }): Promise<FiatWithdrawalResponse> => {
    const response = await api.post("wallet/fiat/withdraw/authorize", {
      reference: data.reference,
      authorizationCode: data.authorizationCode,
    });
    return response.data;
  },

  getHistory: async (params?: {
    page?: number;
    limit?: number;
    start_date?: string;
    end_date?: string;
  }) => {
    const response = await api.get("wallet/fiat/history", { params });
    const body = response.data;
    const envelope = body?.data ?? body;
    const list = Array.isArray(envelope) ? envelope :
      envelope?.transactions ?? envelope?.history ?? envelope?.items ?? envelope?.results ?? envelope?.data;
    if (!Array.isArray(list)) return body;
    return {
      ...body,
      totalRecords: body?.totalRecords ?? envelope?.totalRecords,
      data: list.map((item: any) => ({
        ...item,
        id: item.id ?? item._id ?? item.transactionReference ?? item.reference,
        createdAt: item.createdAt ?? item.created_at ?? item.dateCreated,
        fiatAmount: item.fiatAmount ?? item.fiat_amount,
        assetAmount: item.assetAmount ?? item.asset_amount,
        asset: item.asset ?? item.symbol,
        currency: item.currency ?? item.fiatCurrency,
      })),
    };
  },

  /** Nigerian banks supported by the cNGN redemption rails. */
  getCngnBanks: async () => {
    const response = await api.get("wallet/fiat/cngn/banks");
    return response.data;
  },

  /** Blockchain networks supported for cNGN mint/redemption. */
  getCngnNetworks: async () => {
    const response = await api.get("wallet/fiat/cngn/networks");
    return response.data;
  },

  /** Current cNGN float balance across chains. */
  getCngnBalance: async () => {
    const response = await api.get("wallet/fiat/cngn/balance");
    return response.data;
  },

  /** Resolve a Nigerian bank account before withdrawing via cNGN. */
  verifyCngnAccount: async (data: { bankCode: string; accountNumber: string }) => {
    const response = await api.post("wallet/fiat/cngn/account/verify", {
      bankCode: data.bankCode,
      accountNumber: data.accountNumber,
    });
    return response.data;
  },

  /** Create a temporary virtual account for an NGN deposit via cNGN rails. */
  createCngnDepositAccount: async (data: { amount: string | number; symbol?: string }) => {
    const response = await api.post("wallet/fiat/cngn/deposit/account", {
      amount: String(data.amount),
      symbol: data.symbol ?? "CNGN",
    });
    return response.data;
  },

  /** Redeem cNGN balance to a Nigerian bank account. */
  withdrawCngn: async (data: {
    amount: string | number;
    symbol?: string;
    bankCode: string;
    accountNumber: string;
    accountName: string;
    narration?: string;
    networkId?: string;
    totpCode?: string;
  }) => {
    const response = await api.post(
      "wallet/fiat/cngn/withdraw",
      {
        amount: String(data.amount),
        symbol: data.symbol ?? "CNGN",
        bankCode: data.bankCode,
        accountNumber: data.accountNumber,
        accountName: data.accountName,
        ...(data.narration ? { narration: data.narration } : {}),
        ...(data.networkId ? { networkId: data.networkId } : {}),
      },
      data.totpCode ? { headers: { "X-2FA-Code": data.totpCode } } : undefined
    );
    return response.data;
  },
};
