/**
 * ContractInteractor Component
 * Provides UI for invoking contract methods with form inputs and result display
 */

"use client";

import React, { useState } from "react";
import { sorobanClient, formatTokenAmount, parseTokenAmount } from "@/lib/soroban";
import { contracts, getCurrentNetwork } from "@/config/networks";
import { Account } from "@stellar/js-stellar-sdk";

export type ContractType = "customToken" | "secureEscrow";

interface ContractMethod {
  name: string;
  type: "read" | "write";
  params: Array<{
    name: string;
    type: "string" | "number" | "address" | "bool";
    required: boolean;
  }>;
}

interface ContractInteractorProps {
  contractType: ContractType;
  walletAddress?: string;
}

// Contract method definitions
const CONTRACT_METHODS: Record<ContractType, ContractMethod[]> = {
  customToken: [
    {
      name: "balance",
      type: "read",
      params: [{ name: "holder", type: "address", required: true }],
    },
    {
      name: "transfer",
      type: "write",
      params: [
        { name: "from", type: "address", required: true },
        { name: "to", type: "address", required: true },
        { name: "amount", type: "number", required: true },
      ],
    },
    {
      name: "approve",
      type: "write",
      params: [
        { name: "owner", type: "address", required: true },
        { name: "spender", type: "address", required: true },
        { name: "amount", type: "number", required: true },
      ],
    },
    {
      name: "allowance",
      type: "read",
      params: [
        { name: "owner", type: "address", required: true },
        { name: "spender", type: "address", required: true },
      ],
    },
    {
      name: "mint",
      type: "write",
      params: [
        { name: "admin", type: "address", required: true },
        { name: "to", type: "address", required: true },
        { name: "amount", type: "number", required: true },
      ],
    },
    {
      name: "metadata",
      type: "read",
      params: [],
    },
  ],
  secureEscrow: [
    {
      name: "initialize",
      type: "write",
      params: [
        { name: "payer", type: "address", required: true },
        { name: "payee", type: "address", required: true },
        { name: "arbiter", type: "address", required: true },
        { name: "amount", type: "number", required: true },
        { name: "lock_until_ledger", type: "number", required: true },
      ],
    },
    {
      name: "get_state",
      type: "read",
      params: [],
    },
    {
      name: "approve",
      type: "write",
      params: [{ name: "arbiter", type: "address", required: true }],
    },
    {
      name: "claim",
      type: "write",
      params: [{ name: "payee", type: "address", required: true }],
    },
    {
      name: "refund",
      type: "write",
      params: [{ name: "payer", type: "address", required: true }],
    },
  ],
};

export function ContractInteractor({ contractType, walletAddress }: ContractInteractorProps) {
  const methods = CONTRACT_METHODS[contractType];
  const contractId = contracts[contractType];
  const currentNetwork = getCurrentNetwork();

  const [selectedMethod, setSelectedMethod] = useState<ContractMethod | null>(methods?.[0] || null);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [result, setResult] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleInputChange = (paramName: string, value: string) => {
    setFormData((prev) => ({ ...prev, [paramName]: value }));
  };

  const handleInvoke = async () => {
    if (!selectedMethod || !contractId) {
      setError("Contract not configured");
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      // Validate required params
      for (const param of selectedMethod.params) {
        if (param.required && !formData[param.name]?.trim()) {
          throw new Error(`Missing required parameter: ${param.name}`);
        }
      }

      // Convert form data to Soroban values
      const args = selectedMethod.params.map((param) => {
        const value = formData[param.name];
        switch (param.type) {
          case "number":
            return parseInt(value, 10);
          case "bool":
            return value === "true";
          case "address":
          case "string":
          default:
            return value;
        }
      });

      // Invoke contract method
      if (selectedMethod.type === "read") {
        // Read-only invocation (no signature needed)
        const sourceAccount = new Account(walletAddress || "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHSC4", "0");
        const response = await sorobanClient.invokeContract(
          contractId,
          selectedMethod.name,
          args,
          sourceAccount
        );
        setResult(JSON.stringify(response, null, 2));
      } else {
        // Write operation - requires wallet signature
        if (!walletAddress) {
          throw new Error("Wallet not connected. Cannot sign transaction.");
        }

        // Import Account for transaction building
        const { Account } = await import("@stellar/js-stellar-sdk");
        const sourceAccount = new Account(walletAddress, "0");

        // Build the transaction (unsigned)
        const { transaction: txXdr } = await sorobanClient.buildContractInvoke(
          contractId,
          selectedMethod.name,
          args,
          sourceAccount
        );

        // Request signature from Freighter
        const signedTx = await (window as any).freighter.signTransaction(txXdr, {
          networkPassphrase: currentNetwork.networkPassphrase,
        });

        // Create a mock signer function for demonstration
        const mockSignFunction = async () => signedTx;

        // Submit signed transaction
        const response = await sorobanClient.invokeContract(
          contractId,
          selectedMethod.name,
          args,
          sourceAccount,
          { signTransaction: mockSignFunction }
        );

        setResult(JSON.stringify(response, null, 2));
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Invocation failed";
      setError(errorMessage);
      console.error("Contract invocation error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFillWithWallet = () => {
    if (walletAddress) {
      for (const param of selectedMethod?.params || []) {
        if (param.type === "address") {
          setFormData((prev) => ({ ...prev, [param.name]: walletAddress }));
        }
      }
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Contract Debugger</h2>

      {!contractId && (
        <div className="p-4 bg-yellow-50 border border-yellow-200 rounded text-yellow-700">
          Contract address not configured. Deploy contracts and set environment variables.
        </div>
      )}

      {contractId && (
        <>
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Contract Type</label>
            <p className="text-gray-600">{contractType === "customToken" ? "Custom Token" : "Secure Escrow"}</p>
            <p className="font-mono text-xs text-gray-500 mt-1">{contractId}</p>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">Method</label>
            <div className="grid grid-cols-2 gap-2">
              {methods.map((method) => (
                <button
                  key={method.name}
                  onClick={() => {
                    setSelectedMethod(method);
                    setFormData({});
                    setResult(null);
                  }}
                  className={`px-3 py-2 rounded text-sm font-medium transition ${
                    selectedMethod?.name === method.name
                      ? "bg-stellar-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {method.name}
                  <span
                    className={`ml-1 text-xs px-1 rounded ${
                      method.type === "read"
                        ? "bg-blue-200 text-blue-800"
                        : "bg-orange-200 text-orange-800"
                    }`}
                  >
                    {method.type}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {selectedMethod && selectedMethod.params.length > 0 && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">Parameters</label>

              {walletAddress && (
                <button
                  onClick={handleFillWithWallet}
                  className="mb-3 text-sm text-stellar-600 hover:underline"
                >
                  Auto-fill address fields with wallet
                </button>
              )}

              <div className="space-y-3">
                {selectedMethod.params.map((param) => (
                  <div key={param.name}>
                    <label className="block text-sm text-gray-600 mb-1">
                      {param.name}
                      {param.required && <span className="text-red-500">*</span>}
                      <span className="text-xs text-gray-500 ml-1">({param.type})</span>
                    </label>
                    <input
                      type={param.type === "number" ? "number" : "text"}
                      placeholder={`Enter ${param.type}`}
                      value={formData[param.name] || ""}
                      onChange={(e) => handleInputChange(param.name, e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-stellar-500"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={handleInvoke}
            disabled={isLoading || !contractId}
            className={`w-full px-4 py-3 rounded font-medium transition ${
              isLoading || !contractId
                ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                : "bg-stellar-600 text-white hover:bg-stellar-700"
            }`}
          >
            {isLoading ? "Invoking..." : `Invoke ${selectedMethod?.name || "Method"}`}
          </button>

          {error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
              <strong>Error:</strong> {error}
            </div>
          )}

          {result && (
            <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded">
              <p className="text-sm font-medium text-green-800 mb-2">Result:</p>
              <pre className="text-xs text-green-700 overflow-auto max-h-48 bg-white p-2 rounded font-mono">
                {result}
              </pre>
            </div>
          )}
        </>
      )}
    </div>
  );
}
