/**
 * User Settings Types - Matches backend API structure
 * GET /api/v1/users/settings
 * PATCH /api/v1/users/app_settings
 */

export interface NotificationPreference {
  activities: boolean;
  news: boolean;
  systemMessages: boolean;
  tradeNotification: boolean;
}

export interface PriceAlerts {
  notificationOn: boolean;
  priceOn: boolean;
}

export type LimDiscountMarket = "spot" | "margin" | "futures";

/** Admin-configured pair that is eligible for a LIM fee discount. */
export interface LimDiscountPairConfig {
  symbol: string;
  base: string;
  quote: string;
  lim_discount_enabled: boolean;
  lim_discount_pct: string;
}

/** The pairs the user has selected for LIM fee discounts, per market. */
export type LimDiscountPairSelection = Record<LimDiscountMarket, string[]>;

/** Admin-eligible pairs grouped by market. */
export type LimDiscountAvailablePairs = Record<
  LimDiscountMarket,
  LimDiscountPairConfig[]
>;

export interface TradeFeeDeductions {
  useLIMToPayFees: boolean;
  useLIMToPayFuturesFees: boolean;
  useLIMToPayMarginFees: boolean;
  limDiscountPairs: LimDiscountPairSelection;
}

export interface TradeOrdersNotificationReminder {
  autoBorrowRepayMargin: boolean;
  limitOrder: boolean;
  marketOrder: boolean;
  stopOrder: boolean;
}

export interface TransactionNotifications {
  futuresNotificationSound: boolean;
  futuresTradingNotification: boolean;
  spotNotificationSound: boolean;
  spotTradingNotification: boolean;
}

/** Payload returned by `GET users/lim_discount_pairs`. */
export interface LimDiscountPairsSettings {
  useLIMToPayFees: boolean;
  useLIMToPayMarginFees: boolean;
  useLIMToPayFuturesFees: boolean;
  limDiscountPairs: LimDiscountPairSelection;
  availablePairs: LimDiscountAvailablePairs;
}

/** Body accepted by `PATCH users/lim_discount_pairs` for a batch update. */
export interface LimDiscountPairsBatchUpdate {
  spot?: string[];
  margin?: string[];
  futures?: string[];
}

/** Body accepted by `PATCH users/lim_discount_pairs` for a single market. */
export type LimDiscountPairsMarketUpdate =
  | { marketType: LimDiscountMarket; pairs: string[] }
  | { marketType: LimDiscountMarket; pair: string; enabled?: boolean };

export interface UserSettings {
  antiPhishingCode: string;
  chartColor: boolean;
  language: string;
  notificationPreference: NotificationPreference;
  priceAlerts: PriceAlerts;
  timezone: string;
  tradeFeeDeductions: TradeFeeDeductions;
  tradeOrdersNotificationReminder: TradeOrdersNotificationReminder;
  transactionNotifications: TransactionNotifications;
  withdrawalWhitelist: boolean;
}

export type PartialUserSettings = Partial<{
  antiPhishingCode: string;
  chartColor: boolean;
  language: string;
  notificationPreference: Partial<NotificationPreference>;
  priceAlerts: Partial<PriceAlerts>;
  timezone: string;
  tradeFeeDeductions: Partial<TradeFeeDeductions>;
  tradeOrdersNotificationReminder: Partial<TradeOrdersNotificationReminder>;
  transactionNotifications: Partial<TransactionNotifications>;
  withdrawalWhitelist: boolean;
}>;
