import { Buffer } from "buffer";
import { Address } from "@stellar/stellar-sdk";
import {
  AssembledTransaction,
  Client as ContractClient,
  ClientOptions as ContractClientOptions,
  MethodOptions,
  Result,
  Spec as ContractSpec,
} from "@stellar/stellar-sdk/contract";
import type {
  u32,
  i32,
  u64,
  i64,
  u128,
  i128,
  u256,
  i256,
  Option,
  Timepoint,
  Duration,
} from "@stellar/stellar-sdk/contract";
export * from "@stellar/stellar-sdk";
export * as contract from "@stellar/stellar-sdk/contract";
export * as rpc from "@stellar/stellar-sdk/rpc";

if (typeof window !== "undefined") {
  //@ts-ignore Buffer exists
  window.Buffer = window.Buffer || Buffer;
}




/**
 * Validation mode included in the intent hash domain.
 * 
 * Only [`ValidationMode::Dapp`] is supported for now. Additional modes may be
 * added later without changing the hashing scheme.
 */
export enum ValidationMode {
  Dapp = 0,
}

export const Errors = {
  1: {message:"Unauthorized"},
  2: {message:"ValidationExpired"},
  3: {message:"ValidationTooEarly"},
  4: {message:"AlreadySubmitted"},
  5: {message:"NotApproved"},
  6: {message:"Sanctioned"},
  7: {message:"NotPending"},
  8: {message:"SanctionsKeyUnknown"},
  9: {message:"InvalidConfiguration"},
  /**
   * The engine is paused: every check fails and no proof can be published.
   */
  10: {message:"Paused"},
  /**
   * `unpause` on an engine that is not paused.
   */
  11: {message:"NotPaused"},
  /**
   * No admin transfer is pending.
   */
  12: {message:"NoPendingAdmin"},
  /**
   * The admin transfer delay has not elapsed yet.
   */
  13: {message:"AdminTransferNotReady"}
}

/**
 * Transaction validation states.
 */
export enum TxState {
  Approved = 0,
  Rejected = 1,
  Expired = 2,
  Pending = 3,
  Unknown = 4,
}


/**
 * An admin transfer waiting for the new admin to accept it.
 */
export interface PendingAdmin {
  /**
 * Ledger timestamp from which `accept_admin_transfer` succeeds.
 */
accept_after: u64;
  new_admin: string;
}


/**
 * A change of the admin transfer delay scheduled by `change_admin_transfer_delay`.
 */
export interface PendingAdminDelay {
  /**
 * Ledger timestamp from which `new_delay` applies.
 */
effect_after: u64;
  new_delay: u64;
}


















export interface Client {
  /**
   * Construct and simulate a admin transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  admin: (options?: MethodOptions) => Promise<AssembledTransaction<string>>

  /**
   * Construct and simulate a pause transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Fail-closed emergency stop, by a pauser (see `ve_core::pause`).
   */
  pause: ({pauser}: {pauser: string}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a add_tx transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  add_tx: ({oracle, id, policy_hash, timestamp, approval_required}: {oracle: string, id: Buffer, policy_hash: Buffer, timestamp: u64, approval_required: boolean}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a paused transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  paused: (options?: MethodOptions) => Promise<AssembledTransaction<boolean>>

  /**
   * Construct and simulate a pausers transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  pausers: (options?: MethodOptions) => Promise<AssembledTransaction<Array<string>>>

  /**
   * Construct and simulate a unpause transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Lift the emergency stop (admin only).
   */
  unpause: (options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a upgrade transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  upgrade: ({new_wasm_hash}: {new_wasm_hash: Buffer}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a version transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  version: (options?: MethodOptions) => Promise<AssembledTransaction<u32>>

  /**
   * Construct and simulate a registry transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  registry: (options?: MethodOptions) => Promise<AssembledTransaction<string>>

  /**
   * Construct and simulate a is_pauser transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  is_pauser: ({account}: {account: string}, options?: MethodOptions) => Promise<AssembledTransaction<boolean>>

  /**
   * Construct and simulate a set_auditor transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  set_auditor: ({new_auditor}: {new_auditor: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a get_tx_state transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  get_tx_state: ({sender, id, addresses}: {sender: string, id: Buffer, addresses: Array<string>}, options?: MethodOptions) => Promise<AssembledTransaction<TxState>>

  /**
   * Construct and simulate a grant_pauser transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  grant_pauser: ({account}: {account: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a pending_admin transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  pending_admin: (options?: MethodOptions) => Promise<AssembledTransaction<Option<PendingAdmin>>>

  /**
   * Construct and simulate a revoke_pauser transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  revoke_pauser: ({account}: {account: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a check_status_adv transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  check_status_adv: ({protocol, mode, sender, value, data, addresses}: {protocol: string, mode: ValidationMode, sender: string, value: i128, data: Buffer, addresses: Array<string>}, options?: MethodOptions) => Promise<AssembledTransaction<boolean>>

  /**
   * Construct and simulate a compute_intent_id transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  compute_intent_id: ({mode, sender, protocol, value, data}: {mode: ValidationMode, sender: string, protocol: string, value: i128, data: Buffer}, options?: MethodOptions) => Promise<AssembledTransaction<Buffer>>

  /**
   * Construct and simulate a require_trustline transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  require_trustline: ({protocol, sender, value, data}: {protocol: string, sender: string, value: i128, data: Buffer}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a check_status_addrs transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  check_status_addrs: ({protocol, sender, value, data, addresses}: {protocol: string, sender: string, value: i128, data: Buffer, addresses: Array<string>}, options?: MethodOptions) => Promise<AssembledTransaction<boolean>>

  /**
   * Construct and simulate a admin_transfer_delay transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  admin_transfer_delay: (options?: MethodOptions) => Promise<AssembledTransaction<u64>>

  /**
   * Construct and simulate a approve_or_reject_tx transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  approve_or_reject_tx: ({id, decision}: {id: Buffer, decision: boolean}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a begin_admin_transfer transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Start handing the engine over; `new_admin` accepts after `admin_transfer_delay()` (3 days initially).
   */
  begin_admin_transfer: ({new_admin}: {new_admin: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a accept_admin_transfer transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Signed by the new admin, once the delay has passed.
   */
  accept_admin_transfer: (options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a cancel_admin_transfer transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  cancel_admin_transfer: (options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a require_trustline_adv transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  require_trustline_adv: ({protocol, mode, sender, value, data, addresses}: {protocol: string, mode: ValidationMode, sender: string, value: i128, data: Buffer, addresses: Array<string>}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a check_trustline_status transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  check_trustline_status: ({protocol, sender, value, data}: {protocol: string, sender: string, value: i128, data: Buffer}, options?: MethodOptions) => Promise<AssembledTransaction<boolean>>

  /**
   * Construct and simulate a require_trustline_addrs transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  require_trustline_addrs: ({protocol, sender, value, data, addresses}: {protocol: string, sender: string, value: i128, data: Buffer, addresses: Array<string>}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a sanctions_oracle_enabled transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  sanctions_oracle_enabled: (options?: MethodOptions) => Promise<AssembledTransaction<boolean>>

  /**
   * Construct and simulate a trustline_oracle_enabled transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  trustline_oracle_enabled: (options?: MethodOptions) => Promise<AssembledTransaction<boolean>>

  /**
   * Construct and simulate a update_validation_registry transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  update_validation_registry: ({new_registry}: {new_registry: string}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a change_admin_transfer_delay transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   * Schedule a new admin transfer delay (increase: after `min(new, 5 days)`; decrease: after
   * `current - new`).
   */
  change_admin_transfer_delay: ({new_delay}: {new_delay: u64}, options?: MethodOptions) => Promise<AssembledTransaction<null>>

  /**
   * Construct and simulate a pending_admin_transfer_delay transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  pending_admin_transfer_delay: (options?: MethodOptions) => Promise<AssembledTransaction<Option<PendingAdminDelay>>>

  /**
   * Construct and simulate a set_validation_configuration transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  set_validation_configuration: ({trustline_enabled, sanctions_enabled, sanctions_key}: {trustline_enabled: boolean, sanctions_enabled: boolean, sanctions_key: Option<string>}, options?: MethodOptions) => Promise<AssembledTransaction<Result<void>>>

  /**
   * Construct and simulate a rollback_admin_transfer_delay transaction. Returns an `AssembledTransaction` object which will have a `result` field containing the result of the simulation. If this transaction changes contract state, you will need to call `signAndSend()` on the returned object.
   */
  rollback_admin_transfer_delay: (options?: MethodOptions) => Promise<AssembledTransaction<null>>

}
export class Client extends ContractClient {
  static async deploy<T = Client>(
        /** Constructor/Initialization Args for the contract's `__constructor` method */
        {admin, registry, auto_validity_secs, manual_validity_secs, max_skew_secs}: {admin: string, registry: string, auto_validity_secs: u64, manual_validity_secs: u64, max_skew_secs: u64},
    /** Options for initializing a Client as well as for calling a method, with extras specific to deploying. */
    options: MethodOptions &
      Omit<ContractClientOptions, "contractId"> & {
        /** The hash of the Wasm blob, which must already be installed on-chain. */
        wasmHash: Buffer | string;
        /** Salt used to generate the contract's ID. Passed through to {@link Operation.createCustomContract}. Default: random. */
        salt?: Buffer | Uint8Array;
        /** The format used to decode `wasmHash`, if it's provided as a string. */
        format?: "hex" | "base64";
      }
  ): Promise<AssembledTransaction<T>> {
    return ContractClient.deploy({admin, registry, auto_validity_secs, manual_validity_secs, max_skew_secs}, options)
  }
  constructor(public readonly options: ContractClientOptions) {
    super(
      new ContractSpec([ "AAAAAAAAAAAAAAAFYWRtaW4AAAAAAAAAAAAAAQAAABM=",
        "AAAAAAAAAD9GYWlsLWNsb3NlZCBlbWVyZ2VuY3kgc3RvcCwgYnkgYSBwYXVzZXIgKHNlZSBgdmVfY29yZTo6cGF1c2VgKS4AAAAABXBhdXNlAAAAAAAAAQAAAAAAAAAGcGF1c2VyAAAAAAATAAAAAQAAA+kAAAACAAAAAw==",
        "AAAAAAAAAAAAAAAGYWRkX3R4AAAAAAAFAAAAAAAAAAZvcmFjbGUAAAAAABMAAAAAAAAAAmlkAAAAAAPuAAAAIAAAAAAAAAALcG9saWN5X2hhc2gAAAAD7gAAACAAAAAAAAAACXRpbWVzdGFtcAAAAAAAAAYAAAAAAAAAEWFwcHJvdmFsX3JlcXVpcmVkAAAAAAAAAQAAAAEAAAPpAAAAAgAAAAM=",
        "AAAAAAAAAAAAAAAGcGF1c2VkAAAAAAAAAAAAAQAAAAE=",
        "AAAAAAAAAAAAAAAHcGF1c2VycwAAAAAAAAAAAQAAA+oAAAAT",
        "AAAAAAAAACVMaWZ0IHRoZSBlbWVyZ2VuY3kgc3RvcCAoYWRtaW4gb25seSkuAAAAAAAAB3VucGF1c2UAAAAAAAAAAAEAAAPpAAAAAgAAAAM=",
        "AAAAAAAAAAAAAAAHdXBncmFkZQAAAAABAAAAAAAAAA1uZXdfd2FzbV9oYXNoAAAAAAAD7gAAACAAAAAA",
        "AAAAAAAAAAAAAAAHdmVyc2lvbgAAAAAAAAAAAQAAAAQ=",
        "AAAAAAAAAAAAAAAIcmVnaXN0cnkAAAAAAAAAAQAAABM=",
        "AAAAAAAAAAAAAAAJaXNfcGF1c2VyAAAAAAAAAQAAAAAAAAAHYWNjb3VudAAAAAATAAAAAQAAAAE=",
        "AAAAAAAAAAAAAAALc2V0X2F1ZGl0b3IAAAAAAQAAAAAAAAALbmV3X2F1ZGl0b3IAAAAAEwAAAAA=",
        "AAAAAAAAAAAAAAAMZ2V0X3R4X3N0YXRlAAAAAwAAAAAAAAAGc2VuZGVyAAAAAAATAAAAAAAAAAJpZAAAAAAD7gAAACAAAAAAAAAACWFkZHJlc3NlcwAAAAAAA+oAAAATAAAAAQAAB9AAAAAHVHhTdGF0ZQA=",
        "AAAAAAAAAAAAAAAMZ3JhbnRfcGF1c2VyAAAAAQAAAAAAAAAHYWNjb3VudAAAAAATAAAAAA==",
        "AAAAAAAAAAAAAAANX19jb25zdHJ1Y3RvcgAAAAAAAAUAAAAAAAAABWFkbWluAAAAAAAAEwAAAAAAAAAIcmVnaXN0cnkAAAATAAAAAAAAABJhdXRvX3ZhbGlkaXR5X3NlY3MAAAAAAAYAAAAAAAAAFG1hbnVhbF92YWxpZGl0eV9zZWNzAAAABgAAAAAAAAANbWF4X3NrZXdfc2VjcwAAAAAAAAYAAAAA",
        "AAAAAAAAAAAAAAANcGVuZGluZ19hZG1pbgAAAAAAAAAAAAABAAAD6AAAB9AAAAAMUGVuZGluZ0FkbWlu",
        "AAAAAAAAAAAAAAANcmV2b2tlX3BhdXNlcgAAAAAAAAEAAAAAAAAAB2FjY291bnQAAAAAEwAAAAA=",
        "AAAAAAAAAAAAAAAQY2hlY2tfc3RhdHVzX2FkdgAAAAYAAAAAAAAACHByb3RvY29sAAAAEwAAAAAAAAAEbW9kZQAAB9AAAAAOVmFsaWRhdGlvbk1vZGUAAAAAAAAAAAAGc2VuZGVyAAAAAAATAAAAAAAAAAV2YWx1ZQAAAAAAAAsAAAAAAAAABGRhdGEAAAAOAAAAAAAAAAlhZGRyZXNzZXMAAAAAAAPqAAAAEwAAAAEAAAAB",
        "AAAAAAAAAAAAAAARY29tcHV0ZV9pbnRlbnRfaWQAAAAAAAAFAAAAAAAAAARtb2RlAAAH0AAAAA5WYWxpZGF0aW9uTW9kZQAAAAAAAAAAAAZzZW5kZXIAAAAAABMAAAAAAAAACHByb3RvY29sAAAAEwAAAAAAAAAFdmFsdWUAAAAAAAALAAAAAAAAAARkYXRhAAAADgAAAAEAAAPuAAAAIA==",
        "AAAAAAAAAAAAAAARcmVxdWlyZV90cnVzdGxpbmUAAAAAAAAEAAAAAAAAAAhwcm90b2NvbAAAABMAAAAAAAAABnNlbmRlcgAAAAAAEwAAAAAAAAAFdmFsdWUAAAAAAAALAAAAAAAAAARkYXRhAAAADgAAAAEAAAPpAAAAAgAAAAM=",
        "AAAAAAAAAAAAAAASY2hlY2tfc3RhdHVzX2FkZHJzAAAAAAAFAAAAAAAAAAhwcm90b2NvbAAAABMAAAAAAAAABnNlbmRlcgAAAAAAEwAAAAAAAAAFdmFsdWUAAAAAAAALAAAAAAAAAARkYXRhAAAADgAAAAAAAAAJYWRkcmVzc2VzAAAAAAAD6gAAABMAAAABAAAAAQ==",
        "AAAAAAAAAAAAAAAUYWRtaW5fdHJhbnNmZXJfZGVsYXkAAAAAAAAAAQAAAAY=",
        "AAAAAAAAAAAAAAAUYXBwcm92ZV9vcl9yZWplY3RfdHgAAAACAAAAAAAAAAJpZAAAAAAD7gAAACAAAAAAAAAACGRlY2lzaW9uAAAAAQAAAAEAAAPpAAAAAgAAAAM=",
        "AAAAAAAAAGVTdGFydCBoYW5kaW5nIHRoZSBlbmdpbmUgb3ZlcjsgYG5ld19hZG1pbmAgYWNjZXB0cyBhZnRlciBgYWRtaW5fdHJhbnNmZXJfZGVsYXkoKWAgKDMgZGF5cyBpbml0aWFsbHkpLgAAAAAAABRiZWdpbl9hZG1pbl90cmFuc2ZlcgAAAAEAAAAAAAAACW5ld19hZG1pbgAAAAAAABMAAAAA",
        "AAAAAAAAADNTaWduZWQgYnkgdGhlIG5ldyBhZG1pbiwgb25jZSB0aGUgZGVsYXkgaGFzIHBhc3NlZC4AAAAAFWFjY2VwdF9hZG1pbl90cmFuc2ZlcgAAAAAAAAAAAAABAAAD6QAAAAIAAAAD",
        "AAAAAAAAAAAAAAAVY2FuY2VsX2FkbWluX3RyYW5zZmVyAAAAAAAAAAAAAAEAAAPpAAAAAgAAAAM=",
        "AAAAAAAAAAAAAAAVcmVxdWlyZV90cnVzdGxpbmVfYWR2AAAAAAAABgAAAAAAAAAIcHJvdG9jb2wAAAATAAAAAAAAAARtb2RlAAAH0AAAAA5WYWxpZGF0aW9uTW9kZQAAAAAAAAAAAAZzZW5kZXIAAAAAABMAAAAAAAAABXZhbHVlAAAAAAAACwAAAAAAAAAEZGF0YQAAAA4AAAAAAAAACWFkZHJlc3NlcwAAAAAAA+oAAAATAAAAAQAAA+kAAAACAAAAAw==",
        "AAAAAAAAAAAAAAAWY2hlY2tfdHJ1c3RsaW5lX3N0YXR1cwAAAAAABAAAAAAAAAAIcHJvdG9jb2wAAAATAAAAAAAAAAZzZW5kZXIAAAAAABMAAAAAAAAABXZhbHVlAAAAAAAACwAAAAAAAAAEZGF0YQAAAA4AAAABAAAAAQ==",
        "AAAAAAAAAAAAAAAXcmVxdWlyZV90cnVzdGxpbmVfYWRkcnMAAAAABQAAAAAAAAAIcHJvdG9jb2wAAAATAAAAAAAAAAZzZW5kZXIAAAAAABMAAAAAAAAABXZhbHVlAAAAAAAACwAAAAAAAAAEZGF0YQAAAA4AAAAAAAAACWFkZHJlc3NlcwAAAAAAA+oAAAATAAAAAQAAA+kAAAACAAAAAw==",
        "AAAAAAAAAAAAAAAYc2FuY3Rpb25zX29yYWNsZV9lbmFibGVkAAAAAAAAAAEAAAAB",
        "AAAAAAAAAAAAAAAYdHJ1c3RsaW5lX29yYWNsZV9lbmFibGVkAAAAAAAAAAEAAAAB",
        "AAAAAAAAAAAAAAAadXBkYXRlX3ZhbGlkYXRpb25fcmVnaXN0cnkAAAAAAAEAAAAAAAAADG5ld19yZWdpc3RyeQAAABMAAAAA",
        "AAAAAAAAAGpTY2hlZHVsZSBhIG5ldyBhZG1pbiB0cmFuc2ZlciBkZWxheSAoaW5jcmVhc2U6IGFmdGVyIGBtaW4obmV3LCA1IGRheXMpYDsgZGVjcmVhc2U6IGFmdGVyCmBjdXJyZW50IC0gbmV3YCkuAAAAAAAbY2hhbmdlX2FkbWluX3RyYW5zZmVyX2RlbGF5AAAAAAEAAAAAAAAACW5ld19kZWxheQAAAAAAAAYAAAAA",
        "AAAAAAAAAAAAAAAccGVuZGluZ19hZG1pbl90cmFuc2Zlcl9kZWxheQAAAAAAAAABAAAD6AAAB9AAAAARUGVuZGluZ0FkbWluRGVsYXkAAAA=",
        "AAAAAAAAAAAAAAAcc2V0X3ZhbGlkYXRpb25fY29uZmlndXJhdGlvbgAAAAMAAAAAAAAAEXRydXN0bGluZV9lbmFibGVkAAAAAAAAAQAAAAAAAAARc2FuY3Rpb25zX2VuYWJsZWQAAAAAAAABAAAAAAAAAA1zYW5jdGlvbnNfa2V5AAAAAAAD6AAAABAAAAABAAAD6QAAAAIAAAAD",
        "AAAAAAAAAAAAAAAdcm9sbGJhY2tfYWRtaW5fdHJhbnNmZXJfZGVsYXkAAAAAAAAAAAAAAA==",
        "AAAAAwAAALFWYWxpZGF0aW9uIG1vZGUgaW5jbHVkZWQgaW4gdGhlIGludGVudCBoYXNoIGRvbWFpbi4KCk9ubHkgW2BWYWxpZGF0aW9uTW9kZTo6RGFwcGBdIGlzIHN1cHBvcnRlZCBmb3Igbm93LiBBZGRpdGlvbmFsIG1vZGVzIG1heSBiZQphZGRlZCBsYXRlciB3aXRob3V0IGNoYW5naW5nIHRoZSBoYXNoaW5nIHNjaGVtZS4AAAAAAAAAAAAADlZhbGlkYXRpb25Nb2RlAAAAAAABAAAAAAAAAAREYXBwAAAAAA==",
        "AAAABAAAAAAAAAAAAAAABUVycm9yAAAAAAAADQAAAAAAAAAMVW5hdXRob3JpemVkAAAAAQAAAAAAAAARVmFsaWRhdGlvbkV4cGlyZWQAAAAAAAACAAAAAAAAABJWYWxpZGF0aW9uVG9vRWFybHkAAAAAAAMAAAAAAAAAEEFscmVhZHlTdWJtaXR0ZWQAAAAEAAAAAAAAAAtOb3RBcHByb3ZlZAAAAAAFAAAAAAAAAApTYW5jdGlvbmVkAAAAAAAGAAAAAAAAAApOb3RQZW5kaW5nAAAAAAAHAAAAAAAAABNTYW5jdGlvbnNLZXlVbmtub3duAAAAAAgAAAAAAAAAFEludmFsaWRDb25maWd1cmF0aW9uAAAACQAAAEZUaGUgZW5naW5lIGlzIHBhdXNlZDogZXZlcnkgY2hlY2sgZmFpbHMgYW5kIG5vIHByb29mIGNhbiBiZSBwdWJsaXNoZWQuAAAAAAAGUGF1c2VkAAAAAAAKAAAAKmB1bnBhdXNlYCBvbiBhbiBlbmdpbmUgdGhhdCBpcyBub3QgcGF1c2VkLgAAAAAACU5vdFBhdXNlZAAAAAAAAAsAAAAdTm8gYWRtaW4gdHJhbnNmZXIgaXMgcGVuZGluZy4AAAAAAAAOTm9QZW5kaW5nQWRtaW4AAAAAAAwAAAAtVGhlIGFkbWluIHRyYW5zZmVyIGRlbGF5IGhhcyBub3QgZWxhcHNlZCB5ZXQuAAAAAAAAFUFkbWluVHJhbnNmZXJOb3RSZWFkeQAAAAAAAA0=",
        "AAAAAwAAAB5UcmFuc2FjdGlvbiB2YWxpZGF0aW9uIHN0YXRlcy4AAAAAAAAAAAAHVHhTdGF0ZQAAAAAFAAAAAAAAAAhBcHByb3ZlZAAAAAAAAAAAAAAACFJlamVjdGVkAAAAAQAAAAAAAAAHRXhwaXJlZAAAAAACAAAAAAAAAAdQZW5kaW5nAAAAAAMAAAAAAAAAB1Vua25vd24AAAAABA==",
        "AAAAAQAAADlBbiBhZG1pbiB0cmFuc2ZlciB3YWl0aW5nIGZvciB0aGUgbmV3IGFkbWluIHRvIGFjY2VwdCBpdC4AAAAAAAAAAAAADFBlbmRpbmdBZG1pbgAAAAIAAAA9TGVkZ2VyIHRpbWVzdGFtcCBmcm9tIHdoaWNoIGBhY2NlcHRfYWRtaW5fdHJhbnNmZXJgIHN1Y2NlZWRzLgAAAAAAAAxhY2NlcHRfYWZ0ZXIAAAAGAAAAAAAAAAluZXdfYWRtaW4AAAAAAAAT",
        "AAAAAQAAAFBBIGNoYW5nZSBvZiB0aGUgYWRtaW4gdHJhbnNmZXIgZGVsYXkgc2NoZWR1bGVkIGJ5IGBjaGFuZ2VfYWRtaW5fdHJhbnNmZXJfZGVsYXlgLgAAAAAAAAARUGVuZGluZ0FkbWluRGVsYXkAAAAAAAACAAAAMExlZGdlciB0aW1lc3RhbXAgZnJvbSB3aGljaCBgbmV3X2RlbGF5YCBhcHBsaWVzLgAAAAxlZmZlY3RfYWZ0ZXIAAAAGAAAAAAAAAAluZXdfZGVsYXkAAAAAAAAG",
        "AAAABQAAAAAAAAAAAAAABlBhdXNlZAAAAAAAAgAAAANjZmcAAAAABXBhdXNlAAAAAAAAAQAAAAAAAAAGcGF1c2VyAAAAAAATAAAAAAAAAAA=",
        "AAAABQAAAAAAAAAAAAAAB1R4QWRkZWQAAAAAAgAAAAJ0eAAAAAAABWFkZGVkAAAAAAAAAgAAAAAAAAAIZmluYWxfaWQAAAPuAAAAIAAAAAAAAAAAAAAAC3BvbGljeV9oYXNoAAAAA+4AAAAgAAAAAAAAAAE=",
        "AAAABQAAAAAAAAAAAAAACFVucGF1c2VkAAAAAgAAAANjZmcAAAAAB3VucGF1c2UAAAAAAQAAAAAAAAAFYWRtaW4AAAAAAAATAAAAAAAAAAA=",
        "AAAABQAAAAAAAAAAAAAACFVwZ3JhZGVkAAAAAgAAAANjZmcAAAAAB3VwZ3JhZGUAAAAAAQAAAAAAAAANbmV3X3dhc21faGFzaAAAAAAAA+4AAAAgAAAAAAAAAAA=",
        "AAAABQAAAAAAAAAAAAAACVR4UGVuZGluZwAAAAAAAAIAAAACdHgAAAAAAARwZW5kAAAAAgAAAAAAAAAIZmluYWxfaWQAAAPuAAAAIAAAAAAAAAAAAAAAAmlkAAAAAAPuAAAAIAAAAAAAAAAB",
        "AAAABQAAAAAAAAAAAAAACkNvbmZpZ0luaXQAAAAAAAIAAAADY2ZnAAAAAARpbml0AAAABAAAAAAAAAAFYWRtaW4AAAAAAAATAAAAAAAAAAAAAAAIcmVnaXN0cnkAAAATAAAAAAAAAAAAAAASYXV0b192YWxpZGl0eV9zZWNzAAAAAAAGAAAAAAAAAAAAAAAUbWFudWFsX3ZhbGlkaXR5X3NlY3MAAAAGAAAAAAAAAAE=",
        "AAAABQAAAAAAAAAAAAAAClR4QXBwcm92YWwAAAAAAAIAAAACdHgAAAAAAARhcHByAAAAAgAAAAAAAAAIZmluYWxfaWQAAAPuAAAAIAAAAAAAAAAAAAAACGRlY2lzaW9uAAAAAQAAAAAAAAAB",
        "AAAABQAAAAAAAAAAAAAAClR4RXhlY3V0ZWQAAAAAAAIAAAACdHgAAAAAAARleGVjAAAAAQAAAAAAAAAIZmluYWxfaWQAAAPuAAAAIAAAAAAAAAAA",
        "AAAABQAAAAAAAAAAAAAADUNvbmZpZ1VwZGF0ZWQAAAAAAAACAAAAA2NmZwAAAAADdXBkAAAAAAIAAAAAAAAAEXRydXN0bGluZV9lbmFibGVkAAAAAAAAAQAAAAAAAAAAAAAAEXNhbmN0aW9uc19lbmFibGVkAAAAAAAAAQAAAAAAAAAB",
        "AAAABQAAAAAAAAAAAAAADVBhdXNlclVwZGF0ZWQAAAAAAAACAAAAA2NmZwAAAAAGcGF1c2VyAAAAAAACAAAAAAAAAAdhY2NvdW50AAAAABMAAAAAAAAAAAAAAAdlbmFibGVkAAAAAAEAAAAAAAAAAQ==",
        "AAAABQAAAAAAAAAAAAAADkF1ZGl0b3JVcGRhdGVkAAAAAAACAAAAA2NmZwAAAAAHYXVkaXRvcgAAAAACAAAAAAAAAAtvbGRfYXVkaXRvcgAAAAATAAAAAAAAAAAAAAALbmV3X2F1ZGl0b3IAAAAAEwAAAAAAAAAB",
        "AAAABQAAAAAAAAAAAAAAEEFkbWluVHJhbnNmZXJyZWQAAAACAAAAA2NmZwAAAAAFYWRtaW4AAAAAAAACAAAAAAAAAAlvbGRfYWRtaW4AAAAAAAATAAAAAAAAAAAAAAAJbmV3X2FkbWluAAAAAAAAEwAAAAAAAAAB",
        "AAAABQAAAAAAAAAAAAAAFEFkbWluVHJhbnNmZXJTdGFydGVkAAAAAgAAAANjZmcAAAAACWFkbV9zdGFydAAAAAAAAAIAAAAAAAAACW5ld19hZG1pbgAAAAAAABMAAAAAAAAAAAAAAAxhY2NlcHRfYWZ0ZXIAAAAGAAAAAAAAAAE=",
        "AAAABQAAAAAAAAAAAAAAFUFkbWluVHJhbnNmZXJDYW5jZWxlZAAAAAAAAAIAAAADY2ZnAAAAAAphZG1fY2FuY2VsAAAAAAABAAAAAAAAAAluZXdfYWRtaW4AAAAAAAATAAAAAAAAAAA=",
        "AAAABQAAAAAAAAAAAAAAGEFkbWluRGVsYXlDaGFuZ2VDYW5jZWxlZAAAAAIAAAADY2ZnAAAAAApkbHlfY2FuY2VsAAAAAAAAAAAAAQ==",
        "AAAABQAAAAAAAAAAAAAAGUFkbWluRGVsYXlDaGFuZ2VTY2hlZHVsZWQAAAAAAAACAAAAA2NmZwAAAAAJZGx5X3NjaGVkAAAAAAAAAgAAAAAAAAAJbmV3X2RlbGF5AAAAAAAABgAAAAAAAAAAAAAADGVmZmVjdF9hZnRlcgAAAAYAAAAAAAAAAQ==",
        "AAAABQAAAAAAAAAAAAAAGVZhbGlkYXRpb25SZWdpc3RyeVVwZGF0ZWQAAAAAAAACAAAAA2NmZwAAAAAIcmVnaXN0cnkAAAACAAAAAAAAABFwcmV2aW91c19yZWdpc3RyeQAAAAAAABMAAAAAAAAAAAAAAAxuZXdfcmVnaXN0cnkAAAATAAAAAAAAAAE=" ]),
      options
    )
  }
  public readonly fromJSON = {
    admin: this.txFromJSON<string>,
        pause: this.txFromJSON<Result<void>>,
        add_tx: this.txFromJSON<Result<void>>,
        paused: this.txFromJSON<boolean>,
        pausers: this.txFromJSON<Array<string>>,
        unpause: this.txFromJSON<Result<void>>,
        upgrade: this.txFromJSON<null>,
        version: this.txFromJSON<u32>,
        registry: this.txFromJSON<string>,
        is_pauser: this.txFromJSON<boolean>,
        set_auditor: this.txFromJSON<null>,
        get_tx_state: this.txFromJSON<TxState>,
        grant_pauser: this.txFromJSON<null>,
        pending_admin: this.txFromJSON<Option<PendingAdmin>>,
        revoke_pauser: this.txFromJSON<null>,
        check_status_adv: this.txFromJSON<boolean>,
        compute_intent_id: this.txFromJSON<Buffer>,
        require_trustline: this.txFromJSON<Result<void>>,
        check_status_addrs: this.txFromJSON<boolean>,
        admin_transfer_delay: this.txFromJSON<u64>,
        approve_or_reject_tx: this.txFromJSON<Result<void>>,
        begin_admin_transfer: this.txFromJSON<null>,
        accept_admin_transfer: this.txFromJSON<Result<void>>,
        cancel_admin_transfer: this.txFromJSON<Result<void>>,
        require_trustline_adv: this.txFromJSON<Result<void>>,
        check_trustline_status: this.txFromJSON<boolean>,
        require_trustline_addrs: this.txFromJSON<Result<void>>,
        sanctions_oracle_enabled: this.txFromJSON<boolean>,
        trustline_oracle_enabled: this.txFromJSON<boolean>,
        update_validation_registry: this.txFromJSON<null>,
        change_admin_transfer_delay: this.txFromJSON<null>,
        pending_admin_transfer_delay: this.txFromJSON<Option<PendingAdminDelay>>,
        set_validation_configuration: this.txFromJSON<Result<void>>,
        rollback_admin_transfer_delay: this.txFromJSON<null>
  }
}