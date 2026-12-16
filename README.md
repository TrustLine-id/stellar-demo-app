# Trustline Stellar — integration demo

> Built on [Stellar](https://stellar.org) with support from the [Stellar Community Fund](https://communityfund.stellar.org) — **SCF #44**.

This repository is a **minimal demo frontend** allowing to test the Trustline Stellar stack end-to-end. It is not a production dapp template: it wires [Freighter](https://www.freighter.app/) to Soroban contracts on testnet and mainnet, and to [`@trustline.id/websdk`](https://www.npmjs.com/package/@trustline.id/websdk) so you can walk through the full flow in a few clicks — WebSDK **pre-validation** (`trustline.validate`) followed by an on-chain call that only succeeds when a proof was published.

The UI highlights the **two contract integration patterns** supported by [`trustline-sdk`](https://github.com/TrustLine-id/stellar-sdk): embed Trustline checks directly in your contract (Payment Forwarder tab), or gate a third-party contract through a firewall without Trustline calls in the target (Trustline Firewall tab). Both tabs share the same Validation Engine instance and the same WebSDK pre-validation step.

One React + Freighter UI with **two tabs**:

| Tab | Pattern | Contract |
|-----|---------|----------|
| **Simple Counter** | Trustline Firewall integration pattern — target has no Trustline call; operate via `forward` (`public_forward` in demo) | `trustline-firewall` + `protected-counter` |
| **Payment Forwarder** | Direct SDK integration pattern — contract embeds `require_trustline_addrs` | `payment-forwarder` |

Shared Validation Engine for both.

## Quick start (try the demo)

You only need **this repository**. The demo contracts are already deployed — no Rust checkout required.

```bash
git clone https://github.com/TrustLine-id/stellar-demo-app.git
cd stellar-demo-app

npm install
npm run dev
```

Open http://localhost:5173 and pick **Testnet** or **Mainnet** in the header. Connect **Freighter**
on the same network with a funded account (for signing txs — not necessarily the original
deployer). On connection the page follows Freighter's network, and it refuses to sign while
Freighter is on the other one.

On **Mainnet** every call is a real transaction, paid in real XLM, and `pay_native` sends real XLM.

The contract ids of each network are in [`src/config/networks.json`](src/config/networks.json).
The app calls `trustline.validate` from `@trustline.id/websdk` before each on-chain action, with
the Trustline chain id of the selected network (`1` mainnet, `2` testnet).

**WebSDK:** [`@trustline.id/websdk`](https://www.npmjs.com/package/@trustline.id/websdk) ≥ 1.3.0 (Stellar support since 1.2.0, Passkey in the embedded authentication flow since 1.3.0). Low-level JSON-RPC details: [BACKEND_PREVALIDATION_API.md](BACKEND_PREVALIDATION_API.md).

## How the demo is configured, and why

This stack is deliberately **open to any visitor**. That is a design choice made so
anyone can test this demo without contacting us, and it is worth understanding before
you read anything into it.

**The policy is a pass-through.** The Trustline backend approves every well-formed request.
Nothing here screens senders, amounts or destinations. What the demo proves is the
*enforcement* half: the on-chain gate rejects any protected call that is not backed by a
fresh, matching proof. Press **Bump only** or **pay_native only** to see it refuse.

**The firewall runs with `public_forward = true`.** The Trustline Firewall normally restricts
`forward` to its owner and to registered operators. In this demo that restriction is off, so
any funded account can drive the Simple Counter tab. Without it you would need a key
we hold, and the demo would not be self-service.

**What that combination means.** `forward` relays whatever function name it is given to the
target contract, with the firewall acting as that contract's admin. In production the policy
engine is what decides which calls are acceptable. Here the policy approves everything and
`forward` is open to everyone, so a visitor can reach any entrypoint on the counter,
including `set_admin`. Someone who does that will move the counter's admin away from the
firewall and the Simple Counter tab will stop working until we redeploy.

We have accepted that trade, on Mainnet too. These are throwaway contracts holding nothing of value,
and a self-service demo is worth more than an intact counter. If the counter tab is broken
when you try it, that is what happened, and the Payment Forwarder tab will still work. Tell
us and we will redeploy.

**None of this is how a real deployment looks.** In production the policy engine is
configured per integrator, `public_forward` is false, `forward` is restricted to known
operators, and the contracts are not funded by a faucet. The security model, key custody,
replay protection and known limitations are documented in
[SECURITY.md](https://github.com/TrustLine-id/stellar-validation-engine/blob/master/SECURITY.md).

**The demo's Validation Engine is a demo instance, on Mainnet too.** Its admin, auditor and only
pauser are the single key that deployed it, which also owns the firewall. A real integration
gives these roles to a timelock and a multisig, with pausers distinct from the admin: see
[VE admin](https://github.com/TrustLine-id/stellar-validation-engine#ve-admin-admin). Trustline's
core contracts, the registry and its timelock, are the ones under on-chain governance.

## Redeploy the full stack (optional)

Use this when you want **your own** client contracts (VE instance, firewall, counter, payment forwarder), on testnet or mainnet.

That builds WASM from **stellar-sdk** (sibling). The VE WASM itself comes from Trustline’s published
[`deployments.json`](https://github.com/TrustLine-id/stellar-validation-engine/blob/master/deployments.json)
(`ve_uploads[].wasm_hash` + `registry_contract_id` for your network), read from the sibling clone unless you set `VE_WASM_HASH` and `REGISTRY_ID` yourself. The firewall deploys the Validation Engine from that WASM hash, in its own deployment, and the payment forwarder reuses it. **Only this path needs the monorepo layout** — the UI alone works with the shared stack in `src/config/networks.json`.

> **After deploy.** Register your new contract ids (firewall + payment forwarder) on
> [onboarding.trustline.id](https://onboarding.trustline.id) for the network's chain id (`2`
> testnet, `1` mainnet), put the resulting client id in `VITE_TRUSTLINE_CLIENT_ID` (`.env`),
> then map the entrypoints the tabs call: `forward(symbol,vec<>)` on the firewall and
> `pay_native(address,address,i128)` on the payment forwarder. Until then `validate` refuses the
> address (`Contract address C... is not registered on chain 2`) and both tabs stop at
> pre-validation. The shared stack in `src/config/networks.json` is already registered — use it if
> you only want the UI.

### 1. Clone repositories

Pick a parent directory (example: `~/trustline-stellar`) and clone **siblings**:

```bash
mkdir -p ~/trustline-stellar && cd ~/trustline-stellar

git clone https://github.com/TrustLine-id/stellar-demo-app.git
git clone https://github.com/TrustLine-id/stellar-sdk.git
# Not needed by deploy-client.sh if you set VE_WASM_HASH and REGISTRY_ID:
git clone https://github.com/TrustLine-id/stellar-validation-engine.git
```

Expected layout:

```text
trustline-stellar/
├── stellar-demo-app/              ← this UI + client / full-stack deploy scripts
├── stellar-sdk/                   ← payment-forwarder, trustline-firewall, protected-counter
└── stellar-validation-engine/     ← registry + TrustlineOracleVE (+ scripts/deploy-core.sh)
```

### 2. Prerequisites

- [Node.js](https://nodejs.org/) 20 or later, for the page
- [Rust](https://rustup.rs/) 1.91 or later + target `wasm32v1-none` (for the full stack, rustup installs the version pinned by `stellar-validation-engine`)
- [Stellar CLI](https://developers.stellar.org/docs/tools/cli) (`stellar`), tested with 27.1.0, the version the contract repositories pin
- `python3`, and bash 3.2 or later (the one macOS ships is enough)
- A funded Stellar identity in the CLI (example: `alice`), on the network you deploy to
- On mainnet, a Soroban RPC for the CLI's `mainnet` network (the CLI ships none)

```bash
rustup target add wasm32v1-none
stellar keys fund alice --network testnet   # testnet, if needed
# mainnet: send XLM to `stellar keys address alice`, and give the CLI an RPC:
stellar network add mainnet --rpc-url https://soroban-rpc.mainnet.stellar.gateway.fm \
  --network-passphrase "Public Global Stellar Network ; September 2015"
```

### 3. Deploy

**Client only** — from published [`deployments.json`](https://github.com/TrustLine-id/stellar-validation-engine/blob/master/deployments.json):

```bash
export STELLAR_ACCOUNT=alice
export STELLAR_NETWORK=testnet  # or mainnet (asks for confirmation: it spends real XLM)
# Default: the latest upload for the network in ../stellar-validation-engine/deployments.json. Or:
# export VE_WASM_HASH=…         # ve_uploads[].wasm_hash
# export REGISTRY_ID=C…         # ve_uploads[].registry_contract_id
./scripts/deploy-client.sh
```

**Full stack** (fresh core + client; needs sibling `stellar-validation-engine` — reads `deployments.json` after step 1):

```bash
export STELLAR_ACCOUNT=alice
export BACKEND_ORACLES=G…       # required: the address(es) that publish proofs, G…,G…
./scripts/deploy-testnet.sh
```

The full stack is testnet only: on mainnet, Trustline's core is already deployed. It creates a new
registry, and Trustline's backend publishes proofs only once it trusts that registry and its engine
hash. To try your own contracts, use **Client only**.

`deploy-client.sh` records your contract IDs for that network in `src/config/networks.json`.
Register the contracts as above, then pick the network in the page and in Freighter.

## Configuration files

| File | Purpose |
|------|---------|
| `src/config/networks.json` | Contract ids, RPC and Trustline chain id of each network (shared demo stack). Rewritten for one network by `deploy-client.sh`. |
| `.env.example` | Template for `.env`. |
| `.env` | Optional, gitignored: `VITE_TRUSTLINE_CLIENT_ID`, and an RPC per network (`VITE_RPC_URL_TESTNET`, `VITE_RPC_URL_MAINNET`). |

## Related repositories

| Repo | Role |
|------|------|
| [stellar-demo-app](https://github.com/TrustLine-id/stellar-demo-app) | This repo — React UI |
| [stellar-sdk](https://github.com/TrustLine-id/stellar-sdk) | Example contracts (client deploy) |
| [stellar-validation-engine](https://github.com/TrustLine-id/stellar-validation-engine) | Published VE WASM hashes (`deployments.json`) |

## Flows

Each tab calls `trustline.validate` via `@trustline.id/websdk` (with `VITE_TRUSTLINE_CLIENT_ID` and the selected network's `backendChainId` from `src/config/networks.json`), then executes the on-chain protocol call from Freighter. See [BACKEND_PREVALIDATION_API.md](BACKEND_PREVALIDATION_API.md) for the underlying JSON-RPC / cURL samples.

**Simple Counter tab:** WebSDK pre-validation → `forward(initiator, "bump")` (demo: `public_forward=true`, any Freighter account)
**Payment Forwarder:** WebSDK pre-validation → `pay_native(sender, sac, destination, amount)`

The Activity panel reports the outcome of each call:

- A transaction counts as sent only once it succeeded on-chain, and links to [stellar.expert](https://stellar.expert). One that fails on-chain shows as failed, with its link too.
- An error is named after the contract that raised it, since codes are only unique within a contract: `#10` is `Paused` for the Validation Engine, but a too low balance for the native token.
- **Bump only** and **pay_native only** simulate the call, without sending anything, to show that the engine refuses it without a proof. If an earlier pre-validation of the same call left its proof unused (the signature was cancelled, for example), the engine would accept the call for up to 30 minutes: the page says so.

## License

Copyright (c) 2026 [Trustline Digital Asset Ltd.](https://www.trustline.id). All rights reserved. MIT — see [LICENSE](LICENSE).
