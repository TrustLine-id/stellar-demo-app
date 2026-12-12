/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_TRUSTLINE_CLIENT_ID?: string;
  readonly VITE_RPC_URL_TESTNET?: string;
  readonly VITE_RPC_URL_MAINNET?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
