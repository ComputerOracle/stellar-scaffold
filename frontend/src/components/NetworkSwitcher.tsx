/**
 * NetworkSwitcher Component
 * Allows switching between Stellar Testnet and Mainnet
 */

"use client";

import React, { useState } from "react";
import { networks, getCurrentNetwork } from "@/config/networks";

interface NetworkSwitcherProps {
  onNetworkChange?: (networkName: string) => void;
}

export function NetworkSwitcher({ onNetworkChange }: NetworkSwitcherProps) {
  const currentNetwork = getCurrentNetwork();
  const [isOpen, setIsOpen] = useState(false);

  const handleNetworkSwitch = (networkName: string) => {
    if (networkName !== currentNetwork.environment) {
      // In a real app, this would trigger a context/state update
      if (onNetworkChange) {
        onNetworkChange(networkName);
      }
      setIsOpen(false);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="px-4 py-2 rounded font-medium text-sm transition bg-gray-100 text-gray-700 hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-stellar-500"
      >
        Network: {currentNetwork.name}
        <span className="ml-2 text-xs">▼</span>
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded shadow-lg z-10">
          {Object.entries(networks).map(([key, network]) => (
            <button
              key={key}
              onClick={() => handleNetworkSwitch(key)}
              className={`w-full text-left px-4 py-2 text-sm transition ${
                currentNetwork.environment === key
                  ? "bg-stellar-100 text-stellar-700 font-medium"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              <div className="font-medium">{network.name}</div>
              <div className="text-xs text-gray-500">{network.rpcUrl}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
