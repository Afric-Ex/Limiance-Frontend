"use client";

import { redactDiagnostic } from "./pii-policy";
import { resolveSocketTarget } from "./ws-url";
import { sessionCoordinator } from "./session-coordinator";
import { isInLoginGrace } from "./login-grace";

export type WsMessageHandler = (data: any, rawMessage: any) => void;
export type WsStatusHandler = (connected: boolean) => void;

/**
 * Grace period before an idle socket is torn down. Navigation unmounts the old
 * page's subscribers and mounts the new page's in the same React commit, so a
 * zero-delay close would thrash the connection on every route change (and burn a
 * handshake round-trip). A short delay lets a same-tick replacement cancel it.
 */
const IDLE_CLOSE_DELAY_MS = 2000;

/**
 * Close codes that mean the server looked at our session and refused it.
 * Reconnecting would produce the same answer forever, so the client stops and
 * lets the session-coordinator/logout path clear state instead.
 */
const AUTH_FAILURE_CODES = new Set([1008, 4401, 4403]);

/**
 * Deterministic JSON serialisation: object keys are sorted recursively so two
 * structurally identical payloads always produce the same string no matter what
 * order the caller built the keys in. JSON.stringify can't be used here — it
 * preserves insertion order, so {a,b} and {b,a} would hash differently.
 */
function stableStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value) ?? "null";
  if (typeof (value as { toJSON?: unknown }).toJSON === "function") {
    return stableStringify((value as { toJSON: () => unknown }).toJSON());
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }
  const record = value as Record<string, unknown>;
  const entries = Object.keys(record)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stableStringify(record[k])}`);
  return `{${entries.join(",")}}`;
}

/** Stable identity for one (topic, payload) pair: callers asking for the same
 *  topic with the same payload share an entry, different payloads get their own. */
function subscriptionKey(topic: string, sendPayload: object | null): string {
  return `${topic}::${stableStringify(sendPayload)}`;
}

/**
 * Documented shorthand/alias request frames (WEBSOCKET_MESSAGES.md §balance &
 * order ops) mapped onto the canonical frames this client already speaks.
 * Normalising at subscribe time means a caller can use either form and still
 * receive the canonical response on the same handler.
 */
const BALANCE_ALIASES: Record<string, string> = {
  get_spot_balance: "spot",
  get_margin_balance: "margin",
  get_futures_balance: "futures",
  get_funding_balance: "funding",
  get_total_balance: "",
};

const FRAME_ALIASES: Record<string, string> = {
  get_futures_position: "get_futures_positions",
  place_order: "place_spot_order",
  cancel_order: "cancel_spot_order",
  close_position: "close_futures_position",
};

function normalizeAliasFrame(
  topic: string,
  sendPayload: object | null
): { topic: string; sendPayload: object | null } {
  const account = BALANCE_ALIASES[topic];
  if (account !== undefined) {
    const data =
      sendPayload && typeof sendPayload === "object"
        ? { ...(sendPayload as Record<string, unknown>) }
        : {};
    delete (data as Record<string, unknown>).type;
    return {
      topic: "get_portfolio_balance",
      sendPayload: { type: "get_portfolio_balance", data: { ...data, account } },
    };
  }
  const canonical = FRAME_ALIASES[topic];
  if (canonical && sendPayload && typeof sendPayload === "object") {
    return {
      topic: canonical,
      sendPayload: { ...(sendPayload as Record<string, unknown>), type: canonical },
    };
  }
  return { topic, sendPayload };
}

interface Subscription {
  topic: string;
  sendPayload?: object | null;
  handlers: Set<WsMessageHandler>;
}

class WebSocketClient {
  private ws: WebSocket | null = null;
  private isConnected = false;
  private isConnecting = false;
  private retryCount = 0;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private subscriptions = new Map<string, Subscription>();
  /** topic -> compound keys registered under it. Incoming frames only carry a
   *  topic, so this is what lets us reach handlers across every distinct payload. */
  private topicIndex = new Map<string, Set<string>>();
  private statusHandlers = new Set<WsStatusHandler>();
  /** Every parsed frame, regardless of subscription. Request/response flows
   *  (e.g. order placement over WS) use this because the reply topic is not
   *  known upfront and must not require a fake subscription. */
  private globalHandlers = new Set<WsMessageHandler>();
  private intentionalClose = false;
  private reconnectAfterClose = false;
  private idleCloseTimeout: NodeJS.Timeout | null = null;
  /** Set on auth-rejection close codes to prevent futile reconnect loops. */
  private authFailed = false;
  /** In-memory ephemeral handshake ticket for cross-origin WS deployments (never persisted to storage). */
  private wsTicket: string | null = null;
  private connectedWithTicket = false;
  /** Keepalive flag: when true, maintain connection even with zero subscriptions. */
  private shouldMaintainConnection = false;

  constructor() {
    if (typeof window !== "undefined") {
      // Reconnect immediately when browser comes back online or tab becomes visible
      window.addEventListener("online", () => this.handleNetworkRestore());
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          this.handleNetworkRestore();
        }
      });
      // Logout, session expiry, or a logout broadcast from another tab. Reset
      // the auth-failure latch so the next login can open a fresh socket.
      sessionCoordinator.subscribe(() => {
        this.wsTicket = null;
        this.connectedWithTicket = false;
        this.authFailed = false;
        this.disconnect();
      });
    }
  }

  /**
   * Sets the in-memory WebSocket handshake ticket returned by `/users/login` or
   * `/user_details`. On same-site production domains the browser's HttpOnly cookie
   * takes precedence in `WebsocketMiddleware`; on cross-origin proxy setups
   * (e.g. Netlify -> direct WS host) this authenticates the handshake via
   * `Sec-WebSocket-Protocol` without putting anything in URLs or Web Storage.
   */
  public setAuthTicket(ticket: string | null | undefined) {
    const normalized = typeof ticket === "string" && ticket.trim().length > 0 ? ticket.trim() : null;
    if (!normalized) {
      console.warn("[WebSocketClient] setAuthTicket called with empty/null token:", {
        ticketType: typeof ticket,
        ticketLength: typeof ticket === "string" ? ticket.length : 0,
        hasActiveConnection: this.isConnected || this.isConnecting,
        subscriptionsCount: this.subscriptions.size,
      });
      return;
    }
    const changed = this.wsTicket !== normalized;
    this.wsTicket = normalized;
    this.authFailed = false;

    const hasActiveWork = this.subscriptions.size > 0 || this.shouldMaintainConnection;
    const hasConnection = this.isConnected || this.isConnecting;
    const shouldReplaceConnection =
      hasConnection && (!this.connectedWithTicket || changed);
    const shouldStartConnection =
      changed && !hasConnection && hasActiveWork;

    // If the socket already connected as an unauthenticated guest viewer before
    // login / user hydration completed, reconnect immediately to upgrade it.
    if (shouldReplaceConnection) {
      if (this.reconnectTimeout) {
        clearTimeout(this.reconnectTimeout);
        this.reconnectTimeout = null;
      }
      this.retryCount = 0;
      this.reconnectAfterClose = hasActiveWork;
      this.intentionalClose = true;
      this.stopHeartbeat();

      if (this.ws) {
        this.ws.close();
      } else {
        this.isConnecting = false;
        this.notifyStatus(false);
        if (hasActiveWork) {
          this.intentionalClose = false;
          this.connect();
        }
      }
    } else if (shouldStartConnection) {
      if (this.reconnectTimeout) {
        clearTimeout(this.reconnectTimeout);
        this.reconnectTimeout = null;
      }
      this.retryCount = 0;
      this.connect();
    }
  }

  private handleNetworkRestore() {
    if (this.authFailed) return;
    const hasActiveWork = this.subscriptions.size > 0 || this.shouldMaintainConnection;
    if (!this.isConnected && !this.isConnecting && hasActiveWork) {
      if (this.reconnectTimeout) {
        clearTimeout(this.reconnectTimeout);
        this.reconnectTimeout = null;
      }
      this.retryCount = 0;
      this.connect();
    }
  }

  /**
   * Close the socket once nothing is subscribed any more.
   *
   * Without this the socket stays open for the life of the tab: the last
   * unsubscribe leaves an idle connection that still gets heartbeats and still
   * receives every server push, on pages that no longer display it. Deferred so
   * a route change (unmount old page, mount new page in one commit) reuses the
   * connection instead of reconnecting.
   */
  private scheduleIdleClose() {
    if (this.idleCloseTimeout) return;
    if (this.shouldMaintainConnection) {
      return;
    }
    this.idleCloseTimeout = setTimeout(() => {
      this.idleCloseTimeout = null;
      if (this.subscriptions.size > 0 || this.shouldMaintainConnection) return;
      this.disconnect();
    }, IDLE_CLOSE_DELAY_MS);
  }

  private cancelIdleClose() {
    if (!this.idleCloseTimeout) return;
    clearTimeout(this.idleCloseTimeout);
    this.idleCloseTimeout = null;
  }

  public getIsConnected(): boolean {
    return this.isConnected;
  }

  /**
   * Enable keepalive mode to maintain the WebSocket connection even when there
   * are no active subscriptions. Useful for ensuring the connection is ready when needed.
   */
  public setMaintainConnection(maintain: boolean) {
    if (maintain === this.shouldMaintainConnection) return;
    
    this.shouldMaintainConnection = maintain;

    if (maintain) {
      this.cancelIdleClose();
      if (!this.isConnected && !this.isConnecting) {
        this.connect();
      }
    } else if (!this.isConnecting && this.subscriptions.size === 0) {
      this.scheduleIdleClose();
    }
  }

  public onStatusChange(handler: WsStatusHandler): () => void {
    this.statusHandlers.add(handler);
    handler(this.isConnected);
    return () => {
      this.statusHandlers.delete(handler);
    };
  }

  /**
   * Observe every parsed inbound frame, independent of topic subscriptions.
   * Used by request/response flows whose reply type is not known upfront.
   */
  public onAnyMessage(handler: WsMessageHandler): () => void {
    this.globalHandlers.add(handler);
    return () => {
      this.globalHandlers.delete(handler);
    };
  }

  /**
   * Heartbeat disabled: the backend answers `{ type: "ping" }` with an error
   * frame, so the client no longer sends heartbeat pings. Connection health is
   * still tracked via close/error events, reconnect-on-demand, and the idle
   * teardown when nothing is subscribed.
   */
  private startHeartbeat() {
    return;
  }

  private stopHeartbeat() {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  private notifyStatus(status: boolean) {
    this.isConnected = status;
    this.statusHandlers.forEach((handler) => {
      try {
        handler(status);
      } catch (err) {
        console.error("[WebSocketClient] Error in status handler:", redactDiagnostic({ error: err }));
      }
    });
  }

  /**
   * Direct WebSocket endpoint from `NEXT_PUBLIC_WS_URL`, or `null` when it is
   * missing or unusable. The handshake carries no credential in the URL; the
   * backend authenticates from the cookie the browser attaches for that origin.
   */
  private resolveSocketUrl(): string | null {
    const target = resolveSocketTarget({
      pageProtocol: window.location.protocol,
      directUrl: process.env.NEXT_PUBLIC_WS_URL,
    });

    if (!target) {
      console.warn(
        "[WebSocketClient] NEXT_PUBLIC_WS_URL is missing or unusable — not connecting"
      );
    }
    return target;
  }

  public connect() {
    if (typeof window === "undefined") return;
    if (this.isConnected || this.isConnecting) {
      return;
    }
    if (this.authFailed) {
      console.warn("[WebSocketClient] Auth has failed, cannot reconnect");
      return;
    }
    this.cancelIdleClose();

    const url = this.resolveSocketUrl();
    if (!url) return;

    const hasWork = this.subscriptions.size > 0 || this.shouldMaintainConnection;
    if (!hasWork) {
      return;
    }

    this.isConnecting = true;
    this.intentionalClose = false;

    try {
      if (!this.wsTicket && typeof window !== "undefined") {
        const stored =
          (typeof sessionStorage !== "undefined" ? sessionStorage.getItem("limiance_cross_origin_token") : null) ||
          (typeof localStorage !== "undefined" ? localStorage.getItem("limiance_cross_origin_token") : null);
        if (stored) {
          this.wsTicket = stored;
        }
      }
      // No credential is ever appended to the URL. On same-site domains the
      // browser attaches the HttpOnly session cookie automatically; on proxied
      // cross-origin setups an in-memory ticket is passed via Sec-WebSocket-Protocol.
      const hasTicket = Boolean(this.wsTicket);
      this.connectedWithTicket = hasTicket;
      const socket = this.wsTicket
        ? new WebSocket(url, ["bearer", this.wsTicket])
        : new WebSocket(url);
      this.ws = socket;

      socket.onopen = () => {
        this.isConnecting = false;
        this.retryCount = 0;
        this.authFailed = false;
        this.notifyStatus(true);
        this.startHeartbeat();

        // Re-subscribe all active topics on connection / reconnection
        this.resubscribeAll();
      };

      socket.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          const type = msg.type;
          if (!type) return;

          this.globalHandlers.forEach((handler) => {
            try {
              handler(msg.data, msg);
            } catch (handlerErr) {
              console.error(
                "[WebSocketClient] Global handler error",
                redactDiagnostic({ error: handlerErr })
              );
            }
          });

          // Dispatch by topic only — the server never echoes the payload back.
          // Fan out to every distinct payload registered under this topic; each
          // handler already filters the frame down to the pair/interval it asked for.
          const keys = this.topicIndex.get(type);
          if (!keys) return;
          for (const key of Array.from(keys)) {
            const sub = this.subscriptions.get(key);
            if (!sub) continue;
            sub.handlers.forEach((handler) => {
              try {
                handler(msg.data, msg);
              } catch (handlerErr) {
                console.error(
                  `[WebSocketClient] Handler error for ${type}`,
                  redactDiagnostic({ error: handlerErr })
                );
              }
            });
          }
        } catch {
          // Ignore unparseable frames
        }
      };

      socket.onclose = (event) => {
        console.warn("[WebSocketClient] Connection closed", {
          code: event.code,
          reason: event.reason,
          wasClean: event.wasClean,
          intentionalClose: this.intentionalClose,
          subscriptionsCount: this.subscriptions.size,
        });
        this.isConnecting = false;
        this.notifyStatus(false);
        this.stopHeartbeat();
        this.ws = null;

        const reconnectWithUpdatedAuth = this.reconnectAfterClose;
        this.reconnectAfterClose = false;
        if (reconnectWithUpdatedAuth) {
          this.intentionalClose = false;
          if (this.subscriptions.size > 0 || this.shouldMaintainConnection) {
            this.connect();
          }
          return;
        }

        // Server rejected the session. `handleLogout` runs synchronously through
        // the session coordinator (which also closes this socket and clears
        // local state), so the latch is set *after* it — otherwise the
        // coordinator's own reset would immediately re-enable reconnecting.
        if (AUTH_FAILURE_CODES.has(event.code)) {
          // The handshake right after login can be rejected before the browser
          // has attached the new session cookie. Retry instead of logging the
          // user out of a session that was just created; a genuinely rejected
          // session still tears down once the grace window ends.
          if (isInLoginGrace()) {
            console.warn(
              "[WebSocketClient] session rejected during login grace; retrying"
            );
            this.scheduleReconnect();
            return;
          }
          console.warn(
            "[WebSocketClient] session rejected (close code " +
              event.code +
              "); stopping reconnection"
          );
          this.authFailed = true;
          return;
        }

        if (
          !this.intentionalClose &&
          (this.subscriptions.size > 0 || this.shouldMaintainConnection)
        ) {
          this.scheduleReconnect();
        }
      };

      socket.onerror = () => {
        console.error("[WebSocketClient] WebSocket error");
        if (this.ws) {
          this.ws.close();
        }
      };
    } catch (err) {
      console.error("[WebSocketClient] Connection exception:", redactDiagnostic({ error: err }));
      this.isConnecting = false;
      this.notifyStatus(false);
      this.stopHeartbeat();
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.authFailed) return;
    if (this.reconnectTimeout) clearTimeout(this.reconnectTimeout);

    // Exponential backoff with jitter: 1.5s -> 3s -> 6s -> max 15s
    const baseDelay = Math.min(1500 * Math.pow(1.8, this.retryCount), 15000);
    const jitter = Math.random() * 500;
    const delay = baseDelay + jitter;
    this.retryCount++;

    this.reconnectTimeout = setTimeout(() => {
      this.connect();
    }, delay);
  }

  public send(payload: object): boolean {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(payload));
        return true;
      } catch (err) {
        console.error("[WebSocketClient] Send error:", redactDiagnostic({ error: err }));
        return false;
      }
    }
    return false;
  }

  private resubscribeAll() {
    // subscriptions is keyed by topic+payload, so this walks every distinct
    // payload — a topic with three active payloads re-sends all three frames.
    this.subscriptions.forEach((sub) => {
      if (sub.sendPayload) {
        this.send(sub.sendPayload);
      }
    });
  }

  /**
   * Coalescing flag for the resync below. Several portfolio topics usually
   * tear down in the same React commit when navigating (each `stopTopic`
   * triggers one cleanup), and without this each of them would send its own
   * `unsubscribe_all` + full resubscribe loop — the burst of duplicate
   * `unsubscribe_all` / `get_portfolio*` frames seen on every route change.
   */
  private resyncScheduled = false;

  private scheduleResync() {
    if (!this.isConnected || this.resyncScheduled) return;
    this.resyncScheduled = true;
    const flush = () => {
      this.resyncScheduled = false;
      if (!this.isConnected) return;
      this.send({ type: "unsubscribe_all" });
      this.resubscribeAll();
    };
    if (typeof queueMicrotask !== "undefined") queueMicrotask(flush);
    else setTimeout(flush, 0);
  }

  private unsubscribeAllAndRestoreActiveSubscriptions() {
    this.scheduleResync();
  }

  /**
   * Subscribes to a message type. Ensures the single socket is connected,
   * sends the initial subscription command if provided, and returns an unsubscribe cleanup function.
   *
   * A topic may carry several concurrent subscriptions with different payloads (e.g. two
   * charts on different pairs both on "candle"). Each distinct payload gets its own entry,
   * so a reconnect re-sends all of them rather than only the most recent.
   */
  public subscribe(
    rawTopic: string,
    rawSendPayload: object | null,
    handler: WsMessageHandler
  ): () => void {
    const { topic, sendPayload } = normalizeAliasFrame(rawTopic, rawSendPayload);
    const key = subscriptionKey(topic, sendPayload);
    let sub = this.subscriptions.get(key);
    const isNewSubscription = !sub;
    if (!sub) {
      sub = {
        topic,
        sendPayload,
        handlers: new Set(),
      };
      this.subscriptions.set(key, sub);
      let keys = this.topicIndex.get(topic);
      if (!keys) {
        keys = new Set();
        this.topicIndex.set(topic, keys);
      }
      keys.add(key);
    }

    sub.handlers.add(handler);

    // Only the 1st handler for a (topic, payload) starts the server stream.
    // Re-sending on every extra handler makes N mounted consumers of one topic
    // cost N frames, and the server answers each one with a full snapshot.
    if (isNewSubscription && this.isConnected && sendPayload) {
      this.send(sendPayload);
    } else if (!this.isConnected && !this.isConnecting) {
      this.connect();
    }

    return () => {
      // Scoped to this compound key: unsubscribing one payload must leave the
      // topic's other payloads (and their handlers) untouched.
      const currentSub = this.subscriptions.get(key);
      if (!currentSub) return;
      currentSub.handlers.delete(handler);
      if (currentSub.handlers.size === 0) {
        this.subscriptions.delete(key);
        const keys = this.topicIndex.get(topic);
        if (keys) {
          keys.delete(key);
          if (keys.size === 0) this.topicIndex.delete(topic);
        }
        this.unsubscribeAllAndRestoreActiveSubscriptions();
        // Nothing is listening any more: tear the socket down rather than
        // leaving it open (and pushed to) for the rest of the tab's life.
        if (this.subscriptions.size === 0) this.scheduleIdleClose();
      }
    };
  }

  /**
   * Force update payload for an existing topic subscription (e.g. switching trading pair).
   *
   * NOTE: this is topic-wide — it rewrites the payload of *every* subscription registered
   * under `topic` and sends once. Under the multi-payload model that is ambiguous (which of
   * several payloads should win?), and since the entry key is derived from the payload it
   * can leave a key that no longer matches its stored payload. It has no callers in the
   * codebase today and is untested against the multi-payload model — revisit before use.
   */
  public updateSubscriptionPayload(topic: string, newPayload: object) {
    const keys = this.topicIndex.get(topic);
    if (!keys || keys.size === 0) return;
    keys.forEach((key) => {
      const sub = this.subscriptions.get(key);
      if (sub) sub.sendPayload = newPayload;
    });
    if (this.isConnected) {
      this.send(newPayload);
    }
  }

  public disconnect() {
    this.intentionalClose = true;
    this.reconnectAfterClose = false;
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    this.stopHeartbeat();
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.notifyStatus(false);
  }
}

// Export singleton instance
export const wsClient = new WebSocketClient();
