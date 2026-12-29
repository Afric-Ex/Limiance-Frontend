import { auth } from "../services/auth";
import { errorNotification, successNotification } from "./notification-handler";
import { handleLogout } from "./handle-logout";
import { useAuthStore } from "../stores/auth-store";
import { errorMessage, localizeApiError } from "./api-error-i18n";

export type ErrorType = {
  response?: {
    data?: {
      data?: { errors?: any };
      message: any;
      error?: any | string[];
      errors?: any;
    };
    config?: { data: any };
    status: number;
  };
  message: string;
  /** Axios sets this when the request is aborted by the timeout in src/lib/axios.ts. */
  code?: string;
};
export const errorMessageHandler = (obj: ErrorType) => {
  const isSystemErrorText = (errStr: string): boolean => {
    const lower = errStr.toLowerCase();
    return (
      lower.includes("rpc error:") ||
      lower.includes("dial tcp") ||
      lower.includes("missing encryption key") ||
      lower.includes("in config") ||
      lower.includes("createcngntemporaryaccount") ||
      lower.includes("cngn:") ||
      lower.includes("sql:") ||
      lower.includes("gorm:") ||
      lower === "internal error" ||
      lower === "internal server error"
    );
  };

  const formatErrorString = (errStr: string): string => {
    if (typeof errStr !== "string") return String(errStr);
    if (isSystemErrorText(errStr)) {
      return "Something went wrong. Please contact support.";
    }
    if (
      errStr.includes("web3-engine returned") ||
      errStr.includes("web3engine:") ||
      errStr.includes("ContractRevert") ||
      errStr.includes("comtractreverted") ||
      errStr.includes("contractreverted") ||
      errStr.includes("unknown revert")
    ) {
      const lower = errStr.toLowerCase();
      if (lower.includes("insufficient balance") || lower.includes("exceeds balance")) {
        return "Withdrawal temporarily unavailable: hot wallet liquidity is currently depleted. Please try again shortly.";
      }
      if (lower.includes("paused")) {
        return "Withdrawal rejected: transfers for this token are currently paused on-chain.";
      }
      return "Smart contract transaction reverted on-chain. Please verify destination address or contract requirements.";
    }
    if (errStr.includes("Error:Field validation for")) {
      const lines = errStr.split("\\n");
      const formatted = lines.map((line) => {
        const match = line.match(
          /validation for '([^']+)' failed on the '([^']+)' tag/i
        );
        if (match) {
          const field = match[1].replace(/([A-Z])/g, " $1").trim();
          const tag = match[2];
          if (tag === "required") return field + " is required.";
          if (tag === "min") return field + " is too short.";
          if (tag === "max") return field + " is too long.";
          if (tag === "email")
            return "Please enter a valid " + field.toLowerCase() + ".";
          if (tag === "eqfield") return field + " does not match.";
          return "Invalid " + field + ".";
        }
        return line;
      });
      return formatted.join(" ");
    }
    return errStr;
  };

  // KYC review/pending refusals are already surfaced by the persistent
  // KycReminderBanner. Polling endpoints repeat them, which stacks duplicate
  // toasts over the trade screen, so they are not shown as notifications.
  const isPendingVerificationError = (msg: string): boolean =>
    /(identity|kyc).{0,80}(still being reviewed|under review|pending|awaiting approval)|wait for approval before performing this action/i.test(
      msg
    );

  const notifyError = (msg: any) => {
    const text = typeof msg === "string" ? msg : String(msg);
    if (isPendingVerificationError(text)) return;
    if (typeof msg === "string") {
      errorNotification(localizeApiError(formatErrorString(msg)));
    } else {
      errorNotification(text);
    }
  };
  // These requests were deliberately aborted after navigation or a session
  // change; they are not actionable errors for the user.
  if (obj.code === "ERR_CANCELED" || obj.code === "ERR_SESSION_STALE") {
    return;
  }
  // A timed-out request never reaches the server, so it has no response body to
  // describe. Report it in plain language rather than leaking axios's
  // "timeout of 30000ms exceeded" string at the user.
  if (obj.code === "ECONNABORTED" || obj.code === "ETIMEDOUT") {
    return notifyError(errorMessage("timeout"));
  }
  if (obj.response) {
    if (obj.response.status === 401) {
      if (
        obj.response.data?.error ===
        "Account is not verified, resend verification code"
      ) {
        {
          const resendEmail = async () => {
            try {
              await auth.forgotPassword({
                email: useAuthStore.getState().email,
              });
              successNotification("OTP has been resent to your mail");
              location.href = "/auth/verify-email";
            } catch (error) {
              errorMessageHandler(error as any);
            }
          };
          resendEmail();
        }
      } else {
        void handleLogout(obj);
      }
    }
    if (obj.response.status >= 500) {
      return notifyError("Something went wrong. Please contact support.");
    }
    if (obj.response.status === 404) {
      const error = obj.response?.data?.error;
      return notifyError(
        error ?? errorMessage("notFound")
      );
    }
    const nonFieldErrors = (obj as any)?.response?.data?.non_field_errors;
    if (nonFieldErrors) {
      (nonFieldErrors as string[]).forEach((item) => notifyError(item));
      return;
    }
    if (Array.isArray(obj?.response?.data)) {
      obj.response.data.forEach((item) => {
        if (typeof item === "string") {
          notifyError(item);
        }
      });
    }
    if (obj?.response?.data?.data?.errors) {
      const dataErrors = obj?.response?.data?.data?.errors;
      if (typeof dataErrors === "object") {
        Object.entries(dataErrors)?.forEach(([, v]) => {
          if (typeof v === "string") notifyError(v);
          else if (Array.isArray(v)) {
            v?.forEach((el) => {
              if (typeof el === "string") {
                notifyError(el);
              } else if (typeof el === "object" && !Array.isArray(el)) {
                Object.entries(el).forEach(([key, val]) => {
                  if (key === "message") {
                    if (typeof val === "string") {
                      notifyError(val);
                    }
                  }
                });
              }
            });
          }
        });
      }
      if (typeof dataErrors === "string") notifyError(dataErrors);
    } else if (obj?.response?.data?.data) {
      const errorData = obj?.response?.data?.data;
      if (typeof errorData === "string") {
        notifyError(errorData);
        return;
      }
      Object.entries(errorData).map(([, v]) => {
        if (Array.isArray(v)) {
          v.forEach((el: string) => notifyError(el));
        } else notifyError(v as string);
      });
    } else if (obj?.response?.data?.error) {
      if (
        typeof obj.response.data.error === "string" &&
        obj.response.data.message
      ) {
        return notifyError(String(obj.response.data.message));
      }
      if (typeof obj.response.data.error === "string") {
        return notifyError(obj.response.data.error);
      }
      if (Array.isArray(obj.response.data.error))
        return notifyError(String(obj.response.data.error));
      Object.entries(obj.response.data.error).map((item: any[]) => {
        if (item[1].length > 1) {
          item[1].forEach((el: any) => {
            if (typeof el === "string") {
              notifyError(el);
            } else if (typeof el === "object") {
              Object.entries(el).map((item: any[]) => {
                notifyError(item[1]);
              });
            }
          });
        } else {
          notifyError(item[1]);
        }
      });
    } else if (obj?.response?.data?.errors) {
      const errors = obj?.response?.data?.errors;
      if (typeof errors === "object") {
        Object.entries(errors)?.forEach(([, v]) => {
          if (typeof v === "string") notifyError(v);
          else if (Array.isArray(v)) {
            v?.forEach((el) => {
              if (typeof el === "string") {
                notifyError(el);
              } else if (typeof el === "object" && !Array.isArray(el)) {
                Object.entries(el).forEach(([key, val]) => {
                  if (key === "message") {
                    if (typeof val === "string") {
                      notifyError(val);
                    }
                  }
                });
              }
            });
          }
        });
      }
      if (typeof errors === "string") notifyError(errors);
    } else if (obj?.response?.data?.message) {
      notifyError(obj?.response?.data?.message);
    }
  } else notifyError(obj.message);
};
