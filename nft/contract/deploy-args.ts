import { deployable, type Deployable, type DeployContext } from '../src/deployments.js';
import { accountFromSecret } from '../src/lib/art.js';
import { loadCollectionKeys } from '../src/lib/keys.js';
import { createKeyBreathsPrivateState } from './witnesses.js';
import {
  CompiledKeyBreathsContract,
  type Contract,
  zkConfigPath,
} from './index.js';

export const deployables: Record<string, Deployable<any>> = {
  'key-breaths': deployable<Contract>({
    compiledContract: CompiledKeyBreathsContract,
    zkConfigPath,
    privateStateId: 'KeyBreathsState',
    initialPrivateState: (() => {
      const keys = loadCollectionKeys({ generateLocal: process.env['MIDNIGHT_NETWORK'] !== 'preprod' && process.env['MIDNIGHT_NETWORK'] !== 'preview' });
      return createKeyBreathsPrivateState(keys.ownerSK, keys.nftSK);
    })(),
    args: (_ctx: DeployContext) => {
      const keys = loadCollectionKeys({ generateLocal: process.env['MIDNIGHT_NETWORK'] !== 'preprod' && process.env['MIDNIGHT_NETWORK'] !== 'preview' });
      return ['Key Breaths', 'BREATH', accountFromSecret(keys.ownerSK)];
    },
  }),
};
