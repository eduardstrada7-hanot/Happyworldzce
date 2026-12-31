import {
  CHUNK_SIZE,
  chunkMapKey,
  hex,
  reassemble,
  rollingHash,
  sha256Hex,
} from './art.js';
import type { Artwork, Ledger } from '../../contract/managed/key-breaths/contract/index.js';

export type RecoveredArtwork = {
  tokenId: number;
  bytes: Uint8Array;
  artwork: Artwork;
  sha256: string;
  hashHex: string;
};

export function recoverArtwork(state: Ledger, tokenId: number): RecoveredArtwork {
  if (!state.artworks.member(BigInt(tokenId))) {
    throw new Error(`token ${tokenId} has no on-chain artwork`);
  }
  const artwork = state.artworks.lookup(BigInt(tokenId));
  if (!artwork.locked) {
    throw new Error(`token ${tokenId} artwork is not sealed`);
  }
  const chunks: Uint8Array[] = [];
  for (let index = 0; index < Number(artwork.chunkCount); index++) {
    const key = chunkMapKey(tokenId, index);
    if (!state.artChunks.member(key)) {
      throw new Error(`token ${tokenId} is missing chunk ${index}`);
    }
    const chunk = state.artChunks.lookup(key);
    if (chunk.length !== CHUNK_SIZE) {
      throw new Error(`token ${tokenId} chunk ${index} has length ${chunk.length}`);
    }
    chunks.push(chunk);
  }
  const computed = rollingHash(chunks);
  if (hex(computed) !== hex(artwork.hash)) {
    throw new Error(
      `token ${tokenId} hash mismatch: ledger ${hex(artwork.hash)} recomputed ${hex(computed)}`,
    );
  }
  const bytes = reassemble(chunks, Number(artwork.length));
  return {
    tokenId,
    bytes,
    artwork,
    sha256: sha256Hex(bytes),
    hashHex: hex(artwork.hash),
  };
}
