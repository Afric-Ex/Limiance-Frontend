import type { EditP2POrderInput, P2PAdsQueryParams } from "../lib/p2p-ws";
import { api, apiRoot } from "../lib/axios";
import { ApiResponse } from "../types/api";
import {
  AdvertiserInfo,
  AddP2PReviewPayload,
  CreateOrder,
  CreateOrderResponseDatum,
  CreatePaymentMethod,
  CreatePaymentMethodResponse,
  P2PChatMessage,
  P2PMatchOrder,
  P2POrderListings,
  P2PReleaseOrder,
  P2PAdvertiserReviewsResponse,
  PaymentMethodsResponse,
  UserAds,
} from "../types/p2p";

export const p2pKey = {
  orderListing: () => ["order-listing"],
  orderListingRoot: ["all-orders"],
  pendingOrders: ["pending-orders"],
  paymentMethods: () => ["payment-method"],
  becomeAdvertiser: () => ["become-advertiser"],
  advertiserInfo: ["advertiser-info"],
  advertiserReviews: (advertiserId: string, page = 1, limit = 10) =>
    ["p2p-advertiser-reviews", advertiserId, page, limit],
  disputedOrders: ["disputed-orders"],
  allMatchedOrders: (params?: any) => ["all-matched-orders", params],
  allMatchedOrdersRoot: ["all-matched-orders"],
  matchedOrder: (id: string) => ["matched-order", id],
  orderById: (id: string) => ["order-by-id", id],
  orderByIdRoot: ["order-by-id"],
  chats: ["p2p-chats"],
  chatsByOrder: (id: string) => ["p2p-chats", "order", id],
  allAdvertiserReviews: (params?: any) => ["p2p-advertiser-reviews", "all", params],
  userOrders: (params?: {
    type?: string;
    currency?: string;
    asset?: string;
    minimum_quantity?: string;
    available_quantity?: string;
    payment_method?: string;
    country?: string;
    start_date?: string;
    end_date?: string;
    status?: "true" | "false";
    page?: number;
    limit?: number;
  }) => ["user-orders", params],
  userOrdersRoot: ["user-orders"],
  chatMessages: (chatId: string) => ["chat-messages", chatId],
  fetchOrderListing: (params?: {
    type?: string;
    currency?: string;
    asset?: string;
    minimum_quantity?: string;
    available_quantity?: string;
    payment_method?: string;
    country?: string;
    start_date?: string;
    end_date?: string;
    status?: "true" | "false";
    page?: number;
    limit?: number;
  }) => ["all-orders", params],
};

const assetLogoMap: Record<string, string> = {
  USDT: "https://assets.coingecko.com/coins/images/325/small/Tether.png",
  BTC: "https://assets.coingecko.com/coins/images/1/small/bitcoin.png",
  ETH: "https://assets.coingecko.com/coins/images/279/small/ethereum.png",
  BNB: "https://assets.coingecko.com/coins/images/825/small/bnb-icon2_2x.png",
  USDC: "https://assets.coingecko.com/coins/images/6319/small/usdc.png",
  SOL: "https://assets.coingecko.com/coins/images/4128/small/solana.png",
};

const getWithRootFallback = async <T = unknown>(path: string): Promise<ApiResponse<T>> => {
  try {
    return await api.get(path);
  } catch (error: any) {
    if (![400, 404].includes(error?.response?.status)) throw error;
    return apiRoot.get(path);
  }
};

/** Accepts the WS `{ messages: [...] }` payload and the REST envelopes. */
const normalizeChatMessages = (raw: any): P2PChatMessage[] => {
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.messages)
      ? raw.messages
      : Array.isArray(raw?.data?.messages)
        ? raw.data.messages
        : Array.isArray(raw?.data)
          ? raw.data
          : Array.isArray(raw?.data?.data)
            ? raw.data.data
            : [];
  const chatId = String(raw?.chatId ?? raw?.chat_id ?? "");

  return list.map((message: any) => {
    const senderId = String(message.senderId ?? message.sender_id ?? "");
    const senderName = message.senderName ?? message.sender_name;
    const content = String(message.content ?? message.message ?? "");
    const createdAt = String(
      message.createdAt ??
        message.created_at ??
        message.timestamp ??
        message.sentAt ??
        message.sent_at ??
        message.time ??
        ""
    );

    return {
      id: String(
        message.id ??
          message._id ??
          message.messageId ??
          `${chatId}:${senderId}:${createdAt}:${content}`
      ),
      content,
      senderId,
      senderName:
        typeof senderName === "string" && senderName.trim()
          ? senderName.trim()
          : undefined,
      createdAt,
    };
  });
};

const loadP2PWs = () => import("../lib/p2p-ws");

const shouldFallbackToRest = (error: unknown): boolean =>
  (error as { isTransport?: boolean } | null)?.isTransport !== false;

/**
 * WS-first with HTTP fallback.
 * Tries the WebSocket call first; if it fails with a transport error (or
 * fallbackOnAnyError is set), falls back to the REST call.
 */
const withRestFallback = async <T>(
  wsCall: () => Promise<T>,
  restCall: () => Promise<T>,
  options?: { fallbackOnAnyError?: boolean }
): Promise<T> => {
  if (typeof window !== "undefined") {
    try {
      return await wsCall();
    } catch (error) {
      if (!options?.fallbackOnAnyError && !shouldFallbackToRest(error)) throw error;
    }
  }
  return restCall();
};

const toggleAllOrdersRequest = async (
  action: "deactivate" | "reactivate"
): Promise<ApiResponse<unknown>> => {
  if (typeof window !== "undefined") {
    try {
      const { toggleP2POrderStatusWs } = await loadP2PWs();
      const payload = await toggleP2POrderStatusWs({ action });
      return { data: payload } as unknown as ApiResponse<unknown>;
    } catch (error) {
      if (!shouldFallbackToRest(error)) throw error;
    }
  }
  const endpoint =
    action === "deactivate" ? "deactivate_orders" : "reactivate_orders";
  return api.get(`trading/p2p/${endpoint}`);
};

export const p2p = {
  fetchOrderListing: async (params?: {
    type?: string;
    currency?: string;
    asset?: string;
    minimum_quantity?: string;
    available_quantity?: string;
    payment_method?: string;
    country?: string;
    start_date?: string;
    end_date?: string;
    status?: "true" | "false";
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<P2POrderListings>> => {
    return withRestFallback(
      async () => {
        const { getP2POrdersWs, normalizeWsP2POrdersResponse } = await loadP2PWs();
        const payload = await getP2POrdersWs(params as P2PAdsQueryParams);
        const normalized = normalizeWsP2POrdersResponse(payload);
        if (!normalized.data || normalized.data.length === 0) {
          throw new Error("Empty P2P orders response from WebSocket");
        }
        return {
          data: normalized,
        } as unknown as ApiResponse<P2POrderListings>;
      },
      () => api.get(`trading/p2p/all_orders`, { params }),
      { fallbackOnAnyError: true }
    );
  },

  userOrders: async (params?: {
    type?: string;
    currency?: string;
    asset?: string;
    minimum_quantity?: string;
    available_quantity?: string;
    payment_method?: string;
    country?: string;
    start_date?: string;
    end_date?: string;
    status?: "true" | "false";
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<UserAds>> => {
    // WS-first: get_user_p2p_orders → HTTP fallback
    return withRestFallback(
      async () => {
        const { getUserP2POrdersWs, normalizeWsP2PUserAdsResponse } =
          await loadP2PWs();
        const payload = await getUserP2POrdersWs(params as P2PAdsQueryParams);
        return {
          data: normalizeWsP2PUserAdsResponse(payload),
        } as unknown as ApiResponse<UserAds>;
      },
      () => api.get(`trading/p2p/get_user_orders`, { params }),
      { fallbackOnAnyError: true }
    );
  },

  pendingOrders: async (params?: {
    type?: string;
    page?: number;
    limit?: number;
  }): Promise<ApiResponse<P2POrderListings>> => {
    // WS-first: reuse get_p2p_orders filtered by status=pending → HTTP fallback
    return withRestFallback(
      async () => {
        const { getP2POrdersWs, normalizeWsP2POrdersResponse } = await loadP2PWs();
        const payload = await getP2POrdersWs({
          ...(params as P2PAdsQueryParams),
          status: "pending",
        });
        const normalized = normalizeWsP2POrdersResponse(payload);
        return { data: normalized } as unknown as ApiResponse<P2POrderListings>;
      },
      () => api.get(`trading/p2p/pending_orders`, { params }),
      { fallbackOnAnyError: true }
    );
  },

  advertiserInfo: (): Promise<ApiResponse<AdvertiserInfo>> =>
    api.get("trading/p2p/advertiser_info"),

  getAdvertiserReviews: (
    advertiserId: string,
    params: { page?: number; limit?: number } = {}
  ): Promise<ApiResponse<P2PAdvertiserReviewsResponse>> =>
    api.get(`trading/p2p/advertiser/${encodeURIComponent(advertiserId)}/reviews`, {
      params: { page: params.page ?? 1, limit: params.limit ?? 10 },
    }),

  /** Reviews across advertisers (optionally filtered by advertiser id). */
  getAllAdvertiserReviews: (
    params: { advertiser_id?: string; page?: number; limit?: number } = {}
  ) =>
    api.get("trading/p2p/advertiser_reviews", {
      params: {
        ...(params.advertiser_id ? { advertiser_id: params.advertiser_id } : {}),
        page: params.page ?? 1,
        limit: params.limit ?? 10,
      },
    }),

  /** Chat messages for a specific P2P order. */
  getChatsByOrder: (orderId: string): Promise<any> =>
    api.get(`trading/p2p/chats/${encodeURIComponent(orderId)}`),

  becomeAdvertiser: async () => {
    const response = await api.get("trading/p2p/become_an_advertiser");
    return response;
  },

  createOrder: async (
    data: CreateOrder,
    paymentMethodIds?: string[]
  ): Promise<ApiResponse<CreateOrderResponseDatum>> => {
    // WS-first: p2p_create_order → HTTP fallback
    return withRestFallback(
      async () => {
        const { createP2POrderWs } = await loadP2PWs();
        const payload = await createP2POrderWs(data, paymentMethodIds);
        return { data: payload } as unknown as ApiResponse<CreateOrderResponseDatum>;
      },
      () => {
        const { paymentMethod, ...orderData } = data;
        const isSellAd = data.type === "Sell";
        return api.post("trading/p2p/create_order", {
          ...orderData,
          ...(isSellAd && paymentMethod ? { paymentMethod } : {}),
          active: true,
          // Prefer the logo the caller resolved from `listed_tokens`; the local
          // map only covers the handful of majors and returns "" for the rest.
          assetLogo: data.assetLogo || assetLogoMap[data.asset.toUpperCase()] || "",
          quantity: data.quantity ? +data.quantity : null,
          minQuantity: data.minQuantity ? +data.minQuantity : null,
          maxQuantity: data.maxQuantity ? +data.maxQuantity : null,
          allCompletedOrders: data?.allCompletedOrders ? +data.allCompletedOrders : null,
          completedOrders: data?.completedOrders ? +data.completedOrders : null,
          daysSinceAccountCreation: data?.daysSinceAccountCreation ? +data.daysSinceAccountCreation : null,
          fixedPrice: data.fixedPrice ? +data.fixedPrice : null,
        });
      }
    );
  },

  editOrder: async (
    id: string,
    data: EditP2POrderInput
  ): Promise<ApiResponse<unknown>> => {
    // WS-first: p2p_edit_order → no HTTP equivalent exists so surface the WS error
    if (typeof window !== "undefined") {
      const { editP2POrderWs } = await loadP2PWs();
      const payload = await editP2POrderWs(id, data);
      return { data: payload } as unknown as ApiResponse<unknown>;
    }
    throw new Error("Ad editing requires a live WebSocket connection");
  },

  addPaymentMethod: async (data: CreatePaymentMethod): Promise<ApiResponse<CreatePaymentMethodResponse>> => {
    const response = await api.post("/trading/p2p/payment_methods/bank", data);
    return response;
  },

  deletePaymentMethod: async (id: string): Promise<ApiResponse<unknown>> => {
    const response = await api.delete(`trading/p2p/payment_methods/${id}`);
    return response;
  },

  matchOrder: async (data: P2PMatchOrder): Promise<ApiResponse<CreatePaymentMethodResponse>> => {
    // WS-first: p2p_match_order → HTTP fallback
    return withRestFallback(
      async () => {
        const { matchP2POrderWs } = await loadP2PWs();
        const payload = await matchP2POrderWs({
          orderId: data.orderId,
          quantity: data.quantity,
          paymentMethodId: data.paymentMethodId,
        });
        return { data: payload } as unknown as ApiResponse<CreatePaymentMethodResponse>;
      },
      () => api.post("trading/p2p/match_order", data)
    );
  },

  releaseOrder: async (data: P2PReleaseOrder): Promise<ApiResponse<CreatePaymentMethodResponse>> => {
    // WS-first: p2p_release_order → HTTP fallback
    // Must use `api` (with /api/v1 prefix) for HTTP — apiRoot misses the prefix and returns 404
    return withRestFallback(
      async () => {
        const { releaseP2POrderWs } = await loadP2PWs();
        const payload = await releaseP2POrderWs({
          orderMatchId: data.id,
          releaseCode: data.releaseCode,
          totpCode: data.totpCode,
        });
        return { data: payload } as unknown as ApiResponse<CreatePaymentMethodResponse>;
      },
      () =>
        api.post(`trading/p2p/release_order/${data.id}`, {
          releaseCode: data.releaseCode,
          ...(data.totpCode ? { totpCode: data.totpCode } : {}),
        })
    );
  },

  fetchPaymentMethod: async (): Promise<ApiResponse<PaymentMethodsResponse>> => {
    const response = await api.get("trading/p2p/payment_methods");
    return response;
  },

  fetchChatMessages: async (
    chatId: string,
    params?: { page?: number; limit?: number }
  ): Promise<{ data: P2PChatMessage[] }> => {
    // P2P order chat is WebSocket-only (§8.3–8.4): get_chat_messages is sent on
    // the trading socket and answered with chat_messages.
    const { getChatMessagesWs } = await import("../lib/chat-ws");
    const payload = await getChatMessagesWs(chatId, params);
    return { data: normalizeChatMessages(payload) };
  },

  sendMessage: async (data: { chatId: string; content: string }): Promise<any> => {
    // P2P order chat is WebSocket-only (§8.1): chat_message is answered with
    // the new_chat_message delivery frame.
    const { sendChatMessageWs } = await import("../lib/chat-ws");
    return sendChatMessageWs(data.chatId, data.content);
  },

  fetchChats: async (params?: { page?: number; limit?: number }): Promise<any> => {
    // WS-first: get_chats (§8.2) → HTTP fallback
    return withRestFallback(
      async () => {
        const { getChatsWs } = await import("../lib/chat-ws");
        return getChatsWs();
      },
      () => api.get(`trading/p2p/chats`, { params }),
      { fallbackOnAnyError: true }
    );
  },

  getOrderById: async (id: string): Promise<ApiResponse<unknown>> => {
    return getWithRootFallback(`trading/p2p/get_order_by_id/${id}`);
  },

  getMatchedOrder: async (id: string): Promise<ApiResponse<unknown>> => {
    // WS-first: get_p2p_match → HTTP fallback
    return withRestFallback(
      async () => {
        const { getP2PMatchWs, normalizeWsP2PMatchResponse } =
          await loadP2PWs();
        const payload = await getP2PMatchWs(id);
        const normalized = normalizeWsP2PMatchResponse(payload);
        if (!normalized?.data?.id) {
          throw new Error("Invalid or empty match details returned from WebSocket");
        }
        return {
          data: normalized,
        } as unknown as ApiResponse<unknown>;
      },
      () => getWithRootFallback(`trading/p2p/matched_order/${id}`),
      { fallbackOnAnyError: true }
    );
  },

  getAllMatchedOrders: async (params?: {
    page?: number;
    limit?: number;
    type?: string;
    asset?: string;
    currency?: string;
    start_date?: string;
    end_date?: string;
    status?: string;
  }): Promise<ApiResponse<unknown>> => {
    // WS-first: get_user_p2p_matches → HTTP fallback
    return withRestFallback(
      async () => {
        const { getUserP2PMatchesWs, normalizeWsUserMatchesResponse } =
          await loadP2PWs();
        const payload = await getUserP2PMatchesWs({
          status: params?.status,
          type: params?.type,
          page: params?.page,
          limit: params?.limit,
        });
        const normalized = normalizeWsUserMatchesResponse(payload);
        return { data: normalized } as unknown as ApiResponse<unknown>;
      },
      () => api.get(`trading/p2p/all_matched_orders`, { params }),
      { fallbackOnAnyError: true }
    );
  },

  updateMatchedOrder: async (data: {
    orderMatchId: string;
    status: string;
    [key: string]: unknown;
  }): Promise<ApiResponse<unknown>> => {
    // WS-first for all statuses (including DISPUTED): p2p_update_match_status → HTTP fallback
    // If the update includes dispute evidence fields, skip WS (server expects multipart/form
    // data for evidence) and go straight to REST.
    const hasEvidenceFields = Boolean(data.reason || data.description || data.evidence);

    if (!hasEvidenceFields) {
      return withRestFallback(
        async () => {
          const { updateP2PMatchStatusWs } = await loadP2PWs();
          const payload = await updateP2PMatchStatusWs(data.orderMatchId, data.status);
          return { data: payload } as unknown as ApiResponse<unknown>;
        },
        // /api/v1 prefix is required — apiRoot (no prefix) returns 404 for this endpoint
        () => api.patch(`trading/p2p/update_matched_order`, data),
        { fallbackOnAnyError: true }
      );
    }

    // Evidence-bearing dispute: go directly to REST (multipart evidence upload)
    const response = await api.patch(`trading/p2p/update_matched_order`, data);
    return response;
  },

  getReleaseCode: async (id: string): Promise<ApiResponse<unknown>> => {
    // WS-first: p2p_request_release_code → HTTP fallback
    // Both paths trigger OTP dispatch; HTTP fallback ensures delivery even when WS is down.
    // Must use `api` (with /api/v1 prefix) — apiRoot misses the prefix so OTP email was never sent
    return withRestFallback(
      async () => {
        const { requestP2PReleaseCodeWs } = await loadP2PWs();
        const payload = await requestP2PReleaseCodeWs(id);
        return { data: payload } as unknown as ApiResponse<unknown>;
      },
      () => api.get(`trading/p2p/get_release_order_code/${id}`),
      { fallbackOnAnyError: true }
    );
  },

  addReview: async (data: AddP2PReviewPayload): Promise<ApiResponse<unknown>> => {
    const response = await api.post(`trading/p2p/add_review`, data);
    return response;
  },

  deactivateAllOrders: async (): Promise<ApiResponse<unknown>> => {
    return toggleAllOrdersRequest("deactivate");
  },

  reactivateAllOrders: async (): Promise<ApiResponse<unknown>> => {
    return toggleAllOrdersRequest("reactivate");
  },

  toggleAllOrders: toggleAllOrdersRequest,

  deactivateSingleOrder: async (id: string): Promise<ApiResponse<unknown>> => {
    // WS-first: p2p_deactivate_order → HTTP fallback
    return withRestFallback(
      async () => {
        const { deactivateP2POrderWs } = await loadP2PWs();
        const payload = await deactivateP2POrderWs(id);
        return { data: payload } as unknown as ApiResponse<unknown>;
      },
      () => api.get(`trading/p2p/deactivate_single_order/${id}`)
    );
  },

  reactivateSingleOrder: async (id: string): Promise<ApiResponse<unknown>> => {
    // WS-first: p2p_reactivate_order → HTTP fallback
    return withRestFallback(
      async () => {
        const { reactivateP2POrderWs } = await loadP2PWs();
        const payload = await reactivateP2POrderWs(id);
        return { data: payload } as unknown as ApiResponse<unknown>;
      },
      () => api.get(`trading/p2p/reactivate_single_order/${id}`)
    );
  },

  getDisputedOrders: async (params?: { page?: number; limit?: number }): Promise<ApiResponse<unknown>> => {
    const response = await api.get(`trading/p2p/advertiser_disputed_orders`, { params });
    return response;
  },

  getSellerPaymentMethodsById: async (id: string, params?: { query?: string }): Promise<ApiResponse<unknown>> => {
    const response = await api.get(`trading/p2p/get_payment_by_method_by_id/${id}`, { params });
    return response;
  },
};
