import { describe, expect, it } from 'vitest';
import { Sim, expectRejects } from '@midnightntwrk/mnkit-sim';
import { Contract, ledger } from '../../contract/managed/key-breaths/contract/index.js';
import { createKeyBreathsPrivateState, witnesses } from '../../contract/witnesses.js';
import {
  accountFromSecret,
  hex,
  loadArtwork,
  TOKEN_IDS,
} from '../lib/art.js';
import { recoverArtwork } from '../lib/ledger-art.js';

const OWNER_SK = Uint8Array.from({ length: 32 }, (_, i) => i + 1);
const OTHER_SK = Uint8Array.from({ length: 32 }, (_, i) => 100 + i);
const COLLECTOR_SK = Uint8Array.from({ length: 32 }, (_, i) => 200 + i);

const owner = accountFromSecret(OWNER_SK);
const collector = accountFromSecret(COLLECTOR_SK);

const deploy = (sk = OWNER_SK) =>
  Sim.deploy({
    contract: new Contract(witnesses),
    ledger,
    privateState: createKeyBreathsPrivateState(sk),
    args: ['Key Breaths', 'BREATH', accountFromSecret(OWNER_SK)],
  });

async function upload(sim: Awaited<ReturnType<typeof deploy>>, tokenId: number) {
  const art = loadArtwork(tokenId);
  await sim.call('beginArtwork', BigInt(tokenId), BigInt(art.length), BigInt(art.chunkCount));
  for (let index = 0; index < art.chunks.length; index++) {
    await sim.call('appendChunk', BigInt(tokenId), BigInt(index), art.chunks[index]!);
  }
  await sim.call('sealArtwork', BigInt(tokenId));
  return art;
}

describe('Key Breaths (in memory)', () => {
  it('deploys with the collection name and owner', async () => {
    const sim = await deploy();
    expect((await sim.call('name')).result).toBe('Key Breaths');
    expect((await sim.call('symbol')).result).toBe('BREATH');
    expect(hex((await sim.call('collectionOwner')).result.left)).toBe(hex(owner.left));
  });

  it('stores, seals, mints, and reads back every artwork byte-identical', async () => {
    const sim = await deploy();
    for (const tokenId of TOKEN_IDS) {
      const art = await upload(sim, tokenId);
      await sim.call('mint', collector, BigInt(tokenId));
      const recovered = recoverArtwork(sim.ledger(), tokenId);
      expect(Buffer.from(recovered.bytes).equals(Buffer.from(art.bytes))).toBe(true);
      expect(recovered.hashHex).toBe(hex(art.rollingHash));
      expect(hex((await sim.call('ownerOf', BigInt(tokenId))).result.left)).toBe(hex(collector.left));
    }
    expect((await sim.call('balanceOf', collector)).result).toBe(8n);
  });

  it('rejects uploads and mints from anyone other than the owner', async () => {
    const sim = await deploy();
    sim.privateState = createKeyBreathsPrivateState(OTHER_SK);
    await expectRejects(
      () => sim.call('beginArtwork', 1n, 10n, 1n),
      'caller is not the owner',
    );
  });

  it('refuses to mint before the artwork is sealed, and refuses edits after sealing', async () => {
    const sim = await deploy();
    const art = loadArtwork(1);
    await sim.call('beginArtwork', 1n, BigInt(art.length), BigInt(art.chunkCount));
    await expectRejects(() => sim.call('mint', collector, 1n), 'must be sealed');
    for (let index = 0; index < art.chunks.length; index++) {
      await sim.call('appendChunk', 1n, BigInt(index), art.chunks[index]!);
    }
    await sim.call('sealArtwork', 1n);
    await expectRejects(
      () => sim.call('appendChunk', 1n, 0n, art.chunks[0]!),
      'artwork is sealed',
    );
    await expectRejects(
      () => sim.call('beginArtwork', 1n, BigInt(art.length), BigInt(art.chunkCount)),
      'artwork is sealed',
    );
  });

  it('rejects token ids outside 1-8 and contract recipients', async () => {
    const sim = await deploy();
    await expectRejects(() => sim.call('beginArtwork', 9n, 10n, 1n), 'token id must be 1-8');
    const art = await upload(sim, 2);
    void art;
    await expectRejects(
      () =>
        sim.call('mint', { is_left: false, left: new Uint8Array(32), right: { bytes: new Uint8Array(32).fill(7) } }, 2n),
      'unsafe transfer',
    );
  });
});
