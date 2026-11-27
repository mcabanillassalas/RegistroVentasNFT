/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║              Metaplex Core — NFT Basics (mpl-core)              ║
 * ║   Basado en: https://www.metaplex.com/docs/smart-contracts/core ║
 * ╚══════════════════════════════════════════════════════════════════╝
 * 
 */

import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import { mplCore }   from "@metaplex-foundation/mpl-core";
import {
  generateSigner,
  keypairIdentity,
  publicKey as toPublicKey,
  createSignerFromKeypair,
} from "@metaplex-foundation/umi";
import type { Umi, PublicKey } from "@metaplex-foundation/umi";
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

// ─────────────────────────────────────────────────────────────────────────────
// CONFIGURACIÓN GLOBAL
// ─────────────────────────────────────────────────────────────────────────────
const DEVNET_URL = "https://api.devnet.solana.com";

const section = (title: string) =>
  console.log(`\n${"─".repeat(60)}\n  ${title}\n${"─".repeat(60)}`);

// ─────────────────────────────────────────────────────────────────────────────
// TIPOS
// ─────────────────────────────────────────────────────────────────────────────

/** Configuración mínima para crear un Asset */
export interface AssetConfig {
  name:        string;   // ej. "Mi NFT #1"
  uri:         string;   // URL al JSON de metadata (raw GitHub, Arweave, IPFS)
  collection?: string;   // public key de la colección (opcional)
  owner?:      string;   // wallet destino (opcional — default: signer)
}

/** Configuración mínima para crear una Colección */
export interface CollectionConfig {
  name: string;   // ej. "Mi Colección"
  uri:  string;   // URL al JSON de metadata de la colección
}

/** Resultado de createAsset */
export interface AssetResult {
  assetAddress: PublicKey;
  signature:    string;
}

/** Resultado de createCollection */
export interface CollectionResult {
  collectionAddress: PublicKey;
  signature:         string;
}

// ─────────────────────────────────────────────────────────────────────────────
// UTILIDADES
// ─────────────────────────────────────────────────────────────────────────────

/** Convierte Uint8Array de firma a string base58 legible */
function sigStr(sig: Uint8Array): string {
  return bs58.encode(sig);
}

/** Inicializa Umi con un keypair en formato array de bytes */
export function initUmi(keypairBytes: number[], endpoint = DEVNET_URL): Umi {
  const umi        = createUmi(endpoint).use(mplCore());
  const umiKeypair = umi.eddsa.createKeypairFromSecretKey(
    Uint8Array.from(keypairBytes)
  );
  umi.use(keypairIdentity(createSignerFromKeypair(umi, umiKeypair)));
  return umi;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. CREATE ASSET
// https://www.metaplex.com/docs/smart-contracts/core/create-asset
//
// Crea un nuevo NFT (Asset) en Solana.
// Opcionalmente puede pertenecer a una Colección y tener un owner distinto
// al signer.
//
// Equivale a:
//   mplx core asset create --name "Mi NFT" --uri "https://..."
// ─────────────────────────────────────────────────────────────────────────────
export async function createAsset(
  umi:    Umi,
  config: AssetConfig
): Promise<AssetResult> {
  const assetSigner = generateSigner(umi);

  const params: Parameters<typeof create>[1] = {
    asset: assetSigner,
    name:  config.name,
    uri:   config.uri,
  };

  if (config.owner) {
    (params as Record<string, unknown>).owner = toPublicKey(config.owner);
  }

  if (config.collection) {
    const col = await fetchCollection(umi, toPublicKey(config.collection));
    (params as Record<string, unknown>).collection = col;
  }

  const tx = await create(umi, params).sendAndConfirm(umi);

  console.log("✅ Asset creado:", assetSigner.publicKey.toString());
  console.log("   Nombre    :", config.name);
  console.log("   URI       :", config.uri);
  if (config.collection) console.log("   Colección :", config.collection);
  if (config.owner)      console.log("   Owner     :", config.owner);
  console.log("   Signature :", sigStr(tx.signature));

  return {
    assetAddress: assetSigner.publicKey,
    signature:    sigStr(tx.signature),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. CREATE COLLECTION
// https://www.metaplex.com/docs/smart-contracts/core/collections/create
//
// Crea una Colección a la que luego se pueden agregar Assets.
// Las colecciones pueden tener plugins que aplican a todos sus Assets
// (ej. Royalties a nivel colección).
//
// Equivale a:
//   mplx core collection create --name "Mi Colección" --uri "https://..."
// ─────────────────────────────────────────────────────────────────────────────
export async function createNftCollection(
  umi:    Umi,
  config: CollectionConfig
): Promise<CollectionResult> {
  const collectionSigner = generateSigner(umi);

  const tx = await createCollection(umi, {
    collection: collectionSigner,
    name:       config.name,
    uri:        config.uri,
  }).sendAndConfirm(umi);

  console.log("✅ Colección creada:", collectionSigner.publicKey.toString());
  console.log("   Nombre    :", config.name);
  console.log("   URI       :", config.uri);
  console.log("   Signature :", sigStr(tx.signature));

  return {
    collectionAddress: collectionSigner.publicKey,
    signature:         sigStr(tx.signature),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. FETCH ASSET
// https://www.metaplex.com/docs/smart-contracts/core/fetch
//
// Lee los datos on-chain de un Asset: nombre, URI, owner, plugins, etc.
// No genera transacción ni costo.
// ─────────────────────────────────────────────────────────────────────────────
export async function getAsset(
  umi:          Umi,
  assetAddress: string
): Promise<AssetV1> {
  const asset = await fetchAsset(umi, toPublicKey(assetAddress));

  console.log("🔍 Asset:", assetAddress);
  console.log("   Nombre          :", asset.name);
  console.log("   URI             :", asset.uri);
  console.log("   Owner           :", asset.owner.toString());
  console.log("   UpdateAuthority :", JSON.stringify(asset.updateAuthority));
  console.log("   Colección       :", collectionAddress(asset)?.toString() ?? "ninguna");

  return asset;
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. FETCH COLLECTION
// https://www.metaplex.com/docs/smart-contracts/core/collections/fetch
//
// Lee los datos on-chain de una Colección.
// No genera transacción ni costo.
// ─────────────────────────────────────────────────────────────────────────────
export async function getCollection(
  umi:               Umi,
  collectionAddress: string
): Promise<CollectionV1> {
  const col = await fetchCollection(umi, toPublicKey(collectionAddress));

  console.log("🔍 Colección:", collectionAddress);
  console.log("   Nombre          :", col.name);
  console.log("   URI             :", col.uri);
  console.log("   UpdateAuthority :", col.updateAuthority.toString());
  console.log("   Assets minteados:", col.numMinted);
  console.log("   Assets actuales :", col.currentSize);

  return col;
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. TRANSFER ASSET
// https://www.metaplex.com/docs/smart-contracts/core/transfer
//
// Transfiere un Asset a una nueva wallet.
// Solo puede hacerlo el owner actual o un Transfer Delegate.
// Si el Asset pertenece a una Colección, usa transferV1 con la dirección
// de la colección.
//
// Los delegates (Transfer, Burn, Freeze) se revocan automáticamente
// tras una transferencia exitosa.
//
// Equivale a:
//   mplx core asset transfer <assetId> --new-owner <wallet>
// ─────────────────────────────────────────────────────────────────────────────
export async function transferAsset(
  umi:          Umi,
  assetAddress: string,
  newOwner:     string,
  collectionAddr?: string   // requerido si el asset pertenece a una colección
): Promise<string> {
  let sig: string;

  if (collectionAddr) {
    // Asset en colección — transferV1 recibe publicKeys directamente
    const tx = await transferV1(umi, {
      asset:      toPublicKey(assetAddress),
      newOwner:   toPublicKey(newOwner),
      collection: toPublicKey(collectionAddr),
    }).sendAndConfirm(umi);
    sig = sigStr(tx.signature);
  } else {
    // Asset standalone — transfer() requiere el objeto AssetV1 completo
    const asset = await fetchAsset(umi, toPublicKey(assetAddress));
    const tx    = await transfer(umi, { asset, newOwner: toPublicKey(newOwner) }).sendAndConfirm(umi);
    sig = sigStr(tx.signature);
  }

  console.log("✅ Asset transferido");
  console.log("   Asset     :", assetAddress);
  console.log("   Nuevo owner:", newOwner);
  if (collectionAddr) console.log("   Colección :", collectionAddr);
  console.log("   Signature :", sig);

  return sig;
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. BURN ASSET
// https://www.metaplex.com/docs/smart-contracts/core/burn
//
// Destruye permanentemente un Asset y recupera el SOL de renta (~0.0028 SOL).
// Solo puede hacerlo el owner o un Burn Delegate.
// La colección se detecta automáticamente desde los datos on-chain.
//
// ⚠️  Acción irreversible.
//
// Equivale a:
//   mplx core asset burn <assetId>
// ─────────────────────────────────────────────────────────────────────────────
export async function burnAsset(
  umi:          Umi,
  assetAddress: string
): Promise<string> {
  // Siempre fetch primero — burn() requiere el objeto AssetV1 completo
  const asset = await fetchAsset(umi, toPublicKey(assetAddress));
  const colId  = collectionAddress(asset);

  const params: Parameters<typeof burn>[1] = { asset };

  // Si el asset pertenece a una colección, se debe incluir
  if (colId) {
    const col = await fetchCollection(umi, colId);
    (params as Record<string, unknown>).collection = col;
    console.log("   Colección detectada:", colId.toString());
  }

  const tx = await burn(umi, params).sendAndConfirm(umi);
  const sig = sigStr(tx.signature);

  console.log("✅ Asset quemado:", assetAddress);
  console.log("   Renta recuperada (~0.0028 SOL)");
  console.log("   Signature:", sig);

  return sig;
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. UPDATE ASSET
// https://www.metaplex.com/docs/smart-contracts/core/update
//
// Modifica nombre y/o URI de metadata de un Asset existente.
// Solo puede hacerlo la update authority o un Update Delegate.
// Omite los campos que no quieras cambiar (undefined = sin cambio).
//
// Equivale a:
//   mplx core asset update <assetId> --name "Nuevo nombre" --uri "https://..."
// ─────────────────────────────────────────────────────────────────────────────
export async function updateAsset(
  umi:          Umi,
  assetAddress: string,
  newName?:     string,
  newUri?:      string
): Promise<string> {
  const asset  = await fetchAsset(umi, toPublicKey(assetAddress));
  const params: Parameters<typeof update>[1] = { asset };

  if (newName) (params as Record<string, unknown>).name = newName;
  if (newUri)  (params as Record<string, unknown>).uri  = newUri;

  const tx  = await update(umi, params).sendAndConfirm(umi);
  const sig = sigStr(tx.signature);

  console.log("✅ Asset actualizado:", assetAddress);
  if (newName) console.log("   Nuevo nombre:", newName);
  if (newUri)  console.log("   Nueva URI   :", newUri);
  console.log("   Signature:", sig);

  return sig;
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. UPDATE COLLECTION
// https://www.metaplex.com/docs/smart-contracts/core/collections/update
//
// Modifica nombre y/o URI de metadata de una Colección existente.
// Solo puede hacerlo la update authority de la colección.
//
// Equivale a:
//   mplx core collection update <collectionId> --name "Nuevo" --uri "https://..."
// ─────────────────────────────────────────────────────────────────────────────
export async function updateNftCollection(
  umi:               Umi,
  collectionAddress: string,
  newName?:          string,
  newUri?:           string
): Promise<string> {
  // updateCollection espera publicKey, no el objeto CollectionV1 completo
  const params: Parameters<typeof updateCollection>[1] = {
    collection: toPublicKey(collectionAddress),
  };

  if (newName) (params as Record<string, unknown>).name = newName;
  if (newUri)  (params as Record<string, unknown>).uri  = newUri;

  const tx  = await updateCollection(umi, params).sendAndConfirm(umi);
  const sig = sigStr(tx.signature);

  console.log("✅ Colección actualizada:", collectionAddress);
  if (newName) console.log("   Nuevo nombre:", newName);
  if (newUri)  console.log("   Nueva URI   :", newUri);
  console.log("   Signature:", sig);

  return sig;
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. ADD PLUGIN TO ASSET
// https://www.metaplex.com/docs/smart-contracts/core/plugins/adding-plugins
//
// Agrega un plugin a un Asset existente.
// Plugins disponibles y sus campos requeridos:
//
//   Attributes      → attributeList: [{ key, value }]
//   Royalties       → basisPoints (100=1%), creators [{ address, percentage }], ruleSet
//   FreezeDelegate  → frozen: boolean
//   BurnDelegate    → (sin campos extra)
//   TransferDelegate→ (sin campos extra)
//   UpdateDelegate  → additionalDelegates: []
//
// Owner Managed plugins (FreezeDelegate, BurnDelegate, TransferDelegate)
// requieren la firma del owner.
// Authority Managed plugins (Royalties, Attributes, UpdateDelegate)
// requieren la firma de la update authority.
// ─────────────────────────────────────────────────────────────────────────────

export async function addRoyalties(
  umi:          Umi,
  assetAddress: string,
  basisPoints:  number,          // 500 = 5%
  creatorAddress: string         // wallet que recibe regalías
): Promise<string> {
  const tx = await addPlugin(umi, {
    asset: toPublicKey(assetAddress),
    plugin: {
      type:        "Royalties",
      basisPoints,
      creators:    [{ address: toPublicKey(creatorAddress), percentage: 100 }],
      ruleSet:     ruleSet("None"),
    },
  }).sendAndConfirm(umi);
  const sig = sigStr(tx.signature);

  console.log("✅ Plugin Royalties agregado:", assetAddress);
  console.log("   Basis points:", basisPoints, `(${basisPoints / 100}%)`);
  console.log("   Creator     :", creatorAddress);
  console.log("   Signature   :", sig);

  return sig;
}

export async function addAttributes(
  umi:          Umi,
  assetAddress: string,
  attributes:   { key: string; value: string }[]
): Promise<string> {
  const tx = await addPlugin(umi, {
    asset:  toPublicKey(assetAddress),
    plugin: { type: "Attributes", attributeList: attributes },
  }).sendAndConfirm(umi);
  const sig = sigStr(tx.signature);

  console.log("✅ Plugin Attributes agregado:", assetAddress);
  attributes.forEach(a => console.log(`   ${a.key}: ${a.value}`));
  console.log("   Signature:", sig);

  return sig;
}

export async function addFreezeDelegate(
  umi:          Umi,
  assetAddress: string,
  frozen:       boolean = false
): Promise<string> {
  const tx = await addPlugin(umi, {
    asset:  toPublicKey(assetAddress),
    plugin: { type: "FreezeDelegate", frozen },
  }).sendAndConfirm(umi);
  const sig = sigStr(tx.signature);

  console.log("✅ Plugin FreezeDelegate agregado:", assetAddress);
  console.log("   Estado inicial:", frozen ? "FROZEN" : "UNFROZEN");
  console.log("   Signature     :", sig);

  return sig;
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. ADD PLUGIN TO COLLECTION
// https://www.metaplex.com/docs/smart-contracts/core/plugins/adding-plugins
//
// Agrega un plugin a una Colección. Los plugins de colección aplican a todos
// los Assets que pertenecen a ella (ej. Royalties a nivel colección).
// Las colecciones solo soportan Authority Managed plugins.
// ─────────────────────────────────────────────────────────────────────────────

export async function addCollectionRoyalties(
  umi:               Umi,
  collectionAddress: string,
  basisPoints:       number,
  creatorAddress:    string
): Promise<string> {
  const tx = await addCollectionPlugin(umi, {
    collection: toPublicKey(collectionAddress),
    plugin: {
      type:        "Royalties",
      basisPoints,
      creators:    [{ address: toPublicKey(creatorAddress), percentage: 100 }],
      ruleSet:     ruleSet("None"),
    },
  }).sendAndConfirm(umi);
  const sig = sigStr(tx.signature);

  console.log("✅ Plugin Royalties agregado a Colección:", collectionAddress);
  console.log("   Basis points:", basisPoints, `(${basisPoints / 100}%)`);
  console.log("   Creator     :", creatorAddress);
  console.log("   Signature   :", sig);

  return sig;
}

// ─────────────────────────────────────────────────────────────────────────────
// 11. REMOVE PLUGIN FROM ASSET
// https://www.metaplex.com/docs/smart-contracts/core/plugins/removing-plugins
//
// Elimina un plugin de un Asset. La renta del plugin se recupera.
// Solo puede hacerlo quien tenga autoridad sobre ese plugin.
// Los plugins Permanent no pueden eliminarse.
// ─────────────────────────────────────────────────────────────────────────────
export async function removeAssetPlugin(
  umi:          Umi,
  assetAddress: string,
  pluginType:   "Attributes" | "Royalties" | "FreezeDelegate" | "BurnDelegate" | "TransferDelegate" | "UpdateDelegate"
): Promise<string> {
  const tx = await removePlugin(umi, {
    asset:  toPublicKey(assetAddress),
    plugin: { type: pluginType },
  }).sendAndConfirm(umi);
  const sig = sigStr(tx.signature);

  console.log(`✅ Plugin ${pluginType} eliminado del Asset:`, assetAddress);
  console.log("   Signature:", sig);

  return sig;
}

// ─────────────────────────────────────────────────────────────────────────────
// 12. REMOVE PLUGIN FROM COLLECTION
// https://www.metaplex.com/docs/smart-contracts/core/plugins/removing-plugins
// ─────────────────────────────────────────────────────────────────────────────
export async function removeCollectionPlugin_(
  umi:               Umi,
  collectionAddress: string,
  pluginType:        "Attributes" | "Royalties" | "UpdateDelegate"
): Promise<string> {
  const tx = await removeCollectionPlugin(umi, {
    collection: toPublicKey(collectionAddress),
    plugin:     { type: pluginType },
  }).sendAndConfirm(umi);
  const sig = sigStr(tx.signature);

  console.log(`✅ Plugin ${pluginType} eliminado de Colección:`, collectionAddress);
  console.log("   Signature:", sig);

  return sig;
}

// ═════════════════════════════════════════════════════════════════════════════
//  EJEMPLO DE USO — flujo completo
// ═════════════════════════════════════════════════════════════════════════════
async function main() {
  // Carga tu keypair desde archivo. Genera uno con:
  //   solana-keygen new --outfile keypair.json
  // y haz airdrop con:
  //   solana airdrop 2 --url devnet
  //
  // const keypairBytes = loadKeypair("./keypair.json");
  // const umi = initUmi(keypairBytes);
  //
  // Para pruebas rápidas generamos uno nuevo (necesita airdrop):
  const umi = createUmi(DEVNET_URL).use(mplCore());
  const signer = generateSigner(umi);
  umi.use(keypairIdentity(signer));

  console.log("Signer:", signer.publicKey.toString());
  console.log("⚠️  Recuerda hacer airdrop antes de ejecutar:");
  console.log(`   solana airdrop 2 ${signer.publicKey} --url devnet\n`);

  // ── 1. Crear Colección ────────────────────────────────────────────────────
  section("1. createNftCollection");
  const { collectionAddress: colAddr } = await createNftCollection(umi, {
    name: "Mi Colección",
    uri:  "https://raw.githubusercontent.com/user/repo/main/collection.json",
    // collection.json: { name, description, image }
  });

  // ── 10. Agregar Royalties a la Colección (aplica a todos sus assets) ──────
  section("10. addCollectionRoyalties");
  await addCollectionRoyalties(
    umi,
    colAddr.toString(),
    500,                          // 5%
    signer.publicKey.toString()   // creator que recibe regalías
  );

  // ── 2. Crear Asset en la Colección ────────────────────────────────────────
  section("2. createAsset (en colección)");
  const { assetAddress } = await createAsset(umi, {
    name:       "Mi NFT #1",
    uri:        "https://raw.githubusercontent.com/user/repo/main/nft1.json",
    // nft1.json: { name, description, image, attributes: [...] }
    collection: colAddr.toString(),
  });

  // ── 3. Fetch Asset ────────────────────────────────────────────────────────
  section("3. getAsset");
  await getAsset(umi, assetAddress.toString());

  // ── 4. Fetch Collection ───────────────────────────────────────────────────
  section("4. getCollection");
  await getCollection(umi, colAddr.toString());

  // ── 9a. Agregar plugin Attributes al Asset ────────────────────────────────
  section("9a. addAttributes");
  await addAttributes(umi, assetAddress.toString(), [
    { key: "Background", value: "Azul" },
    { key: "Rareza",     value: "Legendario" },
  ]);

  // ── 9b. Agregar plugin FreezeDelegate al Asset ────────────────────────────
  section("9b. addFreezeDelegate");
  await addFreezeDelegate(umi, assetAddress.toString(), false);

  // ── 7. Actualizar metadata del Asset ──────────────────────────────────────
  section("7. updateAsset");
  await updateAsset(
    umi,
    assetAddress.toString(),
    "Mi NFT #1 v2",               // nuevo nombre
    "https://raw.githubusercontent.com/user/repo/main/nft1-v2.json" // nueva URI
  );

  // ── 8. Actualizar metadata de la Colección ────────────────────────────────
  section("8. updateNftCollection");
  await updateNftCollection(
    umi,
    colAddr.toString(),
    "Mi Colección v2",
    // undefined → no cambia la URI
  );

  // ── 11. Eliminar plugin FreezeDelegate del Asset ──────────────────────────
  section("11. removeAssetPlugin");
  await removeAssetPlugin(umi, assetAddress.toString(), "FreezeDelegate");

  // ── 5. Transferir Asset ───────────────────────────────────────────────────
  section("5. transferAsset");
  const recipient = generateSigner(umi);
  // Nota: para transferir un asset en colección se usa transferV1 internamente
  await transferAsset(
    umi,
    assetAddress.toString(),
    recipient.publicKey.toString(),
    colAddr.toString()             // colección requerida porque el asset pertenece a una
  );

  // ── 6. Quemar Asset ───────────────────────────────────────────────────────
  // Para quemar necesitamos ser el owner — usamos otro asset standalone de ejemplo
  section("6. burnAsset");
  const { assetAddress: standaloneAsset } = await createAsset(umi, {
    name: "Asset para quemar",
    uri:  "https://raw.githubusercontent.com/user/repo/main/burn-me.json",
    // Sin colección — standalone
  });
  await burnAsset(umi, standaloneAsset.toString());

  console.log("\n✅ Flujo completo finalizado.");
}

main().catch(console.error);