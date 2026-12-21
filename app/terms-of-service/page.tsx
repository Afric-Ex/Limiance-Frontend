import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service — Limiance Exchange",
  description: "Terms of Service governing the use of Limiance Exchange, wallets, trading, Earn, and Launchpad services.",
};

const SECTIONS = [
  {
    title: "1. Acceptance of Terms",
    body: "By creating an account, accessing, or using Limiance Exchange (including web, API, wallet, trading, Earn, and Launchpad services), you agree to be bound by these Terms of Service and all applicable laws and regulations. If you do not agree, do not use the platform.",
  },
  {
    title: "2. Eligibility & KYC/AML Compliance",
    body: "You must be at least 18 years old (or the age of legal majority in your jurisdiction) and not located in, or a resident of, any restricted or sanctioned jurisdiction. Limiance enforces identity verification (KYC), sanctions/PEP screening, transaction monitoring, and Travel Rule compliance. Certain features (including higher withdrawal limits, Margin, Futures, and Launchpad sales) require completed KYC tiers.",
  },
  {
    title: "3. Account Security & Responsibilities",
    body: "You are responsible for safeguarding your login credentials, Two-Factor Authentication (2FA) devices, API keys, and anti-phishing settings. You must notify Limiance immediately upon suspecting unauthorized access. Limiance is not liable for losses resulting from compromised user credentials or third-party phishing.",
  },
  {
    title: "4. Digital Asset Trading & Risk Disclosure",
    body: "Digital asset prices are highly volatile. Spot, Margin, Futures, P2P, Earn, and Launchpad participation carry significant risk of financial loss, including total loss of capital. Margin and Futures positions are subject to liquidation when collateral falls below maintenance requirements. Nothing on Limiance constitutes financial, investment, legal, or tax advice.",
  },
  {
    title: "5. Deposits, Withdrawals & Custody",
    body: "Always verify the asset, network, and destination address before initiating deposits or withdrawals. On-chain transactions are irreversible. Limiance may delay, freeze, or require manual compliance review for withdrawals flagged by risk, Travel Rule, or anomaly controls.",
  },
  {
    title: "6. Launchpad & Referral Programs",
    body: "Launchpad participation is subject to project-specific eligibility rules (KYC tier, jurisdiction, whitelist/lottery status, and per-user caps). Referral commissions are calculated according to active platform rules and may be adjusted or withheld in cases of wash trading, self-referral, or abuse.",
  },
  {
    title: "7. Prohibited Activities",
    body: "You may not use Limiance for money laundering, terrorist financing, market manipulation, wash trading, unauthorized scraping, API abuse, or bypassing geographic or compliance controls. Violations may result in immediate account suspension, asset freeze, and regulatory reporting.",
  },
  {
    title: "8. Limitation of Liability & Contact",
    body: "To the maximum extent permitted by law, Limiance is provided \"as is\" without warranties of uninterrupted availability. For questions regarding these Terms, contact our support team via the Support Center.",
  },
];

export default function TermsOfServicePage() {
  return (
    <main className="mx-auto flex w-full max-w-[900px] flex-col gap-6 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2 border-b border-white/[0.08] pb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Legal</p>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Terms of Service</h1>
        <p className="text-xs text-white/45">Last updated: December 21, 2026</p>
      </header>

      <div className="flex flex-col gap-5 rounded-2xl border border-white/[0.07] bg-surface p-6 sm:p-8">
        {SECTIONS.map((s) => (
          <section key={s.title} className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-white">{s.title}</h2>
            <p className="text-sm leading-6 text-white/65">{s.body}</p>
          </section>
        ))}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 text-xs text-white/45">
        <Link href="/privacy-policy" className="text-primary hover:underline">
          Read Privacy Policy →
        </Link>
        <Link href="/auth/login" className="hover:text-white">
          Back to Sign In
        </Link>
      </footer>
    </main>
  );
}
