import { Errors as VeErrors } from "@bindings/ve";
import type { AppConfig } from "./contracts";
import { CallError, type ContractFailure } from "./send";

/**
 * Soroban has no revert strings: a failed contract call surfaces as `Error(Contract, #N)`, where
 * #N only has a meaning for the contract that raised it. The codes below are the Validation
 * Engine's (`Errors` in the generated bindings).
 */
const VE_HINTS: Record<number, string> = {
  1: "The caller is not permitted. For add_tx the publisher must be a registry-approved oracle; for owner-only entrypoints the signer must be the contract owner.",
  2: "A proof existed but its validity window has passed. Re-run pre-validation and send the transaction sooner.",
  3: "The proof timestamp is in the future, beyond the engine's allowed clock skew.",
  4: "A proof for this intent already exists. Proofs are single-use, so re-run pre-validation for a fresh one.",
  5: "No approved Trustline proof for this exact intent. Either pre-validation was skipped, or the proof was published for a different sender, amount or arguments than the call being made.",
  6: "The address is flagged by the sanctions oracle.",
  7: "The proof is not in a pending state, so it cannot be approved or rejected.",
  8: "The sanctions key is not configured in the registry.",
  10: "The engine's emergency stop is on: every protected call is refused until its admin resumes it.",
};

/** Error codes of the Stellar Asset Contract (the native token), built into the network. */
const TOKEN_ERRORS: Record<number, string> = {
  4: "Unauthorized: the sender did not authorize the transfer.",
  6: "AccountMissing: the account does not exist on this network; fund it first.",
  8: "NegativeAmount: the amount is negative.",
  10: "Balance: the sender's XLM balance is too low for this amount. The account must also keep its minimum reserve and pay the fees.",
};

/** Code of the Validation Engine's `NotApproved`. */
const NOT_APPROVED = 5;

/** Whether the Validation Engine refused the call for lack of a proof. */
export function isMissingProof(failure: ContractFailure | undefined, config: AppConfig): boolean {
  return failure?.contractId === config.veId && failure.code === NOT_APPROVED;
}

function describeFailure({ contractId, code }: ContractFailure, config: AppConfig): string {
  if (contractId === config.veId) {
    const name = (VeErrors as Record<number, { message: string }>)[code]?.message;
    const hint = VE_HINTS[code];
    return `Validation Engine error #${code}${name ? `, ${name}` : ""}${hint ? `: ${hint}` : ""}`;
  }
  if (contractId === config.nativeTokenId) {
    const hint = TOKEN_ERRORS[code];
    return `Native token error #${code}${hint ? `, ${hint}` : ""}`;
  }
  return `Error #${code} of contract ${contractId}`;
}

/** Turns a thrown value into something a human can act on. */
export function describeError(e: unknown, config: AppConfig): string {
  if (e instanceof CallError && e.failure) {
    const failure = describeFailure(e.failure, config);
    return e.hash ? `${e.message}. ${failure}` : failure;
  }
  return e instanceof Error ? e.message : String(e);
}
