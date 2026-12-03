# Endpoint & UI Testing Guide

This document lists every endpoint implemented and every UI surface added or changed in the trading parity work. Use it as a manual test checklist.

> Legend: `WS` = WebSocket operation, `REST` = HTTP gateway call.

---

## 1. Auth & User

### Endpoints
- [ ] `REST POST /users/login_socials` — Google sign-in from login and register screens.
- [ ] `REST POST /users/refresh_token` — service method `auth.refreshToken`.
- [ ] `REST GET /auth/logout` — fallback used automatically when `POST /users/logout` fails during logout.

### UI / behaviour to test
- [ ] Login with Google on `/auth/login`; confirm redirect to dashboard and session cookie.
- [ ] Sign up with Google on `/auth/signup`; new account lands authenticated.
- [ ] Logout: unregisters push device token (if present), revokes session, redirects to login.

---

## 2. Wallet Management

### Endpoints
- [ ] `REST POST /wallet/wallets/{walletId}/suspend` — `asset.suspendWallet`.
- [ ] `REST DELETE /wallet/wallets/{walletId}` — `asset.deleteWallet`.
- [ ] `REST PUT /wallet/whitelist/alias` — `asset.updateWhitelistAlias` (used by whitelist UI).
- [ ] `REST PATCH /wallet/whitelist/alias` — `asset.updateWhitelistAliasPatch`.
- [ ] `REST GET /wallet/fees` — `asset.walletFees`.
- [ ] `REST GET /wallet/{wallet_id}/transaction_history` — `asset.walletTransactionHistory`.
- [ ] `REST GET /wallet/{wallet_id}/transactions_history` — `asset.walletTransactionsHistory`.
- [ ] `REST GET /wallet/balance/spot` — `asset.spotBalance`.
- [ ] `REST GET /wallet/balance/futures` — `asset.futuresBalance`.
- [ ] `REST GET /wallet/balance/total` — `asset.totalBalance`.
- [ ] `REST GET /wallet/deposit/address` — `asset.depositAddress`.
- [ ] `REST POST /wallet/conversion_rate` — `asset.walletConversionRate`.

### UI / behaviour to test
- [ ] `/account/whitelisted-wallets`: edit an address alias using the new **Edit alias** action; verify table refreshes.
- [ ] Wallet suspend/delete and REST balance helpers are service-level; exercise through the owning screen once wired.

---

## 3. Fiat / cNGN

### Endpoints
- [ ] `REST GET /wallet/fiat/cngn/banks` — `fiatService.getCngnBanks`.
- [ ] `REST GET /wallet/fiat/cngn/networks` — `fiatService.getCngnNetworks`.
- [ ] `REST GET /wallet/fiat/cngn/balance` — `fiatService.getCngnBalance`.
- [ ] `REST POST /wallet/fiat/cngn/account/verify` — `fiatService.verifyCngnAccount`.
- [ ] `REST POST /wallet/fiat/cngn/deposit/account` — `fiatService.createCngnDepositAccount`.
- [ ] `REST POST /wallet/fiat/cngn/withdraw` — `fiatService.withdrawCngn` (supports optional `X-2FA-Code`).

### UI / behaviour to test
- [ ] Service-level cNGN flows; verify requests/responses in the network tab once a cNGN screen consumes them.

---

## 4. P2P

### Endpoints
- [ ] `REST GET /trading/p2p/advertiser_reviews` — `p2p.getAllAdvertiserReviews`.
- [ ] `REST GET /trading/p2p/chats/{id}` — `p2p.getChatsByOrder`.

### UI / behaviour to test
- [ ] Load all advertiser reviews (with optional `advertiser_id`, pagination).
- [ ] Fetch chat history for a specific P2P order id.

---

## 5. Trading — General & Market Data

### Endpoints
- [ ] `REST GET /trading/user_fee_tier` — `tradingService.userFeeTier`.
- [ ] `REST GET /trading/trades/history` — `tradingService.unifiedTradesHistory` (`market_type`, page, limit).
- [ ] `REST GET /trading/new_listings` — `tradingService.newListings`.

### UI / behaviour to test
- [ ] Fee-tier and new-listings consumers render correct data once surfaced.
- [ ] Unified history aliases spot/margin/futures executions.

---

## 6. Trading — Spot

### Endpoints
- [ ] `REST GET /trading/spot/ocos/{id}` — `fetchSpotOCOById` + OCO details panel.
- [ ] `REST POST /trading/spot/pre_check` — `preCheckSpotOrder` wired into order confirmation (estimated fee/total, explicit rejection aborts).
- [ ] `REST POST /trading/spot/batch` — `placeSpotBatchOrders` + `SpotBatchOrderForm`.
- [ ] `REST POST /trading/spot/batch_cancel` — `cancelSpotBatchOrders` + multi-select cancel.
- [ ] `REST GET /trading/spot/trades/{pair}` — `spotTradesByPair` REST seed in the recent-trades tape.

### UI / behaviour to test
- [ ] Spot Tools tab: OCO panel loads an OCO by id.
- [ ] Spot order confirmation shows pre-check fee/total; a rejected pre-check blocks submission.
- [ ] Spot **Batch order** tab: add/remove legs, submit batch, see success and refreshed orders.
- [ ] Open orders: select multiple spot orders, cancel selected; verify all are cancelled.
- [ ] Recent trades tape hydrates from REST before live WS frames arrive.

---

## 7. Trading — Futures

### Endpoints
- [ ] `REST GET /trading/futures/adl` — `fetchFuturesAdl`.
- [ ] `REST GET /trading/futures/insurance` — `fetchFuturesInsurance`.
- [ ] `REST GET /trading/futures/risk_limit` — `fetchFuturesRiskLimit`.
- [ ] `REST GET /trading/futures/recent_trades` — `fetchFuturesRecentTrades` (tape fallback).
- [ ] `REST GET /trading/futures/trades/{pair}` — `fetchFuturesTradesByPair` (tape seed).
- [ ] `REST GET /trading/futures/executions` — `fetchFuturesExecutions`.
- [ ] `REST POST /trading/futures/set_position_mode` — `setFuturesPositionMode`.
- [ ] `REST GET /trading/futures/position_mode` — `fetchFuturesPositionMode`.
- [ ] `REST POST /trading/futures/batch` — `placeFuturesBatchOrders` + `FuturesBatchOrderForm`.
- [ ] `REST POST /trading/futures/pre_check` — `preCheckFuturesOrder` wired into confirmation.
- [ ] `REST POST /trading/futures/batch_cancel` — `cancelFuturesBatchOrders` + multi-select cancel.
- [ ] `REST POST /trading/futures/manual_margin` — `addFuturesManualMargin`.
- [ ] `REST GET /trading/futures/auto_add_margin` — `setFuturesAutoAddMargin`.
- [ ] `REST GET /trading/futures/get_margin_mode` — `fetchFuturesMarginMode`.

### UI / behaviour to test
- [ ] Futures Tools tab shows ADL, insurance fund, risk limits, executions, position/margin mode, manual margin.
- [ ] Futures order confirmation shows estimated margin/fee/total; rejected pre-check aborts.
- [ ] Futures batch order form submits multiple legs and refreshes open orders.
- [ ] Open orders multi-select cancel works for futures orders.
- [ ] Recent trades tape seeds from `trades/{pair}` then falls back to `recent_trades`.

---

## 8. Trading — Margin

### Endpoints
- [ ] `REST GET /trading/margin/settings` — `fetchMarginSettings`.
- [ ] `REST PUT /trading/margin/settings` — `updateMarginSettings`.
- [ ] `REST GET /trading/margin/leverage` — `fetchMarginLeverages`.
- [ ] `REST GET /trading/margin/collateral` — `fetchMarginCollateral`.
- [ ] `REST GET /trading/margin/capital_flow` — `fetchMarginCapitalFlow`.
- [ ] `REST POST /trading/margin/batch` — `placeMarginBatchOrders` + `MarginBatchOrderForm`.
- [ ] `REST POST /trading/margin/pre_check` — `preCheckMarginOrder` wired into the Spot/Margin form.
- [ ] `REST POST /trading/margin/batch_cancel` — `cancelMarginBatchOrders` + multi-select cancel.
- [ ] `REST POST /trading/margin/cancel_all` — `cancelAllMarginOrdersByPair`.
- [ ] `REST DELETE /trading/margin/conditional/{order_id}` — `cancelMarginConditional`.
- [ ] `REST POST /trading/margin/tp` — `placeMarginTakeProfit`.
- [ ] `REST POST /trading/margin/sl` — `placeMarginStopLoss`.
- [ ] `REST GET /trading/margin/trades/{pair}` — `fetchMarginTradesByPair` (tape seed).
- [ ] `REST GET /trading/margin/conditional` — `fetchMarginConditionalOrders`.

### UI / behaviour to test
- [ ] Margin Tools tab renders: settings toggles (auto-borrow/auto-repay), max leverage + apply, cross/isolated switch, leverages, collateral, capital flow, trades by pair, conditional orders, TP/SL form, batch launcher, cancel-all-by-pair.
- [ ] Margin order confirmation shows required margin/fee/total; rejected pre-check aborts.
- [ ] Margin batch order form submits multiple legs and refreshes orders.
- [ ] Open orders multi-select cancel works for margin orders.
- [ ] Recent trades tape seeds from margin trades by pair.

---

## 9. Notifications

### Endpoints
- [ ] `REST DELETE /notifications/device_token` — `notificationService.unregisterDeviceToken` (called on logout).
- [ ] `REST GET /notifications/{id}` — `notificationService.getNotificationById` (notification detail modal refresh).

### UI / behaviour to test
- [ ] Open a notification: modal loads the full record by id and falls back to the cached list item.
- [ ] Logout: stored FCM token is unregistered and removed from `localStorage`.
- [ ] Notification detail still marks read and syncs on 200 responses.

---

## 10. Misc / Health

### Endpoints
- [ ] `REST GET /api/v1/languages` — `referenceService.getLanguages`; drives the language picker options (falls back to bundled locales).
- [ ] `REST GET /api/v1/ping` — `referenceService.ping`; one-shot probe from the authenticated layout.

### UI / behaviour to test
- [ ] Language dropdown shows only backend-supported languages; if the call fails, all bundled locales remain.
- [ ] Authenticated pages mount without waiting on ping; failures are silent.

---

## 11. WebSocket Aliases

Alias request frames are normalised to canonical frames in `src/lib/websocket-client.ts`.

- [ ] `WS get_spot_balance` → `get_portfolio_balance { account: "spot" }`.
- [ ] `WS get_margin_balance` → `get_portfolio_balance { account: "margin" }`.
- [ ] `WS get_futures_balance` → `get_portfolio_balance { account: "futures" }`.
- [ ] `WS get_total_balance` → `get_portfolio_balance { account: "" }`.
- [ ] `WS get_funding_balance` → `get_portfolio_balance { account: "funding" }`.
- [ ] `WS get_futures_position` → `get_futures_positions`.
- [ ] `WS place_order` → `place_spot_order`.
- [ ] `WS cancel_order` → `cancel_spot_order`.
- [ ] `WS close_position` → `close_futures_position`.

### Behaviour to test
- [ ] Subscribing with an alias topic sends the canonical frame and receives the canonical response.
- [ ] Reconnect resubscribes using the canonical frame.

---

## New / changed UI components

- [ ] `src/components/trades/spot-batch-order-form.tsx` — spot batch order entry.
- [ ] `src/components/trades/spot-oco-panel.tsx` — spot OCO lookup/detail panel.
- [ ] `src/components/trades/futures-batch-order-form.tsx` — futures batch order entry.
- [ ] `src/components/trades/futures-tools-panel.tsx` — futures tools (ADL, insurance, risk limits, executions, position/margin mode, manual margin).
- [ ] `src/components/trades/margin-batch-order-form.tsx` — margin batch order entry.
- [ ] `src/components/trades/margin-tools-panel.tsx` — margin tools (settings, leverage, collateral, capital flow, conditional orders, TP/SL, batch, cancel-all).
- [ ] `src/components/shared/gateway-health.tsx` — silent gateway ping probe.
- [ ] `src/components/shared/notifications-dropdown.tsx` — detail modal fetches by id.
- [ ] `src/components/shared/language-dropdown.tsx` — backend-driven language list.
- [ ] `src/components/login/login-form.tsx` / `src/components/register/register-form.tsx` — Google social login wiring.
- [ ] `app/(authenticated)/account/whitelisted-wallets/page.tsx` — edit alias action.
- [ ] `src/components/trades/trading-panel.tsx` — tools routing for margin, multi-select cancel for spot/futures/margin.

---

## Automated checks run

- [ ] `npm run typecheck`
- [ ] `npx next lint` on changed files
- [ ] `messages/*.json` parse successfully (en, fr, da, de, es)
