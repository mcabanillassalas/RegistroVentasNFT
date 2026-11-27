/**
 * App.tsx — Metaplex Core NFT Manager
 * React + Vite (TypeScript) · mpl-core ^1.10.0 · umi ^1.5.1
 *
 * Providers van en main.tsx (ConnectionProvider > WalletProvider > WalletModalProvider)
 * Este archivo solo exporta el componente raíz.
 *
 * npm install @metaplex-foundation/mpl-core \
 *             @metaplex-foundation/umi \
 *             @metaplex-foundation/umi-bundle-defaults \
 *             bs58
 */

import React, { useState, useMemo, useCallback } from "react";
import type { ReactNode } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import "@solana/wallet-adapter-react-ui/styles.css";
import { walletAdapterIdentity } from "@metaplex-foundation/umi-signer-wallet-adapters";

import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { mplCore } from "@metaplex-foundation/mpl-core";
import {
  generateSigner,
  publicKey as toPublicKey,
} from "@metaplex-foundation/umi";
import type { Umi } from "@metaplex-foundation/umi";
import {
  create,
  createCollection,
  transfer,
  transferV1,
  burn,
  update,
  updateCollection,
  fetchAsset,
  fetchCollection,
  addPlugin,
  addCollectionPlugin,
  removePlugin,
  removeCollectionPlugin,
  collectionAddress,
  ruleSet,
} from "@metaplex-foundation/mpl-core";
import type { AssetV1, CollectionV1 } from "@metaplex-foundation/mpl-core";
import bs58 from "bs58";

// ─── Types ────────────────────────────────────────────────────────────────────

type NetworkKey = "devnet" | "mainnet";

interface TxResult {
  type: "success" | "error";
  message: string;
  sig?: string;
  cluster?: string;
}

interface PanelProps {
  umi: Umi;
  cluster: string;
}

type PluginTypeName =
  | "Attributes"
  | "Royalties"
  | "FreezeDelegate"
  | "BurnDelegate"
  | "TransferDelegate"
  | "UpdateDelegate";

// ─── Constants ────────────────────────────────────────────────────────────────

const ENDPOINTS: Record<NetworkKey, string> = {
  devnet:  "https://api.devnet.solana.com",
  mainnet: "https://api.mainnet-beta.solana.com",
};

const CLUSTER_LABEL: Record<NetworkKey, string> = {
  devnet:  "devnet",
  mainnet: "mainnet-beta",
};

const TABS = [
  { id: "create-asset",      label: "Create Asset"      },
  { id: "create-collection", label: "Create Collection" },
  { id: "transfer",          label: "Transfer"          },
  { id: "burn",              label: "Burn"              },
  { id: "update",            label: "Update"            },
  { id: "fetch",             label: "Fetch"             },
  { id: "plugins",           label: "Plugins"           },
] as const;

type TabId = (typeof TABS)[number]["id"];

const PLUGIN_TYPES: PluginTypeName[] = [
  "Attributes", "Royalties", "FreezeDelegate",
  "BurnDelegate", "TransferDelegate", "UpdateDelegate",
];

// ─── useUmi ──────────────────────────────────────────────────────────────────
// Construye Umi a partir del wallet adapter de Solana, igual que el proyecto
// anterior — sin paquetes extra, usando el signer del wallet directamente.

function useUmi(network: NetworkKey): Umi | null {
  const wallet = useWallet();

  return useMemo(() => {
    if (!wallet.publicKey) return null;
    return createUmi(ENDPOINTS[network])
      .use(mplCore())
      .use(walletAdapterIdentity(wallet));
  }, [wallet, network]);
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function sigStr(sig: Uint8Array): string {
  try { return bs58.encode(sig); } catch { return "[sig]"; }
}

function errMsg(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

// ─── Shared UI ───────────────────────────────────────────────────────────────

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={S.label}>{label}</label>
      {children}
    </div>
  );
}

interface InputProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  disabled?: boolean;
}
function TextInput({ value, onChange, placeholder, disabled }: InputProps) {
  return (
    <input
      style={{ ...S.input, opacity: disabled ? 0.5 : 1 } as React.CSSProperties}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder ?? ""}
      disabled={!!disabled}
    />
  );
}

interface BtnProps {
  onClick: () => void;
  loading?: boolean;
  disabled?: boolean;
  danger?: boolean;
  children: ReactNode;
}
function Btn({ onClick, loading, disabled, danger, children }: BtnProps) {
  return (
    <button
      onClick={onClick}
      disabled={!!(loading || disabled)}
      style={{
        ...S.btn,
        background: danger ? "#991b1b" : "#1a1a2e",
        opacity: loading || disabled ? 0.55 : 1,
        cursor: loading || disabled ? "not-allowed" : "pointer",
      } as React.CSSProperties}
    >
      {loading ? "Processing…" : children}
    </button>
  );
}

function TxFeedback({ r }: { r: TxResult | null }) {
  if (!r) return null;
  const ok = r.type === "success";
  return (
    <div style={{
      marginTop: 14, padding: "10px 14px", borderRadius: 8,
      border: `1px solid ${ok ? "#86efac" : "#fca5a5"}`,
      background: ok ? "#f0fdf4" : "#fff1f0",
      fontSize: 13,
    }}>
      <strong style={{ color: ok ? "#166534" : "#991b1b" }}>
        {ok ? "✓ Success" : "✗ Error"}
      </strong>
      <p style={{ margin: "4px 0 0", wordBreak: "break-all", color: ok ? "#166534" : "#991b1b" }}>
        {r.message}
      </p>
      {r.sig && (
        <a
          href={`https://explorer.solana.com/tx/${r.sig}?cluster=${r.cluster}`}
          target="_blank" rel="noreferrer"
          style={{ fontSize: 12, color: "#2563eb", display: "block", marginTop: 4 }}
        >
          View on Explorer ↗
        </a>
      )}
    </div>
  );
}

function ToggleGroup<T extends string>({
  options, value, onChange,
}: { options: { label: string; value: T }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div style={{ display: "flex", gap: 6 }}>
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)} style={{
          ...S.toggleBtn,
          background: value === o.value ? "#1a1a2e" : "transparent",
          color: value === o.value ? "#fff" : "#374151",
        }}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

// ─── Panels ───────────────────────────────────────────────────────────────────

function CreateAssetPanel({ umi, cluster }: PanelProps) {
  const [name, setName]       = useState("");
  const [uri, setUri]         = useState("");
  const [colAddr, setColAddr] = useState("");
  const [owner, setOwner]     = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState<TxResult | null>(null);

  const handle = useCallback(async () => {
    setLoading(true); setResult(null);
    try {
      const assetSigner = generateSigner(umi);
      const params: Parameters<typeof create>[1] = {
        asset: assetSigner,
        name: name.trim(),
        uri: uri.trim(),
      };
      if (owner.trim())   (params as Record<string, unknown>).owner      = toPublicKey(owner.trim());
      if (colAddr.trim()) (params as Record<string, unknown>).collection = await fetchCollection(umi, toPublicKey(colAddr.trim()));

      const tx = await create(umi, params).sendAndConfirm(umi);
      setResult({ type: "success", message: `Asset: ${assetSigner.publicKey}`, sig: sigStr(tx.signature), cluster });
      setName(""); setUri(""); setColAddr(""); setOwner("");
    } catch (e) {
      setResult({ type: "error", message: errMsg(e) });
    } finally { setLoading(false); }
  }, [umi, name, uri, colAddr, owner, cluster]);

  return (
    <>
      <Field label="Name *"><TextInput value={name} onChange={setName} placeholder="My NFT" /></Field>
      <Field label="Metadata URI *"><TextInput value={uri} onChange={setUri} placeholder="https://…/metadata.json" /></Field>
      <Field label="Collection address (optional)"><TextInput value={colAddr} onChange={setColAddr} placeholder="Collection public key" /></Field>
      <Field label="Owner address (optional)"><TextInput value={owner} onChange={setOwner} placeholder="Recipient public key" /></Field>
      <Btn onClick={handle} loading={loading} disabled={!name || !uri}>Create Asset</Btn>
      <TxFeedback r={result} />
    </>
  );
}

function CreateCollectionPanel({ umi, cluster }: PanelProps) {
  const [name, setName]       = useState("");
  const [uri, setUri]         = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState<TxResult | null>(null);

  const handle = useCallback(async () => {
    setLoading(true); setResult(null);
    try {
      const colSigner = generateSigner(umi);
      const tx = await createCollection(umi, {
        collection: colSigner,
        name: name.trim(),
        uri: uri.trim(),
      }).sendAndConfirm(umi);
      setResult({ type: "success", message: `Collection: ${colSigner.publicKey}`, sig: sigStr(tx.signature), cluster });
      setName(""); setUri("");
    } catch (e) {
      setResult({ type: "error", message: errMsg(e) });
    } finally { setLoading(false); }
  }, [umi, name, uri, cluster]);

  return (
    <>
      <Field label="Name *"><TextInput value={name} onChange={setName} placeholder="My Collection" /></Field>
      <Field label="Metadata URI *"><TextInput value={uri} onChange={setUri} placeholder="https://…/collection.json" /></Field>
      <Btn onClick={handle} loading={loading} disabled={!name || !uri}>Create Collection</Btn>
      <TxFeedback r={result} />
    </>
  );
}

function TransferPanel({ umi, cluster }: PanelProps) {
  const [assetAddr, setAssetAddr] = useState("");
  const [newOwner, setNewOwner]   = useState("");
  const [colAddr, setColAddr]     = useState("");
  const [loading, setLoading]     = useState(false);
  const [result, setResult]       = useState<TxResult | null>(null);

  const handle = useCallback(async () => {
    setLoading(true); setResult(null);
    try {
      let tx;
      if (colAddr.trim()) {
        tx = await transferV1(umi, {
          asset:      toPublicKey(assetAddr.trim()),
          newOwner:   toPublicKey(newOwner.trim()),
          collection: toPublicKey(colAddr.trim()),
        }).sendAndConfirm(umi);
      } else {
        const asset: AssetV1 = await fetchAsset(umi, toPublicKey(assetAddr.trim()));
        tx = await transfer(umi, { asset, newOwner: toPublicKey(newOwner.trim()) }).sendAndConfirm(umi);
      }
      setResult({ type: "success", message: "Asset transferred successfully.", sig: sigStr(tx.signature), cluster });
      setAssetAddr(""); setNewOwner(""); setColAddr("");
    } catch (e) {
      setResult({ type: "error", message: errMsg(e) });
    } finally { setLoading(false); }
  }, [umi, assetAddr, newOwner, colAddr, cluster]);

  return (
    <>
      <Field label="Asset address *"><TextInput value={assetAddr} onChange={setAssetAddr} placeholder="Asset public key" /></Field>
      <Field label="New owner address *"><TextInput value={newOwner} onChange={setNewOwner} placeholder="Recipient public key" /></Field>
      <Field label="Collection address (only if asset belongs to one)"><TextInput value={colAddr} onChange={setColAddr} placeholder="Collection public key" /></Field>
      <Btn onClick={handle} loading={loading} disabled={!assetAddr || !newOwner}>Transfer Asset</Btn>
      <TxFeedback r={result} />
    </>
  );
}

function BurnPanel({ umi, cluster }: PanelProps) {
  const [assetAddr, setAssetAddr] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [loading, setLoading]     = useState(false);
  const [result, setResult]       = useState<TxResult | null>(null);

  const handle = useCallback(async () => {
    setLoading(true); setResult(null);
    try {
      const asset: AssetV1 = await fetchAsset(umi, toPublicKey(assetAddr.trim()));
      const colId = collectionAddress(asset);
      const params: Parameters<typeof burn>[1] = { asset };
      if (colId) (params as Record<string, unknown>).collection = await fetchCollection(umi, colId);

      const tx = await burn(umi, params).sendAndConfirm(umi);
      setResult({ type: "success", message: "Asset burned. Rent reclaimed.", sig: sigStr(tx.signature), cluster });
      setAssetAddr(""); setConfirmed(false);
    } catch (e) {
      setResult({ type: "error", message: errMsg(e) });
    } finally { setLoading(false); }
  }, [umi, assetAddr, cluster]);

  return (
    <>
      <div style={S.warning}>⚠️ Burning is permanent and irreversible. The on-chain asset will be destroyed.</div>
      <Field label="Asset address *"><TextInput value={assetAddr} onChange={setAssetAddr} placeholder="Asset public key" /></Field>
      <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, marginBottom: 16, cursor: "pointer" }}>
        <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
        I understand this action is permanent
      </label>
      <Btn onClick={handle} loading={loading} disabled={!assetAddr || !confirmed} danger>Burn Asset</Btn>
      <TxFeedback r={result} />
    </>
  );
}

function UpdatePanel({ umi, cluster }: PanelProps) {
  const [target, setTarget]   = useState<"asset" | "collection">("asset");
  const [addr, setAddr]       = useState("");
  const [newName, setNewName] = useState("");
  const [newUri, setNewUri]   = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState<TxResult | null>(null);

  const handle = useCallback(async () => {
    setLoading(true); setResult(null);
    try {
      let tx;
      if (target === "asset") {
        const asset: AssetV1 = await fetchAsset(umi, toPublicKey(addr.trim()));
        const params: Parameters<typeof update>[1] = { asset };
        if (newName.trim()) (params as Record<string, unknown>).name = newName.trim();
        if (newUri.trim())  (params as Record<string, unknown>).uri  = newUri.trim();
        tx = await update(umi, params).sendAndConfirm(umi);
      } else {
        const col: CollectionV1 = await fetchCollection(umi, toPublicKey(addr.trim()));
        // updateCollection espera publicKey, no el objeto CollectionV1
        const params: Parameters<typeof updateCollection>[1] = { collection: col.publicKey };
        if (newName.trim()) (params as Record<string, unknown>).name = newName.trim();
        if (newUri.trim())  (params as Record<string, unknown>).uri  = newUri.trim();
        tx = await updateCollection(umi, params).sendAndConfirm(umi);
      }
      setResult({ type: "success", message: `${target === "asset" ? "Asset" : "Collection"} updated.`, sig: sigStr(tx.signature), cluster });
      setAddr(""); setNewName(""); setNewUri("");
    } catch (e) {
      setResult({ type: "error", message: errMsg(e) });
    } finally { setLoading(false); }
  }, [umi, target, addr, newName, newUri, cluster]);

  return (
    <>
      <Field label="Target">
        <ToggleGroup
          options={[{ label: "Asset", value: "asset" as const }, { label: "Collection", value: "collection" as const }]}
          value={target} onChange={setTarget}
        />
      </Field>
      <Field label={`${target === "asset" ? "Asset" : "Collection"} address *`}>
        <TextInput value={addr} onChange={setAddr} placeholder="Public key" />
      </Field>
      <Field label="New name (leave blank to keep)"><TextInput value={newName} onChange={setNewName} placeholder="Updated name" /></Field>
      <Field label="New URI (leave blank to keep)"><TextInput value={newUri} onChange={setNewUri} placeholder="https://…/metadata.json" /></Field>
      <Btn onClick={handle} loading={loading} disabled={!addr || (!newName && !newUri)}>
        Update {target === "asset" ? "Asset" : "Collection"}
      </Btn>
      <TxFeedback r={result} />
    </>
  );
}

function FetchPanel({ umi }: { umi: Umi }) {
  const [target, setTarget]   = useState<"asset" | "collection">("asset");
  const [addr, setAddr]       = useState("");
  const [loading, setLoading] = useState(false);
  const [data, setData]       = useState<AssetV1 | CollectionV1 | null>(null);
  const [err, setErr]         = useState<string | null>(null);

  const handle = useCallback(async () => {
    setLoading(true); setData(null); setErr(null);
    try {
      const result =
        target === "asset"
          ? await fetchAsset(umi, toPublicKey(addr.trim()))
          : await fetchCollection(umi, toPublicKey(addr.trim()));
      setData(result);
    } catch (e) {
      setErr(errMsg(e));
    } finally { setLoading(false); }
  }, [umi, target, addr]);

  const rows = data
    ? Object.entries(data).filter(([k]) => !["header", "discriminator"].includes(k))
    : [];

  return (
    <>
      <Field label="Target">
        <ToggleGroup
          options={[{ label: "Asset", value: "asset" as const }, { label: "Collection", value: "collection" as const }]}
          value={target}
          onChange={(v) => { setTarget(v); setData(null); setErr(null); }}
        />
      </Field>
      <Field label="Address *"><TextInput value={addr} onChange={setAddr} placeholder="Public key" /></Field>
      <Btn onClick={handle} loading={loading} disabled={!addr}>Fetch</Btn>
      {err && (
        <div style={{ marginTop: 12, padding: "10px 14px", borderRadius: 8, border: "1px solid #fca5a5", background: "#fff1f0", fontSize: 13, color: "#991b1b" }}>
          {err}
        </div>
      )}
      {data && (
        <div style={{ marginTop: 16, border: "1px solid #e5e7eb", borderRadius: 8, overflow: "hidden" }}>
          {rows.map(([key, val]) => (
            <div key={key} style={{ display: "flex", gap: 10, padding: "7px 12px", borderBottom: "1px solid #f3f4f6", alignItems: "flex-start" }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: "#6b7280", minWidth: 140, textTransform: "uppercase", letterSpacing: 0.3, paddingTop: 2 }}>
                {key}
              </span>
              <span style={{ fontSize: 13, color: "#111827", wordBreak: "break-all", flex: 1, whiteSpace: "pre-wrap" }}>
                {typeof val === "object" ? JSON.stringify(val, null, 2) : String(val)}
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

function PluginsPanel({ umi, cluster }: PanelProps) {
  const [action, setAction]           = useState<"add" | "remove">("add");
  const [scope, setScope]             = useState<"asset" | "collection">("asset");
  const [addr, setAddr]               = useState("");
  const [pluginType, setPluginType]   = useState<PluginTypeName>("Attributes");
  const [attrKey, setAttrKey]         = useState("");
  const [attrVal, setAttrVal]         = useState("");
  const [basisPts, setBasisPts]       = useState("500");
  const [creatorAddr, setCreatorAddr] = useState("");
  const [loading, setLoading]         = useState(false);
  const [result, setResult]           = useState<TxResult | null>(null);

  const handle = useCallback(async () => {
    setLoading(true); setResult(null);
    try {
      const pk = toPublicKey(addr.trim());
      let tx;

      if (action === "add") {
        if (scope === "asset") {
          if (pluginType === "Attributes") {
            tx = await addPlugin(umi, { asset: pk, plugin: { type: "Attributes", attributeList: attrKey ? [{ key: attrKey, value: attrVal }] : [] } }).sendAndConfirm(umi);
          } else if (pluginType === "Royalties") {
            const creator = creatorAddr.trim() ? toPublicKey(creatorAddr.trim()) : umi.identity.publicKey;
            tx = await addPlugin(umi, { asset: pk, plugin: { type: "Royalties", basisPoints: parseInt(basisPts, 10) || 500, creators: [{ address: creator, percentage: 100 }], ruleSet: ruleSet("None") } }).sendAndConfirm(umi);
          } else if (pluginType === "FreezeDelegate") {
            tx = await addPlugin(umi, { asset: pk, plugin: { type: "FreezeDelegate", frozen: false } }).sendAndConfirm(umi);
          } else if (pluginType === "BurnDelegate") {
            tx = await addPlugin(umi, { asset: pk, plugin: { type: "BurnDelegate" } }).sendAndConfirm(umi);
          } else if (pluginType === "TransferDelegate") {
            tx = await addPlugin(umi, { asset: pk, plugin: { type: "TransferDelegate" } }).sendAndConfirm(umi);
          } else if (pluginType === "UpdateDelegate") {
            tx = await addPlugin(umi, { asset: pk, plugin: { type: "UpdateDelegate", additionalDelegates: [] } }).sendAndConfirm(umi);
          }
        } else {
          if (pluginType === "Attributes") {
            tx = await addCollectionPlugin(umi, { collection: pk, plugin: { type: "Attributes", attributeList: attrKey ? [{ key: attrKey, value: attrVal }] : [] } }).sendAndConfirm(umi);
          } else if (pluginType === "Royalties") {
            const creator = creatorAddr.trim() ? toPublicKey(creatorAddr.trim()) : umi.identity.publicKey;
            tx = await addCollectionPlugin(umi, { collection: pk, plugin: { type: "Royalties", basisPoints: parseInt(basisPts, 10) || 500, creators: [{ address: creator, percentage: 100 }], ruleSet: ruleSet("None") } }).sendAndConfirm(umi);
          } else if (pluginType === "UpdateDelegate") {
            tx = await addCollectionPlugin(umi, { collection: pk, plugin: { type: "UpdateDelegate", additionalDelegates: [] } }).sendAndConfirm(umi);
          } else {
            throw new Error(`Plugin "${pluginType}" is not supported on Collections.`);
          }
        }
      } else {
        if (scope === "asset") {
          tx = await removePlugin(umi, { asset: pk, plugin: { type: pluginType } }).sendAndConfirm(umi);
        } else {
          tx = await removeCollectionPlugin(umi, { collection: pk, plugin: { type: pluginType } }).sendAndConfirm(umi);
        }
      }

      if (!tx) throw new Error("Transaction not sent.");
      setResult({ type: "success", message: `Plugin ${pluginType} ${action === "add" ? "added to" : "removed from"} ${scope}.`, sig: sigStr(tx.signature), cluster });
      setAddr(""); setAttrKey(""); setAttrVal(""); setCreatorAddr("");
    } catch (e) {
      setResult({ type: "error", message: errMsg(e) });
    } finally { setLoading(false); }
  }, [umi, action, scope, addr, pluginType, attrKey, attrVal, basisPts, creatorAddr, cluster]);

  return (
    <>
      <div style={{ display: "flex", gap: 16, marginBottom: 14, flexWrap: "wrap" as const }}>
        <Field label="Action">
          <ToggleGroup options={[{ label: "Add", value: "add" as const }, { label: "Remove", value: "remove" as const }]} value={action} onChange={setAction} />
        </Field>
        <Field label="Scope">
          <ToggleGroup options={[{ label: "Asset", value: "asset" as const }, { label: "Collection", value: "collection" as const }]} value={scope} onChange={setScope} />
        </Field>
      </div>
      <Field label={`${scope === "asset" ? "Asset" : "Collection"} address *`}>
        <TextInput value={addr} onChange={setAddr} placeholder="Public key" />
      </Field>
      <Field label="Plugin type">
        <select value={pluginType} onChange={(e) => setPluginType(e.target.value as PluginTypeName)} style={S.select}>
          {PLUGIN_TYPES.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </Field>
      {action === "add" && pluginType === "Attributes" && (
        <div style={{ display: "flex", gap: 8 }}>
          <Field label="Key"><TextInput value={attrKey} onChange={setAttrKey} placeholder="trait_type" /></Field>
          <Field label="Value"><TextInput value={attrVal} onChange={setAttrVal} placeholder="value" /></Field>
        </div>
      )}
      {action === "add" && pluginType === "Royalties" && (
        <>
          <Field label="Basis points (500 = 5%)"><TextInput value={basisPts} onChange={setBasisPts} placeholder="500" /></Field>
          <Field label="Creator address (blank = your wallet)"><TextInput value={creatorAddr} onChange={setCreatorAddr} placeholder="Creator public key" /></Field>
        </>
      )}
      <Btn onClick={handle} loading={loading} disabled={!addr}>
        {action === "add" ? "Add Plugin" : "Remove Plugin"}
      </Btn>
      <TxFeedback r={result} />
    </>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────

export default function App() {
  const wallet                    = useWallet();
  const [network, setNetwork]     = useState<NetworkKey>("devnet");
  const [activeTab, setActiveTab] = useState<TabId>("create-asset");
  const umi                       = useUmi(network);
  const cluster                   = CLUSTER_LABEL[network];

  const renderPanel = () => {
    if (!wallet.connected || !umi) {
      return (
        <div style={{ textAlign: "center", padding: "48px 0" }}>
          <p style={{ color: "#6b7280", marginBottom: 20, fontSize: 15 }}>
            Connect your wallet to manage NFTs on <strong>{network}</strong>.
          </p>
          <WalletMultiButton />
        </div>
      );
    }
    const props: PanelProps = { umi, cluster };
    switch (activeTab) {
      case "create-asset":      return <CreateAssetPanel {...props} />;
      case "create-collection": return <CreateCollectionPanel {...props} />;
      case "transfer":          return <TransferPanel {...props} />;
      case "burn":              return <BurnPanel {...props} />;
      case "update":            return <UpdatePanel {...props} />;
      case "fetch":             return <FetchPanel umi={umi} />;
      case "plugins":           return <PluginsPanel {...props} />;
    }
  };

  return (
    <div style={S.container}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap" as const, gap: 12, marginBottom: 16 }}>
        <div>
          <h1 style={S.title}>NFT Manager</h1>
          <p style={S.subtitle}>Metaplex Core · JavaScript SDK</p>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" as const }}>
          <select value={network} onChange={(e) => setNetwork(e.target.value as NetworkKey)} style={{ ...S.select, width: "auto" }}>
            <option value="devnet">Devnet</option>
            <option value="mainnet">Mainnet</option>
          </select>
          <WalletMultiButton />
        </div>
      </div>

      {/* Wallet bar */}
      {wallet.connected && wallet.publicKey && (
        <div style={S.walletBar}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e", display: "inline-block" }} />
          <span style={{ fontSize: 13, color: "#374151", fontFamily: "monospace" }}>
            {wallet.publicKey.toBase58().slice(0, 8)}…{wallet.publicKey.toBase58().slice(-6)}
          </span>
          <span style={S.badge}>{network}</span>
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: "flex", gap: 0, borderBottom: "1px solid #e5e7eb", marginBottom: 24, overflowX: "auto" as const }}>
        {TABS.map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
            ...S.tab,
            color: activeTab === tab.id ? "#1a1a2e" : "#6b7280",
            fontWeight: activeTab === tab.id ? 600 : 400,
            borderBottom: `2px solid ${activeTab === tab.id ? "#1a1a2e" : "transparent"}`,
          }}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Panel */}
      <div style={S.panel}>{renderPanel()}</div>
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const S: Record<string, React.CSSProperties> = {
  container: { fontFamily: "'Inter', sans-serif", maxWidth: 760, margin: "0 auto", padding: "24px 16px", color: "#111827" },
  title:     { fontSize: 24, fontWeight: 700, margin: 0, color: "#1a1a2e" },
  subtitle:  { fontSize: 13, color: "#6b7280", margin: "4px 0 0" },
  walletBar: { display: "flex", alignItems: "center", gap: 8, padding: "6px 12px", background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 8, marginBottom: 16 },
  badge:     { fontSize: 11, padding: "2px 8px", borderRadius: 9999, background: "#ede9fe", color: "#6d28d9", fontWeight: 500, textTransform: "uppercase", letterSpacing: 0.5 },
  tab:       { padding: "10px 14px", background: "none", border: "none", cursor: "pointer", fontSize: 13, whiteSpace: "nowrap", transition: "color 0.15s" },
  panel:     { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 24, minHeight: 200 },
  label:     { display: "block", fontSize: 13, fontWeight: 500, color: "#374151", marginBottom: 5 },
  input:     { width: "100%", padding: "9px 12px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 14, outline: "none", boxSizing: "border-box", background: "#fff" },
  select:    { padding: "8px 12px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 13, background: "#fff", cursor: "pointer", width: "100%" },
  btn:       { padding: "10px 20px", color: "#fff", border: "none", borderRadius: 8, fontSize: 14, fontWeight: 500, transition: "opacity 0.15s", marginTop: 4 },
  toggleBtn: { padding: "7px 12px", border: "1px solid #d1d5db", borderRadius: 8, fontSize: 13, cursor: "pointer", transition: "all 0.15s" },
  warning:   { padding: "10px 14px", background: "#fffbeb", border: "1px solid #fcd34d", borderRadius: 8, fontSize: 13, color: "#92400e", marginBottom: 16 },
};