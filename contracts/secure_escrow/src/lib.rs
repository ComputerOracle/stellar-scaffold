#![no_std]
use soroban_sdk::{
    contract, contractimpl, contracttype, Env, Address, storage::Temporary,
    panic_with_error,
};

// Error codes
pub const ERR_NOT_INIT: u32 = 1;
pub const ERR_ALREADY_INIT: u32 = 2;
pub const ERR_UNAUTHORIZED: u32 = 3;
pub const ERR_INVALID_STATE: u32 = 4;
pub const ERR_TIMEOUT_NOT_EXPIRED: u32 = 5;
pub const ERR_NEGATIVE_AMOUNT: u32 = 7;

#[contracttype]
#[derive(Clone)]
pub struct EscrowState {
    pub payer: Address,
    pub payee: Address,
    pub arbiter: Address,
    pub amount: i128,
    pub lock_until_ledger: u32,
    pub status: u32, // 0=pending, 1=approved, 2=released, 3=refunded
}

#[contract]
pub struct SecureEscrow;

#[contractimpl]
impl SecureEscrow {
    /// Initialize escrow.
    pub fn initialize(
        env: Env,
        payer: Address,
        payee: Address,
        arbiter: Address,
        amount: i128,
        lock_until_ledger: u32,
    ) {
        payer.require_auth();

        if amount <= 0 {
            panic_with_error!(env, ERR_NEGATIVE_AMOUNT);
        }

        let key = symbol_short!("escrow");
        if env.storage().temporary().has(&key) {
            panic_with_error!(env, ERR_ALREADY_INIT);
        }

        let escrow = EscrowState {
            payer,
            payee,
            arbiter,
            amount,
            lock_until_ledger,
            status: 0,
        };

        env.storage().temporary().set(&key, &escrow);
    }

    /// Get escrow state.
    pub fn get_state(env: Env) -> EscrowState {
        let key = symbol_short!("escrow");
        env.storage()
            .temporary()
            .get(&key)
            .unwrap_or_else(|| panic_with_error!(env, ERR_NOT_INIT))
    }

    /// Arbiter approves escrow.
    pub fn approve(env: Env, arbiter: Address) {
        arbiter.require_auth();

        let key = symbol_short!("escrow");
        let mut escrow: EscrowState = env.storage()
            .temporary()
            .get(&key)
            .unwrap_or_else(|| panic_with_error!(env, ERR_NOT_INIT));

        if escrow.arbiter != arbiter {
            panic_with_error!(env, ERR_UNAUTHORIZED);
        }

        if escrow.status != 0 {
            panic_with_error!(env, ERR_INVALID_STATE);
        }

        escrow.status = 1;
        env.storage().temporary().set(&key, &escrow);
    }

    /// Payee claims funds.
    pub fn claim(env: Env, payee: Address) {
        payee.require_auth();

        let key = symbol_short!("escrow");
        let mut escrow: EscrowState = env.storage()
            .temporary()
            .get(&key)
            .unwrap_or_else(|| panic_with_error!(env, ERR_NOT_INIT));

        if escrow.payee != payee {
            panic_with_error!(env, ERR_UNAUTHORIZED);
        }

        if escrow.status != 1 {
            panic_with_error!(env, ERR_INVALID_STATE);
        }

        escrow.status = 2;
        env.storage().temporary().set(&key, &escrow);
    }

    /// Payer refunds (after timeout).
    pub fn refund(env: Env, payer: Address) {
        payer.require_auth();

        let key = symbol_short!("escrow");
        let mut escrow: EscrowState = env.storage()
            .temporary()
            .get(&key)
            .unwrap_or_else(|| panic_with_error!(env, ERR_NOT_INIT));

        if escrow.payer != payer {
            panic_with_error!(env, ERR_UNAUTHORIZED);
        }

        let current_ledger = env.ledger().sequence();
        if current_ledger <= escrow.lock_until_ledger {
            panic_with_error!(env, ERR_TIMEOUT_NOT_EXPIRED);
        }

        if escrow.status != 0 {
            panic_with_error!(env, ERR_INVALID_STATE);
        }

        escrow.status = 3;
        env.storage().temporary().set(&key, &escrow);
    }

    /// Arbiter rejects escrow.
    pub fn reject(env: Env, arbiter: Address) {
        arbiter.require_auth();

        let key = symbol_short!("escrow");
        let mut escrow: EscrowState = env.storage()
            .temporary()
            .get(&key)
            .unwrap_or_else(|| panic_with_error!(env, ERR_NOT_INIT));

        if escrow.arbiter != arbiter {
            panic_with_error!(env, ERR_UNAUTHORIZED);
        }

        if escrow.status != 0 {
            panic_with_error!(env, ERR_INVALID_STATE);
        }

        escrow.status = 3;
        env.storage().temporary().set(&key, &escrow);
    }
}

use soroban_sdk::symbol_short;
