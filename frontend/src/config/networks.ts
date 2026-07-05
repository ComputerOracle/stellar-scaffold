/**
 * Stellar network configurations for Soroban RPC endpoints
 * Supports testnet and mainnet deployments with standardized parameters
 */

export interface NetworkConfig {
  name: string;
  networkPassphrase: string;
  rpcUrl: string;
  horizonUrl: string;
  environment: "testnet" | "mainnet";
}

export const networks: Record<string, NetworkConfig> = {
  testnet: {
    name: "Stellar Testnet",
    networkPassphrase: "Test SDF Network ; September 2015",
    rpcUrl: process.env.NEXT_PUBLIC_SOROBAN_RPC_URL || "https://soroban-testnet.stellar.org",
    horizonUrl: "https://horizon-testnet.stellar.org",
    environment: "testnet",
  },
  mainnet: {
    name: "Stellar Public Network",
    networkPassphrase: "Public Global Stellar Network ; September 2015",
    rpcUrl: "https://soroban-mainnet.stellar.org",
    horizonUrl: "https://horizon.stellar.org",
    environment: "mainnet",
  },
};

/**
 * Get the current network configuration based on environment variables
 */
export function getCurrentNetwork(): NetworkConfig {
  const network = process.env.NEXT_PUBLIC_NETWORK || "testnet";
  return networks[network] || networks.testnet;
}

/**
 * Contract addresses from deployment
 */
export const contracts = {
  customToken: process.env.NEXT_PUBLIC_CUSTOM_TOKEN_CONTRACT_ID || "",
  secureEscrow: process.env.NEXT_PUBLIC_SECURE_ESCROW_CONTRACT_ID || "",
};

/**
 * Validate that required contract addresses are configured
 */
export function validateContractConfig(): { valid: boolean; missing: string[] } {
  const missing: string[] = [];

  if (!contracts.customToken) {
    missing.push("NEXT_PUBLIC_CUSTOM_TOKEN_CONTRACT_ID");
  }
  if (!contracts.secureEscrow) {
    missing.push("NEXT_PUBLIC_SECURE_ESCROW_CONTRACT_ID");
  }

  return {
    valid: missing.length === 0,
    missing,
  };
}
