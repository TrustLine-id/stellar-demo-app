import { Client as FirewallClient } from "@bindings/firewall";
import { Client as PaymentForwarderClient } from "@bindings/payment-forwarder";
import { Client as VeClient, ValidationMode } from "@bindings/ve";
import { Client as CounterClient } from "@bindings/counter";
import networks from "../config/networks.json";
import { signTransaction } from "./wallet";

export type NetworkId = keyof typeof networks;
export const NETWORK_IDS = Object.keys(networks) as NetworkId[];

export type AppConfig = {
  network: NetworkId;
  label: string;
  rpcUrl: string;
  networkPassphrase: string;
  registryId: string;
  veId: string;
  firewallId: string;
  counterId: string;
  paymentForwarderId: string;
  nativeTokenId: string;
  trustlineClientId: string;
  backendChainId: string;
};

/**
 * The demo contracts of each network live in `src/config/networks.json` (written by
 * `scripts/deploy-client.sh`). `.env` only sets the Trustline client id and, optionally, an RPC
 * per network (`VITE_RPC_URL_TESTNET`, `VITE_RPC_URL_MAINNET`).
 */
export function loadConfig(network: NetworkId): AppConfig {
  const net = networks[network];
  const env = import.meta.env as Record<string, string | undefined>;
  return {
    ...net,
    network,
    rpcUrl: env[`VITE_RPC_URL_${network.toUpperCase()}`] || net.rpcUrl,
    trustlineClientId:
      import.meta.env.VITE_TRUSTLINE_CLIENT_ID || "PLACEHOLDER_TRUSTLINE_CLIENT_ID",
  };
}

/** The configured network whose passphrase is `passphrase`, if any. */
export function networkOfPassphrase(passphrase: string): NetworkId | undefined {
  return NETWORK_IDS.find((n) => networks[n].networkPassphrase === passphrase);
}

/** The transaction's page on the stellar.expert explorer. */
export function transactionUrl(network: NetworkId, hash: string): string {
  const name = network === "mainnet" ? "public" : network;
  return `https://stellar.expert/explorer/${name}/tx/${hash}`;
}

function clientOpts(config: AppConfig, publicKey: string) {
  return {
    contractId: "",
    networkPassphrase: config.networkPassphrase,
    rpcUrl: config.rpcUrl,
    publicKey,
    signTransaction,
  };
}

export function veClient(config: AppConfig, publicKey: string) {
  return new VeClient({
    ...clientOpts(config, publicKey),
    contractId: config.veId,
  });
}

export function firewallClient(config: AppConfig, publicKey: string) {
  return new FirewallClient({
    ...clientOpts(config, publicKey),
    contractId: config.firewallId,
  });
}

export function counterClient(config: AppConfig, publicKey: string) {
  return new CounterClient({
    ...clientOpts(config, publicKey),
    contractId: config.counterId,
  });
}

export function paymentForwarderClient(config: AppConfig, publicKey: string) {
  return new PaymentForwarderClient({
    ...clientOpts(config, publicKey),
    contractId: config.paymentForwarderId,
  });
}

export { ValidationMode };
