import { fileURLToPath } from 'node:url';
import { WebSocket } from 'ws';
import pino from 'pino';
import {
  deployContract,
  findDeployedContract,
  submitCallTx,
} from '@midnightntwrk/midnight-js-contracts';
import type { EnvironmentConfiguration } from '@midnightntwrk/testkit-js';
import {
  MidnightWalletProvider,
  resolveWallet,
  syncWallet,
  waitForDust,
  waitForNightThenDust,
} from '@midnightntwrk/mnkit-wallet';
import { getConfig } from '../config.js';
import { buildProviders, ledgerState, type KeyBreathsProviders } from '../providers.js';
import { readDeployments } from '../deployments.js';
import {
  CompiledKeyBreathsContract,
  ledger,
  zkConfigPath,
  type Ledger,
} from '../../contract/index.js';
import { createKeyBreathsPrivateState } from '../../contract/witnesses.js';
import { loadCollectionKeys } from './keys.js';

// @ts-expect-error WebSocket global assignment for apollo
globalThis.WebSocket = WebSocket;

export const PRIVATE_STATE_ID = 'KeyBreathsState';

export type Session = {
  network: string;
  wallet: MidnightWalletProvider;
  providers: KeyBreathsProviders;
  logger: pino.Logger;
};

export async function openSession(network = process.env['MIDNIGHT_NETWORK'] ?? 'local'): Promise<Session> {
  process.env['MIDNIGHT_NETWORK'] = network;
  const logger = pino({
    level: process.env['LOG_LEVEL'] ?? 'info',
    transport: { target: 'pino-pretty' },
  });
  const config = getConfig();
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
  const isRemote = network !== 'local';
  const syncTimeoutMs = Number(
    process.env['MIDNIGHT_SYNC_TIMEOUT_MS'] ?? (isRemote ? 120 * 60_000 : 10 * 60_000),
  );
  const setup = resolveWallet(network);
  const wallet = await MidnightWalletProvider.build(logger, envConfig, setup.secret);
  await wallet.start();
  await syncWallet(logger, wallet.wallet, syncTimeoutMs);
  if (isRemote) {
    await waitForNightThenDust(logger, wallet.wallet, wallet.unshieldedKeystore, envConfig, config.faucet, {
      label: setup.role,
    });
  } else {
    await waitForDust(logger, wallet.wallet, 1, syncTimeoutMs, config.indexer);
  }
  const keys = loadCollectionKeys({ generateLocal: !isRemote });
  const providers = buildProviders(wallet, zkConfigPath, config, {
    dbName: fileURLToPath(new URL(`../../.mnkit/private-state/${network}`, import.meta.url)),
    storeName: 'key-breaths-cli',
    password: isRemote
      ? (process.env['MIDNIGHT_PRIVATE_STATE_PASSWORD'] ?? '')
      : 'Mnkit-Local-Deploy-Only!',
  });
  return { network, wallet, providers, logger };
}

export async function closeSession(session: Session): Promise<void> {
  await session.wallet.stop();
}

export function contractAddress(network: string, override?: string): string {
  if (override) return override;
  if (process.env['KEY_BREATHS_CONTRACT']) return process.env['KEY_BREATHS_CONTRACT'];
  const recorded = readDeployments(network)?.contracts['key-breaths']?.address;
  if (!recorded) {
    throw new Error(`No contract address. Deploy first, or set KEY_BREATHS_CONTRACT.`);
  }
  return recorded;
}

export async function joinContract(session: Session, address: string) {
  const keys = loadCollectionKeys({ generateLocal: session.network === 'local' });
  return findDeployedContract(session.providers, {
    compiledContract: CompiledKeyBreathsContract,
    contractAddress: address,
    privateStateId: PRIVATE_STATE_ID,
    initialPrivateState: createKeyBreathsPrivateState(keys.ownerSK, keys.nftSK),
  });
}

export async function queryLedger(session: Session, address: string): Promise<Ledger> {
  const state = await session.providers.publicDataProvider.queryContractState(address);
  if (!state) throw new Error(`contract state not found at ${address}`);
  return ledger(ledgerState(state));
}

export async function callCircuit(
  session: Session,
  address: string,
  circuitId: string,
  args: unknown[],
) {
  return submitCallTx(session.providers, {
    compiledContract: CompiledKeyBreathsContract,
    contractAddress: address,
    privateStateId: PRIVATE_STATE_ID,
    circuitId: circuitId as never,
    args: args as never,
  });
}

export { deployContract, CompiledKeyBreathsContract, ledger };
