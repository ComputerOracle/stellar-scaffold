# Stellar Scaffold Architecture

Comprehensive overview of the repository structure, design patterns, and architectural decisions.

## Table of Contents

1. [High-Level Architecture](#high-level-architecture)
2. [Smart Contract Design](#smart-contract-design)
3. [Frontend Architecture](#frontend-architecture)
4. [Data Flow](#data-flow)
5. [Storage Patterns](#storage-patterns)
6. [Security Model](#security-model)

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Web Browser (User)                       │
│  ┌──────────────────────────────────────────────────────┐   │
│  │       Next.js Frontend (TypeScript/React)            │   │
│  │  • Wallet Integration (Freighter)                    │   │
│  │  • Contract Interaction UI (Contract Debugger)       │   │
│  │  • Network Switching                                 │   │
│  └────────────────────┬─────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                        │
                        │ HTTPS
                        │
        ┌───────────────┼───────────────┐
        │               │               │
┌───────▼────┐  ┌──────▼──────┐  ┌────▼────────────┐
│  Freighter │  │  Soroban RPC │  │  Stellar Horizon │
│   Wallet   │  │   Endpoints  │  │    (Ledger)      │
└────────────┘  └──────┬───────┘  └──────────────────┘
                       │
                       │ Soroban Contract Calls
                       │
        ┌──────────────┴──────────────┐
        │                             │
┌───────▼──────────┐    ┌────────────▼────────────┐
│  Custom Token    │    │    Secure Escrow        │
│  Contract (WASM) │    │  Contract (WASM)        │
└──────────────────┘    └─────────────────────────┘
```

## Smart Contract Design

### Workspace Structure

```
contracts/
├── custom_token/
│   ├── Cargo.toml           # Package manifest
│   └── src/
│       └── lib.rs           # Token implementation
├── secure_escrow/
│   ├── Cargo.toml           # Package manifest
│   └── src/
│       └── lib.rs           # Escrow implementation
```

### Contract Anatomy

Each contract follows this pattern:

```rust
#![no_std]  // No standard library (WASM constraint)

use soroban_sdk::*;

// Error types
#[derive(Copy, Clone, Debug, PartialEq, Eq)]
#[repr(u32)]
pub enum ContractError {
    ErrorVariant1 = 1,
    ErrorVariant2 = 2,
}

// State structures (serializable)
#[contracttype]
pub struct StateStructure {
    field1: Type1,
    field2: Type2,
}

// Contract definition
#[contract]
pub struct MyContract;

#[contractimpl]
impl MyContract {
    /// Public function callable via RPC
    pub fn function_name(env: Env, param1: Type1) -> Result<ReturnType, ContractError> {
        // Authorization (if needed)
        param1.require_auth();

        // Business logic
        // Storage operations
        
        Ok(result)
    }
}

// Unit tests
#[cfg(test)]
mod tests {
    use super::*;
    
    #[test]
    fn test_scenario() {
        // Test code
    }
}
```

### Custom Token Contract Design

**Purpose**: Demonstrates a fully-featured ERC-20 equivalent token

**Key Components**:

1. **Metadata Storage** (Persistent)
   ```rust
   struct TokenMetadata {
       name: String,
       symbol: String,
       decimals: u32,
       total_supply: i128,
       admin: Address,
   }
   ```

2. **Balance Ledger** (Persistent, keyed by address)
   ```
   Key: Address → Value: i128 (balance)
   ```

3. **Allowances** (Persistent, keyed by owner + spender)
   ```
   Key: (owner, spender) → Value: i128 (approved amount)
   ```

**Authorization Model**:
- `initialize()`: Requires admin authorization
- `transfer()`: Requires sender authorization
- `approve()`: Requires owner authorization
- `transfer_from()`: Requires spender authorization
- `mint()`/`burn()`: Requires admin authorization

**State Transitions**:
```
Initialize (set metadata, initial balances)
    ↓
Transfer / Approve (modify balances/allowances)
    ↓
Optional: Mint/Burn (admin operations)
```

### Secure Escrow Contract Design

**Purpose**: Multi-party escrow with arbiter approval and timeout mechanisms

**Key Components**:

1. **Escrow State** (Temporary)
   ```rust
   struct EscrowState {
       payer: Address,
       payee: Address,
       arbiter: Address,
       amount: i128,
       lock_until_ledger: u32,
       status: u32,  // 0=pending, 1=approved, 2=released, 3=refunded
   }
   ```

**State Machine**:
```
Pending (0)
    ├─→ Approved (1) → Released (2) [via claim()]
    ├─→ Refunded (3) [via reject() or refund() after timeout]
```

**Authorization Model**:
- `initialize()`: Requires payer authorization
- `approve()`: Requires arbiter authorization
- `claim()`: Requires payee authorization
- `refund()`: Requires payer authorization (must pass time check)
- `reject()`: Requires arbiter authorization

**Why Temporary Storage**?
- Escrow states are short-lived
- Automatically cleaned up after contract execution
- Reduces ledger bloat for repeated operations
- Optimized for frequently-accessed volatile data

## Frontend Architecture

### Directory Structure

```
frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx           # Root layout
│   │   ├── page.tsx             # Home/Dashboard page
│   │   └── globals.css          # Global styles
│   ├── components/
│   │   ├── WalletStatus.tsx      # Wallet UI
│   │   ├── ContractInteractor.tsx # Contract debugger
│   │   └── NetworkSwitcher.tsx   # Network selection
│   ├── config/
│   │   └── networks.ts          # Network configurations
│   ├── lib/
│   │   ├── soroban.ts           # Soroban RPC client
│   │   └── wallet.ts            # Wallet utilities
│   ├── next.config.js
│   ├── tailwind.config.js
│   └── tsconfig.json
├── public/
├── package.json
└── .eslintrc.json
```

### Component Architecture

#### `WalletStatus` Component

**Responsibilities**:
- Display connected wallet
- Provide connection/disconnection UI
- Manage wallet session persistence
- Handle Freighter errors gracefully

**State Management**:
- `account`: Connected wallet info
- `isLoading`: Connection in progress
- `error`: Connection error message

**Storage**: localStorage for persistent session

#### `ContractInteractor` Component

**Responsibilities**:
- Display available contract methods
- Provide form UI for method parameters
- Handle method invocation
- Display results/errors

**Method Types**:
- **Read** (blue): No authorization required
- **Write** (orange): Requires wallet signature

**Features**:
- Auto-fill address fields with connected wallet
- Parameter type validation
- Result formatting and error handling
- XDR type conversion

#### `NetworkSwitcher` Component

**Responsibilities**:
- Display current network
- Allow switching between networks
- Update RPC endpoints dynamically

**Networks Supported**:
- Stellar Testnet
- Stellar Mainnet

### Configuration Layer

**`frontend/src/config/networks.ts`**:

```typescript
export interface NetworkConfig {
  name: string;
  networkPassphrase: string;
  rpcUrl: string;
  horizonUrl: string;
  environment: "testnet" | "mainnet";
}

export const contracts = {
  customToken: process.env.NEXT_PUBLIC_CUSTOM_TOKEN_CONTRACT_ID,
  secureEscrow: process.env.NEXT_PUBLIC_SECURE_ESCROW_CONTRACT_ID,
};
```

### Utility Layers

**`frontend/src/lib/soroban.ts`**:
- `SorobanClient` class for RPC operations
- Helper functions for type conversion
- Token formatting utilities

**`frontend/src/lib/wallet.ts`**:
- Freighter wallet detection
- Wallet connection logic
- Address validation helpers
- Transaction signing utilities

## Data Flow

### Wallet Connection Flow

```
User clicks "Connect Wallet"
    ↓
WalletStatus checks Freighter availability
    ↓
Calls Freighter.getPublicKey()
    ↓
Stores account in state + localStorage
    ↓
Triggers onConnect callback
    ↓
ContractInteractor updates with wallet address
```

### Contract Invocation Flow (Read-only)

```
User selects contract method
    ↓
User fills form parameters
    ↓
User clicks "Invoke"
    ↓
ContractInteractor validates required params
    ↓
Converts values to Soroban XDR types
    ↓
Calls SorobanClient.invokeReadOnly()
    ↓
RPC server executes contract function
    ↓
Returns result (deserialized)
    ↓
Displays result in UI
```

### Contract Invocation Flow (Write)

```
User fills form + connected to wallet
    ↓
User clicks "Invoke"
    ↓
Validate parameters
    ↓
Build transaction envelope
    ↓
Request wallet signature from Freighter
    ↓
User approves in wallet extension
    ↓
Wallet returns signed transaction
    ↓
Submit to RPC via SorobanClient.submitTransaction()
    ↓
RPC includes in network
    ↓
Poll for transaction status
    ↓
Display status in UI
```

## Storage Patterns

### Persistent Storage

**Use for**: Long-lived contract state

**Examples**:
- Token balances
- Token metadata
- Allowances
- Contract configuration

**Pattern**:
```rust
// Store
env.storage().persistent().set(&key, &value);

// Retrieve
let value: Type = env.storage()
    .persistent()
    .get(&key)
    .unwrap_or_default();
```

### Temporary Storage

**Use for**: Short-lived, transaction-scoped state

**Examples**:
- Escrow states
- Temporary locks
- Transaction-specific data

**Pattern**:
```rust
// Store
env.storage().temporary().set(&key, &value);

// Retrieve
let value: Type = env.storage()
    .temporary()
    .get(&key)
    .ok_or(ContractError::NotFound)?;
```

**Why Temporary?**
- Automatically expires (TTL)
- Not persisted to ledger long-term
- Reduces storage overhead
- Optimized for volatile access patterns

## Security Model

### Authorization Framework

**Pattern**: All state-modifying operations require explicit authorization

```rust
// ✅ Correct
pub fn transfer(from: Address, to: Address, amount: i128) {
    from.require_auth();  // Verify caller is 'from'
    // Transfer logic
}

// ❌ Incorrect (vulnerable)
pub fn transfer(from: Address, to: Address, amount: i128) {
    // Missing from.require_auth()
    // Anyone can transfer on behalf of 'from'
}
```

### Replay Attack Prevention

**Soroban Mechanism**: Transaction sequence numbers

- Each transaction has unique sequence number
- Cannot be replayed (network rejects duplicate sequence)
- Verified by `require_auth()`

### State Transition Validation

**Pattern**: Verify state before modifications

```rust
// ✅ Correct
let mut escrow: EscrowState = get_escrow()?;
if escrow.status != 0 {  // Only pending can be approved
    return Err(EscrowError::InvalidState);
}
escrow.status = 1;
save_escrow(escrow);
```

### Type Safety

**Leverage**: Strong typing prevents categories of bugs

```rust
// Amount stored as i128 (prevents overflow in most cases)
let balance: i128 = 1_000_000;  // Type-safe

// Status as u32 enum (prevents invalid values)
#[repr(u32)]
pub enum Status {
    Pending = 0,
    Approved = 1,
}
```

### Input Validation

**Pattern**: Validate before use

```rust
// ✅ Validate address
if !is_valid_address(&address) {
    return Err(ContractError::InvalidAddress);
}

// ✅ Validate amount
if amount <= 0 {
    return Err(ContractError::InvalidAmount);
}
```

## Deployment Architecture

### Build Pipeline

```
Source (Rust)
    ↓ cargo build --target wasm32-unknown-unknown
Compiled WASM
    ↓ soroban contract deploy
Deployed Contract
    ↓ Return contract ID
Stored in .env.local
    ↓ Frontend reads
Ready for use
```

### Contract ID Management

```
Deploy custom_token → Returns ID (C...)
    ↓
Save to NEXT_PUBLIC_CUSTOM_TOKEN_CONTRACT_ID

Deploy secure_escrow → Returns ID (C...)
    ↓
Save to NEXT_PUBLIC_SECURE_ESCROW_CONTRACT_ID

Frontend loads from environment
    ↓
Uses for method invocations
```

## Performance Considerations

### Contract Optimization

1. **WASM Size**: Use release builds with optimization
2. **Storage Access**: Minimize ledger reads
3. **Computation**: Avoid complex algorithms in contracts

### Frontend Optimization

1. **Lazy Loading**: Load components on demand
2. **Memoization**: Cache RPC results where appropriate
3. **Batching**: Combine operations when possible

## Extensibility Points

### Adding New Contracts

1. Create directory under `contracts/`
2. Add to workspace `Cargo.toml`
3. Implement contract in `src/lib.rs`
4. Deploy using `make deploy-testnet`
5. Add to `ContractInteractor` method definitions

### Adding New Frontend Pages

1. Create `.tsx` file in `frontend/src/app/`
2. Implement React component
3. Link from navigation
4. Use existing components for consistency

### Adding New Networks

1. Add to `networks` object in `frontend/src/config/networks.ts`
2. Ensure RPC URL is valid
3. Deploy contracts to new network
4. Update network passphrase
