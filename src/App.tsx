import { useCallback, useMemo, useState } from "react";
import {
  counterClient,
  firewallClient,
  loadConfig,
  networkOfPassphrase,
  NETWORK_IDS,
  paymentForwarderClient,
  transactionUrl,
  type AppConfig,
  type NetworkId,
} from "./lib/contracts";
import { prevalidateIntent } from "./lib/trustline";
import { connectFreighter, requireNetwork, type WalletState } from "./lib/wallet";
import { CallError, refusal, sendCall } from "./lib/send";
import { describeError, isMissingProof } from "./lib/errors";
import "./App.css";

type Tab = "ownership" | "direct";
type LogLevel = "info" | "ok" | "err";
type LogLine = { id: number; level: LogLevel; text: string; txUrl?: string };
type PushLog = (level: LogLevel, text: string, txUrl?: string) => void;

const NETWORK_KEY = "trustline-demo-network";

function initialNetwork(): NetworkId {
  const saved = localStorage.getItem(NETWORK_KEY);
  return NETWORK_IDS.find((n) => n === saved) ?? "testnet";
}

export default function App() {
  const [network, setNetworkState] = useState<NetworkId>(initialNetwork);
  const config = useMemo(() => loadConfig(network), [network]);
  const [tab, setTab] = useState<Tab>("ownership");
  const [wallet, setWallet] = useState<WalletState | null>(null);
  const [busy, setBusy] = useState(false);
  const [logs, setLogs] = useState<LogLine[]>([]);

  const pushLog = useCallback<PushLog>((level, text, txUrl) => {
    setLogs((prev) =>
      [{ id: Date.now() + Math.random(), level, text, txUrl }, ...prev].slice(0, 50),
    );
  }, []);

  const setNetwork = (n: NetworkId) => {
    localStorage.setItem(NETWORK_KEY, n);
    setNetworkState(n);
  };

  const onConnect = async () => {
    setBusy(true);
    try {
      const w = await connectFreighter();
      setWallet(w);
      pushLog(
        "ok",
        `Connected ${w.address.slice(0, 4)}…${w.address.slice(-4)} on ${w.network}`,
      );
      // Follow Freighter's network when the demo runs there.
      const n = networkOfPassphrase(w.networkPassphrase);
      if (n && n !== network) {
        setNetwork(n);
        pushLog("info", `Switched the page to ${loadConfig(n).label}, Freighter's network`);
      }
    } catch (e) {
      pushLog("err", describeError(e, config));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <header className="site-header">
        <div className="site-header-inner">
          <div className="site-header-brand">
            <div className="site-header-partners" aria-label="Stellar ecosystem">
              <a
                href="https://stellar.org"
                target="_blank"
                rel="noreferrer"
                title="Stellar"
              >
                <img
                  src="/branding/stellar-mark.svg"
                  alt="Stellar"
                  className="partner-logo partner-logo-stellar"
                />
              </a>
              <a
                href="https://communityfund.stellar.org"
                target="_blank"
                rel="noreferrer"
                title="Stellar Community Fund — SCF #44"
              >
                <ScfBadge variant="dark" />
              </a>
            </div>
            <h1>trustline — Stellar demo</h1>
          </div>
          <div className="network-switch" role="group" aria-label="Network">
            {NETWORK_IDS.map((n) => (
              <button
                key={n}
                type="button"
                className={n === network ? "active" : ""}
                disabled={busy}
                onClick={() => setNetwork(n)}
              >
                {loadConfig(n).label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className={wallet ? "wallet-btn connected" : "wallet-btn"}
            disabled={busy}
            onClick={onConnect}
          >
            {wallet ? short(wallet.address) : "Connect Freighter"}
          </button>
        </div>
      </header>

      <section className="demo-intro" aria-label="About this demo">
        <div className="demo-partners">
          <span className="demo-partners-label">Developed with support from</span>
          <div className="demo-partners-logos">
            <a href="https://stellar.org" target="_blank" rel="noreferrer">
              <img
                src="/branding/stellar-mark-dark.svg"
                alt="Stellar"
                className="partner-logo partner-logo-stellar"
              />
            </a>
            <a
              href="https://communityfund.stellar.org"
              target="_blank"
              rel="noreferrer"
            >
              <ScfBadge variant="light" />
            </a>
          </div>
          <p className="demo-partners-text">
            This demo is part of{" "}
            <a
              href="https://communityfund.stellar.org"
              target="_blank"
              rel="noreferrer"
            >
              Stellar Community Fund
            </a>{" "}
            award <strong>SCF #44</strong>.
          </p>
        </div>
        <p>
          This page is a <strong>test UI</strong> demonstrating the integration
          of <strong>Trustline</strong> with Stellar. It shows that a call
          to functionality protected by Trustline can succeed only after an
          off-chain pre-validation step: the Trustline backend publishes a temporary
          proof (<code>add_tx</code>) according to a <strong>configurable policy</strong>.
          In this demo, that policy is a pass-through which means it does not perform any
          real checks, but the on-chain gate still applies: without a valid proof,
          the protected call is rejected.
        </p>
        <p>
          Trustline supports two integration styles, illustrated in the tabs below:{" "}
          <strong>Trustline Firewall</strong>: a gateway contract that is{" "}
          <strong>admin of the contract to protect</strong>, validates callers via
          owner / operators / <code>public_forward</code>, and forwards calls
          after validation; and <strong>Direct SDK integration</strong>: the
          protected contract embeds <code>require_trustline*</code> itself (here,
          the Payment Forwarder). In both cases, prevalidation runs through the
          Trustline backend before you sign the on-chain action with Freighter.
        </p>
      </section>

      {wallet && wallet.networkPassphrase !== config.networkPassphrase && (
        <p className="network-warning" role="alert">
          Freighter is on <strong>{wallet.network}</strong> but this page is on{" "}
          <strong>{config.label}</strong>: switch Freighter to {config.label}, or pick its
          network above, then reconnect.
        </p>
      )}
      {config.network === "mainnet" && (
        <p className="network-warning">
          <strong>Mainnet:</strong> every call is a real transaction, paid in real XLM, and{" "}
          <strong>pay_native</strong> sends real XLM.
        </p>
      )}

      <nav className="tabs" aria-label="Demo mode">
        <button
          type="button"
          className={tab === "ownership" ? "tab active" : "tab"}
          onClick={() => setTab("ownership")}
        >
          Simple Counter
          <span>Trustline Firewall + public forward demo</span>
        </button>
        <button
          type="button"
          className={tab === "direct" ? "tab active" : "tab"}
          onClick={() => setTab("direct")}
        >
          Payment Forwarder
          <span>Direct SDK integration</span>
        </button>
      </nav>

      {tab === "ownership" ? (
        <OwnershipTab
          key={config.network}
          config={config}
          wallet={wallet}
          busy={busy}
          setBusy={setBusy}
          pushLog={pushLog}
        />
      ) : (
        <DirectTab
          key={config.network}
          config={config}
          wallet={wallet}
          busy={busy}
          setBusy={setBusy}
          pushLog={pushLog}
        />
      )}

      <section className="panel">
        <h2>Activity</h2>
        <ul className="log">
          {logs.length === 0 && <li className="muted">No activity yet.</li>}
          {logs.map((l) => (
            <li key={l.id} className={l.level}>
              {l.text}
              {l.txUrl && (
                <>
                  {" "}
                  <a href={l.txUrl} target="_blank" rel="noreferrer">
                    View transaction
                  </a>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>

      <footer className="site-footer">
        <div className="site-footer-partners" aria-label="Partners">
          <a href="https://stellar.org" target="_blank" rel="noreferrer">
            <img
              src="/branding/stellar-mark-dark.svg"
              alt="Stellar"
              className="partner-logo partner-logo-stellar"
            />
          </a>
          <a
            href="https://communityfund.stellar.org"
            target="_blank"
            rel="noreferrer"
          >
            <ScfBadge variant="light" />
          </a>
        </div>
        <p>
          <a href="https://www.trustline.id" target="_blank" rel="noreferrer">
            trustline.id
          </a>
          {" · "}
          Stellar integration demo ·{" "}
          <a
            href="https://communityfund.stellar.org"
            target="_blank"
            rel="noreferrer"
          >
            SCF #44
          </a>
        </p>
      </footer>
    </div>
  );
}

type TabProps = {
  config: AppConfig;
  wallet: WalletState | null;
  busy: boolean;
  setBusy: (v: boolean) => void;
  pushLog: PushLog;
};

/** How long an unused proof stays valid: the engine's `auto_validity_secs` (30 minutes). */
const PROOF_VALIDITY = "30 minutes";

/** Logs why a pre-validated call did not go through, and what became of its proof. */
function logCallFailure(tag: string, e: unknown, config: AppConfig, pushLog: PushLog) {
  const hash = e instanceof CallError ? e.hash : undefined;
  pushLog(
    "err",
    `${tag} ${describeError(e, config)}`,
    hash && transactionUrl(config.network, hash),
  );
  // Unknown result, or no proof to use
  if (e instanceof CallError && (e.pending || isMissingProof(e.failure, config))) return;
  pushLog(
    "info",
    `${tag} The proof was not used: it stays valid for this exact call, ${PROOF_VALIDITY} at most`,
  );
}

/**
 * Logs the outcome of a call made without pre-validation, from its simulation: nothing is signed or
 * sent. The engine accepts the call if an earlier pre-validation left an unused proof for it.
 */
function logCallWithoutProof(
  tag: string,
  refused: CallError | undefined,
  config: AppConfig,
  pushLog: PushLog,
) {
  if (!refused) {
    pushLog(
      "info",
      `${tag} Not sent: an earlier pre-validation of this exact call left a proof that was not used, ` +
        `so the engine would accept it. Use it with the pre-validated call, or try again once it has expired ` +
        `(${PROOF_VALIDITY} at most)`,
    );
  } else if (isMissingProof(refused.failure, config)) {
    pushLog("ok", `${tag} Refused, as expected. ${describeError(refused, config)}`);
  } else {
    pushLog("err", `${tag} ${describeError(refused, config)}`);
  }
}

function OwnershipTab({ config, wallet, busy, setBusy, pushLog }: TabProps) {
  const [count, setCount] = useState<number | null>(null);
  const configured =
    Boolean(config.veId) &&
    Boolean(config.firewallId) &&
    Boolean(config.counterId);

  const fetchCount = async (address: string) => {
    const counter = counterClient(config, address);
    const tx = await counter.count();
    setCount(Number(tx.result));
    pushLog("info", `Counter = ${tx.result}`);
  };

  const runProtectedBump = async () => {
    if (!wallet) return pushLog("err", "Connect Freighter first");
    if (!configured) return pushLog("err", `The firewall demo is not deployed on ${config.label}`);

    setBusy(true);
    try {
      await requireNetwork(config.networkPassphrase, config.label);
      pushLog("info", "[Firewall] Trustline WebSDK pre-validation…");
      let validation;
      try {
        validation = await prevalidateIntent(config.trustlineClientId, {
          chainId: config.backendChainId,
          senderAddress: wallet.address,
          contractAddress: config.firewallId,
          nativeAmount: "0",
          data: {
            functionPrototype: "forward(symbol,vec<>)",
            args: ["bump", []],
          },
        });
      } catch (e) {
        pushLog(
          "err",
          `[Firewall] Pre-validation failed — ${describeError(e, config)}`,
        );
        return;
      }
      pushLog(
        "ok",
        `[Firewall] Pre-validation OK — certId=${validation.certId ?? "?"}`,
      );

      pushLog("info", "[Firewall] forward(bump)");
      const fw = firewallClient(config, wallet.address);
      const fwd = await fw.forward({
        initiator: wallet.address,
        fn_name: "bump",
        args: [],
      });
      let sent;
      try {
        sent = await sendCall(fwd);
      } catch (e) {
        logCallFailure("[Firewall]", e, config, pushLog);
        return;
      }
      pushLog(
        "ok",
        `[Firewall] forward OK — ${String(sent.result ?? "ok")}`,
        transactionUrl(config.network, sent.hash),
      );
      await fetchCount(wallet.address);
    } catch (e) {
      pushLog("err", describeError(e, config));
    } finally {
      setBusy(false);
    }
  };

  const runBumpOnly = async () => {
    if (!wallet) return pushLog("err", "Connect Freighter first");
    if (!configured) return pushLog("err", `The firewall demo is not deployed on ${config.label}`);

    setBusy(true);
    try {
      await requireNetwork(config.networkPassphrase, config.label);
      pushLog("info", "[Firewall] bump without add_tx");
      const fw = firewallClient(config, wallet.address);
      const fwd = await fw.forward({
        initiator: wallet.address,
        fn_name: "bump",
        args: [],
      });
      logCallWithoutProof("[Firewall]", refusal(fwd), config, pushLog);
    } catch (e) {
      pushLog("err", `[Firewall] ${describeError(e, config)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="hero">
      <h1>Simple Counter</h1>
      <p className="lede">
      Firewall/Ownership integration pattern: the counter contract has <strong>no</strong>{" "}
        <code>require_trustline</code>. You operate it only through the firewall
        (<code>forward</code>), which is the only contract (admin) allowed to bump the counter.
      </p>

      <section className="panel">
        <h2>Contracts</h2>
        <dl className="meta">
          <div>
            <dt>Registry</dt>
            <dd>{config.registryId || "— not deployed"}</dd>
          </div>
          <div>
            <dt>Validation Engine</dt>
            <dd>{config.veId || "— not deployed"}</dd>
          </div>
          <div>
            <dt>Trustline Firewall</dt>
            <dd>{config.firewallId || "— not deployed"}</dd>
          </div>
          <div>
            <dt>Protected counter</dt>
            <dd>{config.counterId || "— not deployed"}</dd>
          </div>
        </dl>
      </section>

      <section className="panel actions">
        <div className="stat">
          <span className="stat-label">On-chain count</span>
          <span className="stat-value">{count === null ? "—" : count}</span>
        </div>
        <div className="buttons">
          <button
            type="button"
            className="btn"
            disabled={busy || !wallet || !configured}
            onClick={async () => {
              if (!wallet) return;
              setBusy(true);
              try {
                await fetchCount(wallet.address);
              } catch (e) {
                pushLog("err", describeError(e, config));
              } finally {
                setBusy(false);
              }
            }}
          >
            Refresh count
          </button>
          <button
            type="button"
            className="btn primary"
            disabled={busy || !wallet || !configured}
            onClick={runProtectedBump}
          >
            {busy ? "Working…" : "Prevalidate + bump"}
          </button>
          <button
            type="button"
            className="btn danger"
            disabled={busy || !wallet || !configured}
            onClick={runBumpOnly}
          >
            Bump only
          </button>
        </div>
        <p className="hint">
          Any Freighter account may sign <code>forward</code> (public forward mode).
          Prevalidation runs via{" "}
          <code>@trustline.id/websdk</code>. Use <strong>Bump only</strong>{" "}
          to confirm rejection without a fresh proof: the call is simulated, not sent.
        </p>
      </section>
    </main>
  );
}

function DirectTab({ config, wallet, busy, setBusy, pushLog }: TabProps) {
  const [destination, setDestination] = useState("");
  const [amountStroops, setAmountStroops] = useState("10000000"); // 1 XLM
  const configured =
    Boolean(config.veId) &&
    Boolean(config.paymentForwarderId) &&
    Boolean(config.nativeTokenId);

  const runPayNative = async () => {
    if (!wallet) return pushLog("err", "Connect Freighter first");
    if (!configured) return pushLog("err", `The payment forwarder is not deployed on ${config.label}`);
    const dest = destination.trim() || wallet.address;
    const amount = BigInt(amountStroops || "0");
    if (amount <= 0n) return pushLog("err", "Amount must be > 0 stroops");

    setBusy(true);
    try {
      await requireNetwork(config.networkPassphrase, config.label);
      pushLog("info", "[SDK] Trustline WebSDK pre-validation…");
      let validation;
      try {
        validation = await prevalidateIntent(config.trustlineClientId, {
          chainId: config.backendChainId,
          senderAddress: wallet.address,
          contractAddress: config.paymentForwarderId,
          nativeAmount: amount.toString(),
          data: {
            functionPrototype: "pay_native(address,address,i128)",
            args: [config.nativeTokenId, dest, amount.toString()],
          },
        });
      } catch (e) {
        pushLog(
          "err",
          `[SDK] Pre-validation failed — ${describeError(e, config)}`,
        );
        return;
      }
      pushLog(
        "ok",
        `[SDK] Pre-validation OK — certId=${validation.certId ?? "?"}`,
      );

      pushLog("info", "[SDK] pay_native");
      const pay = paymentForwarderClient(config, wallet.address);
      const payTx = await pay.pay_native({
        sender: wallet.address,
        native_token: config.nativeTokenId,
        destination: dest,
        amount,
      });
      let sent;
      try {
        sent = await sendCall(payTx);
      } catch (e) {
        logCallFailure("[SDK]", e, config, pushLog);
        return;
      }
      pushLog(
        "ok",
        `[SDK] pay_native sent ${amount} stroops → ${short(dest)}`,
        transactionUrl(config.network, sent.hash),
      );
    } catch (e) {
      pushLog("err", describeError(e, config));
    } finally {
      setBusy(false);
    }
  };

  const runPayNativeOnly = async () => {
    if (!wallet) return pushLog("err", "Connect Freighter first");
    if (!configured) return pushLog("err", `The payment forwarder is not deployed on ${config.label}`);
    const dest = destination.trim() || wallet.address;
    const amount = BigInt(amountStroops || "0");
    if (amount <= 0n) return pushLog("err", "Amount must be > 0 stroops");

    setBusy(true);
    try {
      await requireNetwork(config.networkPassphrase, config.label);
      pushLog("info", "[SDK] pay_native without add_tx");
      const pay = paymentForwarderClient(config, wallet.address);
      const payTx = await pay.pay_native({
        sender: wallet.address,
        native_token: config.nativeTokenId,
        destination: dest,
        amount,
      });
      logCallWithoutProof("[SDK]", refusal(payTx), config, pushLog);
    } catch (e) {
      pushLog("err", `[SDK] ${describeError(e, config)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="hero">
      <h1>Payment Forwarder</h1>
      <p className="lede">
        Direct SDK integration pattern: the payment forwarder contract calls{" "}
        <code>require_trustline_addrs</code> before performing the transfer.
      </p>

      <section className="panel">
        <h2>Contracts</h2>
        <dl className="meta">
          <div>
            <dt>Registry</dt>
            <dd>{config.registryId || "— not deployed"}</dd>
          </div>
          <div>
            <dt>Validation Engine</dt>
            <dd>{config.veId || "— not deployed"}</dd>
          </div>
          <div>
            <dt>Payment Forwarder</dt>
            <dd>{config.paymentForwarderId || "— not deployed"}</dd>
          </div>
          <div>
            <dt>Native SAC</dt>
            <dd>{config.nativeTokenId || "— not deployed"}</dd>
          </div>
        </dl>
      </section>

      <section className="panel actions">
        <label className="field">
          <span>Destination (empty = self)</span>
          <input
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="G… or C…"
            spellCheck={false}
          />
        </label>
        <label className="field">
          <span>Amount (stroops)</span>
          <input
            value={amountStroops}
            onChange={(e) => setAmountStroops(e.target.value)}
            inputMode="numeric"
          />
        </label>
        <div className="buttons">
          <button
            type="button"
            className="btn primary"
            disabled={busy || !wallet || !configured}
            onClick={runPayNative}
          >
            {busy ? "Working…" : "Prevalidate + pay_native"}
          </button>
          <button
            type="button"
            className="btn danger"
            disabled={busy || !wallet || !configured}
            onClick={runPayNativeOnly}
          >
            pay_native only
          </button>
        </div>
        <p className="hint">
          Freighter must be the payment <strong>sender</strong> (funded in the
          native SAC).           Prevalidation runs via{" "}
          <code>@trustline.id/websdk</code>. Use <strong>pay_native only</strong>{" "}
          to confirm rejection without a fresh proof: the call is simulated, not sent.
        </p>
      </section>
    </main>
  );
}

function ScfBadge({ variant = "light" }: { variant?: "dark" | "light" }) {
  return (
    <span
      className={`scf-badge scf-badge--${variant}`}
      aria-label="Stellar Community Fund award SCF number 44"
    >
      <span className="scf-badge__prefix">SCF</span>
      <span className="scf-badge__number">#44</span>
    </span>
  );
}

function short(addr: string) {
  return `${addr.slice(0, 4)}…${addr.slice(-4)}`;
}
