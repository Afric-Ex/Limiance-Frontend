export function isAccountRestricted(user: unknown): boolean {
  if (!user || typeof user !== "object") return false;
  const u = user as Record<string, unknown>;
  const status = String(u.accountStatus ?? u.account_status ?? u.status ?? "").toLowerCase();
  return u.isFrozen === true || u.is_frozen === true ||
    u.isSuspended === true || u.is_suspended === true ||
    u.isActive === false || u.is_active === false ||
    ["frozen", "suspended", "blocked", "disabled"].includes(status);
}

export function isAssetRestricted(asset: unknown): boolean {
  if (!asset || typeof asset !== "object") return false;
  const a = asset as Record<string, unknown>;
  return a.isSuspended === true || a.is_suspended === true ||
    a.isFrozen === true || a.is_frozen === true ||
    Boolean(a.suspendedAt || a.suspended_at) ||
    ["suspended", "frozen", "blocked"].includes(String(a.status ?? "").toLowerCase());
}
