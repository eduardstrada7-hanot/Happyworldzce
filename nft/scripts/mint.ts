import { loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import { TOKEN_IDS, accountFromId } from '../src/lib/art.js';
import { loadRecipientId } from '../src/lib/keys.js';
import { callCircuit, closeSession, contractAddress, openSession } from '../src/lib/session.js';

const network = process.env['MIDNIGHT_NETWORK'] ?? 'local';
for (const [key, value] of Object.entries(loadEnv(network, fileURLToPath(new URL('../', import.meta.url)), ''))) {
  if (process.env[key] === undefined) process.env[key] = value;
}

const args = process.argv.slice(2);
const toFlag = args.indexOf('--to');
const tokenFlag = args.indexOf('--token');
if (toFlag < 0) {
  throw new Error('Usage: npm run mint -- --to <64-hex-account-id|secret:HEX> [--token 1]');
}
const recipient = accountFromId(loadRecipientId(args[toFlag + 1] ?? ''));
const tokens = tokenFlag >= 0 ? [Number(args[tokenFlag + 1])] : [...TOKEN_IDS];

const session = await openSession(network);
try {
  const address = contractAddress(network);
  for (const tokenId of tokens) {
    const tx = await callCircuit(session, address, 'mint', [recipient, BigInt(tokenId)]);
    session.logger.info(`Minted token ${tokenId} tx=${tx.public.txId}`);
  }
} finally {
  await closeSession(session);
}
