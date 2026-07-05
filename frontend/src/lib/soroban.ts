/**
 * Soroban client utilities for contract interaction
 * Provides full transaction building, signing, and RPC methods
 */

import {
  SorobanRpc,
  scVal,
  StrKey,
  Contract,
  Operation,
  TransactionBuilder,
  Networks,
  Account,
  BASE_FEE,
  nativeToScVal,
  xdr,
} from "@stellar/js-stellar-sdk";
import { getCurrentNetwork, contracts } from "@/config/networks";

export interface InvokeContractOptions {
  signTransaction?: (tx: string) => Promise<string>;
  simulate?: boolean;
}

export interface TransactionResult {
  status: "success" | "pending" | "failed";
  transactionHash?: string;
  result?: unknown;
  error?: string;
}

export class SorobanClient {
  private server: SorobanRpc.Server;
  private networkPassphrase: string;
  private rpcUrl: string;

  constructor() {
    const network = getCurrentNetwork();
    this.server = new SorobanRpc.Server(network.rpcUrl);
    this.networkPassphrase = network.networkPassphrase;
    this.rpcUrl = network.rpcUrl;
  }

  /**
   * Build a contract invocation transaction
   * 
   * @param contractId - The contract ID to invoke
   * @param method - The contract method name
   * @param args - Method arguments
   * @param sourceAccount - The account initiating the transaction
   * @returns The built transaction (unsigned)
   */
  async buildContractInvoke(
    contractId: string,
    method: string,
    args: unknown[] = [],
    sourceAccount: Account
  ): Promise<{ transaction: string; simulation: SorobanRpc.SimulateTransactionResponse }> {
    try {
      // Validate contract address format
      if (!StrKey.isValidContractId(contractId)) {
        throw new Error(`Invalid contract ID format: ${contractId}`);
      }

      const contract = new Contract(contractId);

      // Convert arguments to Soroban types
      const sorobanArgs = args.map((arg) => this.valueToXdr(arg));

      // Create the contract invocation operation
      const invokeOp = contract.call(method, ...sorobanArgs);

      // Build transaction
      const tx = new TransactionBuilder(sourceAccount, {
        fee: BASE_FEE,
        networkPassphrase: this.networkPassphrase,
      })
        .addOperation(invokeOp)
        .setTimeout(300)
        .build();

      // Serialize to XDR (unsigned)
      const txXdr = tx.toXDR();

      // Simulate transaction to get resource requirements
      const simulation = await this.server.simulateTransaction(tx);

      if (SorobanRpc.isSimulationError(simulation)) {
        throw new Error(`Simulation failed: ${simulation.error}`);
      }

      // Assemble transaction with simulation result to get accurate fees
      if (SorobanRpc.isSimulationSuccess(simulation)) {
        const assembled = SorobanRpc.assembleTransaction(tx, simulation).build();
        return {
          transaction: assembled.toXDR(),
          simulation,
        };
      }

      return {
        transaction: txXdr,
        simulation,
      };
    } catch (error) {
      throw new Error(`Failed to build contract invocation: ${error}`);
    }
  }

  /**
   * Invoke a contract method (read-only or write)
   * 
   * @param contractId - The contract ID
   * @param method - The method name
   * @param args - Method arguments
   * @param sourceAccount - The account calling the method
   * @param options - Invocation options (signing function, etc.)
   * @returns Transaction result
   */
  async invokeContract(
    contractId: string,
    method: string,
    args: unknown[] = [],
    sourceAccount: Account,
    options?: InvokeContractOptions
  ): Promise<TransactionResult> {
    try {
      // Build transaction
      const { transaction: txXdr, simulation } = await this.buildContractInvoke(
        contractId,
        method,
        args,
        sourceAccount
      );

      // For read-only calls (no signature needed)
      if (!options?.signTransaction) {
        // For read-only, we simulate to get result
        if (SorobanRpc.isSimulationSuccess(simulation)) {
          const result = simulation.result?.retval;
          return {
            status: "success",
            result: result ? this.xdrToNative(result) : null,
          };
        }

        return {
          status: "failed",
          error: "Simulation failed for read-only call",
        };
      }

      // For write operations, sign and submit
      try {
        const signedTx = await options.signTransaction(txXdr);

        // Submit transaction
        const submitResult = await this.server.sendTransaction(signedTx);

        if (submitResult.status === "ERROR") {
          return {
            status: "failed",
            error: submitResult.errorResultXdr ? `Transaction error: ${submitResult.errorResultXdr}` : "Transaction submission failed",
          };
        }

        // Poll for completion
        let attempts = 0;
        const maxAttempts = 60; // 5 minutes at 5-second intervals

        while (attempts < maxAttempts) {
          const txResult = await this.server.getTransaction(submitResult.hash);

          if (txResult.status === "SUCCESS") {
            return {
              status: "success",
              transactionHash: submitResult.hash,
              result: txResult.resultXdr ? this.xdrToNative(xdr.TransactionResult.fromXDR(txResult.resultXdr, "base64")) : null,
            };
          }

          if (txResult.status === "FAILED") {
            return {
              status: "failed",
              transactionHash: submitResult.hash,
              error: `Transaction failed: ${txResult.resultXdr}`,
            };
          }

          // Still pending
          attempts++;
          await new Promise((resolve) => setTimeout(resolve, 5000)); // Wait 5 seconds
        }

        return {
          status: "pending",
          transactionHash: submitResult.hash,
        };
      } catch (signError) {
        return {
          status: "failed",
          error: `Signing or submission failed: ${signError}`,
        };
      }
    } catch (error) {
      return {
        status: "failed",
        error: `Contract invocation failed: ${error}`,
      };
    }
  }

  /**
   * Convert a native JavaScript value to Soroban XDR format
   * 
   * @param value - The value to convert
   * @returns The XDR-encoded Soroban value
   */
  private valueToXdr(value: unknown): xdr.ScVal {
    if (typeof value === "string") {
      // Check if it's an address
      if (StrKey.isValidEd25519PublicKey(value)) {
        return scVal.address(value);
      }
      // Otherwise treat as string
      return scVal.string(value);
    }

    if (typeof value === "number") {
      return scVal.i128(Math.floor(value));
    }

    if (typeof value === "boolean") {
      return scVal.bool(value);
    }

    if (Array.isArray(value)) {
      return scVal.vec(value.map((v) => this.valueToXdr(v)));
    }

    // Fallback to native conversion
    return nativeToScVal(value);
  }

  /**
   * Convert XDR value back to native JavaScript types
   * 
   * @param xdrValue - The XDR value to convert
   * @returns Native JavaScript representation
   */
  private xdrToNative(xdrValue: unknown): unknown {
    try {
      // Parse if it's a string XDR
      if (typeof xdrValue === "string") {
        const parsed = xdr.ScVal.fromXDR(xdrValue, "base64");
        return this.parseScVal(parsed);
      }

      if (xdrValue instanceof xdr.ScVal) {
        return this.parseScVal(xdrValue);
      }

      return xdrValue;
    } catch (error) {
      console.warn("Failed to convert XDR to native:", error);
      return xdrValue;
    }
  }

  /**
   * Recursively parse ScVal to native types
   */
  private parseScVal(scvalue: xdr.ScVal): unknown {
    switch (scvalue.switch()) {
      case xdr.ScValType.scvTypeU32():
      case xdr.ScValType.scvTypeI32():
        return scvalue.i32()?.toString();
      case xdr.ScValType.scvTypeU64():
      case xdr.ScValType.scvTypeI64():
        return scvalue.i64()?.toString();
      case xdr.ScValType.scvTypeU128():
      case xdr.ScValType.scvTypeI128():
        return scvalue.i128()?.toString();
      case xdr.ScValType.scvTypeString():
        return scvalue.str()?.toString();
      case xdr.ScValType.scvTypeBool():
        return scvalue.b();
      case xdr.ScValType.scvTypeVec():
        return scvalue.vec()?.map((v) => this.parseScVal(v));
      case xdr.ScValType.scvTypeMap():
        const map: Record<string, unknown> = {};
        scvalue.map()?.forEach((entry) => {
          const key = this.parseScVal(entry.key());
          const val = this.parseScVal(entry.val());
          map[String(key)] = val;
        });
        return map;
      default:
        return null;
    }
  }

  /**
   * Get the balance of an address for the custom token contract
   * 
   * @param tokenContractId - The token contract ID
   * @param address - The address to check balance for
   * @returns The balance as a number
   */
  async getTokenBalance(tokenContractId: string, address: string): Promise<number> {
    try {
      const sourceAccount = new Account(address, "0");
      const result = await this.invokeContract(
        tokenContractId,
        "balance",
        [address],
        sourceAccount
      );

      if (result.status === "success" && typeof result.result === "string") {
        return parseInt(result.result, 10);
      }

      return 0;
    } catch (error) {
      throw new Error(`Failed to fetch token balance: ${error}`);
    }
  }

  /**
   * Get the latest ledger information
   * 
   * @returns Ledger information including sequence number
   */
  async getLatestLedger(): Promise<SorobanRpc.GetLatestLedgerResponse> {
    return this.server.getLatestLedger();
  }

  /**
   * Get transaction status by hash
   * 
   * @param hash - The transaction hash
   * @returns Transaction status or null if not found
   */
  async getTransaction(hash: string): Promise<SorobanRpc.GetTransactionResponse | null> {
    try {
      return await this.server.getTransaction(hash);
    } catch (error) {
      return null;
    }
  }
}
}

// Export singleton instance
export const sorobanClient = new SorobanClient();

/**
 * Helper to format large numbers as tokens with decimals
 * 
 * @param amount - The amount in smallest unit
 * @param decimals - Number of decimal places
 * @returns Formatted token amount
 */
export function formatTokenAmount(amount: number, decimals: number = 7): string {
  const divisor = Math.pow(10, decimals);
  return (amount / divisor).toFixed(decimals).replace(/\.?0+$/, "");
}

/**
 * Helper to convert token amount to smallest unit
 * 
 * @param amount - The human-readable amount
 * @param decimals - Number of decimal places
 * @returns Amount in smallest unit
 */
export function parseTokenAmount(amount: string, decimals: number = 7): number {
  const multiplier = Math.pow(10, decimals);
  return Math.floor(parseFloat(amount) * multiplier);
}
