/**
 * Home page - Main dashboard for Stellar Scaffold
 * Provides wallet connection, network switching, and contract interaction UI
 */

"use client";

import React, { useState } from "react";
import { WalletStatus } from "@/components/WalletStatus";
import { NetworkSwitcher } from "@/components/NetworkSwitcher";
import { ContractInteractor } from "@/components/ContractInteractor";
import { validateContractConfig } from "@/config/networks";
import { WalletAccount } from "@/lib/wallet";

export default function Home() {
  const [connectedAccount, setConnectedAccount] = useState<WalletAccount | null>(null);
  const [selectedContract, setSelectedContract] = useState<"customToken" | "secureEscrow">("customToken");

  const contractConfig = validateContractConfig();

  const handleWalletConnect = (account: WalletAccount) => {
    setConnectedAccount(account);
  };

  const handleWalletDisconnect = () => {
    setConnectedAccount(null);
  };

  return (
    <main className="min-h-screen py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Stellar Scaffold
          </h1>
          <p className="text-lg text-gray-600">
            Production-ready boilerplate for Soroban smart contracts
          </p>
        </div>

        {/* Top Controls */}
        <div className="flex justify-between items-center mb-8">
          <div className="flex gap-4">
            <NetworkSwitcher />
          </div>
          <div className="text-sm text-gray-500">
            v0.1.0 • Soroban SDK 21+
          </div>
        </div>

        {/* Configuration Warning */}
        {!contractConfig.valid && (
          <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="font-semibold text-yellow-800 mb-2">⚠️ Missing Configuration</p>
            <p className="text-sm text-yellow-700">
              The following environment variables are not set:
            </p>
            <ul className="mt-2 list-disc list-inside text-sm text-yellow-700">
              {contractConfig.missing.map((missing) => (
                <li key={missing}>{missing}</li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-yellow-700">
              Run <code className="bg-white px-2 py-1 rounded">make deploy-testnet</code> or{" "}
              <code className="bg-white px-2 py-1 rounded">make deploy-mainnet</code> to deploy and configure.
            </p>
          </div>
        )}

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            {/* Wallet Status */}
            <div className="mb-6">
              <WalletStatus onConnect={handleWalletConnect} onDisconnect={handleWalletDisconnect} />
            </div>

            {/* Contract Selection */}
            <div className="bg-white rounded-lg shadow p-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Contracts</h3>
              <div className="space-y-2">
                <button
                  onClick={() => setSelectedContract("customToken")}
                  className={`w-full px-4 py-3 rounded text-left font-medium transition ${
                    selectedContract === "customToken"
                      ? "bg-stellar-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  <div>Custom Token</div>
                  <div className="text-xs opacity-75 font-normal">ERC-20 equivalent</div>
                </button>
                <button
                  onClick={() => setSelectedContract("secureEscrow")}
                  className={`w-full px-4 py-3 rounded text-left font-medium transition ${
                    selectedContract === "secureEscrow"
                      ? "bg-stellar-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  <div>Secure Escrow</div>
                  <div className="text-xs opacity-75 font-normal">Multi-party escrow</div>
                </button>
              </div>
            </div>

            {/* Quick Links */}
            <div className="mt-6 bg-white rounded-lg shadow p-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Resources</h3>
              <div className="space-y-2 text-sm">
                <a
                  href="https://developers.stellar.org/docs/smart-contracts"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-2 text-stellar-600 hover:bg-gray-100 rounded transition"
                >
                  Soroban Documentation ↗
                </a>
                <a
                  href="https://github.com/stellar/stellar-scaffold"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-2 text-stellar-600 hover:bg-gray-100 rounded transition"
                >
                  GitHub Repository ↗
                </a>
                <a
                  href="https://freighter.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-2 text-stellar-600 hover:bg-gray-100 rounded transition"
                >
                  Freighter Wallet ↗
                </a>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-2">
            <ContractInteractor contractType={selectedContract} walletAddress={connectedAccount?.publicKey} />
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 pt-8 border-t border-gray-200 text-center text-sm text-gray-600">
          <p>
            Stellar Scaffold is an open-source project maintained by the Stellar Development Foundation
          </p>
          <p className="mt-2">
            © 2024 Stellar Development Foundation. All rights reserved.
          </p>
        </div>
      </div>
    </main>
  );
}
