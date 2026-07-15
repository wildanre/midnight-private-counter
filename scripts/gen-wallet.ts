/**
 * Generate (or restore) a Midnight wallet and print the unshielded address to
 * fund at the faucet. Pure offline key derivation — no network needed here.
 *
 *   npx tsx scripts/gen-wallet.ts [preview|preprod]   (default: preview)
 *
 * The seed is saved to wallet-seed.json (gitignored). Keep it safe: lose the
 * seed and you lose the address + any faucet funds sent to it.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { HDWallet, Roles, generateRandomSeed } from '@midnight-ntwrk/wallet-sdk-hd';
import { createKeystore } from '@midnight-ntwrk/wallet-sdk-unshielded-wallet';
import { setNetworkId, getNetworkId } from '@midnight-ntwrk/midnight-js-network-id';
import { toHex } from '@midnight-ntwrk/midnight-js-utils';

const network = (process.argv[2] ?? 'preview').toLowerCase();
setNetworkId(network);

const SEED_FILE = 'wallet-seed.json';

let seedHex: string;
if (existsSync(SEED_FILE)) {
  seedHex = JSON.parse(readFileSync(SEED_FILE, 'utf8')).seed;
  console.log(`Reusing existing seed from ${SEED_FILE}`);
} else {
  const seed = generateRandomSeed();
  seedHex = typeof seed === 'string' ? seed : toHex(seed);
  writeFileSync(SEED_FILE, JSON.stringify({ network, seed: seedHex }, null, 2));
  console.log(`Generated new seed → ${SEED_FILE} (gitignored — keep it safe!)`);
}

const hd = HDWallet.fromSeed(Buffer.from(seedHex, 'hex'));
if (hd.type !== 'seedOk') throw new Error('Invalid seed — must be valid hex');

const derived = hd.hdWallet.selectAccount(0).selectRole(Roles.NightExternal).deriveKeyAt(0);
if (derived.type !== 'keyDerived') throw new Error(`Key derivation failed: ${derived.type}`);

const address = createKeystore(derived.key, getNetworkId()).getBech32Address().toString();
// Faucet URLs used by the current first-party create-mn-app tooling.
const faucet =
  network === 'preprod'
    ? 'https://midnight-tmnight-preprod.nethermind.dev'
    : 'https://midnight-tmnight-preview.nethermind.dev';

console.log('\n──────────────────────────────────────────────────────────────');
console.log('  Midnight Wallet');
console.log(`  Network: ${getNetworkId()}`);
console.log('\n  Unshielded address (send tNight / fund this at the faucet):');
console.log(`  ${address}`);
console.log(`\n  Faucet: ${faucet}`);
console.log('──────────────────────────────────────────────────────────────\n');
