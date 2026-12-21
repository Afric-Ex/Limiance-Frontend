"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supportPublicService, supportKeys } from "@/src/services/support";

/**
 * Third-party live-chat widget loader.
 *
 * Enabled only when the gateway support config reports
 * `liveChatEnabled` (LIVE_CHAT_PROVIDER + LIVE_CHAT_WIDGET_ID set on the
 * gateway). Injection is once-per-page (guarded on window) and unknown
 * providers are ignored rather than guessing a script URL.
 */
declare global {
  interface Window {
    __limLiveChatInjected?: string;
    Crisp?: unknown;
    CRISP_WEBSITE_ID?: string;
    intercomSettings?: Record<string, unknown>;
    Tawk_API?: unknown;
  }
}

function injectCrisp(widgetId: string) {
  window.CRISP_WEBSITE_ID = widgetId;
  const script = document.createElement("script");
  script.src = "https://client.crisp.chat/l.js";
  script.async = true;
  document.head.appendChild(script);
}

function injectIntercom(widgetId: string) {
  window.intercomSettings = { app_id: widgetId };
  const script = document.createElement("script");
  script.src = `https://widget.intercom.io/widget/${widgetId}`;
  script.async = true;
  document.head.appendChild(script);
}

function injectTawk(widgetId: string) {
  // widgetId is "<pageId>/<widgetId>" for Tawk embeds.
  const script = document.createElement("script");
  script.src = `https://embed.tawk.to/${widgetId}/default`;
  script.async = true;
  script.charset = "UTF-8";
  document.head.appendChild(script);
}

export function LiveChatWidget() {
  const { data } = useQuery({
    queryKey: supportKeys.config(),
    queryFn: () => supportPublicService.getSupportConfig(),
    staleTime: 5 * 60_000,
    retry: false,
  });

  useEffect(() => {
    if (!data?.liveChatEnabled || !data.widgetId) return;
    const provider = data.liveChatProvider.trim().toLowerCase();
    const key = `${provider}:${data.widgetId}`;
    if (window.__limLiveChatInjected === key) return;
    window.__limLiveChatInjected = key;

    switch (provider) {
      case "crisp":
        injectCrisp(data.widgetId);
        break;
      case "intercom":
        injectIntercom(data.widgetId);
        break;
      case "tawk":
        injectTawk(data.widgetId);
        break;
      default:
        // Unknown provider: do not guess a script URL.
        break;
    }
  }, [data]);

  return null;
}
