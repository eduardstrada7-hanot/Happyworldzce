# Key Breaths

Public, fully on-chain NFT collection of eight living mandala artworks.

## Roles

- Collection owner: holds `KEY_BREATHS_OWNER_SK`. Uploads, seals, and mints.
- Token holder: OpenZeppelin account id `persistentHash(nftSK)`. Can transfer.

## Public fields

- OpenZeppelin NonFungibleToken maps (owners, balances, approvals)
- `artworks`: length, chunk count, rolling hash, sealed flag
- `artChunks`: 2048-byte pieces of the original HTML

## Circuits

- Owner-only: `beginArtwork`, `appendChunk`, `sealArtwork`, `mint`
- Holders: `approve`, `setApprovalForAll`, `transferFrom`
- Reads: `name`, `symbol`, `ownerOf`, `balanceOf`, `collectionOwner`

## Invariants

- Token ids are 1-8
- Artwork bytes are immutable after `sealArtwork`
- Mint requires a sealed artwork
- Safe mint/transfer reject `ContractAddress` recipients
- Secret keys never go on chain; only `persistentHash(secret)` account ids do
