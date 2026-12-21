"use client";

import React from "react";
import { WagmiProvider } from "wagmi";
import { createAppKit } from "@reown/appkit/react";
import {
  arcTestnet,
  reownProjectId,
  wagmiAdapter,
  wagmiConfig,
  web3Networks,
} from "@/src/lib/web3";

if (typeof window !== "undefined") {
  createAppKit({
    adapters: [wagmiAdapter],
    projectId: reownProjectId,
    networks: [...web3Networks],
    defaultNetwork: arcTestnet,
    metadata: {
      name: "Limiance Exchange",
      description: "Limiance Launchpad & Digital Asset Exchange",
      url: window.location.origin,
      icons: [`${window.location.origin}/favicon.ico`],
    },
    features: {
      analytics: false,
    },
  });
}

export function Web3Provider({ children }: { children: React.ReactNode }) {
  return <WagmiProvider config={wagmiConfig}>{children}</WagmiProvider>;
}
