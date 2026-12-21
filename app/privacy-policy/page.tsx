import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy — Limiance Exchange",
  description: "Privacy Policy explaining how Limiance Exchange collects, uses, stores, and protects personal and KYC data.",
};

const SECTIONS = [
  {
    title: "1. Information We Collect",
    body: "When you register or use Limiance Exchange, we collect account identifiers (name, email address, phone number, username, country), authentication metadata (IP address, device/session info, login history), identity verification records (KYC/AML documents, selfie/liveness data via Sumsub), and transaction/trading records.",
  },
  {
    title: "2. Google Sign-In Data",
    body: "If you choose to sign up or sign in with Google, we receive your verified Google email address, display name, profile photo URL, and Google account identifier solely to authenticate your session or create your Limiance account. We do not access your Google Drive, Gmail, contacts, or other Google services.",
  },
  {
    title: "3. How We Use Your Information",
    body: "We use your information to operate your exchange account and wallets, execute Spot/Margin/Futures/P2P trades and Launchpad commitments, fulfill KYC/AML/Travel Rule legal obligations, prevent fraud and unauthorized access, send security/account notifications, and provide customer support.",
  },
  {
    title: "4. Data Sharing & Third-Party Processors",
    body: "We do not sell your personal data. We share data only with essential infrastructure and compliance providers—such as Sumsub (KYC/AML and Travel Rule compliance), notification delivery services, and cloud/security providers—or with competent authorities when legally required.",
  },
  {
    title: "5. Data Retention & Security",
    body: "Financial, ledger, and KYC/AML compliance records are retained for the periods required by applicable financial regulations. We protect data in transit and at rest using TLS, encrypted secrets, mTLS service-to-service communication, role-based access controls, and audited operator access.",
  },
  {
    title: "6. Your Rights",
    body: "Subject to applicable law and mandatory AML record-keeping obligations, you may request access to, correction of, or deletion of your personal data, or manage your session/notification preferences inside Account Settings or by contacting Support.",
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto flex w-full max-w-[900px] flex-col gap-6 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2 border-b border-white/[0.08] pb-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">Legal</p>
        <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Privacy Policy</h1>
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
        <Link href="/terms-of-service" className="text-primary hover:underline">
          Read Terms of Service →
        </Link>
        <Link href="/auth/login" className="hover:text-white">
          Back to Sign In
        </Link>
      </footer>
    </main>
  );
}
