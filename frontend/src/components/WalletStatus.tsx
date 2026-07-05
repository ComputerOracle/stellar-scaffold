/**
 * WalletStatus Component
 * Displays current wallet connection status and provides wallet controls
 */

"use client";

import React, { useState, useEffect } from "react";
import { formatAddress, isFreighterAvailable, connectFreighter, WalletAccount } from "@/lib/wallet";

interface WalletStatusProps {
  onConnect?: (account: WalletAccount) => void;
  onDisconnect?: () => void;
}

export function WalletStatus({ onConnect, onDisconnect }: WalletStatusProps) {
  const [account, setAccount] = useState<WalletAccount | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check for previously connected wallet on mount
  useEffect(() => {
    const checkConnectedWallet = async () => {
      try {
        // Attempt to retrieve stored wallet info from localStorage
        const storedAccount = localStorage.getItem("connectedAccount");
        if (storedAccount) {
          setAccount(JSON.parse(storedAccount));
        }
      } catch (err) {
        console.error("Failed to restore wallet connection:", err);
      }
    };

    checkConnectedWallet();
  }, []);

  const handleConnect = async () => {
    setIsLoading(true);
    setError(null);

    try {
      if (!isFreighterAvailable()) {
        throw new Error("Freighter wallet not found. Please install it first.");
      }

      const connectedAccount = await connectFreighter();
      setAccount(connectedAccount);
      localStorage.setItem("connectedAccount", JSON.stringify(connectedAccount));

      if (onConnect) {
        onConnect(connectedAccount);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Connection failed";
      setError(errorMessage);
      console.error("Wallet connection error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisconnect = () => {
    setAccount(null);
    localStorage.removeItem("connectedAccount");
    setError(null);

    if (onDisconnect) {
      onDisconnect();
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900">Wallet</h3>

        {account ? (
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm text-gray-600">{account.name}</p>
              <p className="font-mono text-sm font-semibold text-gray-900">
                {formatAddress(account.publicKey)}
              </p>
            </div>
            <button
              onClick={handleDisconnect}
              className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200 transition"
            >
              Disconnect
            </button>
          </div>
        ) : (
          <button
            onClick={handleConnect}
            disabled={isLoading}
            className={`px-4 py-2 rounded font-medium transition ${
              isLoading
                ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                : "bg-stellar-600 text-white hover:bg-stellar-700"
            }`}
          >
            {isLoading ? "Connecting..." : "Connect Wallet"}
          </button>
        )}
      </div>

      {error && (
        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded text-sm text-red-700">
          {error}
        </div>
      )}

      {!isFreighterAvailable() && !account && (
        <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded text-sm text-yellow-700">
          Freighter wallet not detected. Install it{" "}
          <a href="https://freighter.app" target="_blank" rel="noopener noreferrer" className="underline">
            here
          </a>
          .
        </div>
      )}
    </div>
  );
}
