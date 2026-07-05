# Stellar Scaffold

Production-ready boilerplate for building, testing, and deploying Soroban smart contracts with an integrated Next.js frontend.

## Overview

**Stellar Scaffold** is a comprehensive developer toolkit that eliminates configuration overhead and accelerates Soroban dApp development. Start with pre-configured smart contracts, automated deployment pipelines, and a battle-tested frontend framework—all in one unified repository.

### Why Stellar Scaffold?

- **Zero Setup** - Pre-configured Rust workspace, test environments, and CI/CD hooks
- **Sample Contracts** - Production-grade Token and Escrow contracts showcasing best practices
- **Instant Deployment** - One-command deployment to Testnet/Mainnet with automatic contract ID management
- **Frontend Ready** - Next.js dashboard with wallet integration and contract debugger
- **Type-Safe** - Full TypeScript support with auto-generated contract bindings
- **Developer Ergonomics** - Makefile shortcuts, clear documentation, and modular patterns

## Quick Start

### Prerequisites

Ensure you have the following installed:

- **Rust** (1.70+): [Install](https://rustup.rs)
- **Soroban CLI**: `cargo install soroban-cli`
- **Node.js** (18+): [Install](https://nodejs.org)

### 1. Clone & Install

```bash
git clone https://github.com/stellar/stellar-scaffold.git
cd stellar-scaffold

# Verify dependencies
make check-deps
```

### 2. Build Contracts

```bash
# Build WASM targets
make build

# Run tests
make test
```

### 3. Deploy Contracts

```bash
# Deploy to Testnet (recommended first time)
make deploy-testnet

# Or deploy to Mainnet
make deploy-mainnet
```

The deployment script automatically:
- Compiles WASM binaries
- Deploys contracts to the network
- Saves contract IDs to `.env.local`
- Generates frontend configuration

### 4. Run Frontend

```bash
# Install dependencies and start dev server
make frontend-dev

# Visit http://localhost:3000
```

## Repository Structure

```
stellar-scaffold/
├── contracts/
│   ├── custom_token/          # ERC-20 equivalent token contract
│   │   ├── src/lib.rs         # Token implementation
│   │   └── Cargo.toml
│   └── secure_escrow/         # Multi-party escrow contract
│       ├── src/lib.rs         # Escrow implementation
│       └── Cargo.toml
├── frontend/                  # Next.js 14 App Router
│   ├── src/
│   │   ├── app/               # Next.js app pages
│   │   ├── components/        # React components
│   │   ├── lib/               # Utilities (Soroban client, wallet)
│   │   └── config/            # Network & contract configuration
│   ├── package.json
│   └── tsconfig.json
├── scripts/
│   ├── deploy.sh              # Deployment automation
│   └── generate-bindings.sh   # TypeScript binding generation
├── Makefile                   # Developer workflow shortcuts
├── Cargo.toml                 # Rust workspace config
└── README.md                  # This file
```

## Smart Contracts

### Custom Token (`contracts/custom_token`)

A fully-featured ERC-20 equivalent token contract demonstrating:

- **Token Administration**: Initialization with metadata (name, symbol, decimals)
- **Balance Management**: Transfer and balance queries with authorization checks
- **Allowance System**: Approve and transfer-from operations
- **Admin Functions**: Mint and burn with authorization

**Key Methods:**
```rust
initialize(admin, name, symbol, decimals, initial_supply)
balance(holder) -> i128
transfer(from, to, amount)
approve(owner, spender, amount)
transfer_from(spender, from, to, amount)
mint(admin, to, amount)
burn(admin, from, amount)
```

**Authorization:** All state-modifying operations require `require_auth()` from the appropriate party (sender, admin, etc.), preventing replay attacks and unauthorized access.

### Secure Escrow (`contracts/secure_escrow`)

A multi-party escrow contract with arbiter approval and timeout mechanisms:

- **State Management**: Tracks escrow status (pending → approved → released or refunded)
- **Authorization Framework**: Verifies payer, payee, and arbiter identities
- **Timeout Handling**: Automatic refund eligibility after lock period expires
- **Rejection Capability**: Arbiter can reject pending escrows

**Key Methods:**
```rust
initialize(payer, payee, arbiter, amount, lock_until_ledger)
get_state() -> EscrowState
approve(arbiter)
claim(payee)
refund(payer)
reject(arbiter)
```

**Storage Design:**
- Uses **Temporary storage** for volatile escrow state (optimized for short-lived data)
- Automatically cleans up after transaction completion
- Prevents state bloat in ledger

## Frontend

### Architecture

The frontend provides:

- **Wallet Integration**: Freighter wallet connection with persistent session management
- **Network Switching**: Toggle between Testnet and Mainnet
- **Contract Debugger**: Visual form-based interface for invoking contract methods
- **Real-time Feedback**: Toast alerts for RPC errors and transaction status
- **Type Safety**: Full TypeScript support with compile-time safety

### Key Components

#### `WalletStatus`
Displays connected wallet and provides connection/disconnection controls:

```tsx
import { WalletStatus } from "@/components/WalletStatus";

export default function App() {
  return <WalletStatus onConnect={handleConnect} onDisconnect={handleDisconnect} />;
}
```

#### `ContractInteractor`
Interactive form-based contract invocation:

```tsx
import { ContractInteractor } from "@/components/ContractInteractor";

export default function DebugPage() {
  return <ContractInteractor contractType="customToken" walletAddress={userAddress} />;
}
```

#### `NetworkSwitcher`
Network environment toggle:

```tsx
import { NetworkSwitcher } from "@/components/NetworkSwitcher";

export default function App() {
  return <NetworkSwitcher onNetworkChange={handleNetworkSwitch} />;
}
```

### Configuration

Network and contract configuration is centralized in `frontend/src/config/networks.ts`:

```typescript
export const networks = {
  testnet: {
    name: "Stellar Testnet",
    networkPassphrase: "Test SDF Network ; September 2015",
    rpcUrl: "https://soroban-testnet.stellar.org",
    environment: "testnet",
  },
  mainnet: {
    name: "Stellar Public Network",
    networkPassphrase: "Public Global Stellar Network ; September 2015",
    rpcUrl: "https://soroban-mainnet.stellar.org",
    environment: "mainnet",
  },
};

export const contracts = {
  customToken: process.env.NEXT_PUBLIC_CUSTOM_TOKEN_CONTRACT_ID || "",
  secureEscrow: process.env.NEXT_PUBLIC_SECURE_ESCROW_CONTRACT_ID || "",
};
```

## Make Commands

```bash
# Build & Test
make build               # Compile WASM targets
make test                # Run contract tests
make fmt                 # Format Rust code
make lint                # Run clippy linter

# Deployment
make deploy-testnet      # Deploy to Stellar Testnet
make deploy-mainnet      # Deploy to Stellar Mainnet (with confirmation)

# Frontend
make frontend-install    # Install Node dependencies
make frontend-dev        # Start Next.js dev server (http://localhost:3000)
make frontend-build      # Build frontend for production

# Utilities
make check-deps          # Verify all required dependencies
make clean               # Remove build artifacts
make all                 # Run fmt, lint, test, and build
make help                # Display all available commands
```

## Deployment

### Testnet Deployment

```bash
make deploy-testnet
```

This script:
1. Builds WASM binaries
2. Deploys to `https://soroban-testnet.stellar.org`
3. Saves contract IDs to `frontend/.env.local`:
   ```
   NEXT_PUBLIC_CUSTOM_TOKEN_CONTRACT_ID=C...
   NEXT_PUBLIC_SECURE_ESCROW_CONTRACT_ID=C...
   NEXT_PUBLIC_SOROBAN_RPC_URL=https://soroban-testnet.stellar.org
   NEXT_PUBLIC_NETWORK=testnet
   ```
4. Frontend automatically loads these IDs

### Mainnet Deployment

```bash
make deploy-mainnet
```

⚠️ **Warning**: This deploys to the **Stellar Public Network** with real fees. Verify contracts thoroughly on Testnet first.

## Development Workflow

### Adding Custom Contracts

1. Create a new directory under `contracts/`:
   ```bash
   mkdir contracts/my_contract
   ```

2. Generate a Cargo project:
   ```bash
   cargo init --lib contracts/my_contract
   ```

3. Add to `Cargo.toml` workspace:
   ```toml
   [workspace]
   members = ["contracts/custom_token", "contracts/secure_escrow", "contracts/my_contract"]
   ```

4. Implement contract in `src/lib.rs` using Soroban SDK patterns

5. Build & test:
   ```bash
   make build
   make test
   ```

### Modifying Contract Logic

All contracts follow the same pattern:

```rust
#![no_std]
use soroban_sdk::{contract, contractimpl, Env, Address};

#[contract]
pub struct MyContract;

#[contractimpl]
impl MyContract {
    pub fn my_function(env: Env, param: i32) -> i32 {
        // Authorization checks
        // param.require_auth();  // For Address types
        
        // Business logic
        param * 2
    }
}
```

### Testing

Tests use Soroban's mock environment:

```rust
#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_function() {
        let env = Env::default();
        let result = MyContract::my_function(env, 5);
        assert_eq!(result, 10);
    }
}
```

Run tests with:
```bash
make test
```

## Security Considerations

### Authorization

Always use `require_auth()` for state-modifying operations:

```rust
// ✅ Correct - prevents unauthorized access
payer.require_auth();

// ❌ Incorrect - allows anyone to call
// (missing require_auth)
```

### Storage

- **Persistent Storage**: Use for long-lived contract state (balances, metadata)
- **Temporary Storage**: Use for volatile state that may expire (escrow states, temporary locks)

### Common Pitfalls

1. **Missing Authorization**: Always verify caller identity for sensitive operations
2. **Integer Overflow**: Use `i128` for amounts and check boundaries
3. **Storage Bloat**: Use appropriate storage types (Temporary vs Persistent)
4. **Unhandled Errors**: Propagate errors with meaningful error codes

## Testing Strategy

### Unit Tests

Test individual functions:

```bash
cargo test --lib --package custom_token
```

### Integration Tests

Test contract interactions:

```bash
cargo test --lib
```

### Property-Based Testing

Implement correctness properties:

```rust
#[test]
fn test_transfer_preserves_total_supply() {
    // Assert total supply never changes
    assert_eq!(initial_total_supply, final_total_supply);
}
```

## Troubleshooting

### "soroban-cli not found"

```bash
cargo install soroban-cli
```

### Deployment fails with "RPC error"

- Verify network connectivity
- Check RPC URL in `.env.local`
- Ensure account has XLM for fees (Testnet: use [friendbot](https://laboratory.stellar.org/#create_account))

### Frontend contract IDs empty

Run deployment:
```bash
make deploy-testnet
```

This creates `.env.local` with contract IDs.

### Transaction signing fails

- Ensure Freighter is installed: https://freighter.app
- Verify network passphrase matches in Freighter settings

## Advanced Usage

### Custom Network Configuration

Edit `frontend/src/config/networks.ts`:

```typescript
export const networks = {
  custom: {
    name: "Custom Network",
    networkPassphrase: "Your Network Passphrase",
    rpcUrl: "https://your-rpc-url",
    environment: "testnet",
  },
};
```

### XDR Type Conversion

The `soroban` library handles XDR conversion:

```typescript
import { scVal } from "@stellar/js-stellar-sdk";

const addressXdr = scVal.address(publicKey);
const numberXdr = scVal.i128(1000000);
const stringXdr = scVal.string("Hello");
```

### Batch Operations

Combine multiple contract calls in a single transaction (advanced):

```typescript
// Build multiple operations
const ops = [
  contract.call("transfer", ...args1),
  contract.call("approve", ...args2),
];

// Sign once, execute atomically
```

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit changes: `git commit -am "Add my feature"`
4. Push to branch: `git push origin feature/my-feature`
5. Open a Pull Request

## Resources

- [Stellar Developers](https://developers.stellar.org)
- [Soroban Documentation](https://developers.stellar.org/docs/smart-contracts)
- [Soroban SDK](https://github.com/stellar/rs-soroban-sdk)
- [Freighter Wallet](https://freighter.app)
- [Stellar Discord](https://discord.gg/stellardev)

## License

Stellar Scaffold is licensed under the Apache 2.0 License. See [LICENSE](LICENSE) for details.

## Support

For issues or questions:

- Open an issue on [GitHub](https://github.com/stellar/stellar-scaffold)
- Join the [Stellar Discord](https://discord.gg/stellardev)
- Check [Soroban FAQs](https://developers.stellar.org/docs/smart-contracts/getting-started)

---

**Built with ❤️ for the Stellar ecosystem**
