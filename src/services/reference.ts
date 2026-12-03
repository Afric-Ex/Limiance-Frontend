import { api } from "../lib/axios";

export interface Country {
  code: string;
  name: string;
  flagUrl?: string;
}

export interface SystemLanguage {
  code: string;
  name: string;
  nativeName?: string;
  isDefault?: boolean;
}

export interface GatewayPing {
  ok: boolean;
  timestamp?: string | number;
  version?: string;
  [key: string]: unknown;
}

export interface ReferenceDataService {
  getCountries: () => Promise<{ data: Country[] }>;
  getLanguages: () => Promise<{ data: SystemLanguage[] }>;
  ping: () => Promise<GatewayPing>;
}

export const referenceKeys = {
  countries: ["reference", "countries"],
  languages: ["reference", "languages"],
  ping: ["reference", "ping"],
} as const;

export const referenceService: ReferenceDataService = {
  getCountries: async () => {
    const response = await api.get("reference/countries");
    return response.data;
  },
  /** Supported system languages advertised by the gateway. */
  getLanguages: async () => {
    const response = await api.get("languages");
    return response.data;
  },
  /** Lightweight gateway liveness probe. */
  ping: async () => {
    const response = await api.get("ping");
    return response.data;
  },
};