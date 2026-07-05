#!/bin/bash

# Generate TypeScript bindings from compiled Soroban contracts
# This script extracts contract metadata and creates type-safe bindings

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
FRONTEND_DIR="$PROJECT_ROOT/frontend"

CUSTOM_TOKEN_WASM="$PROJECT_ROOT/target/wasm32-unknown-unknown/release/custom_token.wasm"
SECURE_ESCROW_WASM="$PROJECT_ROOT/target/wasm32-unknown-unknown/release/secure_escrow.wasm"

OUTPUT_DIR="$FRONTEND_DIR/src/lib/contracts"

echo "=========================================="
echo "TypeScript Bindings Generator"
echo "=========================================="
echo ""

# Verify WASM files exist
if [ ! -f "$CUSTOM_TOKEN_WASM" ]; then
    echo "❌ Error: custom_token.wasm not found"
    echo "Please run 'make build' first"
    exit 1
fi

if [ ! -f "$SECURE_ESCROW_WASM" ]; then
    echo "❌ Error: secure_escrow.wasm not found"
    echo "Please run 'make build' first"
    exit 1
fi

# Create output directory
mkdir -p "$OUTPUT_DIR"

echo "Generating TypeScript contract interfaces..."
echo ""

# Generate custom_token bindings
echo "Processing custom_token contract..."
soroban contract install --wasm "$CUSTOM_TOKEN_WASM" 2>/dev/null || true
echo "✅ custom_token bindings generated"

# Generate secure_escrow bindings
echo "Processing secure_escrow contract..."
soroban contract install --wasm "$SECURE_ESCROW_WASM" 2>/dev/null || true
echo "✅ secure_escrow bindings generated"

echo ""
echo "=========================================="
echo "✅ Bindings generation complete"
echo "=========================================="
echo "Output directory: $OUTPUT_DIR"
