#!/usr/bin/env bash
# Deploy a client Validation Engine + demo app contracts on testnet or mainnet, then record
# them in src/config/networks.json (the page's config for that network).
#
# Prerequisites:
#   - Trustline core already deployed on that network (registry + VE WASM upload), see
#     stellar-validation-engine/deployments.json
#   - Sibling stellar-sdk (builds the firewall, counter and payment forwarder)
#   - Stellar CLI (tested with 27.1.0), python3, bash 3.2 or later (the one macOS ships is enough)
#
# Env:
#   STELLAR_ACCOUNT   CLI identity (funded) — VE admin / firewall owner (required)
#   STELLAR_NETWORK   testnet (default) or mainnet
#   VE_WASM_HASH      uploaded TrustlineOracleVE WASM hash; default: the latest one for the network in
#                     the sibling stellar-validation-engine/deployments.json
#   REGISTRY_ID       TrustlineRegistry contract id; default: from the same entry
#   SDK               override sibling stellar-sdk path
#   VE_DIR            override sibling stellar-validation-engine path
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SDK="${SDK:-$ROOT/../stellar-sdk}"
VE_DIR="${VE_DIR:-$ROOT/../stellar-validation-engine}"
NETWORK="${STELLAR_NETWORK:-testnet}"
SOURCE="${STELLAR_ACCOUNT:?Set STELLAR_ACCOUNT to a funded stellar CLI identity}"
NETWORKS_JSON="$ROOT/src/config/networks.json"

case "$NETWORK" in
  testnet|mainnet) ;;
  *)
    echo "ERROR: unsupported STELLAR_NETWORK='$NETWORK' (expected testnet|mainnet)" >&2
    exit 1
    ;;
esac

# Default to the latest Trustline core upload for this network.
if [[ -z "${VE_WASM_HASH:-}" || -z "${REGISTRY_ID:-}" ]]; then
  if [[ ! -f "$VE_DIR/deployments.json" ]]; then
    echo "ERROR: set VE_WASM_HASH and REGISTRY_ID, or clone stellar-validation-engine next to this repo" >&2
    exit 1
  fi
  # Not mapfile, which bash 3.2 does not have
  { read -r _ve_wasm_hash; read -r _ve_registry_id; } < <(python3 - "$VE_DIR/deployments.json" "$NETWORK" <<'PY'
import json, sys
uploads = json.load(open(sys.argv[1], encoding="utf-8")).get(sys.argv[2], {}).get("ve_uploads", [])
if not uploads:
    raise SystemExit(f"No ve_uploads for {sys.argv[2]!r} in {sys.argv[1]}")
print(uploads[-1]["wasm_hash"])
print(uploads[-1]["registry_contract_id"])
PY
  )
  VE_WASM_HASH="${VE_WASM_HASH:-$_ve_wasm_hash}"
  REGISTRY_ID="${REGISTRY_ID:-$_ve_registry_id}"
fi

ADDR="$(stellar keys address "$SOURCE")"
echo "Deployer / VE admin / firewall owner: $ADDR"
echo "Network: $NETWORK"
echo "VE_WASM_HASH=$VE_WASM_HASH"
echo "REGISTRY=$REGISTRY_ID"

if [[ "$NETWORK" == mainnet ]]; then
  echo ""
  echo "Mainnet: this uploads 3 WASM and deploys 4 contracts, paid in real XLM by $ADDR."
  if [[ "${CONFIRM_MAINNET:-}" != yes ]]; then
    read -r -p "Type 'mainnet' to continue: " answer
    [[ "$answer" == mainnet ]] || { echo "Aborted."; exit 1; }
  fi
fi

strip_quotes() {
  tr -d '"'
}

if [[ ! -d "$SDK" ]]; then
  echo "ERROR: expected sibling repo at $SDK" >&2
  echo "Clone stellar-sdk next to stellar-demo-app (or set SDK=…)." >&2
  exit 1
fi

echo "==> Building demo contracts"
(cd "$SDK" && stellar contract build >/dev/null)

FW_WASM="$SDK/target/wasm32v1-none/release/trustline_firewall.wasm"
CTR_WASM="$SDK/target/wasm32v1-none/release/protected_counter.wasm"
PAY_WASM="$SDK/target/wasm32v1-none/release/payment_forwarder.wasm"

echo "==> Uploading WASM"
FW_HASH="$(stellar contract upload --wasm "$FW_WASM" --network "$NETWORK" --source-account "$SOURCE" | strip_quotes)"
CTR_HASH="$(stellar contract upload --wasm "$CTR_WASM" --network "$NETWORK" --source-account "$SOURCE" | strip_quotes)"
PAY_HASH="$(stellar contract upload --wasm "$PAY_WASM" --network "$NETWORK" --source-account "$SOURCE" | strip_quotes)"

# Counter admin must be the firewall, but firewall target must be the counter.
# Deploy counter with deployer as temporary admin, firewall with target=counter,
# then hand admin to the firewall (no Trustline, no contract-id prediction).
echo "==> Deploying Protected Counter (temporary admin=$ADDR)"
CTR_ID="$(stellar contract deploy \
  --wasm-hash "$CTR_HASH" \
  --network "$NETWORK" \
  --source-account "$SOURCE" \
  -- \
  --admin "$ADDR" | strip_quotes)"
echo "CTR=$CTR_ID"

# The firewall deploys the Validation Engine from its published WASM hash, with $ADDR as admin.
# Option<…> arguments are JSON for the Stellar CLI: a value is quoted, null is None.
echo "==> Deploying Trustline Firewall and its Validation Engine (target=counter, public_forward=true)"
FW_ID="$(stellar contract deploy \
  --wasm-hash "$FW_HASH" \
  --network "$NETWORK" \
  --source-account "$SOURCE" \
  -- \
  --target "$CTR_ID" \
  --validation-engine-wasm-hash "\"$VE_WASM_HASH\"" \
  --validation-engine null \
  --initial-owner "$ADDR" \
  --initial-operator null \
  --initial-public-forward true | strip_quotes)"
echo "FW=$FW_ID"
VE_ID="$(stellar contract invoke --id "$FW_ID" --network "$NETWORK" --source-account "$SOURCE" \
  -- validation_engine | strip_quotes)"
echo "VE=$VE_ID"

echo "==> Handing counter admin to firewall"
stellar contract invoke --id "$CTR_ID" --network "$NETWORK" --source-account "$SOURCE" -- \
  set_admin --new-admin "$FW_ID"

# The payment forwarder reuses that engine: $ADDR, its admin, sends the deployment
echo "==> Deploying Payment Forwarder (direct SDK demo, same Validation Engine)"
PAY_ID="$(stellar contract deploy \
  --wasm-hash "$PAY_HASH" \
  --network "$NETWORK" \
  --source-account "$SOURCE" \
  -- \
  --validation-engine-wasm-hash null \
  --validation-engine "\"$VE_ID\"" \
  --validation-engine-owner "$ADDR" | strip_quotes)"
echo "PAY=$PAY_ID"

NATIVE_ID="$(stellar contract id asset --asset native --network "$NETWORK" 2>/dev/null | strip_quotes || true)"
if [[ -z "${NATIVE_ID}" ]]; then
  echo "WARN: could not resolve the native SAC id; keeping nativeTokenId from networks.json"
  NATIVE_ID=""
fi
echo "NATIVE=$NATIVE_ID"

echo "==> Recording the $NETWORK contracts in $NETWORKS_JSON"
python3 - "$NETWORKS_JSON" "$NETWORK" "$REGISTRY_ID" "$VE_ID" "$FW_ID" "$CTR_ID" "$PAY_ID" "$NATIVE_ID" <<'PY'
import json, sys
path, network, registry, ve, fw, ctr, pay, native = sys.argv[1:9]
data = json.load(open(path, encoding="utf-8"))
net = data[network]
net.update(registryId=registry, veId=ve, firewallId=fw, counterId=ctr, paymentForwarderId=pay)
if native:
    net["nativeTokenId"] = native
open(path, "w", encoding="utf-8").write(json.dumps(data, indent=2) + "\n")
PY

echo ""
echo "Recorded the $NETWORK demo contracts in $NETWORKS_JSON (commit it to publish them)."
echo "Register the firewall ($FW_ID) and the payment forwarder ($PAY_ID) on onboarding.trustline.id"
echo "for Stellar $NETWORK, otherwise both tabs stop at pre-validation."
echo "Then: cd $ROOT && npm install && npm run dev, and pick $NETWORK in the page and in Freighter."
