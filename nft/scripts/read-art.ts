import fs from 'node:fs';
import path from 'node:path';
import { loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import { TOKEN_IDS, loadArtwork } from '../src/lib/art.js';
import { recoverArtwork } from '../src/lib/ledger-art.js';
import { closeSession, contractAddress, openSession, queryLedger } from '../src/lib/session.js';

const network = process.env['MIDNIGHT_NETWORK'] ?? 'local';
for (const [key, value] of Object.entries(loadEnv(network, fileURLToPath(new URL('../', import.meta.url)), ''))) {
  if (process.env[key] === undefined) process.env[key] = value;
}

const args = process.argv.slice(2);
const tokenFlag = args.indexOf('--token');
const outFlag = args.indexOf('--out');
const tokens = tokenFlag >= 0 ? [Number(args[tokenFlag + 1])] : [...TOKEN_IDS];
const outDir = outFlag >= 0 ? args[outFlag + 1]! : fileURLToPath(new URL('../out', import.meta.url));

const session = await openSession(network);
try {
  const address = contractAddress(network);
  const state = await queryLedger(session, address);
  fs.mkdirSync(outDir, { recursive: true });
  for (const tokenId of tokens) {
    const recovered = recoverArtwork(state, tokenId);
    const expected = loadArtwork(tokenId);
    const identical = Buffer.from(recovered.bytes).equals(Buffer.from(expected.bytes));
    const file = path.join(outDir, `key-${tokenId}.html`);
    fs.writeFileSync(file, recovered.bytes);
    session.logger.info(
      `Wrote ${file} (${recovered.bytes.length} bytes) sha256=${recovered.sha256} hash=${recovered.hashHex} identical=${identical}`,
    );
    if (!identical) {
      throw new Error(`token ${tokenId} recovered HTML is not byte-identical to nft/art/key-${tokenId}.html`);
    }
  }
} finally {
  await closeSession(session);
}
