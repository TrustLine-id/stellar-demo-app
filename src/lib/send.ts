import { rpc, StrKey, type xdr } from "@stellar/stellar-sdk";

/**
 * What this file uses of the bindings' `AssembledTransaction`. The class itself would not do: each
 * binding may resolve its own copy of the Stellar SDK, whose types differ between versions.
 */
type SimulatedCall = { simulation?: unknown };
type Call<T> = SimulatedCall & {
  signAndSend(options: {
    watcher: { onSubmitted(response?: { hash: string }): void };
  }): Promise<{ readonly result: T; getTransactionResponse?: unknown }>;
};

/** The contract that failed, and its own error code. */
export type ContractFailure = { contractId: string; code: number };

/** A call the network refused, or whose transaction failed or is not confirmed yet. */
export class CallError extends Error {
  readonly failure?: ContractFailure;
  /** Set once the transaction was sent. */
  readonly hash?: string;
  /** The transaction was sent, but its result is unknown. */
  readonly pending: boolean;

  constructor(
    message: string,
    details: { failure?: ContractFailure; hash?: string; pending?: boolean } = {},
  ) {
    super(message);
    this.name = "CallError";
    this.failure = details.failure;
    this.hash = details.hash;
    this.pending = details.pending ?? false;
  }
}

/**
 * Finds which contract failed: error codes are only unique within a contract (#10 is `Paused` for
 * the Validation Engine, but a too low balance for a token). Each contract of the call chain
 * reports the error in turn, so the first event comes from the one that raised it.
 */
export function contractFailure(
  events: xdr.DiagnosticEvent[] | undefined,
): ContractFailure | undefined {
  for (const diagnostic of events ?? []) {
    const event = diagnostic.event();
    const contractId = event.contractId();
    const [name, error] = event.body().v0().topics();
    if (
      contractId &&
      name?.switch().name === "scvSymbol" &&
      name.sym().toString() === "error" &&
      error?.switch().name === "scvError" &&
      error.error().switch().name === "sceContract"
    ) {
      return {
        contractId: StrKey.encodeContract(contractId as unknown as Buffer),
        code: error.error().contractCode(),
      };
    }
  }
  return undefined;
}

/** Why the network refuses the call, from its simulation; undefined if it accepts it. */
export function refusal(tx: SimulatedCall): CallError | undefined {
  const simulation = tx.simulation as rpc.Api.SimulateTransactionResponse | undefined;
  if (!simulation || !rpc.Api.isSimulationError(simulation)) return undefined;
  return new CallError(simulation.error, { failure: contractFailure(simulation.events) });
}

/**
 * Signs and sends the call, then waits for its result. Throws a `CallError` if the call is refused
 * or if the transaction fails on-chain: `signAndSend` alone returns normally in that last case.
 */
export async function sendCall<T>(tx: Call<T>): Promise<{ hash: string; result: T }> {
  const refused = refusal(tx);
  if (refused) throw refused;

  let hash: string | undefined;
  let sent: Awaited<ReturnType<Call<T>["signAndSend"]>>;
  try {
    sent = await tx.signAndSend({
      watcher: {
        onSubmitted: (response) => {
          hash = response?.hash;
        },
      },
    });
  } catch (e) {
    if (!hash) throw e; // refused by the wallet or the network: nothing was executed
    throw new CallError("The transaction was sent, but its result is not known yet", {
      hash,
      pending: true,
    });
  }

  const response = sent.getTransactionResponse as rpc.Api.GetTransactionResponse | undefined;
  if (response?.status !== rpc.Api.GetTransactionStatus.SUCCESS) {
    const events =
      response?.status === rpc.Api.GetTransactionStatus.FAILED
        ? response.diagnosticEventsXdr
        : undefined;
    throw new CallError("The transaction failed on-chain", {
      failure: contractFailure(events),
      hash,
    });
  }
  return { hash: response.txHash, result: sent.result };
}
