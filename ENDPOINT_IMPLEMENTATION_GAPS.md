# Limiance Gateway — Endpoint Implementation Gaps

**Source of truth:** [`Limiance Gateway Endpoint.md`](./Limiance%20Gateway%20Endpoint.md)
**Audit scope:** `src/services`, `src/lib`, `src/hooks`, `src/components`
**Audit method:** Compared documented operations against actual `api.*` calls and WebSocket frame types in the frontend.

**Legend**

| Symbol | Meaning |
|---|---|
| ❌ | No frontend client call found — not implemented |
| ⚠️ | No direct REST call, but partially covered via WebSocket or an alias |
| N/A | Backend/infra concern — not a frontend gap |

---

## Summary

- **Fully implemented areas:** Auth (except social login + refresh), Wallet transfer/whitelist/convert core, P2P core, Spot/Futures/Margin order execution, Earn, Support, Notifications core.
- **Missing areas:** ~65 documented REST operations, concentrated in cNGN, advanced futures/margin configuration, batch/pre-check flows, advanced market data, and a few wallet/notification operations.
- **Mostly WS-backed (⚠️):** Spot orders, margin order history, futures order history, margin trades, funding rate.

---

## 1. Auth & User

| Status | Method | Path | Feature | Notes |
|---|---|---|---|---|
| ✅ | POST | `/users/login_socials` | Social login | UI is a stub only — `src/components/login/login-form.tsx:31`, `src/components/register/register-form.tsx:33` |
| ✅ | POST | `/users/refresh_token` | Refresh token | No client call |
| ✅ | GET | `/auth/logout` | Logout (GET) | Only POST `/users/logout` implemented (`src/services/auth.ts:86`) |

> Implemented: register, login, forgot/reset password, verify email, update user, change password, 2FA enable/disable/verify, second-factor login, KYC status/start/upgrade, user details, login logs, accept futures, sessions, API keys, settings.

---

## 2. Wallet Management

| Status | Method | Path | Feature | Notes |
|---|---|---|---|---|
| ✅ | POST | `/wallet/wallets/{walletId}/suspend` | Suspend wallet | |
| ✅ | DELETE | `/wallet/wallets/{walletId}` | Delete a wallet | |
| ✅ | POST | `/wallet/wallets/{walletId}/suspend` | Suspend own wallet | |
| ✅ | PUT | `/wallet/whitelist/alias` | Update whitelisted address alias | |
| ✅ | PATCH | `/wallet/whitelist/alias` | Update whitelisted address alias | |
| ✅ | GET | `/wallet/fees` | Network withdrawal/transfer fees | Only `trading/platform_fees` is used |
| ✅ | GET | `/wallet/{wallet_id}/transaction_history` | Get wallet transaction history | Uses `wallet/user/transactions_history` instead |
| ✅ | GET | `/wallet/{wallet_id}/transactions_history` | Get single wallet transaction history | |
| ✅ | GET | `/wallet/balance/spot` | Spot wallet balance (REST) | WS `get_portfolio_balance` used |
| ✅ | GET | `/wallet/balance/futures` | Futures wallet balance (REST) | WS `get_portfolio_balance` used |
| ✅ | GET | `/wallet/balance/total` | Total portfolio balance (REST) | WS used |
| ✅ | GET | `/wallet/deposit/address` | Deposit vault address | |
| ✅ | POST | `/wallet/conversion_rate` | Token conversion rate (Wallet Service) | Uses `trading/conversion_rate` instead |

> Implemented: wallet by id, all wallets, withdrawal initiate/confirm, minimum withdrawal/deposit, user transaction history, balance, balance allocations, portfolio, margin balance, internal/external transfer, whitelist CRUD, generate wallet, convert asset, fiat quote/banks/card/withdraw/history.

---

## 3. Fiat / cNGN

| Status | Method | Path | Feature | Notes |
|---|---|---|---|---|
| ✅ | GET | `/wallet/fiat/cngn/banks` | Supported cNGN banks | Entire cNGN group missing |
| ✅ | GET | `/wallet/fiat/cngn/networks` | Supported cNGN networks | |
| ✅ | GET | `/wallet/fiat/cngn/balance` | cNGN float balance | |
| ✅ | POST | `/wallet/fiat/cngn/account/verify` | Verify recipient bank account | |
| ✅ | POST | `/wallet/fiat/cngn/deposit/account` | Temporary cNGN deposit account | |
| ✅ | POST | `/wallet/fiat/cngn/withdraw` | cNGN bank withdrawal | |

> Implemented (non-cNGN): fiat quote, one-time NGN deposit account, confirm deposit, banks, card pay/OTP/3DS, bank withdraw + authorize, fiat history.

---

## 4. P2P

| Status | Method | Path | Feature | Notes |
|---|---|---|---|---|
| ✅ | GET | `/trading/p2p/advertiser_reviews` | View all advertiser reviews | Per-advertiser reviews implemented via `advertiser/{id}/reviews` |
| ✅ | GET | `/trading/p2p/chats/{id}` | Get chats by order ID | WS `get_chats` + REST list used instead |

> Implemented: payment methods CRUD, become advertiser, advertiser info, advertiser reviews, all orders, create order, order by id, activate/deactivate, match/release flows, release code OTP, matched orders, add review, disputes, chat list/messages/send.

---

## 5. Trading — General & Market Data

| Status | Method | Path | Feature | Notes |
|---|---|---|---|---|
| ✅ | GET | `/trading/user_fee_tier` | VIP fee tier & LIM discount | |
| ✅ | GET | `/trading/trades/history` | Unified trade execution history (alias) | |
| ✅ | GET | `/trading/new_listings` | Newly listed pairs | |

> Implemented: unified trade history, order history, listed pairs/networks/currencies/tokens, platform fees, kline historical, 24h movers, spot price, conversion rate, convert history.

---

## 6. Trading — Spot

| Status | Method | Path | Feature | Notes |
|---|---|---|---|---|
| ⚠️ | GET | `/trading/spot/orders` | Get My Orders | REST missing; WS `get_spot_orders` (`src/lib/order-ws.ts:630`) |
| ✅ | GET | `/trading/spot/ocos/{id}` | Fetch single OCO by ID | `fetchSpotOCOById` + OCO details modal |
| ✅ | POST | `/trading/spot/pre_check` | Pre-check spot order | `preCheckSpotOrder` wired into confirmation flow |
| ✅ | POST | `/trading/spot/batch` | Place spot batch order | `placeSpotBatchOrders` + batch order form |
| ✅ | POST | `/trading/spot/batch_cancel` | Cancel multiple orders | `cancelSpotBatchOrders` + multi-select cancel |
| ✅ | GET | `/trading/spot/trades/{pair}` | Recent spot trades by pair | `spotTradesByPair` REST seed in recent-trades tape |
| ⚠️ | GET | `/trading/spot/user_orders` | User spot orders | WS-backed |
| ⚠️ | GET | `/trading/spot/order_history` | User spot order history | WS-backed |

> Implemented: market/limit/stop buy & sell, close order, modify order, cancel all, OCO create + list + delete, spot PnL history, recent trades, spot price.

---

## 7. Trading — Futures

| Status | Method | Path | Feature | Notes |
|---|---|---|---|---|
| ✅ | GET | `/trading/futures/adl` | ADL ranking | `fetchFuturesAdl` + Tools panel |
| ✅ | GET | `/trading/futures/insurance` | Insurance fund balance | `fetchFuturesInsurance` + Tools panel |
| ✅ | GET | `/trading/futures/risk_limit` | Risk-limit tiers by symbol | `fetchFuturesRiskLimit` + Tools panel |
| ✅ | GET | `/trading/futures/recent_trades` | Recent futures trades | `fetchFuturesRecentTrades` + tape fallback |
| ✅ | GET | `/trading/futures/trades/{pair}` | Recent futures trades by pair | `fetchFuturesTradesByPair` + tape seed |
| ⚠️ | GET | `/trading/futures/funding_rate` | Funding rate | WS `get_funding_rate` (`src/hooks/use-market-feed.tsx:400`) |
| ✅ | GET | `/trading/futures/executions` | Fill/execution records | `fetchFuturesExecutions` + Tools panel |
| ✅ | POST | `/trading/futures/set_position_mode` | Set position mode | `setFuturesPositionMode` + Tools panel |
| ✅ | GET | `/trading/futures/position_mode` | Get position mode | `fetchFuturesPositionMode` + Tools panel |
| ✅ | POST | `/trading/futures/batch` | Place batch futures orders | `placeFuturesBatchOrders` + batch form |
| ✅ | POST | `/trading/futures/pre_check` | Futures pre-check | `preCheckFuturesOrder` wired into confirmation |
| ✅ | POST | `/trading/futures/batch_cancel` | Batch cancel futures orders | `cancelFuturesBatchOrders` + multi-select cancel |
| ✅ | POST | `/trading/futures/manual_margin` | Add manual collateral/margin | `addFuturesManualMargin` + Tools panel |
| ✅ | GET | `/trading/futures/auto_add_margin` | Auto-add margin | `setFuturesAutoAddMargin` + Tools panel |
| ✅ | GET | `/trading/futures/get_margin_mode` | Get futures margin mode | `fetchFuturesMarginMode` + Tools panel |
| ⚠️ | GET | `/trading/futures/order_history` | Futures order history | WS `get_futures_order_history` (`src/lib/order-ws.ts:577`) |

> Implemented: positions, close/partial close, TP/SL update, close by body, place order, modify/cancel order, cancel all, PnL history, set margin mode, set leverage, accept futures.

---

## 8. Trading — Margin

| Status | Method | Path | Feature | Notes |
|---|---|---|---|---|
| ✅ | GET | `/trading/margin/settings` | Auto-borrow/repay/max-leverage/mode | |
| ✅ | PUT | `/trading/margin/settings` | Borrow-and-repay config | |
| ✅ | GET | `/trading/margin/leverage` | Get margin leverages | PUT implemented |
| ✅ | GET | `/trading/margin/collateral` | Per-asset collateral balances | |
| ✅ | GET | `/trading/margin/capital_flow` | Capital flow records | Documented path is malformed (`/GET`) |
| ✅ | POST | `/trading/margin/batch` | Margin batch order | |
| ✅ | POST | `/trading/margin/pre_check` | Pre-validate margin order | |
| ✅ | POST | `/trading/margin/batch_cancel` | Batch cancel margin orders | |
| ✅ | POST | `/trading/margin/cancel_all` | Cancel all by pair | `cancel_all` exists generically but not by-pair form |
| ✅ | DELETE | `/trading/margin/conditional/{order_id}` | Cancel TP/SL/OCO leg | |
| ✅ | POST | `/trading/margin/tp` | Take Profit | |
| ✅ | POST | `/trading/margin/sl` | Stop Loss | |
| ⚠️ | GET | `/trading/margin/trades` | Margin trades | WS `get_margin_trades` (`src/lib/order-ws.ts:606`) |
| ✅ | GET | `/trading/margin/trades/{pair}` | Margin trades by pairs | |
| ⚠️ | GET | `/trading/margin/orders` | User margin orders | WS `get_margin_open_orders` |
| ⚠️ | GET | `/trading/margin/order_history` | Margin order history | WS `get_margin_order_history` (`src/lib/order-ws.ts:567`) |
| ✅ | GET | `/trading/margin/conditional` | Active TP/SL/OCO conditional orders | |

> Implemented: margin account get/create, market/limit/stop buy & sell, OCO, delete/modify order, cancel all, repay, borrow, set mode, set leverage, PnL history, borrow history, liquidation history.

---

## 9. Earn / Support / Notifications

| Status | Method | Path | Feature | Notes |
|---|---|---|---|---|
| ✅ | DELETE | `/notifications/device_token` | Unregister device token | Only `POST notifications/device-token` exists (`src/services/notification.ts:33`) |
| ✅ | GET | `/notifications/{id}` | Get notification by ID | |

> Implemented: Earn products/positions/subscribe/unstake, Support ticket create/list/detail/reply, notification history, mark read / mark all read, register device token.

---

## 10. Misc / Health / Webhooks

| Status | Method | Path | Feature | Notes |
|---|---|---|---|---|
| ✅ | GET | `/api/v1/languages` | Supported system languages | |
| ✅ | GET | `/api/v1/ping` | Ping gateway | WS heartbeat intentionally disabled — `src/lib/websocket-client.ts:250` |
| N/A | GET | `/health/live` | Liveness probe | Backend/infra |
| N/A | GET | `/health/ready` | Readiness probe | Backend/infra |
| N/A | POST | `/webhooks/sumsub` | Sumsub KYC webhook | Backend only |
| N/A | POST | `/webhooks/monnify` | Monnify webhook | Backend only |
| N/A | POST | `/webhooks/cngn` | cNGN webhook | Backend only |

> Implemented: supported timezones (`src/lib/timezones.ts:24`), settings, notification device token registration.

---

## 11. WebSocket Operations

Documented WebSocket ops that are missing or only present as aliases.

| Status | Frame type | Feature | Notes |
|---|---|---|---|
| ✅ | `get_spot_balance` | Spot balance shorthand | Uses `get_portfolio_balance{account:"spot"}` |
| ✅ | `get_margin_balance` | Margin balance shorthand | |
| ✅ | `get_futures_balance` | Futures balance shorthand | |
| ✅ | `get_total_balance` | Total balance shorthand | |
| ✅ | `get_funding_balance` | Funding balance | |
| ✅ | `get_futures_position` | Alias of `get_futures_positions` | Canonical form implemented |
| ✅ | `place_order` | Alias of `place_spot_order` | Canonical form implemented |
| ✅ | `cancel_order` | Alias of `cancel_spot_order` | Canonical form implemented |
| ✅ | `close_position` | Alias of `close_futures_position` | Canonical form implemented |
| ⚠️ | `margin_account` (server push) | Cross-margin PnL push event | Request/read via `get_margin_account` only |

> Implemented WS: portfolio balance, portfolio allocations, portfolio holdings, futures positions, futures order history, margin account (request), user order updates, place/cancel spot, place/close futures, P2P chat send/list/history/typing, unsubscribe, unsubscribe_all, server push `order_filled`, `balance_update`.

---

## Recommended next steps

1. **Adjacent-execution gaps** — batch/pre-check/cancel flows for spot, futures, margin (highest trading parity value).
2. **Futures/margin configuration** — position mode, margin settings/leverage/collateral, TP/SL endpoints.
3. **cNGN suite** — full fiat rails if cNGN is in scope.
4. **Wallet management** — suspend/delete wallet + whitelist alias editing.
5. **Small fixes** — social login wiring, refresh token, notification single-get + unregister, `user_fee_tier`.
