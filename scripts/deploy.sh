#!/bin/bash

# Deployment script for Stellar Scaffold contracts
# Usage: ./scripts/deploy.sh [testnet|mainnet]

set -e

NETWORK=${1:-testnet}
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# Configuration
CUSTOM_TOKEN_WASM="$PROJECT_ROOT/target/wasm32-unknown-unknown/release/custom_token.wasm"
SECURE_ESCROW_WASM="$PROJECT_ROOT/target/wasm32-unknown-unknown/release/secure_escrow.wasm"
ENV_FILE="$PROJECT_ROOT/frontend/.env.local"

# RPC endpoints
if [ "$NETWORK" == "testnet" ]; then
    RPC_URL="https://soroban-testnet.stellar.org"
    NETWORK_PASSPHRASE="Test SDF Network ; September 2015"
elif [ "$NETWORK" == "mainnet" ]; then
    RPC_URL="https://soroban-mainnet.stellar.org"
    NETWORK_PASSPHRASE="Public Global Stellar Network ; September 2015"
else
    echo "❌ Invalid network. Use 'testnet' or 'mainnet'"
    exit 1
fi

echo "=========================================="
echo "Stellar Scaffold Deployment"
echo "=========================================="
echo "Network: $NETWORK"
echo "RPC URL: $RPC_URL"
echo ""

# Verify WASM files exist
if [ ! -f "$CUSTOM_TOKEN_WASM" ]; then
    echo "❌ Error: custom_token.wasm not found at $CUSTOM_TOKEN_WASM"
    echo "Please run 'make build' first"
    exit 1
fi

if [ ! -f "$SECURE_ESCROW_WASM" ]; then
    echo "❌ Error: secure_escrow.wasm not found at $SECURE_ESCROW_WASM"
    echo "Please run 'make build' first"
    exit 1
fi

echo "✅ WASM artifacts verified"
echo ""

# Function to deploy a contract and save its ID
deploy_contract() {
    local name=$1
    local wasm_file=$2
    local env_var=$3

    echo "Deploying $name contract..."
    
    # Deploy and capture contract ID
    local contract_id=$(soroban contract deploy \
        --wasm "$wasm_file" \
        --source-account default \
        --rpc-url "$RPC_URL" \
        --network-passphrase "$NETWORK_PASSPHRASE" \
        2>&1 | grep -oP '(?<=ID: )[^[:space:]]*' | head -n1)

    if [ -z "$contract_id" ]; then
        echo "❌ Failed to deploy $name contract"
        exit 1
    fi

    echo "✅ $name deployed: $contract_id"
    echo "$env_var=$contract_id" >> "$ENV_FILE"
    
    return 0
}

# Create or clear env file
if [ ! -d "$(dirname "$ENV_FILE")" ]; then
    mkdir -p "$(dirname "$ENV_FILE")"
fi
> "$ENV_FILE"

# Add network configuration
echo "NEXT_PUBLIC_SOROBAN_RPC_URL=$RPC_URL" >> "$ENV_FILE"
echo "NEXT_PUBLIC_NETWORK=$NETWORK" >> "$ENV_FILE"
echo "NEXT_PUBLIC_NETWORK_PASSPHRASE=$NETWORK_PASSPHRASE" >> "$ENV_FILE"
echo "" >> "$ENV_FILE"

# Deploy contracts
deploy_contract "custom_token" "$CUSTOM_TOKEN_WASM" "NEXT_PUBLIC_CUSTOM_TOKEN_CONTRACT_ID"
deploy_contract "secure_escrow" "$SECURE_ESCROW_WASM" "NEXT_PUBLIC_SECURE_ESCROW_CONTRACT_ID"

echo ""
echo "=========================================="
echo "✅ Deployment complete!"
echo "=========================================="
echo ""
echo "Configuration saved to: $ENV_FILE"
echo "Frontend environment variables:"
grep "NEXT_PUBLIC" "$ENV_FILE"
echo ""
echo "Next steps:"
echo "1. Update your .env.local if running frontend locally"
echo "2. Start frontend: make frontend-dev"
echo "3. Test contracts via Contract Debugger UI"
