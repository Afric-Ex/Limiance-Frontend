import { api } from "../lib/axios";
import { normalizeUser } from "../lib/normalize-user";
import { normalizeKycStatus } from "../lib/normalize-kyc-status";
import { wsClient } from "../lib/websocket-client";
import { resolveBackendTimezone } from "../lib/timezones";
import { ApiResponse } from "../types/api";
import { UserSettings } from "../types/user";
import type {
  LimDiscountPairsBatchUpdate,
  LimDiscountPairsMarketUpdate,
  LimDiscountPairsSettings,
} from "../types/settings";

export const userKeys = {
  userDetails: ["user-details"] as const,
  sessions: ["sessions"] as const,
  apiKeys: ["api-keys"] as const,
  apiKeyPermissions: ["api-key-permissions"] as const,
  settings: ["settings"] as const,
  limDiscountPairs: ["lim-discount-pairs"] as const,
  kycStatus: ["kyc-status"] as const,
  twoFASetup: ["2fa-setup"] as const,
  loginLogs: (params?: any) => ["login-logs", params],
} as const;

// Every settings PATCH sends the full document, so the timezone must already be
// one of the identifiers accepted by the backend. Resolve it here so no caller
// has to remember to normalise it.
const withValidTimezone = async (data: Record<string, any>) => ({
  ...data,
  timezone: await resolveBackendTimezone(data?.timezone),
});

export const userService = {
  getUser: async (): Promise<ApiResponse<any>> => {
    const response = await api.get("/user_details", { timeout: 15_000 });
    const body = response?.data;
    if (!body || typeof body !== "object") {
      return { data: null } as ApiResponse<any>;
    }
    if (typeof body.wsToken === "string" && body.wsToken) {
      wsClient.setAuthTicket(body.wsToken);
    }

    const payload = Object.prototype.hasOwnProperty.call(body, "data")
      ? body.data
      : undefined;
    const hasUserField =
      payload &&
      typeof payload === "object" &&
      !Array.isArray(payload) &&
      Object.prototype.hasOwnProperty.call(payload, "user");
    const rawUser = hasUserField
      ? payload.user
      : payload !== undefined
        ? payload
        : body?.user ?? body;

    if (!rawUser || typeof rawUser !== "object" || Array.isArray(rawUser)) {
      return { ...body, data: null };
    }

    return { ...body, data: normalizeUser(rawUser) };
  },

  updateUser: async (data: {
    username: string;
    email: string;
    phone: string;
    password: string;
    photo: string;
    firstName: string;
    lastName: string;
    country: string;
  }): Promise<ApiResponse<any>> => {
    const response = await api.post("users/update_user", data);
    return response.data;
  },

  // 2FA
  enable2FA: async (): Promise<ApiResponse<any>> => {
    const response = await api.post("users/enable_2fa");
    return response.data;
  },
  verify2FA: async (data: { code: string }): Promise<ApiResponse<any>> => {
    const response = await api.post("users/verify_2fa", data);
    return response.data;
  },
  disable2FA: async (data: { code: string }): Promise<ApiResponse<any>> => {
    const response = await api.post("users/disable_2fa", data);
    return response.data;
  },
  verifyLogin2FA: async (data: { user_id: string; code: string; rememberMe?: boolean }): Promise<ApiResponse<any>> => {
    const response = await api.post("users/verify_2fa_login", data);
    return response.data;
  },
  enableEmailOtp: async (): Promise<ApiResponse<any>> => {
    const response = await api.post("users/enable_email_otp_login");
    return response.data;
  },
  disableEmailOtp: async (): Promise<ApiResponse<any>> => {
    const response = await api.post("users/disable_email_otp_login");
    return response.data;
  },

  // Password
  changePassword: async (data: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<ApiResponse<any>> => {
    const response = await api.post("users/change_password", {
      oldPassword: data.currentPassword,
      newPassword: data.newPassword,
    });
    return response.data;
  },

  // Sessions
  getActiveSessions: async (): Promise<ApiResponse<any>> => {
    const response = await api.get("users/active_sessions");
    return response.data;
  },
  revokeSession: async (sessionId: string): Promise<ApiResponse<any>> => {
    const response = await api.post("users/revoke_session", { sessionId });
    return response.data;
  },

  // API Keys
  listApiKeys: async (): Promise<ApiResponse<any>> => {
    const response = await api.get("users/api_keys");
    return response.data;
  },
  getApiKeyPermissions: async (): Promise<ApiResponse<any>> => {
    const response = await api.get("users/api_keys/permissions");
    return response.data;
  },
  createApiKey: async (data: {
    label: string;
    permissions: string[];
    name?: string;
    coverage?: string[];
    expiresAt?: string;
    ipAllowlist?: string[];
  }): Promise<ApiResponse<any>> => {
    // Backend contract: POST /users/api_keys expects coverage, expires_at,
    // name and label (plus the permission list the UI collects). `coverage`
    // is a list of action-coverage ids, not a comma-joined string — the
    // list response normalizer reads it back as an array/object. Keys are
    // not creatable without an expiry, so default to one year when the caller
    // does not supply one.
    const permissions = Array.isArray(data.permissions) ? data.permissions : [];
    const coverage =
      Array.isArray(data.coverage) && data.coverage.length > 0
        ? data.coverage.filter(Boolean)
        : ["trading"];
    const expiresAt = data.expiresAt ?? (() => {
      const expiry = new Date();
      expiry.setFullYear(expiry.getFullYear() + 1);
      return expiry.toISOString();
    })();

    const response = await api.post("users/api_keys", {
      coverage,
      expires_at: expiresAt,
      name: data.name ?? data.label,
      label: data.label,
      permissions,
      ...(data.ipAllowlist && data.ipAllowlist.length > 0
        ? { ip_allowlist: data.ipAllowlist }
        : {}),
    });
    return response.data;
  },
  deleteApiKey: async (keyId: string): Promise<ApiResponse<any>> => {
    const response = await api.delete(`users/api_keys/${encodeURIComponent(keyId)}`);
    return response.data;
  },

  // Settings
  getSettings: async (): Promise<ApiResponse<UserSettings>> => {
    const response = await api.get("users/settings");
    return response.data;
  },
  saveSettings: async (data: Record<string, any>): Promise<ApiResponse<any>> => {
    const response = await api.patch("users/app_settings", await withValidTimezone(data));
    return response.data;
  },
  updateSettings: async (data: Record<string, any>): Promise<ApiResponse<any>> => {
    const response = await api.patch("users/app_settings", await withValidTimezone(data));
    return response.data;
  },

  // LIM fee-discount pair settings
  getLimDiscountPairs: async (): Promise<ApiResponse<LimDiscountPairsSettings>> => {
    const response = await api.get("users/lim_discount_pairs");
    return response.data;
  },
  updateLimDiscountPairs: async (
    data: LimDiscountPairsBatchUpdate | LimDiscountPairsMarketUpdate
  ): Promise<ApiResponse<any>> => {
    const response = await api.patch("users/lim_discount_pairs", data);
    return response.data;
  },

  // Login Logs
  getLoginLogs: async (params?: { query?: string; page?: number; limit?: number }): Promise<ApiResponse<any>> => {
    const response = await api.get("users/login_logs", { params });
    return response.data;
  },

  // KYC
  getKycStatus: async (): Promise<ApiResponse<any>> => {
    const response = await api.get("users/kyc_status");
    return normalizeKycStatus(response.data);
  },
  startKycSession: async (): Promise<ApiResponse<any>> => {
    const response = await api.post("users/kyc_start");
    return response.data;
  },
  upgradeKyc: async (): Promise<ApiResponse<any>> => {
    const response = await api.post("users/kyc_upgrade");
    return response.data;
  },
};
