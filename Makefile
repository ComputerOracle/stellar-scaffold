.PHONY: build test deploy clean help check-deps

SOROBAN_CLI := $(shell command -v soroban 2> /dev/null)
RUST_VERSION := $(shell rustc --version 2> /dev/null)
NODE_VERSION := $(shell node --version 2> /dev/null)

## help: Display available make commands
help:
	@echo "Stellar Scaffold - Developer Workflow Commands"
	@echo "=============================================="
	@echo ""
	@echo "Contracts:"
	@echo "  make build         - Build all Soroban contracts (WASM)"
	@echo "  make test          - Run all contract tests"
	@echo "  make clean         - Remove build artifacts"
	@echo ""
	@echo "Deployment:"
	@echo "  make deploy-testnet    - Deploy contracts to Stellar Testnet"
	@echo "  make deploy-mainnet    - Deploy contracts to Stellar Mainnet"
	@echo ""
	@echo "Frontend:"
	@echo "  make frontend-install  - Install frontend dependencies"
	@echo "  make frontend-dev      - Start frontend development server"
	@echo "  make frontend-build    - Build frontend for production"
	@echo ""
	@echo "Utilities:"
	@echo "  make check-deps    - Verify all required dependencies"
	@echo "  make fmt           - Format Rust code"
	@echo "  make lint          - Lint Rust code"
	@echo ""

## check-deps: Verify required tools are installed
check-deps:
	@echo "Checking dependencies..."
	@if [ -z "$(SOROBAN_CLI)" ]; then \
		echo "❌ soroban-cli not found. Install with: cargo install soroban-cli"; \
		exit 1; \
	fi
	@if [ -z "$(RUST_VERSION)" ]; then \
		echo "❌ Rust not found. Install from: https://rustup.rs"; \
		exit 1; \
	fi
	@if [ -z "$(NODE_VERSION)" ]; then \
		echo "❌ Node.js not found. Install from: https://nodejs.org"; \
		exit 1; \
	fi
	@echo "✅ Soroban CLI: $(shell soroban --version)"
	@echo "✅ Rust: $(RUST_VERSION)"
	@echo "✅ Node.js: $(NODE_VERSION)"

## build: Build all Soroban contracts as WASM
build: check-deps
	@echo "Building Soroban contracts..."
	cargo build --target wasm32-unknown-unknown --release
	@echo "✅ Build complete. WASM artifacts in target/wasm32-unknown-unknown/release/"

## test: Run all contract tests
test: check-deps
	@echo "Running contract tests..."
	cargo test --lib
	@echo "✅ Tests passed"

## fmt: Format Rust code
fmt:
	@echo "Formatting Rust code..."
	cargo fmt --all
	@echo "✅ Formatting complete"

## lint: Lint Rust code with clippy
lint: check-deps
	@echo "Running clippy linter..."
	cargo clippy --all-targets -- -D warnings
	@echo "✅ Linting complete"

## clean: Remove build artifacts
clean:
	@echo "Cleaning build artifacts..."
	cargo clean
	rm -f frontend/.env.local
	@echo "✅ Clean complete"

## deploy-testnet: Deploy contracts to Stellar Testnet
deploy-testnet: build check-deps
	@echo "Deploying to Stellar Testnet..."
	@bash scripts/deploy.sh testnet
	@echo "✅ Testnet deployment complete"

## deploy-mainnet: Deploy contracts to Stellar Mainnet
deploy-mainnet: build check-deps
	@echo "⚠️  Deploying to Stellar Mainnet"
	@echo "Press Ctrl+C to cancel, or wait 5 seconds to continue..."
	@sleep 5
	@bash scripts/deploy.sh mainnet
	@echo "✅ Mainnet deployment complete"

## frontend-install: Install frontend dependencies
frontend-install:
	@echo "Installing frontend dependencies..."
	cd frontend && npm install
	@echo "✅ Frontend dependencies installed"

## frontend-dev: Start frontend development server
frontend-dev: frontend-install
	@echo "Starting frontend development server..."
	cd frontend && npm run dev

## frontend-build: Build frontend for production
frontend-build: frontend-install
	@echo "Building frontend..."
	cd frontend && npm run build
	@echo "✅ Frontend build complete"

## all: Build, test, and prepare for deployment
all: fmt lint test build
	@echo "✅ All checks passed, ready for deployment"
