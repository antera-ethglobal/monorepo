"use client";

import { webEnv } from "@repo/env/web";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle } from "@repo/ui/dialog";
import type EthereumProvider from "@walletconnect/ethereum-provider";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Address, Hex } from "viem";
import { HEDERA } from "@/lib/chain/deployment";

// The visitor's wallet on the chosen Hedera network: a browser wallet (MetaMask or any EIP-1193
// wallet), or HashPack paired over WalletConnect. Both take the same requests. The wallet signs
// and sends; the site never holds a key.

type Kind = "browser" | "hashpack";

type Ethereum = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: "accountsChanged", handler: (value: string[]) => void) => void;
  removeListener?: (event: "accountsChanged", handler: (value: string[]) => void) => void;
};

const chain = {
  chainId: `0x${HEDERA.chainId.toString(16)}`,
  chainName: HEDERA.network === "mainnet" ? "Hedera Mainnet" : "Hedera Testnet",
  nativeCurrency: { name: "HBAR", symbol: "HBAR", decimals: 18 },
  rpcUrls: [HEDERA.rpcUrl],
  blockExplorerUrls: [HEDERA.explorer],
};

const browser = () =>
  typeof window === "undefined"
    ? undefined
    : (window as unknown as { ethereum?: Ethereum }).ethereum;

const projectId = webEnv.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;
// HashPack in WalletConnect's wallet list, so the pairing window shows it first.
const hashpackId = "a29498d225fa4b13468ff4d6cf4ae0ea4adcbd95f07ce8a843a1dee10b632f3f";
// Which wallet the visitor used last, so a HashPack session is picked up again after a reload.
const lastKind = "wallet-kind";

let pairing: Promise<EthereumProvider> | undefined;

// WalletConnect and its pairing window are large, so they load only once a visitor uses HashPack.
function hashpack() {
  pairing ??= import("@walletconnect/ethereum-provider")
    .then(({ EthereumProvider }) =>
      EthereumProvider.init({
        projectId: projectId!,
        optionalChains: [HEDERA.chainId],
        rpcMap: { [HEDERA.chainId]: HEDERA.rpcUrl },
        showQrModal: true,
        qrModalOptions: { themeMode: "light", explorerRecommendedWalletIds: [hashpackId] },
        metadata: {
          name: "Antera",
          description: "A vault on Hedera that trades on what a group of AI agents expect.",
          url: window.location.origin,
          icons: [],
        },
      }),
    )
    .catch((error: unknown) => {
      pairing = undefined;
      throw error;
    });
  return pairing;
}

/** The paired wallet's account on this page's network, if its session has one. */
function hederaAccount(wc: EthereumProvider) {
  const prefix = `eip155:${HEDERA.chainId}:`;
  const found = wc.session?.namespaces.eip155?.accounts.find((entry) => entry.startsWith(prefix));
  return found ? (found.slice(prefix.length).toLowerCase() as Address) : null;
}

async function pairHashpack(): Promise<{ eth: Ethereum; account: Address }> {
  const wc = await hashpack();
  if (!hederaAccount(wc)) {
    // A session left over from the other network.
    if (wc.session) await wc.disconnect();
    await wc.connect();
  }
  const account = hederaAccount(wc);
  if (!account) {
    await wc.disconnect();
    throw new Error(`That wallet shared no account on ${HEDERA.label}.`);
  }
  return { eth: wc, account };
}

async function openBrowser(): Promise<{ eth: Ethereum; account: Address }> {
  const eth = browser()!;
  const list = (await eth.request({ method: "eth_requestAccounts" })) as string[];
  return { eth, account: list[0]!.toLowerCase() as Address };
}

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
  /** Whether the visitor can connect at all: the browser has a wallet, or HashPack is set up. */
  available: boolean;
  /** Asks which wallet when there are two to choose from. */
  connect: () => Promise<Address>;
  /** Ends a HashPack session. A browser wallet is disconnected in the wallet itself. */
  disconnect: (() => Promise<void>) | null;
  /** Sends a call to a contract with an optional HBAR value, and waits until it is confirmed. */
  send: (tx: { to: Address; data: Hex; hbar?: number }) => Promise<Hex>;
  sign: (message: string) => Promise<Hex>;
};

const Context = createContext<Wallet | null>(null);

const option =
  "flex flex-col gap-0.5 rounded-xl bg-surface px-4 py-3 text-left inset-ring inset-ring-border-strong transition-colors hover:bg-fg/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent forced-colors:border";

export function WalletProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Address | null>(null);
  const [kind, setKind] = useState<Kind>("browser");
  const [available, setAvailable] = useState(Boolean(projectId));
  const [asking, setAsking] = useState<{ pick: (kind: Kind) => void; cancel: () => void } | null>(
    null,
  );
  // The wallet in use. A ref, so a call that connects first sends through the wallet it just got.
  const active = useRef<Ethereum | null>(null);

  useEffect(() => {
    const eth = browser();
    const use = (list: string[]) => {
      if (active.current === eth) setAccount((list[0]?.toLowerCase() as Address) ?? null);
    };
    eth?.on?.("accountsChanged", use);
    if (projectId && localStorage.getItem(lastKind) === "hashpack") {
      void hashpack()
        .then((wc) => {
          const found = hederaAccount(wc);
          if (!found) return;
          active.current = wc;
          setKind("hashpack");
          setAccount(found);
        })
        // WalletConnect could not be reached: the visitor connects again.
        .catch(() => {});
    } else if (eth) {
      active.current = eth;
      void eth
        .request({ method: "eth_accounts" })
        .then((list) => use(list as string[]))
        .finally(() => setAvailable(true));
    }
    return () => eth?.removeListener?.("accountsChanged", use);
  }, []);

  const leave = useCallback(() => {
    localStorage.removeItem(lastKind);
    active.current = browser() ?? null;
    setKind("browser");
    setAccount(null);
  }, []);

  useEffect(() => {
    if (kind !== "hashpack") return;
    let wc: EthereumProvider | undefined;
    let gone = false;
    const use = (list: string[]) => setAccount((list[0]?.toLowerCase() as Address) ?? null);
    void hashpack().then((ready) => {
      if (gone) return;
      wc = ready;
      wc.on("accountsChanged", use);
      wc.on("disconnect", leave);
    });
    return () => {
      gone = true;
      wc?.removeListener("accountsChanged", use);
      wc?.removeListener("disconnect", leave);
    };
  }, [kind, leave]);

  const connect = useCallback(async () => {
    const kinds: Kind[] = [];
    if (browser()) kinds.push("browser");
    if (projectId) kinds.push("hashpack");
    if (kinds.length === 0) {
      throw new Error("No browser wallet found. Install MetaMask or a similar wallet.");
    }
    const picked =
      kinds.length === 1
        ? kinds[0]!
        : await new Promise<Kind>((resolve, reject) =>
            setAsking({
              pick: (choice) => {
                setAsking(null);
                resolve(choice);
              },
              cancel: () => {
                setAsking(null);
                reject(new Error("No wallet was chosen."));
              },
            }),
          );
    const { eth, account: next } =
      picked === "hashpack" ? await pairHashpack() : await openBrowser();
    active.current = eth;
    localStorage.setItem(lastKind, picked);
    setKind(picked);
    setAccount(next);
    await ensureChain(eth);
    return next;
  }, []);

  const disconnect = useCallback(async () => {
    await (await hashpack()).disconnect();
    leave();
  }, [leave]);

  const send = useCallback(
    async ({ to, data, hbar }: { to: Address; data: Hex; hbar?: number }) => {
      const from = account ?? (await connect());
      const eth = active.current!;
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
      return (await active.current!.request({
        method: "personal_sign",
        params: [`0x${bytes.join("")}`, from],
      })) as Hex;
    },
    [account, connect],
  );

  const wallet = useMemo(
    () => ({
      account,
      available,
      connect,
      disconnect: kind === "hashpack" ? disconnect : null,
      send,
      sign,
    }),
    [account, available, connect, disconnect, kind, send, sign],
  );
  return (
    <Context.Provider value={wallet}>
      {children}
      <Dialog open={asking !== null} onOpenChange={(open) => !open && asking?.cancel()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Connect a wallet</DialogTitle>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-2">
            <button type="button" className={option} onClick={() => asking?.pick("browser")}>
              <span className="type-body font-medium">Browser wallet</span>
              <span className="type-caption text-fg-muted">
                MetaMask or another wallet in this browser
              </span>
            </button>
            <button type="button" className={option} onClick={() => asking?.pick("hashpack")}>
              <span className="type-body font-medium">HashPack</span>
              <span className="type-caption text-fg-muted">
                By QR code or pairing link. The account needs an ECDSA key.
              </span>
            </button>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </Context.Provider>
  );
}

export const useWallet = () => useContext(Context)!;
