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
  const status = String(a.status ?? "").trim().toLowerCase();
  if (status === "active") return false;

  const rawSuspendedAt = String(a.suspendedAt ?? a.suspended_at ?? "").trim();
  const hasRealSuspendedAt =
    rawSuspendedAt !== "" &&
    !rawSuspendedAt.startsWith("0001-01-01") &&
    !rawSuspendedAt.startsWith("1970-01-01");

  return (
    a.isSuspended === true ||
    a.is_suspended === true ||
    a.isFrozen === true ||
    a.is_frozen === true ||
    hasRealSuspendedAt ||
    ["suspended", "frozen", "blocked", "deactivated", "inactive"].includes(status)
  );
}
