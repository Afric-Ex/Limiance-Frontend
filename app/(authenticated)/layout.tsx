import { ReactNode } from "react";
import { UserInitializer } from "@/src/components/shared/user-initializer";
import { PortfolioRealtimeSync } from "@/src/components/shared/portfolio-realtime-sync";
import { GatewayHealth } from "@/src/components/shared/gateway-health";
import { KycReminderBanner } from "@/src/components/shared/kyc-reminder-banner";
import { AccountRestrictionGuard } from "@/src/components/shared/account-restriction-guard";

export const dynamic = "force-dynamic";

export default function AuthenticatedLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <>
      <UserInitializer />
      <PortfolioRealtimeSync />
      <GatewayHealth />
      <KycReminderBanner />
      <AccountRestrictionGuard>{children}</AccountRestrictionGuard>
    </>
  );
}
