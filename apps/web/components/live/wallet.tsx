"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Address, Hex } from "viem";
import { HEDERA } from "@/lib/chain/deployment";

// The visitor's browser wallet (MetaMask or any EIP-1193 wallet) on the chosen Hedera network. The wallet
// signs and sends; the site never holds a key.

type Ethereum = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, handler: (value: string[]) => void) => void;
  removeListener?: (event: string, handler: (value: string[]) => void) => void;
};

const chain = {
  chainId: `0x${HEDERA.chainId.toString(16)}`,
  chainName: HEDERA.network === "mainnet" ? "Hedera Mainnet" : "Hedera Testnet",
  nativeCurrency: { name: "HBAR", symbol: "HBAR", decimals: 18 },
  rpcUrls: [HEDERA.rpcUrl],
  blockExplorerUrls: [HEDERA.explorer],
};

const provider = () =>
  typeof window === "undefined"
    ? undefined
    : (window as unknown as { ethereum?: Ethereum }).ethereum;

/** HBAR as the relay wants a transaction's value: weibars, 18 decimals. */
function weibarHex(hbar: number) {
  return `0x${(BigInt(Math.round(hbar * 1e8)) * 10n ** 10n).toString(16)}`;
}

async function ensureChain(eth: Ethereum) {
  try {
    await eth.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: chain.chainId }],
    });
  } catch (error) {
    // 4902: the wallet doesn't know the chain yet.
    if ((error as { code?: number }).code !== 4902) throw error;
    await eth.request({ method: "wallet_addEthereumChain", params: [chain] });
  }
}

async function confirmed(eth: Ethereum, hash: Hex) {
  for (let i = 0; i < 60; i++) {
    const receipt = (await eth.request({
      method: "eth_getTransactionReceipt",
      params: [hash],
    })) as { status: string } | null;
    if (receipt) return receipt.status === "0x1";
    await new Promise((done) => setTimeout(done, 1500));
  }
  throw new Error("The transaction was sent but is not confirmed yet.");
}

/** A wallet's error in one short line a visitor can read. */
export function walletError(error: unknown) {
  const known = error as { code?: number; shortMessage?: string; message?: string };
  if (known.code === 4001) return "You declined it in the wallet.";
  return (known.shortMessage ?? known.message ?? "The wallet refused the request.").slice(0, 160);
}

type Wallet = {
  account: Address | null;
  /** Whether the browser has a wallet at all. */
  available: boolean;
  connect: () => Promise<Address>;
  /** Sends a call to a contract with an optional HBAR value, and waits until it is confirmed. */
  send: (tx: { to: Address; data: Hex; hbar?: number }) => Promise<Hex>;
  sign: (message: string) => Promise<Hex>;
};

const Context = createContext<Wallet | null>(null);

export function WalletProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Address | null>(null);
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    const eth = provider();
    if (!eth) return;
    const use = (list: string[]) => setAccount((list[0]?.toLowerCase() as Address) ?? null);
    void eth
      .request({ method: "eth_accounts" })
      .then((list) => use(list as string[]))
      .finally(() => setAvailable(true));
    eth.on?.("accountsChanged", use);
    return () => eth.removeListener?.("accountsChanged", use);
  }, []);

  const connect = useCallback(async () => {
    const eth = provider();
    if (!eth) throw new Error("No browser wallet found. Install MetaMask or a similar wallet.");
    const list = (await eth.request({ method: "eth_requestAccounts" })) as string[];
    const next = list[0]!.toLowerCase() as Address;
    setAccount(next);
    await ensureChain(eth);
    return next;
  }, []);

  const send = useCallback(
    async ({ to, data, hbar }: { to: Address; data: Hex; hbar?: number }) => {
      const from = account ?? (await connect());
      const eth = provider()!;
      await ensureChain(eth);
      const tx = { from, to, data, ...(hbar ? { value: weibarHex(hbar) } : {}) };
      const hash = (await eth.request({ method: "eth_sendTransaction", params: [tx] })) as Hex;
      if (!(await confirmed(eth, hash))) throw new Error("The contract refused the transaction.");
      return hash;
    },
    [account, connect],
  );

  const sign = useCallback(
    async (message: string) => {
      const from = account ?? (await connect());
      const bytes = Array.from(new TextEncoder().encode(message), (b) =>
        b.toString(16).padStart(2, "0"),
      );
      return (await provider()!.request({
        method: "personal_sign",
        params: [`0x${bytes.join("")}`, from],
      })) as Hex;
    },
    [account, connect],
  );

  const wallet = useMemo(
    () => ({ account, available, connect, send, sign }),
    [account, available, connect, send, sign],
  );
  return <Context.Provider value={wallet}>{children}</Context.Provider>;
}

export const useWallet = () => useContext(Context)!;
