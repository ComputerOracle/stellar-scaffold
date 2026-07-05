#![no_std]
use soroban_sdk::{
    contract, contractimpl, contracttype, symbol_short, Env, String, Address,
    storage::Persistent, panic_with_error,
};

// Error codes
pub const ERR_ALREADY_INIT: u32 = 1;
pub const ERR_NOT_INIT: u32 = 2;
pub const ERR_INSUFFICIENT_BALANCE: u32 = 3;
pub const ERR_UNAUTHORIZED_ADMIN: u32 = 4;
pub const ERR_ALLOWANCE_EXCEEDED: u32 = 5;
pub const ERR_NEGATIVE_AMOUNT: u32 = 6;
pub const ERR_OVERFLOW: u32 = 7;

// Data keys - use unique symbols to prevent collisions
pub struct BalanceKey;
pub struct AllowanceKey;

#[contracttype]
pub struct TokenMetadata {
    pub name: String,
    pub symbol: String,
    pub decimals: u32,
    pub total_supply: i128,
    pub admin: Address,
}

#[contract]
pub struct Token;

#[contractimpl]
impl Token {
    /// Initialize the token contract.
    pub fn initialize(
        env: Env,
        admin: Address,
        name: String,
        symbol: String,
        decimals: u32,
        initial_supply: i128,
    ) {
        // Prevent re-initialization
        if env.storage().persistent().has(&symbol_short!("init")) {
            panic_with_error!(env, ERR_ALREADY_INIT);
        }

        admin.require_auth();

        if initial_supply < 0 {
            panic_with_error!(env, ERR_NEGATIVE_AMOUNT);
        }

        let metadata = TokenMetadata {
            name,
            symbol,
            decimals,
            total_supply: initial_supply,
            admin: admin.clone(),
        };

        env.storage().persistent().set(&symbol_short!("meta"), &metadata);

        if initial_supply > 0 {
            let key = (symbol_short!("bal"), admin.clone());
            env.storage().persistent().set(&key, &initial_supply);
        }

        env.storage().persistent().set(&symbol_short!("init"), &true);
    }

    /// Get balance of an address.
    pub fn balance(env: Env, holder: Address) -> i128 {
        let key = (symbol_short!("bal"), holder);
        env.storage()
            .persistent()
            .get(&key)
            .unwrap_or(0)
    }

    /// Transfer tokens.
    pub fn transfer(env: Env, from: Address, to: Address, amount: i128) {
        from.require_auth();

        if amount <= 0 {
            panic_with_error!(env, ERR_NEGATIVE_AMOUNT);
        }

        let from_balance = Self::balance(&env, from.clone());
        if from_balance < amount {
            panic_with_error!(env, ERR_INSUFFICIENT_BALANCE);
        }

        let new_from = from_balance
            .checked_sub(amount)
            .unwrap_or_else(|| panic_with_error!(env, ERR_OVERFLOW));

        let from_key = (symbol_short!("bal"), from);
        env.storage().persistent().set(&from_key, &new_from);

        let to_balance = Self::balance(&env, to.clone());
        let new_to = to_balance
            .checked_add(amount)
            .unwrap_or_else(|| panic_with_error!(env, ERR_OVERFLOW));

        let to_key = (symbol_short!("bal"), to);
        env.storage().persistent().set(&to_key, &new_to);
    }

    /// Approve allowance.
    pub fn approve(env: Env, owner: Address, spender: Address, amount: i128) {
        owner.require_auth();

        if amount < 0 {
            panic_with_error!(env, ERR_NEGATIVE_AMOUNT);
        }

        let key = (symbol_short!("allow"), owner, spender);
        env.storage().persistent().set(&key, &amount);
    }

    /// Get allowance.
    pub fn allowance(env: Env, owner: Address, spender: Address) -> i128 {
        let key = (symbol_short!("allow"), owner, spender);
        env.storage()
            .persistent()
            .get(&key)
            .unwrap_or(0)
    }

    /// Transfer using allowance.
    pub fn transfer_from(env: Env, spender: Address, from: Address, to: Address, amount: i128) {
        spender.require_auth();

        if amount <= 0 {
            panic_with_error!(env, ERR_NEGATIVE_AMOUNT);
        }

        let allowance = Self::allowance(&env, from.clone(), spender.clone());
        if allowance < amount {
            panic_with_error!(env, ERR_ALLOWANCE_EXCEEDED);
        }

        let from_balance = Self::balance(&env, from.clone());
        if from_balance < amount {
            panic_with_error!(env, ERR_INSUFFICIENT_BALANCE);
        }

        let new_allowance = allowance
            .checked_sub(amount)
            .unwrap_or_else(|| panic_with_error!(env, ERR_OVERFLOW));

        let allow_key = (symbol_short!("allow"), from.clone(), spender);
        env.storage().persistent().set(&allow_key, &new_allowance);

        let new_from = from_balance
            .checked_sub(amount)
            .unwrap_or_else(|| panic_with_error!(env, ERR_OVERFLOW));

        let from_key = (symbol_short!("bal"), from);
        env.storage().persistent().set(&from_key, &new_from);

        let to_balance = Self::balance(&env, to.clone());
        let new_to = to_balance
            .checked_add(amount)
            .unwrap_or_else(|| panic_with_error!(env, ERR_OVERFLOW));

        let to_key = (symbol_short!("bal"), to);
        env.storage().persistent().set(&to_key, &new_to);
    }

    /// Mint tokens (admin only).
    pub fn mint(env: Env, admin: Address, to: Address, amount: i128) {
        admin.require_auth();

        if amount <= 0 {
            panic_with_error!(env, ERR_NEGATIVE_AMOUNT);
        }

        let metadata: TokenMetadata = env.storage()
            .persistent()
            .get(&symbol_short!("meta"))
            .unwrap_or_else(|| panic_with_error!(env, ERR_NOT_INIT));

        if metadata.admin != admin {
            panic_with_error!(env, ERR_UNAUTHORIZED_ADMIN);
        }

        let new_supply = metadata.total_supply
            .checked_add(amount)
            .unwrap_or_else(|| panic_with_error!(env, ERR_OVERFLOW));

        let updated = TokenMetadata {
            total_supply: new_supply,
            ..metadata
        };
        env.storage()
            .persistent()
            .set(&symbol_short!("meta"), &updated);

        let to_balance = Self::balance(&env, to.clone());
        let new_balance = to_balance
            .checked_add(amount)
            .unwrap_or_else(|| panic_with_error!(env, ERR_OVERFLOW));

        let to_key = (symbol_short!("bal"), to);
        env.storage().persistent().set(&to_key, &new_balance);
    }

    /// Burn tokens (admin only).
    pub fn burn(env: Env, admin: Address, from: Address, amount: i128) {
        admin.require_auth();

        if amount <= 0 {
            panic_with_error!(env, ERR_NEGATIVE_AMOUNT);
        }

        let metadata: TokenMetadata = env.storage()
            .persistent()
            .get(&symbol_short!("meta"))
            .unwrap_or_else(|| panic_with_error!(env, ERR_NOT_INIT));

        if metadata.admin != admin {
            panic_with_error!(env, ERR_UNAUTHORIZED_ADMIN);
        }

        let from_balance = Self::balance(&env, from.clone());
        if from_balance < amount {
            panic_with_error!(env, ERR_INSUFFICIENT_BALANCE);
        }

        let new_supply = metadata.total_supply
            .checked_sub(amount)
            .unwrap_or_else(|| panic_with_error!(env, ERR_OVERFLOW));

        let updated = TokenMetadata {
            total_supply: new_supply,
            ..metadata
        };
        env.storage()
            .persistent()
            .set(&symbol_short!("meta"), &updated);

        let new_balance = from_balance
            .checked_sub(amount)
            .unwrap_or_else(|| panic_with_error!(env, ERR_OVERFLOW));

        let from_key = (symbol_short!("bal"), from);
        env.storage().persistent().set(&from_key, &new_balance);
    }

    /// Get metadata.
    pub fn metadata(env: Env) -> TokenMetadata {
        env.storage()
            .persistent()
            .get(&symbol_short!("meta"))
            .unwrap_or_else(|| panic_with_error!(env, ERR_NOT_INIT))
    }
}
