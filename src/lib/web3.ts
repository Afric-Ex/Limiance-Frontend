import { WagmiAdapter } from "@reown/appkit-adapter-wagmi";
import { base, baseSepolia, defineChain, mainnet } from "@reown/appkit/networks";
import { cookieStorage, createStorage } from "wagmi";

export const arcTestnet = defineChain({
  id: 5042002,
  caipNetworkId: "eip155:5042002",
  chainNamespace: "eip155",
  name: "Arc Testnet",
  nativeCurrency: {
    name: "USDC",
    symbol: "USDC",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: ["https://rpc.testnet.arc.network"],
    },
  },
  blockExplorers: {
    default: {
      name: "ArcScan",
      url: "https://testnet.arcscan.app",
    },
  },
  testnet: true,
});

export const reownProjectId =
  process.env.NEXT_PUBLIC_REOWN_PROJECT_ID ||
  process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ||
  "b56e18d47c72ab683b10814fe9495694";

export const web3Networks = [arcTestnet, baseSepolia, base, mainnet] as const;

export const wagmiAdapter = new WagmiAdapter({
  storage: createStorage({
    storage: cookieStorage,
  }),
  ssr: true,
  projectId: reownProjectId,
  networks: [...web3Networks],
});

export const wagmiConfig = wagmiAdapter.wagmiConfig;

export const ERC20_ABI = [
  {
    type: "function",
    name: "allowance",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "approve",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

export const TOKEN_SALE_ABI = [
  {
    type: "function",
    name: "contribute",
    stateMutability: "payable",
    inputs: [
      { name: "asset", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "claimRefund",
    stateMutability: "nonpayable",
    inputs: [{ name: "asset", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "finalize",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
] as const;

export const TOKEN_CLAIM_ABI = [
  {
    type: "function",
    name: "claim",
    stateMutability: "nonpayable",
    inputs: [],
    outputs: [],
  },
] as const;

export const LAUNCHPAD_FACTORY_ADDRESS_BY_CHAIN: Record<number, `0x${string}`> = {
  5042002: (process.env.NEXT_PUBLIC_LAUNCHPAD_FACTORY_ADDRESS ||
    "0x3F3a5473A518c76BACaBA591cB50880Ab599962c") as `0x${string}`,
  ...(process.env.NEXT_PUBLIC_FACTORY_BASE_SEPOLIA
    ? { 84532: process.env.NEXT_PUBLIC_FACTORY_BASE_SEPOLIA as `0x${string}` }
    : {}),
  ...(process.env.NEXT_PUBLIC_FACTORY_BASE
    ? { 8453: process.env.NEXT_PUBLIC_FACTORY_BASE as `0x${string}` }
    : {}),
  ...(process.env.NEXT_PUBLIC_FACTORY_ETHEREUM
    ? { 1: process.env.NEXT_PUBLIC_FACTORY_ETHEREUM as `0x${string}` }
    : {}),
};

export const LAUNCHPAD_FACTORY_ABI = [
  {
    type: "function",
    name: "createProject",
    stateMutability: "nonpayable",
    inputs: [
      { name: "id", type: "bytes32" },
      {
        name: "input",
        type: "tuple",
        components: [
          { name: "saleToken", type: "address" },
          { name: "treasury", type: "address" },
          { name: "stakingAllocation", type: "address" },
          { name: "startTime", type: "uint64" },
          { name: "endTime", type: "uint64" },
          { name: "softCap", type: "uint256" },
          { name: "hardCap", type: "uint256" },
          { name: "perUserCap", type: "uint256" },
          { name: "minContribution", type: "uint256" },
          { name: "saleType", type: "uint8" },
          { name: "allocationMode", type: "uint8" },
          { name: "maxOversubscriptionBps", type: "uint256" },
          { name: "tgeBps", type: "uint16" },
          { name: "vestingCliff", type: "uint64" },
          { name: "vestingDuration", type: "uint64" },
          { name: "refundPeriod", type: "uint64" },
          { name: "claimGrace", type: "uint64" },
        ],
      },
    ],
    outputs: [
      {
        name: "p",
        type: "tuple",
        components: [
          { name: "sale", type: "address" },
          { name: "claim", type: "address" },
          { name: "escrow", type: "address" },
          { name: "vesting", type: "address" },
          { name: "saleToken", type: "address" },
          { name: "treasury", type: "address" },
          { name: "createdAt", type: "uint64" },
        ],
      },
    ],
  },
  {
    type: "event",
    name: "ProjectCreated",
    inputs: [
      { name: "id", type: "bytes32", indexed: true },
      { name: "sale", type: "address", indexed: false },
      { name: "claim", type: "address", indexed: false },
      { name: "escrow", type: "address", indexed: false },
      { name: "vesting", type: "address", indexed: false },
      { name: "saleToken", type: "address", indexed: false },
      { name: "treasury", type: "address", indexed: false },
    ],
  },
] as const;
