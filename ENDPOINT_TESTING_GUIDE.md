# Endpoint & UI Testing Guide

This document lists every endpoint implemented and every UI surface added or changed in the trading parity work, plus exactly where to find each screen.

> Legend: `WS` = WebSocket operation, `REST` = HTTP gateway call.

---

## Quick route map

All trading and account screens require a logged-in session. Sign in at `/auth/login` first.

| Screen | Direct URL | How to reach it in the app | What was added there |
|---|---|---|---|
| Login | `/auth/login` | Logged out only | Google social login |
| Sign up | `/auth/signup` | Logged out only | Google social login |
| Spot trading | `/trades/spot` | Markets page → pick a pair, or the Trade/Markets dropdown in the header; mobile bottom nav → **Spot** | Batch order tab, OCO subtab, multi-select cancel |
| Futures trading | `/trades/futures` | Left sidebar → **Futures** (PRO badge); mobile bottom nav → **Futures** | Tools tab, batch order, pre-check, multi-select cancel |
| Margin trading | `/trades/margin` | Left sidebar → **Margin**; mobile bottom nav → **Margin** | Tools tab, batch order, TP/SL, cancel-all, pre-check, multi-select cancel |
| Account / Whitelisted wallets | `/account/whitelisted-wallets` | Left sidebar → **Account** → **Whitelisted Wallets** | Edit address alias action |
| Notifications | Header bell icon | Any authenticated page → header → bell icon | Detail modal refresh by id |
| Language picker | Header globe/language button | Any authenticated page → header → language selector | Backend-driven language list |
| Logout | Header avatar menu | Any authenticated page → top-right avatar → **Log out** | Device-token unregister + GET fallback |

> The trading panel (Open Orders / Positions / Order History / Trade History / Assets / Borrowings / Tools / PnL) sits **under the chart and order book** on desktop. On mobile, scroll to the tabbed panel below the order form/chart.

---

## 1. Auth & User

### Endpoints
- [ ] `REST POST /users/login_socials` — Google sign-in from login and register screens.
- [ ] `REST POST /users/refresh_token` — service method `auth.refreshToken`.
- [ ] `REST GET /auth/logout` — fallback used automatically when `POST /users/logout` fails during logout.

### Where to test / UI behaviour
- [ ] Open `/auth/login` (logged out). Click **Log in with Google** below the form. Complete Google consent; confirm redirect to `/dashboard` and a session.
- [ ] Open `/auth/signup` (logged out). Click **Log in with Google** below the form. Confirm the new account lands authenticated.
- [ ] While logged in, open the avatar menu in the header and click **Log out**. Confirm redirect to `/auth/login`, session cookie cleared, and no errors if push token unregister fails.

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

### Where to test / UI behaviour
- [ ] Go to `/account/whitelisted-wallets` (sidebar → **Account** → **Whitelisted Wallets**). Click the pencil/Edit icon on a row, enter a new alias, save. Confirm the request hits `PUT /wallet/whitelist/alias` and the table refreshes.
- [ ] Wallet suspend/delete and REST balance helpers have no dedicated screens yet; verify via network calls after they are wired into a screen.

---

## 3. Fiat / cNGN

### Endpoints
- [ ] `REST GET /wallet/fiat/cngn/banks` — `fiatService.getCngnBanks`.
- [ ] `REST GET /wallet/fiat/cngn/networks` — `fiatService.getCngnNetworks`.
- [ ] `REST GET /wallet/fiat/cngn/balance` — `fiatService.getCngnBalance`.
- [ ] `REST POST /wallet/fiat/cngn/account/verify` — `fiatService.verifyCngnAccount`.
- [ ] `REST POST /wallet/fiat/cngn/deposit/account` — `fiatService.createCngnDepositAccount`.
- [ ] `REST POST /wallet/fiat/cngn/withdraw` — `fiatService.withdrawCngn` (optional `X-2FA-Code`).

### Where to test / UI behaviour
- [ ] No cNGN screen exists yet. Call these methods from a test harness or the network tab once a cNGN deposit/withdraw screen consumes them.

---

## 4. P2P

### Endpoints
- [ ] `REST GET /trading/p2p/advertiser_reviews` — `p2p.getAllAdvertiserReviews`.
- [ ] `REST GET /trading/p2p/chats/{id}` — `p2p.getChatsByOrder`.

### Where to test / UI behaviour
- [ ] Open `/trades/p2p` (sidebar → **P2P Trading**) → an advertiser profile/order to load reviews; confirm the all-advertiser reviews request.
- [ ] Open a P2P order at `/trades/p2p/order/[id]` and open chat; confirm chat history loads for that order id.

---

## 5. Trading — General & Market Data

### Endpoints
- [ ] `REST GET /trading/user_fee_tier` — `tradingService.userFeeTier`.
- [ ] `REST GET /trading/trades/history` — `tradingService.unifiedTradesHistory` (`market_type`, page, limit).
- [ ] `REST GET /trading/new_listings` — `tradingService.newListings`.

### Where to test / UI behaviour
- [ ] These are service methods only for now. Verify response shape from the network tab once surfaced (fee-tier widget, new-listings carousel, unified history).
- [ ] Unified history aliases spot/margin/futures executions; confirm each `market_type` returns matching records.

---

## 6. Trading — Spot

### Endpoints
- [ ] `REST GET /trading/spot/ocos/{id}` — `fetchSpotOCOById` + OCO details panel.
- [ ] `REST POST /trading/spot/pre_check` — `preCheckSpotOrder` wired into order confirmation.
- [ ] `REST POST /trading/spot/batch` — `placeSpotBatchOrders` + `SpotBatchOrderForm`.
- [ ] `REST POST /trading/spot/batch_cancel` — `cancelSpotBatchOrders` + multi-select cancel.
- [ ] `REST GET /trading/spot/trades/{pair}` — `spotTradesByPair` REST seed in the recent-trades tape.

### Where to test / UI behaviour
- [ ] Go to `/trades/spot` and select a pair (e.g. BTC/USDT).
- [ ] **OCO panel:** in the bottom trading panel open **Open Orders** → **OCO** subtab. It lists spot OCO orders; click one to load details (`GET /trading/spot/ocos/{id}`).
- [ ] **Pre-check:** open the order form's advanced/order-type menu and place a limit order. The confirmation modal should show estimated fee/total from `POST /trading/spot/pre_check`; force a rejected pre-check and confirm submission is blocked.
- [ ] **Batch order:** order form → advanced order-type menu → **Batch Order**. Add/remove legs, submit; confirm success and refreshed open orders.
- [ ] **Batch cancel:** bottom panel → **Open Orders**, tick two or more rows, then click **Cancel Selected** in the toolbar. Confirm one `POST /trading/spot/batch_cancel` per pair.
- [ ] **Recent trades tape:** hard-refresh `/trades/spot`; the tape should populate from REST before live WS frames.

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

### Where to test / UI behaviour
- [ ] Go to `/trades/futures` (sidebar → **Futures**).
- [ ] **Tools tab:** bottom trading panel → **Tools**. Verify cards for position mode (one-way/hedge), margin mode (cross/isolated), auto-add margin, manual margin, ADL, insurance fund, risk limits, executions. Refresh and confirm each endpoint fires.
- [ ] **Batch order:** Tools → **Batch Orders** card → **Batch Order** button opens the modal. Submit multiple legs; confirm open orders refresh.
- [ ] **Pre-check:** place a futures order; confirmation shows estimated margin/fee/total. Force a rejection to confirm the order is blocked.
- [ ] **Batch cancel:** bottom panel → **Open Orders**, tick multiple futures rows, click **Cancel Selected**.
- [ ] **Recent trades:** hard-refresh `/trades/futures`; tape fills from `trades/{pair}` then falls back to `recent_trades`.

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

### Where to test / UI behaviour
- [ ] Go to `/trades/margin` (sidebar → **Margin**).
- [ ] **Tools tab:** bottom trading panel → **Tools**. Verify cards: settings toggles (auto-borrow/auto-repay), max leverage + **Apply**, cross/isolated switch, leverages, collateral, capital flow, trades by pair, conditional orders with cancel, TP/SL form, batch launcher, **Cancel All By Pair**, refresh.
- [ ] **Pre-check:** place a margin order; confirmation shows required margin/fee/total. Force a rejection to confirm the order is blocked.
- [ ] **Batch order:** Tools → **Batch Orders** → **Batch Order**; submit multiple legs and confirm open orders refresh.
- [ ] **Batch cancel:** bottom panel → **Open Orders**, select multiple margin rows, click **Cancel Selected**.
- [ ] **Recent trades:** hard-refresh `/trades/margin`; tape fills from margin trades by pair.

---

## 9. Notifications

### Endpoints
- [ ] `REST DELETE /notifications/device_token` — `notificationService.unregisterDeviceToken` (called on logout).
- [ ] `REST GET /notifications/{id}` — `notificationService.getNotificationById` (detail modal refresh).

### Where to test / UI behaviour
- [ ] On any authenticated page click the **bell icon** in the header. Open a notification; the modal requests `GET /notifications/{id}` and falls back to the cached list item if it fails. Confirm read state still updates.
- [ ] Log out from the avatar menu. Confirm the stored FCM token is unregistered (`DELETE /notifications/device_token`) and removed from `localStorage`.

---

## 10. Misc / Health

### Endpoints
- [ ] `REST GET /api/v1/languages` — `referenceService.getLanguages`; drives the language picker options (falls back to bundled locales).
- [ ] `REST GET /api/v1/ping` — `referenceService.ping`; one-shot probe from the authenticated layout.

### Where to test / UI behaviour
- [ ] On any authenticated page click the **language/globe selector** in the header. Options should match backend-supported languages; block the request and confirm all bundled locales still appear.
- [ ] Load any authenticated page; the silent ping runs once. Failure must not block the page.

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

### Where to test / UI behaviour
- [ ] Open `/trades/spot`, `/trades/futures`, or `/trades/margin`; in the browser WS frames inspect that alias topics are sent as canonical frames and responses are applied.
- [ ] Force a reconnect (toggle offline/online); confirm resubscription uses canonical frames.

---

## New / changed UI components

| Component | Where it appears |
|---|---|
| `src/components/trades/spot-batch-order-form.tsx` | `/trades/spot` → order form → advanced order-type menu → **Batch Order** |
| `src/components/trades/spot-oco-panel.tsx` | `/trades/spot` → bottom panel → **Open Orders** → **OCO** subtab |
| `src/components/trades/futures-batch-order-form.tsx` | `/trades/futures` → bottom panel → **Tools** → **Batch Orders** → **Batch Order** |
| `src/components/trades/futures-tools-panel.tsx` | `/trades/futures` → bottom panel → **Tools** |
| `src/components/trades/margin-batch-order-form.tsx` | `/trades/margin` → bottom panel → **Tools** → **Batch Orders** → **Batch Order** |
| `src/components/trades/margin-tools-panel.tsx` | `/trades/margin` → bottom panel → **Tools** |
| `src/components/shared/gateway-health.tsx` | Mounted silently in the authenticated layout |
| `src/components/shared/notifications-dropdown.tsx` | Header bell icon on every authenticated page |
| `src/components/shared/language-dropdown.tsx` | Header language/globe control |
| `src/components/login/login-form.tsx`, `src/components/register/register-form.tsx` | `/auth/login`, `/auth/signup` |
| `app/(authenticated)/account/whitelisted-wallets/page.tsx` | Sidebar → **Account** → **Whitelisted Wallets** |
| `src/components/trades/trading-panel.tsx` | Bottom panel on `/trades/spot`, `/trades/futures`, `/trades/margin` |

---

## Automated checks run

- [ ] `npm run typecheck`
- [ ] `npx next lint` on changed files
- [ ] `messages/*.json` parse successfully (en, fr, da, de, es)
- [ ] `npm run build` (includes PII and design-token audits)
