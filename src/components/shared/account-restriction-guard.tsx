"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "@/src/hooks/use-pathname";
import { useUserStore } from "@/src/stores/user-store";
import { isAccountRestricted } from "@/src/lib/account-restrictions";
import { handleLogout } from "@/src/lib/handle-logout";

export function AccountRestrictionGuard({ children }: { children: ReactNode }) {
  const user = useUserStore((state) => state.user);
  const fetchUser = useUserStore((state) => state.fetchUser);
  const pathname = usePathname();
  useEffect(() => {
    if (!user?.id) return;
    const refresh = () => {
      if (document.visibilityState === "visible") void fetchUser();
    };
    const interval = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refresh);
    };
  }, [user?.id, fetchUser]);

  if (!isAccountRestricted(user) || pathname.includes("/support")) return <>{children}</>;
  return (
    <main className="mx-auto my-12 w-full max-w-lg rounded-2xl border border-warning-1/30 bg-elevated p-6" role="alert">
      <h1 className="text-xl font-semibold text-white">Account access restricted</h1>
      <p className="mt-3 text-sm leading-6 text-white/70">
        Your account has been frozen or suspended. Transactions and account actions are unavailable. Contact support for assistance.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href="/support" className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white">Contact support</Link>
        <button type="button" onClick={() => void handleLogout()} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-white">Log out</button>
      </div>
    </main>
  );
}
