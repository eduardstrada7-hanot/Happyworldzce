import { randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { accountFromSecret, fromHex, hex } from './art.js';

const KEYS_DIR = fileURLToPath(new URL('../../.keys/', import.meta.url));

export type CollectionKeys = {
  ownerSK: Uint8Array;
  nftSK: Uint8Array;
};

function parseSecret(value: string, label: string): Uint8Array {
  const bytes = fromHex(value.trim());
  if (bytes.length !== 32) throw new Error(`${label} must be 32 bytes of hex`);
  return bytes;
}

export function loadCollectionKeys(options?: { generateLocal?: boolean }): CollectionKeys {
  const ownerEnv = process.env['KEY_BREATHS_OWNER_SK'];
  const nftEnv = process.env['KEY_BREATHS_NFT_SK'];
  if (ownerEnv) {
    const ownerSK = parseSecret(ownerEnv, 'KEY_BREATHS_OWNER_SK');
    return { ownerSK, nftSK: nftEnv ? parseSecret(nftEnv, 'KEY_BREATHS_NFT_SK') : ownerSK };
  }

  const ownerFile = path.join(KEYS_DIR, 'owner.sk');
  if (fs.existsSync(ownerFile)) {
    const ownerSK = parseSecret(fs.readFileSync(ownerFile, 'utf8'), ownerFile);
    const nftFile = path.join(KEYS_DIR, 'nft.sk');
    const nftSK = fs.existsSync(nftFile)
      ? parseSecret(fs.readFileSync(nftFile, 'utf8'), nftFile)
      : ownerSK;
    return { ownerSK, nftSK };
  }

  if (options?.generateLocal) {
    fs.mkdirSync(KEYS_DIR, { recursive: true, mode: 0o700 });
    const ownerSK = randomBytes(32);
    fs.writeFileSync(ownerFile, `${hex(ownerSK)}\n`, { mode: 0o600 });
    return { ownerSK, nftSK: ownerSK };
  }

  throw new Error(
    'Set KEY_BREATHS_OWNER_SK (32-byte hex) or create nft/.keys/owner.sk. Never commit these files.',
  );
}

export function loadRecipientId(value: string): Uint8Array {
  if (value.startsWith('secret:')) {
    return accountFromSecret(parseSecret(value.slice('secret:'.length), 'recipient secret')).left;
  }
  return parseSecret(value, 'recipient account id');
}
