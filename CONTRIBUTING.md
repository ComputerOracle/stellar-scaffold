# Contributing to Stellar Scaffold

Thank you for your interest in contributing to Stellar Scaffold! This document provides guidelines and instructions for contributing to the project.

## Code of Conduct

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to Contribute

- **Report Bugs**: Submit issues for bugs or unexpected behavior
- **Suggest Features**: Open discussions for new functionality
- **Improve Documentation**: Fix typos, clarify explanations, add examples
- **Submit Code**: Fix bugs, implement features, improve tests
- **Code Review**: Provide feedback on pull requests

## Getting Started

1. **Fork the Repository**
   ```bash
   git clone https://github.com/your-username/stellar-scaffold.git
   cd stellar-scaffold
   ```

2. **Create a Feature Branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

3. **Set Up Development Environment**
   ```bash
   make check-deps
   make build
   make test
   ```

## Development Workflow

### For Contract Changes

1. Make changes in `contracts/*/src/lib.rs`
2. Add or update tests in the same file
3. Run tests: `make test`
4. Format code: `make fmt`
5. Lint code: `make lint`

### For Frontend Changes

1. Make changes in `frontend/src/`
2. Start dev server: `make frontend-dev`
3. Test in browser at `http://localhost:3000`
4. Run linter: `cd frontend && npm run lint`
5. Type check: `cd frontend && npm run type-check`

### For Deployment Scripts

1. Test locally: `bash scripts/deploy.sh testnet`
2. Verify contract IDs are saved correctly
3. Test frontend loads configuration properly

## Commit Guidelines

Follow conventional commits:

- `feat: Add new feature`
- `fix: Fix bug in contract`
- `docs: Update README`
- `refactor: Improve code structure`
- `test: Add tests for feature`
- `chore: Update dependencies`

Example:
```
feat: Add mint event logging to custom_token contract

- Emit event on successful mint operation
- Include amount and recipient in event log
- Add test for event emission

Closes #123
```

## Pull Request Process

1. **Update Documentation**
   - Update README.md if adding features
   - Add inline code comments for complex logic

2. **Ensure Tests Pass**
   ```bash
   make all  # Runs fmt, lint, test, build
   ```

3. **Create Descriptive PR**
   - Clear title: `Fix: Prevent replay attacks in escrow contract`
   - Description: What changed and why
   - Reference related issues: `Closes #123`

4. **PR Template**
   ```
   ## Description
   Brief description of changes.

   ## Motivation
   Why these changes are needed.

   ## Testing
   - [ ] Unit tests added
   - [ ] Integration tests added
   - [ ] Tested on Testnet
   - [ ] No breaking changes

   ## Checklist
   - [ ] Code follows style guidelines
   - [ ] Tests pass locally
   - [ ] Documentation updated
   - [ ] No new warnings generated
   ```

## Code Style

### Rust

- Follow [Rust Style Guide](https://doc.rust-lang.org/1.0.0/style/)
- Use `cargo fmt` for formatting
- Run `cargo clippy` for linting
- Add doc comments for public functions

Example:
```rust
/// Transfer tokens from one address to another.
/// Requires authorization from the sender.
///
/// # Arguments
/// * `env` - The Soroban environment
/// * `from` - The sender address
/// * `to` - The recipient address
/// * `amount` - The amount to transfer
pub fn transfer(
    env: Env,
    from: Address,
    to: Address,
    amount: i128,
) -> Result<(), TokenError> {
    from.require_auth();
    // ...
}
```

### TypeScript/React

- Follow [React Best Practices](https://react.dev/learn)
- Use TypeScript for type safety
- Add JSDoc comments for components
- Use meaningful variable names

Example:
```typescript
/**
 * WalletStatus Component
 * Displays current wallet connection status and provides wallet controls
 */
export function WalletStatus({ onConnect, onDisconnect }: WalletStatusProps) {
  // Component implementation
}
```

## Testing Requirements

### For Contract Changes

- Add unit tests for all public functions
- Test authorization paths
- Test error cases
- Test state transitions

Example:
```rust
#[test]
fn test_transfer_insufficient_balance() {
    let env = Env::default();
    let from = Address::random(&env);
    let to = Address::random(&env);

    // Setup: Give `from` 100 tokens
    // Action: Try to transfer 200 tokens
    // Assert: Should return InsufficientBalance error
}
```

### For Frontend Changes

- Test component rendering
- Test user interactions
- Test error states
- Verify TypeScript types compile

## Documentation

- Update README.md for user-facing changes
- Add comments for complex logic
- Update troubleshooting section if adding features
- Document new environment variables

## Security Considerations

When contributing, consider:

1. **Authorization Checks**: Always use `require_auth()` for state changes
2. **Integer Overflow**: Use proper types (`i128`) for amounts
3. **Unvalidated Input**: Validate addresses and amounts
4. **Storage Optimization**: Use appropriate storage types
5. **Error Handling**: Return meaningful error codes

## Reporting Security Issues

For security vulnerabilities, please email security@stellar.org instead of opening public issues.

## Getting Help

- **Discord**: [Stellar Developer Discord](https://discord.gg/stellardev)
- **Forum**: [Stellar Developers Forum](https://stellar.org/developers)
- **Issues**: Check existing [GitHub Issues](https://github.com/stellar/stellar-scaffold/issues)

## Recognition

Contributors will be recognized in:
- CONTRIBUTORS.md
- GitHub contributor graph
- Release notes

Thank you for contributing to Stellar Scaffold!
