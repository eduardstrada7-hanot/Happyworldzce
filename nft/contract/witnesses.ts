import { type WitnessContext } from '@midnightntwrk/midnight-js-protocol/v9/compact-runtime';
import { type Ledger, type Witnesses } from './managed/key-breaths/contract/index.js';

export type KeyBreathsPrivateState = {
  ownableSK: Uint8Array;
  nftSK: Uint8Array;
};

export const createKeyBreathsPrivateState = (
  ownableSK: Uint8Array,
  nftSK: Uint8Array = ownableSK,
): KeyBreathsPrivateState => {
  if (ownableSK.length !== 32 || nftSK.length !== 32) {
    throw new Error('secret keys must be 32 bytes');
  }
  return { ownableSK, nftSK };
};

export const witnesses: Witnesses<KeyBreathsPrivateState> = {
  wit_OwnableSK: ({
    privateState,
  }: WitnessContext<Ledger, KeyBreathsPrivateState>): [KeyBreathsPrivateState, Uint8Array] => [
    privateState,
    privateState.ownableSK,
  ],
  wit_NonFungibleTokenSK: ({
    privateState,
  }: WitnessContext<Ledger, KeyBreathsPrivateState>): [KeyBreathsPrivateState, Uint8Array] => [
    privateState,
    privateState.nftSK,
  ],
};
