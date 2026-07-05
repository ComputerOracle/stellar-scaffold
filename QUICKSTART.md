# Stellar Scaffold Quick Start

Get from zero to deployed contracts in 5 minutes.

## Prerequisites

Install required tools:

```bash
# macOS (using Homebrew)
brew install rustup nodejs

# Linux
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
# Then install Node.js from https://nodejs.org

# Windows (using choco)
choco install rustup.install nodejs
```

Then install Soroban CLI:

```bash
cargo install soroban-cli
```

Verify installation:

```bash
rustc --version       # Should be 1.70+
cargo --version
soroban --version
node --version        # Should be 18+
```

## 1. Clone Repository

```bash
git clone https://github.com/stellar/stellar-scaffold.git
cd stellar-scaffold
```

## 2. Build Contracts (1 minute)

```bash
make build
```

Output should show:
```
✅ Build complete. WASM artifacts in target/wasm32-unknown-unknown/release/
```

## 3. Run Tests (1 minute)

```bash
make test
```

All tests should pass ✅

## 4. Deploy to Testnet (2 minutes)

```bash
make deploy-testnet
```

This:
1. Compiles contracts
2. Deploys to Stellar Testnet
3. Saves contract IDs to `frontend/.env.local`
4. Shows configuration

Example output:
```
========================================
✅ Deployment complete!
========================================

Configuration saved to: frontend/.env.local
Frontend environment variables:
NEXT_PUBLIC_SOROBAN_RPC_URL=https://soroban-testnet.stellar.org
NEXT_PUBLIC_NETWORK=testnet
NEXT_PUBLIC_CUSTOM_TOKEN_CONTRACT_ID=CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHSC4
NEXT_PUBLIC_SECURE_ESCROW_CONTRACT_ID=CBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBHJKD
```

## 5. Start Frontend (1 minute)

```bash
make frontend-dev
```

Open browser to **http://localhost:3000**

You should see:
- Wallet connection button
- Network selector (Testnet/Mainnet)
- Contract debugger with method forms

## 6. Connect Wallet

1. Install [Freighter Wallet](https://freighter.app) browser extension
2. Create or import account
3. Switch Freighter to **Testnet**
4. Click "Connect Wallet" in dashboard
5. Approve connection in Freighter
6. Wallet shows connected ✅

## 7. Test Contract Interaction

### Transfer Tokens (Write Operation)

1. Select "Custom Token" contract
2. Click "transfer" method
3. Fill form:
   - `from`: Your wallet address (click "Auto-fill address fields")
   - `to`: Another Stellar address (or your own)
   - `amount`: 1000000 (1 token with 6 decimals)
4. Click "Invoke transfer"
5. Approve transaction in Freighter
6. Wait for confirmation
7. See result in UI ✅

### Check Balance (Read-only)

1. Click "balance" method
2. Fill `holder` address (click "Auto-fill")
3. Click "Invoke balance"
4. See result instantly (no signature needed) ✅

## Common Next Steps

### Deploy to Mainnet

⚠️ **Use with real funds only after thorough testing**

```bash
make deploy-mainnet
```

You'll get a 5-second confirmation before deployment.

### Customize Contracts

Edit contract source:

```bash
# Token contract
$EDITOR contracts/custom_token/src/lib.rs

# Escrow contract
$EDITOR contracts/secure_escrow/src/lib.rs

# Rebuild
make build
make test

# Redeploy
make deploy-testnet
```

### Add More Contracts

```bash
# Create new contract
mkdir contracts/my_new_contract
cd contracts/my_new_contract
cargo init --lib

# Add to workspace in root Cargo.toml:
# members = ["contracts/custom_token", "contracts/secure_escrow", "contracts/my_new_contract"]

# Implement contract
$EDITOR src/lib.rs

# Build and deploy
make build
make deploy-testnet
```

### Customize Frontend

```bash
$EDITOR frontend/src/app/page.tsx
$EDITOR frontend/src/components/ContractInteractor.tsx

make frontend-dev  # Auto-reloads
```

## Troubleshooting

### "soroban-cli not found"

```bash
cargo install soroban-cli
soroban --version  # Verify
```

### "Freighter not detected"

1. Install: https://freighter.app
2. Reload browser
3. Switch Freighter to Testnet

### "Contract IDs empty in frontend"

Run deployment again:

```bash
make deploy-testnet
```

Check `.env.local` was created in `frontend/` directory.

### "Transaction failed with invalid network"

Ensure Freighter is set to **Testnet** (not Mainnet).

### Build fails with WASM target not found

```bash
rustup target add wasm32-unknown-unknown
make build
```

### Frontend won't start

```bash
cd frontend
npm install  # Reinstall dependencies
npm run dev
```

## What's Deployed?

| Component | Location |
|-----------|----------|
| Custom Token Contract | Stellar Testnet |
| Secure Escrow Contract | Stellar Testnet |
| Contract IDs | `frontend/.env.local` |
| Frontend | http://localhost:3000 |

## Next Resources

- **Full Documentation**: Read [README.md](README.md)
- **Architecture Overview**: Read [ARCHITECTURE.md](ARCHITECTURE.md)
- **Contributing**: See [CONTRIBUTING.md](CONTRIBUTING.md)
- **Stellar Docs**: https://developers.stellar.org
- **Soroban Reference**: https://developers.stellar.org/docs/smart-contracts
- **Discord**: https://discord.gg/stellardev

---

**That's it! You now have:**

✅ Built smart contracts
✅ Ran tests
✅ Deployed to network
✅ Launched frontend
✅ Tested contract interaction

Happy building! 🚀
