# Key Breaths

HappyWorld's first collectible art collection: eight living WebGL versions of the Dingle key-breath mandalas. Each token stores the complete HTML of its artwork in Midnight contract state.

This folder is the contract, tooling, and tests. The site gallery is at `/key-breaths` and reads the same files from `public/key-breaths/`. Nothing in this run deploys to Mainnet.

## What is stored on-chain

The eight artworks are uncompressed HTML, 20,165–20,754 bytes each (162,827 bytes total). Each file is split into 2,048-byte chunks and written to public ledger maps:

- `artworks[tokenId]`: byte length, chunk count, rolling `persistentHash`, sealed flag
- `artChunks[tokenId * 256 + index]`: one 2,048-byte chunk, zero-padded on the last piece

A reader concatenates the chunks, truncates to `length`, recomputes the rolling hash, and checks it against the sealed hash.

### Why this design

Ledger 9 limits that drove the design:

| Limit | Value | Consequence |
| --- | --- | --- |
| Transaction size | 1 MiB | A whole artwork fits in one transaction's bytes, but not in one circuit. |
| Ledger cell | 32 KiB | One cell cannot hold a future larger file; maps of chunks stay under the cap. |
| `bytes_written` per tx | ~32,000 (about 64% of the 50,000 block budget) | A 2 KiB chunk plus map overhead stays well under the write budget. |
| Circuit size | grows with every byte passed in | A 20 KiB argument makes a huge prover key. 2 KiB chunks compiled to a k=17 append circuit. |

Chunk size tradeoff, measured with Compact 0.37:

| Chunk | Prover key | Keygen | Notes |
| --- | --- | --- | --- |
| 1,024 B | ~90 MB | ~10 s | More transactions |
| **2,048 B** | **~180 MB** | **~22 s** | **Chosen: ~10 appends per artwork** |
| 4,096 B | ~361 MB | ~41 s | k≈18, ~5 GiB proving memory |
| 8,192 B | ~721 MB | ~108 s | Too heavy for a laptop proof server |

Compression was measured and rejected for the stored bytes. gzip shrinks each file to about 42% (~8.6 KB), which would cut upload transactions roughly in half. The HTML files have no decompressor, and a gallery that inflates gzip would no longer be showing the exact on-chain bytes. The reader path here writes the original HTML with no extra libraries. gzip remains an option later if the sealed payload is documented as compressed and the display path uses the browser `DecompressionStream`.

## Contract

`contract/key-breaths.compact` uses OpenZeppelin Compact Contracts 0.4.1:

- `NonFungibleToken` for ownership, approvals, and transfers
- `Ownable` for owner-only upload, seal, and mint

The 0.4.1 sources are vendored under `contract/vendor/openzeppelin/` with one compiler 0.37 fix: nested operator-approval lookups now `disclose` the owner key. See `NOTICE.md` there.

OpenZeppelin account ids are `persistentHash(secretKey)`, not Lace Bech32 addresses. Mint takes a 32-byte account id. Safe mint and transfer reject `ContractAddress` recipients.

Token ids are 1–8. Collection name is `Key Breaths`, symbol `BREATH`. After `sealArtwork`, the bytes cannot change. Mint requires a sealed artwork.

Owner and holder secrets stay in the gitignored `.keys/` directory or in environment variables. Never commit seeds, `.env.preprod`, or `.keys/`.

## Tooling

Requires Node 22+, Docker, and Compact compiler 0.37.0. From `nft/`:

```sh
npm install
npm run compile
```

Local network:

```sh
npm run env:up
npm run wait:dust
npx mnkit deploy
npm run upload                  # all eight, or -- --token 1
npm run mint -- --to <64-hex-account-id>
npm run mint -- --to secret:<64-hex-recipient-sk>
npm run read-art                # writes nft/out/key-N.html after hash check
```

`read-art` reassembles each sealed token from contract state, verifies the rolling hash, writes the HTML, and checks it is byte-identical to `nft/art/key-N.html`.

One-shot local flow:

```sh
npm run roundtrip:local
```

In-memory tests (no proofs):

```sh
npm run compile:fast && npm run test:sim
```

Full local-network round-trip:

```sh
npm run validate -- --keep-net
```

On this environment the Docker bridge cannot pass container-to-container TCP, so `compose.yml` runs the node, indexer, and proof server with host networking.

## Measured local costs

Local undeployed network, Compact 0.37, ledger 9. Fees are `Transaction.fees` from the indexed proven transactions, using the ledger initial parameters. See `measurements/local.json` and `measurements/local-fees.json`.

| Step | Transactions | DUST |
| --- | --- | --- |
| Deploy | 1 | 6.945 |
| Token 1 Inner sight, 20,300 bytes, 10 chunks | 13 | 15.549 |
| Token 2 Wholeness, 20,236 bytes, 10 chunks | 13 | 15.617 |
| Token 3 Reverence, 20,329 bytes, 10 chunks | 13 | 15.577 |
| Token 4 The creator within, 20,380 bytes, 10 chunks | 13 | 15.300 |
| Token 5 Living memory, 20,223 bytes, 10 chunks | 13 | 15.256 |
| Token 6 Divine love, 20,440 bytes, 10 chunks | 13 | 15.322 |
| Token 7 Renewal, 20,754 bytes, 11 chunks | 14 | 16.062 |
| Token 8 Oneness, 20,165 bytes, 10 chunks | 13 | 15.395 |
| **Total** | **106** | **131.022** |

Per artwork, a 2 KiB append averaged about 1.32 DUST. Begin, seal, and mint were about 0.70–0.81 DUST each. Stored HTML is 162,827 bytes. The local round-trip recovered every file byte-identical after checking the on-chain rolling hash.

Local contract address from this run: `61cfd58b84391d6f1e6b84d97689b8eaee2b3fee6d8918fdccbeca4bfe67b5ab`. That address exists only on the local devnet.

## Preprod

This run did not deploy to Preprod. The blockers:

- No Blockfrost Midnight Preprod project token is available in this environment. `https://midnight-preprod.blockfrost.io/api/v0` returns HTTP 403 `Missing project token`.
- The retired Midnight-hosted Preprod indexer returns HTTP 410.
- The Preprod faucet at `https://midnight-tmnight-preprod.nethermind.dev/` returns HTTP 403 from this environment; `https://faucet.preprod.midnight.network/` serves a page that still needs a human captcha and a funded address.
- No Preprod wallet seed was provided, and none was generated into the repository.

Preprod indexer and RPC are served by Blockfrost. Every request needs a Midnight Preprod project token (`BLOCKFROST_PROJECT_ID`, ids start with `nightpreprod`).

To go further than this run:

1. Create a Blockfrost Midnight Preprod project and put the token in gitignored `nft/.env.preprod`.
2. Generate a Preprod wallet seed, fund it from the faucet (captcha), and register tNIGHT for DUST. Put the seed in `.env.preprod` as `MIDNIGHT_PREPROD_SEED`. Do not commit it.
3. Set `MIDNIGHT_PRIVATE_STATE_PASSWORD` (16+ characters, mixed classes).
4. `npm run proof:up && npx mnkit deploy --network preprod`
5. `MIDNIGHT_NETWORK=preprod npm run upload && npm run mint -- --to <account-id> && npm run read-art`

## Mainnet launch checklist

Do not start this until Preprod has completed the same flow.

1. Lace wallet with Midnight Mainnet support. Keep the collection owner secret (`KEY_BREATHS_OWNER_SK`) offline; the Lace seed is separate and pays fees.
2. Hold NIGHT and register it for DUST generation about 12 hours ahead. DUST fills toward a cap over about 7 days; 12 hours is enough for a first launch if the wallet starts from a registered balance, but start earlier if the launch window is tight.
3. Create a Blockfrost Midnight Mainnet project token (`nightmainnet…`). Mainnet RPC and indexer reject requests without it. Wallet SDK 2.0.1+ and Midnight.js 5.0.1+ are required; this project pins Wallet SDK 2.0.1 and Midnight.js 6.0.0.
4. Compile with Compact 0.37.0 (ledger 9). Confirm verifier-key bytes still fit one deploy (`wc -c contract/managed/key-breaths/keys/*.verifier`; this build is 21,612 bytes of verifier keys).
5. Deploy the contract. Record the address. Do not reuse a Preprod address.
6. Upload and seal tokens 1–8. Confirm each sealed hash.
7. Mint each token to the recipient account id. Recipients need their own 32-byte NFT secret to transfer later.
8. Read every token back from Mainnet state, verify the hash, and open the HTML.
9. Point the gallery note at the Mainnet contract address.

### Mainnet DUST estimate

State writes dominate ledger 9 fees. Each artwork writes about 20 KB of HTML plus map overhead, in about 13 transactions (begin, ~10 appends, seal, mint), plus one deploy.

A Preview measurement in the Midnight FAQ: a call that wrote ~1.4 KB of state cost 0.74 DUST, versus 0.11 DUST with no state write. Scaling that write cost linearly, 20 KB is on the order of 10 DUST of write cost per artwork before per-transaction overhead, so eight artworks plus deploy is roughly 80–120 DUST. Treat that as an estimate until Mainnet fees are measured.

The local run spent 131.022 DUST for deploy plus all eight uploads, seals, and mints. Mainnet prices can differ, but the same transaction counts apply. NIGHT generates about 0.7143 DUST per NIGHT per day, and 1 NIGHT backs 5 DUST of capacity. Holding about 30 NIGHT covers the 131 DUST capacity; generating that DUST from a cold start takes on the order of a day, which is why registration about 12 hours ahead is the minimum and a full day is safer. Re-measure on Preprod before spending Mainnet NIGHT.

## Art files

| Token | Theme | File |
| --- | --- | --- |
| 1 | Inner sight | `art/key-1.html` |
| 2 | Wholeness | `art/key-2.html` |
| 3 | Reverence | `art/key-3.html` |
| 4 | The creator within | `art/key-4.html` |
| 5 | Living memory | `art/key-5.html` |
| 6 | Divine love | `art/key-6.html` |
| 7 | Renewal | `art/key-7.html` |
| 8 | Oneness | `art/key-8.html` |
