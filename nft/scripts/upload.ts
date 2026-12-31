import { loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import { TOKEN_IDS, loadArtwork } from '../src/lib/art.js';
import {
  callCircuit,
  closeSession,
  contractAddress,
  openSession,
  queryLedger,
} from '../src/lib/session.js';

const network = process.env['MIDNIGHT_NETWORK'] ?? 'local';
for (const [key, value] of Object.entries(loadEnv(network, fileURLToPath(new URL('../', import.meta.url)), ''))) {
  if (process.env[key] === undefined) process.env[key] = value;
}

const args = process.argv.slice(2);
const tokenFlag = args.indexOf('--token');
const tokens =
  tokenFlag >= 0 ? [Number(args[tokenFlag + 1])] : [...TOKEN_IDS];

const session = await openSession(network);
try {
  const address = contractAddress(network);
  for (const tokenId of tokens) {
    const art = loadArtwork(tokenId);
    session.logger.info(
      `Uploading key ${tokenId}: ${art.length} bytes in ${art.chunkCount} chunks`,
    );
    const state = await queryLedger(session, address);
    if (state.artworks.member(BigInt(tokenId)) && state.artworks.lookup(BigInt(tokenId)).locked) {
      session.logger.info(`key ${tokenId} is already sealed; skipping`);
      continue;
    }
    await callCircuit(session, address, 'beginArtwork', [
      BigInt(tokenId),
      BigInt(art.length),
      BigInt(art.chunkCount),
    ]);
    for (let index = 0; index < art.chunks.length; index++) {
      const started = Date.now();
      const tx = await callCircuit(session, address, 'appendChunk', [
        BigInt(tokenId),
        BigInt(index),
        art.chunks[index],
      ]);
      session.logger.info(
        `  chunk ${index + 1}/${art.chunkCount} tx=${tx.public.txId} ${Date.now() - started}ms`,
      );
    }
    await callCircuit(session, address, 'sealArtwork', [BigInt(tokenId)]);
    session.logger.info(`Sealed key ${tokenId} hash=${Buffer.from(art.rollingHash).toString('hex')}`);
  }
} finally {
  await closeSession(session);
}
