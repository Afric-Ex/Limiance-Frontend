import { api, CROSS_ORIGIN_TOKEN_KEY, isSameOriginApi } from "../lib/axios";
import { normalizeUser } from "../lib/normalize-user";
import { normalizeKycStatus } from "../lib/normalize-kyc-status";
import { authDebug, describeAuthPayload } from "../lib/auth-debug";
import { wsClient } from "../lib/websocket-client";
import { ApiResponse } from "../types/api";
import {
  Login,
  LoginResponse,
  VerifyLoginSecondFactor,
  Register,
  RegisterResponse,
  VerifyEmail,
} from "../types/auth";

// Authentication is established by the backend session cookie. Nothing here
// extracts, normalizes, or persists an access token, and no endpoint sends an
// Authorization header: every call relies on the cookie the browser attaches to
// credentialed requests.

const getClientTypeHeaders = () => (isSameOriginApi() ? { "X-Client-Type": "web" } : {});

function persistCrossOriginSession(data: any) {
  if (typeof data?.accessToken === "string" && data.accessToken) {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(CROSS_ORIGIN_TOKEN_KEY, data.accessToken);
    }
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(CROSS_ORIGIN_TOKEN_KEY, data.accessToken);
    }
    if (!data?.wsToken) {
      wsClient.setAuthTicket(data.accessToken);
    }
  }
  if (typeof data?.wsToken === "string" && data.wsToken) {
    wsClient.setAuthTicket(data.wsToken);
  }
}

export const auth = {
  register: async (data: Register): Promise<ApiResponse<RegisterResponse>> => {
    const response = await api.post("users/register", {
      email: data.email,
      phone: data.phone,
      password: data.password,
      confirmPassword: data.confirmPassword,
      firstName: data.firstName,
      lastName: data.lastName,
      username: data.username,
      country: data.country,
      referralCode: data.referralCode || undefined,
    }, {
      headers: getClientTypeHeaders(),
    });
    return response;
  },
  login: async (data: Login): Promise<ApiResponse<LoginResponse>> => {
    const response = await api.post("users/login", {
      emailOrPhone: data.emailOrPhone,
      password: data.password,
      rememberMe: data.rememberMe,
      userAgent: data.userAgent,
      lotNumber: data.lotNumber,
      captchaOutput: data.captchaOutput,
      passToken: data.passToken,
      genTime: data.genTime,
    }, {
      headers: getClientTypeHeaders(),
    });
    authDebug("login-response", {
      status: response.status,
      headers: Object.keys(response.headers ?? {}),
      payload: describeAuthPayload(response.data),
    });
    persistCrossOriginSession(response?.data);
    if (response?.data?.data) {
      response.data.data = normalizeUser(response.data.data);
    }
    return response;
  },
  /**
   * Sign in with a third-party provider (Google, Apple, …). The provider token
   * is verified server-side; on success the normal session cookie is set.
   */
  loginSocial: async (data: {
    id: string;
    token: string;
    rememberMe?: boolean;
    userAgent?: string;
  }): Promise<ApiResponse<LoginResponse>> => {
    const response = await api.post("users/login_socials", {
      id: data.id,
      token: data.token,
      rememberMe: data.rememberMe ?? false,
      userAgent: data.userAgent,
    }, {
      headers: getClientTypeHeaders(),
    });
    persistCrossOriginSession(response?.data);
    if (response?.data?.data) {
      response.data.data = normalizeUser(response.data.data);
    }
    return response;
  },
  /** Exchange a refresh token for a fresh session (cookie + optional ws ticket). */
  refreshToken: async (refreshToken: string): Promise<ApiResponse<any>> => {
    const response = await api.post("users/refresh_token", { refreshToken }, {
      headers: getClientTypeHeaders(),
    });
    persistCrossOriginSession(response?.data);
    return response;
  },
  /** GET logout fallback for gateways that expose the GET variant. */
  logoutGet: async (): Promise<ApiResponse<any>> => {
    const response = await api.get("auth/logout", { headers: getClientTypeHeaders() });
    return response;
  },
  /**
   * Invalidate the backend session so the HttpOnly cookie stops authenticating.
   * The browser cannot clear the cookie itself, so this is the only thing that
   * makes logout survive a reload or a back-button navigation.
   */
  logout: async (): Promise<ApiResponse<any>> => {
    const response = await api.post("users/logout", {}, { headers: getClientTypeHeaders() });
    return response;
  },
  verifyEmail: async (data: VerifyEmail): Promise<ApiResponse<any>> => {
    const response = await api.post("users/verify_email", { email: data.email, otp: data.otp }, {
      headers: getClientTypeHeaders(),
    });
    return response;
  },
  forgotPassword: async (data: {
    email: string;
  }): Promise<ApiResponse<any>> => {
    const response = await api.post("users/forgot_password", {
      email: data.email,
    }, {
      headers: getClientTypeHeaders(),
    });
    return response;
  },
  resetPassword: async (data: {
    password: string;
    confirmPassword: string;
    otp?: string;
    email?: string;
  }): Promise<ApiResponse<any>> => {
    const response = await api.post("users/reset_password", {
      email: data.email,
      code: data.otp,
      newPassword: data.password,
      confirmPassword: data.confirmPassword,
    }, {
      headers: getClientTypeHeaders(),
    });
    return response;
  },
  /**
   * Third-party KYC provider token, not a Limiance session credential.
   *
   * The Sumsub Web SDK requires it in the page, so it cannot move to a cookie or
   * be dropped from the flow. It stays in React state for the lifetime of the
   * verification widget: never written to storage, never placed in a URL, and
   * never logged.
   */
  startKyc: async (): Promise<{
    data: { accessToken?: string; inquiryId?: string; sessionToken?: string; token?: string };
  }> => {
    const response = await api.post("users/kyc_start");
    return response.data;
  },
  checkKycStatus: async (): Promise<ApiResponse<any>> => {
    const response = await api.get("users/kyc_status");
    return normalizeKycStatus(response.data);
  },
  verifyLogin2FA: async (data: VerifyLoginSecondFactor): Promise<ApiResponse<any>> => {
    authDebug("verify-2fa-request", {
      endpoint: "users/login/verify_second_factor",
      challengeTokenPresent: Boolean(data.loginChallengeToken),
      challengeTokenLength: data.loginChallengeToken?.length ?? 0,
      emailOtpLength: data.emailOtpCode?.length ?? 0,
      totpLength: data.totpCode?.length ?? 0,
      rememberMe: Boolean(data.rememberMe),
    });
    const response = await api.post("users/login/verify_second_factor", data, {
      headers: getClientTypeHeaders(),
    });
    authDebug("verify-2fa-response", {
      status: response.status,
      responseKeys:
        response.data && typeof response.data === "object"
          ? Object.keys(response.data)
          : [],
    });
    persistCrossOriginSession(response?.data);
    if (response?.data?.data) {
      response.data.data = normalizeUser(response.data.data);
    }
    return response;
  },
};
