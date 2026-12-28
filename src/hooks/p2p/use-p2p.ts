import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { p2p, p2pKey } from "../../services/p2p";
import type { EditP2POrderInput } from "../../lib/p2p-ws";
import { AddP2PReviewPayload, CreateOrder, CreatePaymentMethod, P2PChatMessage, P2PMatchOrder, P2PReleaseOrder } from "../../types/p2p";
import toast from "react-hot-toast";
import { requireP2PSuccess } from "../../lib/p2p-response";
import { useP2PAdsFeed } from "./use-p2p-realtime";

function getErrorMessage(error: any, fallback: string): string {
  const data = error?.response?.data;
  const message = data?.message ?? data?.error ?? error?.message;
  if (Array.isArray(message)) return message[0] || fallback;
  if (typeof message === "string" && message.trim()) return message;
  return fallback;
}

export const useOrderListings = (params: any) => {
  useP2PAdsFeed();
  return useQuery({
    queryKey: p2pKey.fetchOrderListing(params),
    queryFn: () => p2p.fetchOrderListing(params),
  });
};

export const useUserAds = (params: any) => {
  return useQuery({
    queryKey: p2pKey.userOrders(params),
    queryFn: () => p2p.userOrders(params),
  });
};

export const useAdvertiserReviews = (
  advertiserId?: string | null,
  page = 1,
  limit = 10
) => {
  const id = advertiserId?.trim() ?? "";
  return useQuery({
    queryKey: p2pKey.advertiserReviews(id, page, limit),
    queryFn: () => p2p.getAdvertiserReviews(id, { page, limit }),
    enabled: !!id,
    staleTime: 30_000,
  });
};

export const useAdvertiserInfo = () => {
  return useQuery({
    queryKey: p2pKey.advertiserInfo,
    queryFn: p2p.advertiserInfo,
    retry: false, // Do not retry if the user is not an advertiser (will return 400 or 404 typically)
  });
};

/**
 * Single source of truth for "does this user have a P2P advertiser account?".
 *
 * `advertiser_info` answers 400/404 (or `success: false`) for users with no
 * advertiser account — that is an expected answer, not an error, so the guards
 * must distinguish it from a real network/server failure. A successful response
 * that simply has no `id` is also treated as "no account".
 */
export const useP2PAdvertiserStatus = () => {
  const { data, isLoading, error } = useAdvertiserInfo();

  const advertiserBody = data?.data as any;
  const errorBody = (error as any)?.response?.data;
  const errorStatus = (error as any)?.response?.status;

  // The advertiser record is nested one level deeper than the API envelope.
  const advertiserId =
    advertiserBody?.data?.id ?? advertiserBody?.id ?? errorBody?.data?.id;
  const isAdvertiser = !!advertiserId;

  const explicitNotAdvertiser =
    advertiserBody?.success === false ||
    ((errorStatus === 400 || errorStatus === 404) &&
      (errorBody?.success === false ||
        /adverti[sz]er/i.test(
          String(errorBody?.message ?? errorBody?.error ?? "")
        )));

  // A successful (non-error) response without an id also means no account.
  const resolvedWithoutAccount = !error && !isAdvertiser;

  const isNotAdvertiser =
    !isLoading && !isAdvertiser && (explicitNotAdvertiser || resolvedWithoutAccount);

  return { isLoading, isAdvertiser, isNotAdvertiser };
};

export const useBecomeAdvertiser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => requireP2PSuccess(await p2p.becomeAdvertiser()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: p2pKey.advertiserInfo });
      toast.success("Successfully registered as an advertiser");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to register as advertiser");
    },
  });
};

export const useCreateAd = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateOrder) => {
      // Payment-method IDs are the backend contract. Do not convert them to
      // display names here — data-manager resolves IDs against the user's
      // saved methods and rejects names with "payment method not found".
      // BUY ads omit methods; the responding seller supplies their own method.
      return requireP2PSuccess(await p2p.createOrder(data, data.paymentMethod));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: p2pKey.userOrdersRoot });
      toast.success("Ad created successfully");
    },
    onError: (error: any) => {
      toast.error(getErrorMessage(error, "Failed to create ad"));
    },
  });
};

export const useMatchOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: P2PMatchOrder) => requireP2PSuccess(await p2p.matchOrder(data)),
    onSuccess: (res: any) => {
      const payload = res?.data;
      const matchId =
        payload?.orderMatchId ??
        payload?.data?.id ??
        payload?.id ??
        payload?.data?.data?.id ??
        payload?._id ??
        payload?.data?._id;
      const match =
        payload?.orderMatch ??
        payload?.order_match ??
        (payload?.data?.asset ? payload.data : undefined) ??
        (payload?.data?.data?.asset ? payload.data.data : undefined);
      if (matchId && match) {
        queryClient.setQueryData(p2pKey.matchedOrder(matchId), {
          data: {
            statusCode: 200,
            success: true,
            message: "",
            data: match,
          },
        });
      }
      queryClient.invalidateQueries({ queryKey: p2pKey.allMatchedOrdersRoot });
    },
    onError: (error: any) => {
      toast.error(getErrorMessage(error, "Failed to create order"));
    },
  });
};

export const useGetMatchedOrder = (
  id: string,
  options?: { refetchInterval?: number | false }
) => {
  return useQuery({
    queryKey: p2pKey.matchedOrder(id),
    queryFn: () => p2p.getMatchedOrder(id),
    enabled: !!id,
    refetchInterval: options?.refetchInterval ?? false,
  });
};

export const useUpdateMatchedOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { orderMatchId: string; status: string; [key: string]: unknown }) => {
      const response: any = await p2p.updateMatchedOrder(data);
      const body = response?.data;

      // Backend may return success:false inside a 200 response.
      // Make it a real mutation failure so per-call onSuccess callbacks do not run.
      if (body && body.success === false) {
        const failure = new Error(body.error || body.message || "Failed to update order");
        (failure as any).response = { status: body.statusCode, data: body };
        throw failure;
      }

      return response;
    },
    onSuccess: (_response: any, variables) => {
      queryClient.invalidateQueries({ queryKey: p2pKey.matchedOrder(variables.orderMatchId) });
      queryClient.invalidateQueries({ queryKey: p2pKey.allMatchedOrdersRoot });
      toast.success(getP2PUpdateSuccessMessage(variables.status));
    },
    onError: (error: any, variables) => {
      const data = error?.response?.data;
      const backendError = data?.error || data?.message || error?.message || "";
      toast.error(mapP2PError(backendError, error?.response?.status ?? data?.statusCode, variables?.status));
    },
  });
};

function mapP2PError(err: string, httpStatus?: number, requestedStatus?: string): string {
  const requested = requestedStatus?.toUpperCase();
  if (httpStatus === 404) return "Order match not found. Refresh your P2P orders and open the latest trade before trying again.";
  if (!err) return requested === "CANCELLED" ? "Failed to cancel order" : requested === "DISPUTED" ? "Failed to file dispute" : "Failed to update order";
  const e = err.toLowerCase();
  if (requested === "DISPUTED") {
    if (e.includes("dispute before") || e.includes("expiry")) {
      return "Disputes can be filed after the counterparty confirms payment or after the payment timer expires.";
    }
    if (e.includes("unauthorized")) {
      return "You are not authorized to dispute this order.";
    }
    if (e.includes("already") || e.includes("disputed")) {
      return "A dispute has already been filed for this order.";
    }
  }
  if (e.includes("dispute before")) return "Disputes can be filed after the counterparty confirms payment or after the payment timer expires.";
  if (e.includes("expiry") || e.includes("expired")) return "Payment window has expired. You can no longer confirm payment for this order.";
  if (e.includes("self") || e.includes("selfmatch")) return "You cannot confirm payment on your own ad.";
  if (e.includes("already fulfilled") || e.includes("already completed")) return "This order has already been completed.";
  if (e.includes("cancelled")) return "This order has been cancelled.";
  if (e.includes("unauthorized")) return "You are not authorized to update this order.";
  if (e.includes("not found")) return "Order not found.";
  if (e.includes("invalid status")) return "Invalid order status sent to server.";
  if (requested === "FULFILLED" && (e.includes("internal error") || httpStatus === 400)) {
    return "Payment confirmation was rejected by the backend. Refresh the order; if it still fails, this trade is hitting the backend P2P fulfilment rule.";
  }
  if (requested === "CANCELLED" && (e.includes("internal error") || httpStatus === 400)) {
    return "This order cannot be cancelled in its current state. Refresh the order and check whether payment was already confirmed.";
  }
  return err || "Failed to update order status. Please try again.";
}

function getP2PUpdateSuccessMessage(status: string): string {
  const normalizedStatus = status.toUpperCase();
  if (normalizedStatus === "CANCELLED") return "Order cancelled successfully";
  if (normalizedStatus === "DISPUTED") return "Order disputed successfully";
  if (normalizedStatus === "FULFILLED") return "Payment confirmed successfully";
  return "Order updated successfully";
}


export const useRequestReleaseCode = () => {
  return useMutation({
    mutationFn: async (id: string) => requireP2PSuccess(await p2p.getReleaseCode(id)),
    onError: (error: any) => {
      toast.error(getErrorMessage(error, "Failed to send verification code"));
    },
  });
};

export const useReleaseOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: P2PReleaseOrder) => requireP2PSuccess(await p2p.releaseOrder(data)),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: p2pKey.matchedOrder(variables.id) });
      queryClient.invalidateQueries({ queryKey: p2pKey.allMatchedOrdersRoot });
      toast.success("Crypto released successfully");
    },
    onError: (error: any) => {
      toast.error(getErrorMessage(error, "Failed to release crypto"));
    },
  });
};

export const useAddReview = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: AddP2PReviewPayload) => requireP2PSuccess(await p2p.addReview(data)),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: p2pKey.matchedOrder(variables.orderMatchId) });
      queryClient.invalidateQueries({ queryKey: p2pKey.allMatchedOrdersRoot });
      toast.success("Feedback submitted");
    },
    onError: (error: any) => {
      toast.error(getErrorMessage(error, "Failed to submit feedback"));
    },
  });
};

export const usePaymentMethods = (options?: { enabled?: boolean }) => {
  return useQuery({
    queryKey: p2pKey.paymentMethods(),
    queryFn: p2p.fetchPaymentMethod,
    enabled: options?.enabled ?? true,
  });
};

export const useAddPaymentMethod = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreatePaymentMethod) => requireP2PSuccess(await p2p.addPaymentMethod(data)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: p2pKey.paymentMethods() });
      toast.success("Payment method added successfully");
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || "Failed to add payment method");
    },
  });
};

export const useDeactivateSingleOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => requireP2PSuccess(await p2p.deactivateSingleOrder(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: p2pKey.userOrdersRoot });
      toast.success("Ad status updated");
    },
    onError: (error: any) => {
      toast.error(getErrorMessage(error, "Failed to update ad status"));
    },
  });
};

export const useReactivateSingleOrder = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => requireP2PSuccess(await p2p.reactivateSingleOrder(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: p2pKey.userOrdersRoot });
      toast.success("Ad status updated");
    },
    onError: (error: any) => {
      toast.error(getErrorMessage(error, "Failed to update ad status"));
    },
  });
};

export const useBulkToggleAds = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: "deactivate" | "reactivate") =>
      requireP2PSuccess(await p2p.toggleAllOrders(action)),
    onSuccess: (_response, action) => {
      queryClient.invalidateQueries({ queryKey: p2pKey.userOrdersRoot });
      toast.success(
        action === "deactivate"
          ? "All ads paused successfully"
          : "All ads resumed successfully"
      );
    },
    onError: (error: any) => {
      toast.error(getErrorMessage(error, "Failed to update ads"));
    },
  });
};

export const useEditAd = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: EditP2POrderInput }) =>
      requireP2PSuccess(await p2p.editOrder(id, data)),
    onSuccess: (_response, variables) => {
      queryClient.invalidateQueries({ queryKey: p2pKey.userOrdersRoot });
      queryClient.invalidateQueries({ queryKey: p2pKey.orderById(variables.id) });
      toast.success("Ad updated successfully");
    },
    onError: (error: any) => {
      toast.error(getErrorMessage(error, "Failed to update ad"));
    },
  });
};

export const useAllMatchedOrders = (params?: any) => {
  return useQuery({
    queryKey: p2pKey.allMatchedOrders(params),
    queryFn: () => p2p.getAllMatchedOrders(params),
  });
};

export const useFetchChats = (
  chatId: string,
  options?: { refetchInterval?: number | false }
) => {
  return useQuery({
    queryKey: p2pKey.chatMessages(chatId),
    queryFn: () => p2p.fetchChatMessages(chatId),
    enabled: !!chatId,
    refetchInterval: options?.refetchInterval,
  });
};

export const useSendChatMessage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { chatId: string; content: string }) => p2p.sendMessage(data),
    onSuccess: (message: any, variables) => {
      if (!message?.content) return;
      queryClient.setQueryData<{ data: P2PChatMessage[] }>(
        p2pKey.chatMessages(variables.chatId),
        (current) => {
          const list = current?.data ?? [];
          const id = String(
            message.id ??
              `${variables.chatId}:${message.senderId ?? ""}:${message.createdAt ?? ""}:${message.content}`
          );
          if (list.some((entry) => entry.id === id)) return current;
          return {
            data: [
              ...list,
              {
                id,
                content: String(message.content),
                senderId: String(message.senderId ?? ""),
                senderName:
                  typeof message.senderName === "string" && message.senderName.trim()
                    ? message.senderName.trim()
                    : undefined,
                createdAt: String(
                  message.createdAt ??
                    message.created_at ??
                    message.timestamp ??
                    message.sentAt ??
                    new Date().toISOString()
                ),
              },
            ],
          };
        }
      );
    },
    onError: (error: any) => {
      toast.error(error?.message || "Failed to send message");
    },
  });
};

export const useGetDisputedOrders = (params?: { page?: number; limit?: number }) => {
  return useQuery({
    queryKey: p2pKey.disputedOrders,
    queryFn: () => p2p.getDisputedOrders(params),
  });
};
