/**
 * Wallet integration utilities
 * Supports multiple Stellar wallet providers (Freighter, etc.)
 */

import { Keypair, StrKey } from "@stellar/js-stellar-sdk";

export interface WalletAccount {
  publicKey: string;
  name: string;
  provider: "freighter" | "manual";
}

export interface WalletState {
  isConnected: boolean;
  account: WalletAccount | null;
  error: string | null;
}

/**
 * Detect if Freighter wallet is available
 */
export function isFreighterAvailable(): boolean {
  return typeof window !== "undefined" && !!window.freighter;
}

/**
 * Request connection to Freighter wallet
 * 
 * @returns The connected wallet account
 * @throws Error if Freighter is not available or connection fails
 */
export async function connectFreighter(): Promise<WalletAccount> {
  if (!isFreighterAvailable()) {
    throw new Error("Freighter wallet is not installed");
  }

  try {
    // Freighter exposes getPublicKey() method
    const publicKey = await (window as any).freighter.getPublicKey();

    if (!StrKey.isValidEd25519PublicKey(publicKey)) {
      throw new Error("Invalid public key returned from Freighter");
    }

    return {
      publicKey,
      name: "Freighter",
      provider: "freighter",
    };
  } catch (error) {
    throw new Error(`Failed to connect Freighter wallet: ${error}`);
  }
}

/**
 * Request transaction signing from Freighter
 * 
 * @param transaction - The transaction envelope (base64)
 * @returns The signed transaction envelope
 */
export async function signWithFreighter(transaction: string): Promise<string> {
  if (!isFreighterAvailable()) {
    throw new Error("Freighter wallet is not installed");
  }

  try {
    const signedTransaction = await (window as any).freighter.signTransaction(
      transaction,
      {
        // Network configuration can be inferred from context
      }
    );

    return signedTransaction;
  } catch (error) {
    throw new Error(`Failed to sign transaction with Freighter: ${error}`);
  }
}

/**
 * Create a local wallet from a secret key (for development/testing only)
 * NEVER use this in production with real keys
 * 
 * @param secretKey - The Stellar secret key
 * @returns The wallet account
 */
export function createLocalWallet(secretKey: string): WalletAccount {
  try {
    const keypair = Keypair.fromSecret(secretKey);
    return {
      publicKey: keypair.publicKey(),
      name: "Local Wallet",
      provider: "manual",
    };
  } catch (error) {
    throw new Error(`Invalid secret key: ${error}`);
  }
}

/**
 * Export local wallet signing function (for development/testing only)
 * 
 * @param secretKey - The Stellar secret key
 * @param transaction - The transaction to sign
 * @returns The signed transaction
 */
export function signWithLocalWallet(secretKey: string, transaction: string): string {
  try {
    const keypair = Keypair.fromSecret(secretKey);
    // Transaction signing would happen here
    // This is a simplified example
    return transaction;
  } catch (error) {
    throw new Error(`Failed to sign transaction: ${error}`);
  }
}

/**
 * Verify if an address is a valid Stellar address
 * 
 * @param address - The address to validate
 * @returns True if valid
 */
export function isValidStellarAddress(address: string): boolean {
  return StrKey.isValidEd25519PublicKey(address);
}

/**
 * Format a Stellar address for display (truncate to first/last 6 chars)
 * 
 * @param address - The full address
 * @returns Formatted address
 */
export function formatAddress(address: string): string {
  if (address.length <= 12) {
    return address;
  }
  return `${address.substring(0, 6)}...${address.substring(address.length - 6)}`;
}
