import React from "react";
import { Web3Provider } from "@/src/components/providers/web3-provider";

export default function LaunchpadLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Web3Provider>{children}</Web3Provider>;
}
