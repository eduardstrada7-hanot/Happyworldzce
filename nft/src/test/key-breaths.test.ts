import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { WebSocket } from 'ws';
import {
  deployContract,
  submitCallTx,
  type DeployedContract,
  type Ledger9ContractProviders,
} from '@midnightntwrk/midnight-js-contracts';
import type { ContractAddress } from '@midnightntwrk/midnight-js-protocol/v9/compact-runtime';
import { type EnvironmentConfiguration } from '@midnightntwrk/testkit-js';
import { MidnightWalletProvider, startWallet } from '@midnightntwrk/mnkit-wallet';
import pino from 'pino';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { getConfig } from '../config.js';
import { buildProviders, ledgerState, type KeyBreathsProviders } from '../providers.js';
import {
  CompiledKeyBreathsContract,
  Contract,
  ledger,
  zkConfigPath,
} from '../../contract/index.js';
import { createKeyBreathsPrivateState } from '../../contract/witnesses.js';
import { accountFromSecret, hex, loadArtwork, TOKEN_IDS } from '../lib/art.js';
import { recoverArtwork } from '../lib/ledger-art.js';
import { loadCollectionKeys } from '../lib/keys.js';

// @ts-expect-error WebSocket global assignment for apollo
globalThis.WebSocket = WebSocket;

const PRIVATE_STATE_ID = 'AliceKeyBreathsState';

const logger = pino({
  level: process.env['LOG_LEVEL'] ?? 'info',
  transport: { target: 'pino-pretty' },
});

const network = process.env['MIDNIGHT_NETWORK'] ?? 'local';

describe(`Key Breaths Contract (${network})`, () => {
  let wallet: MidnightWalletProvider;
  let providers: KeyBreathsProviders;
  let contractAddress: ContractAddress;
  let deployed: DeployedContract<Contract>;

  const config = getConfig();
  const isRemote = network !== 'local';
  const syncTimeoutMs = Number(
    process.env['MIDNIGHT_SYNC_TIMEOUT_MS'] ?? (isRemote ? 120 * 60_000 : 10 * 60_000),
  );
  const keys = loadCollectionKeys({ generateLocal: !isRemote });
  const collector = accountFromSecret(Uint8Array.from({ length: 32 }, (_, i) => 9 + i));

  async function queryLedger() {
    const state = await providers.publicDataProvider.queryContractState(contractAddress);
    expect(state).not.toBeNull();
    return ledger(ledgerState(state));
  }

  async function call(circuitId: string, args: unknown[]) {
    const started = Date.now();
    const tx = await submitCallTx(providers, {
      compiledContract: CompiledKeyBreathsContract,
      contractAddress,
      privateStateId: PRIVATE_STATE_ID,
      circuitId: circuitId as never,
      args: args as never,
    });
    return { tx, ms: Date.now() - started };
  }

  beforeAll(async () => {
    const envConfig: EnvironmentConfiguration = {
      walletNetworkId: config.networkId,
      networkId: config.networkId,
      indexer: config.indexer,
      indexerWS: config.indexerWS,
      node: config.node,
      nodeWS: config.nodeWS,
      faucet: config.faucet,
      proofServer: config.proofServer,
    };

    wallet = await startWallet(logger, envConfig, { network, faucet: config.faucet, syncTimeoutMs });
    providers = buildProviders(wallet, zkConfigPath, config);
    logger.info(`Providers initialized on '${network}'. Ready to test!`);
  });

  afterAll(async () => {
    if (wallet) {
      logger.info('Stopping wallet...');
      await wallet.stop();
    }
  });

  it('deploys the contract', async () => {
    deployed = await deployContract(providers as Ledger9ContractProviders<Contract>, {
      compiledContract: CompiledKeyBreathsContract,
      privateStateId: PRIVATE_STATE_ID,
      initialPrivateState: createKeyBreathsPrivateState(keys.ownerSK, keys.nftSK),
      args: ['Key Breaths', 'BREATH', accountFromSecret(keys.ownerSK)],
    });

    contractAddress = deployed.deployTxData.public.contractAddress;
    logger.info(`Contract deployed at: ${contractAddress}`);
    expect(contractAddress).toBeDefined();
    expect((await queryLedger()).artworks.size()).toBe(0n);
  });

  it('uploads, seals, mints, and reads back all eight artworks byte-identical', async () => {
    const measurements: Record<string, unknown>[] = [];
    let totalBytes = 0;
    for (const tokenId of TOKEN_IDS) {
      const art = loadArtwork(tokenId);
      totalBytes += art.length;
      const txs: { circuit: string; txId: string; ms: number }[] = [];
      const begin = await call('beginArtwork', [BigInt(tokenId), BigInt(art.length), BigInt(art.chunkCount)]);
      txs.push({ circuit: 'beginArtwork', txId: begin.tx.public.txId, ms: begin.ms });
      for (let index = 0; index < art.chunks.length; index++) {
        const appended = await call('appendChunk', [BigInt(tokenId), BigInt(index), art.chunks[index]!]);
        txs.push({ circuit: 'appendChunk', txId: appended.tx.public.txId, ms: appended.ms });
      }
      const sealed = await call('sealArtwork', [BigInt(tokenId)]);
      txs.push({ circuit: 'sealArtwork', txId: sealed.tx.public.txId, ms: sealed.ms });
      const minted = await call('mint', [collector, BigInt(tokenId)]);
      txs.push({ circuit: 'mint', txId: minted.tx.public.txId, ms: minted.ms });

      const recovered = recoverArtwork(await queryLedger(), tokenId);
      expect(Buffer.from(recovered.bytes).equals(Buffer.from(art.bytes))).toBe(true);
      expect(recovered.hashHex).toBe(hex(art.rollingHash));
      measurements.push({
        tokenId,
        bytes: art.length,
        chunks: art.chunkCount,
        transactions: txs.length,
        sha256: art.sha256,
        hash: hex(art.rollingHash),
        txs,
      });
      logger.info(`Token ${tokenId} round-trip ok (${art.length} bytes, ${txs.length} txs)`);
    }

    const outDir = fileURLToPath(new URL('../../measurements', import.meta.url));
    fs.mkdirSync(outDir, { recursive: true });
    const report = {
      network,
      contractAddress,
      totalBytes,
      artworks: measurements,
      measuredAt: new Date().toISOString(),
    };
    fs.writeFileSync(path.join(outDir, `${network}.json`), `${JSON.stringify(report, null, 2)}\n`);
    expect(totalBytes).toBe(162827);
  }, 90 * 60_000);
});
