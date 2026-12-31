import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CompactTypeBytes,
  CompactTypeVector,
  persistentHash,
} from '@midnight-ntwrk/compact-runtime';

export const CHUNK_SIZE = 2048;
export const MAX_CHUNKS = 16;
export const TOKEN_IDS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export const THEMES = [
  'Inner sight',
  'Wholeness',
  'Reverence',
  'The creator within',
  'Living memory',
  'Divine love',
  'Renewal',
  'Oneness',
] as const;

const bytes = (n: number) => new CompactTypeBytes(n);
const pairOfHashes = new CompactTypeVector(2, bytes(32));

export type ChunkedArtwork = {
  tokenId: number;
  bytes: Uint8Array;
  length: number;
  chunkCount: number;
  chunks: Uint8Array[];
  rollingHash: Uint8Array;
  sha256: string;
};

export function artPath(tokenId: number, root = defaultArtRoot()): string {
  return path.join(root, `key-${tokenId}.html`);
}

export function defaultArtRoot(): string {
  return fileURLToPath(new URL('../../art', import.meta.url));
}

export function padChunk(data: Uint8Array): Uint8Array {
  if (data.length > CHUNK_SIZE) {
    throw new Error(`chunk longer than ${CHUNK_SIZE} bytes`);
  }
  const out = new Uint8Array(CHUNK_SIZE);
  out.set(data);
  return out;
}

export function splitChunks(file: Uint8Array): Uint8Array[] {
  if (file.length === 0) throw new Error('artwork is empty');
  const chunks: Uint8Array[] = [];
  for (let offset = 0; offset < file.length; offset += CHUNK_SIZE) {
    chunks.push(padChunk(file.subarray(offset, offset + CHUNK_SIZE)));
  }
  if (chunks.length > MAX_CHUNKS) {
    throw new Error(`artwork needs ${chunks.length} chunks; max is ${MAX_CHUNKS}`);
  }
  return chunks;
}

export function hashChunk(chunk: Uint8Array): Uint8Array {
  return persistentHash(bytes(CHUNK_SIZE), chunk);
}

export function foldHash(prev: Uint8Array, chunk: Uint8Array): Uint8Array {
  return persistentHash(pairOfHashes, [prev, hashChunk(chunk)]);
}

export function rollingHash(chunks: Uint8Array[]): Uint8Array {
  let hash: Uint8Array = new Uint8Array(32);
  for (const chunk of chunks) hash = foldHash(hash, chunk);
  return hash;
}

export function sha256Hex(data: Uint8Array): string {
  return createHash('sha256').update(data).digest('hex');
}

export function hex(data: Uint8Array): string {
  return Buffer.from(data).toString('hex');
}

export function fromHex(value: string): Uint8Array {
  const clean = value.startsWith('0x') ? value.slice(2) : value;
  if (!/^[0-9a-fA-F]+$/.test(clean) || clean.length % 2 !== 0) {
    throw new Error(`invalid hex: ${value}`);
  }
  return Uint8Array.from(Buffer.from(clean, 'hex'));
}

export function loadArtwork(tokenId: number, root?: string): ChunkedArtwork {
  const file = fs.readFileSync(artPath(tokenId, root));
  const bytesFile = new Uint8Array(file);
  const chunks = splitChunks(bytesFile);
  return {
    tokenId,
    bytes: bytesFile,
    length: bytesFile.length,
    chunkCount: chunks.length,
    chunks,
    rollingHash: rollingHash(chunks),
    sha256: sha256Hex(bytesFile),
  };
}

export function reassemble(
  chunks: Uint8Array[],
  length: number,
): Uint8Array {
  const joined = new Uint8Array(chunks.length * CHUNK_SIZE);
  chunks.forEach((chunk, i) => {
    if (chunk.length !== CHUNK_SIZE) {
      throw new Error(`chunk ${i} has length ${chunk.length}, expected ${CHUNK_SIZE}`);
    }
    joined.set(chunk, i * CHUNK_SIZE);
  });
  if (length > joined.length) {
    throw new Error(`declared length ${length} exceeds reassembled bytes ${joined.length}`);
  }
  return joined.subarray(0, length);
}

export function chunkMapKey(tokenId: number, index: number): bigint {
  return BigInt(tokenId) * 256n + BigInt(index);
}

export function accountFromSecret(secret: Uint8Array): {
  is_left: true;
  left: Uint8Array;
  right: { bytes: Uint8Array };
} {
  if (secret.length !== 32) throw new Error('secret key must be 32 bytes');
  return {
    is_left: true,
    left: persistentHash(new CompactTypeVector(1, bytes(32)), [secret]),
    right: { bytes: new Uint8Array(32) },
  };
}

export function accountFromId(id: Uint8Array) {
  if (id.length !== 32) throw new Error('account id must be 32 bytes');
  return {
    is_left: true as const,
    left: id,
    right: { bytes: new Uint8Array(32) },
  };
}
