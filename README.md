# HappyWorld

Follow the illuminated tree to nine causes. Each card opens a directory of ten organizations. Each of the 90 organizations has a page with a mission summary, official website and three HappyWorld art previews. No partnership, sale or allocation of proceeds is implied.

## Run locally

Use Node.js 22 or 24 with npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Use a Next.js server or compatible hosting platform so the wider directory can run its server route. Production uses `npm run build` and `npm start`.

## Explore

- Scroll, swipe, drag a card on desktop or use arrow keys and Page Up or Page Down. Home and End jump to the opening and contact scenes.
- Choose a branch, gallery panel or title to open a cause. Select an organization to see its collection. Swipe, use arrow keys or select a thumbnail to change works. Open the large image to see more detail. Escape steps back from the viewer, collection and cause to the same card.
- Use **All causes** to search all 90 organizations and filter by topic. Hearts save organization IDs in this browser’s local storage. The original nine saved entries are still recognized.
- Use the motion control to stop ambient movement. Reduced motion, data saver and devices without WebGL 2 start with a lightweight version. The same version is available at [/?lite=1](http://localhost:3000/?lite=1).

The fixed canvas uses React Three Fiber. The tree uses a textured relief with orbiting geometry and thousands of separately animated leaves. ScrollTrigger and Lenis share a normalized scroll position with the camera, the shader particles and the helical gallery. The panels are individually raycast 3D meshes with a refractive edge shader. The renderer reduces pixel density and particle count and drops bloom on slower devices.

## Charity finder

Open **Find a charity** at [/find](http://localhost:3000/find), or **Compare organizations** inside any cause. The downloaded preview uses `#find`. To see why two programs differ, try “emergency water” and “household water loans”. Compare up to three organizations, even across searches. Collection and source links open in new tabs so your comparison stays in place.

[Program tags](src/programs.ts) describe featured work, based on the [organization websites](src/roster.json) and the additional program links where listed. Add a matching ID with each new listing. Check the program and location against those sources before changing tags. Never infer where an organization works solely from its office address. Keep broad service categories separate from specific activities such as making loans.

[Search](src/match.ts) runs in the browser against the curated directory. An exact organization name takes precedence. Otherwise a name or all meaningful search concepts must match. Filters require an overlap in every selected group. The number of matching preferences is the primary sort key. For each distinct concept, the strongest field contributes once, from cause (1), audience or general approach (2), mission (3), program tags (4), focus (5), to name or ID (6). A name match receives an additional boost. Ties follow position within cause, then cause order. These are relevance criteria, with no financial or effectiveness rating.

**Track search** saves the words, filters, date and matching profile summaries locally under `hw-tracked-v1`. **My list** compares them with the current directory when the page loads and lets users review changes, rerun a search or delete it. The tracker does not poll external sites, record payments or send search terms to a server. A standalone file must be updated at the same location to see new data, and file storage varies by browser. Organization hearts share `hw-saved` with the storefronts. Browser storage can be read by others with access to the same profile.

## Art Room

Choose **Art Room** beside **Explore causes** to open the exhibition. The first nine images are new glass worlds. Each represents a different cause. The filmstrip, position slider, arrow keys, wheel and swipes move through all 270 works. Filter by cause, shuffle or play a 6.5-second slideshow. **View collection** takes the selected print to its organization’s page. Both pages preserve the current artwork in the address for reloading and browser history.

A bookmark saves a print under **Saved** in the Art Room. The heart still saves an organization under **All causes**. Both are private to the current browser and require local storage. Downloaded HTML files and hosted websites can have separate storage. No account or wallet is required.

The hosted page is at `/art-room` and the single-file equivalent is `#art-room`. Both render the same components. The URL options `piece`, `cause` and `saved` describe the view. For example, `/art-room?piece=water-org-0&cause=water` opens the first Water.org print in the water selection. The saved list itself stays on the device.

## Organization pages and sources

[src/roster.json](src/roster.json) contains the organization names, focus areas, collection titles, summaries and source URLs. Each profile links to its source through **Official website**. Mission summaries were researched using the organizations’ own public information on December 26, 2026. Inclusion is independent of endorsement or tax status.

[src/catalog.ts](src/catalog.ts) maps these records to routes such as `/causes/water` and `/causes/water/water-org`. The Next.js build generates the nine cause pages and 90 individual storefronts. Keep each group aligned with [src/causes.ts](src/causes.ts). Keep the original organization first for compatibility with saved IDs. Preserve the order of entries because it determines the colors and compositions of the 270 concept previews in [src/Print.tsx](src/Print.tsx). Each collection combines a glass emblem or terrarium, a landscape and a geometric drawing. The two sheets in `public/collections/` each contain nine square subjects in cause order. The exhibition and storefronts share the same artwork renderer.

## Publish a fundraising edition

The gallery is curated through [src/causes.ts](src/causes.ts). The default checkout is off for every entry. A direct donation opens the nonprofit’s own site and does not mint a token.

1. Get the organization’s authorization, the artist’s permission and a written allocation of proceeds. Confirm the official website and beneficiary.
2. Create the project in [NMKR Studio](https://studio.nmkr.io/) with the nonprofit’s artist or HappyWorld. Configure the Cardano policy, artwork, metadata, supply, prices and payout destination there.
3. Enable the intended sale and copy its [hosted NMKR Pay link](https://docs.nmkr.io/nmkr-studio/how-to-quick-start-tutorials/how-to-sell-tokens). Check that the project or specific token, payout, network and pricing are correct before publishing.
4. Add an approved WebP to `public/collections/`. In [src/catalog.ts](src/catalog.ts), add an entry to `releases` for that single work. Its key combines the organization ID, a hyphen and the zero-based work index (0, 1 or 2). For example, the first preview for Water.org would use this structure once approved.

```ts
'water-org-0': {
  image: '/collections/approved-work.webp',
  artist: 'Approved display name',
  proceeds: 'Insert the agreed allocation, fees and beneficiary here.',
  payUrl: 'Paste the approved HTTPS payment link here'
}
```

5. Rebuild and check the image, terms and checkout destination. An image path, valid link on `pay.nmkr.io` and nonempty artist and proceeds fields expose **Collect on NMKR** for that work only. Link checks cannot verify who controls the payout wallet. NMKR handles wallet connection, payment and minting. HappyWorld does not sign transactions or receive wallet credentials.
6. To close an edition, disable it in Studio, remove the release entry and redeploy.

## Directory and contact

The featured directory runs locally. An explicit **Search the wider directory** request calls `/api/nonprofits` with the search term. By default it queries [ProPublica Nonprofit Explorer](https://projects.propublica.org/nonprofits/api/) for US 501(c)(3) records and links to Charity Navigator profiles by EIN. A match does not guarantee a profile or an available donation method. This is not a worldwide registry. When a provider is unavailable, the featured results and an external Every.org link stay available.

Two optional settings are shown in [.env.example](.env.example). For local development, copy them to `.env.local`.

- `EVERY_ORG_PUBLIC_KEY` switches wider search to the [Every.org Nonprofits API](https://docs.every.org/docs/endpoints/nonprofits). Results link to Every.org profiles.
- `NEXT_PUBLIC_CONTACT_EMAIL` opens a prefilled email draft to a public inbox. Rebuild after changing it. Without an inbox, visitors review a GitHub issue draft before posting publicly. The form does not send messages automatically.

## Checks

```sh
npm run typecheck
npm run build
npx playwright install chromium
npm test
```

Playwright starts the production app on port 3366. Set `CHROMIUM_PATH` to use an existing Chromium executable. The suite covers WebGL selection, all 99 directory and storefront routes, artwork selection, wheel and keyboard travel, mobile swipes, reduced motion, the saved list, contact validation, directory results and checkout gating. External search results are simulated. Tests never transfer funds or publish a message.

## Soul

Open [Soul](http://localhost:3000/soul) or select **Soul** in the main navigation. Tap the sky emblem to rotate the vector version of HappyWorld’s multicolored logo. Its geometry also supplies the 3D finale and breathing guide. The landscape, pose illustrations and text are bundled locally.

The course follows the order of [Illuminating Lives](https://www.illuminatinglives.com/dvd-of-ding-le-mei-original-breathwork/) and draws on [Edwin Dingle’s original lessons](https://iapsop.com/archive/materials/wing_lessons/1930__dingle___science_of_mentalphysics.pdf). HappyWorld uses original mantras and gentler seated movements, without breath holds or forced breathing. Try an individual technique, choose a numbered lesson or turn on continuous playback. Backgrounding the tab, scrolling away from the cues or opening the store pauses the timer. Only the date and completed lesson numbers are stored locally.

[Practice content](src/practices.ts) also covers nine movement categories, including supported Yin poses, mobility, pelvic relaxation and clinician-guided pelvic floor exercise. Each guide includes precautions. Expand the source panels on the page for background, safety references and further reading. These are educational introductions. Arrange qualified clinical review before presenting any program as treatment.

### Daily editions

The reflection changes at midnight in America/New_York. The [store preview](http://localhost:3000/soul#store) shows the last completed day and can recreate past dates on demand. This calendar is a collection of design previews, not a ledger of issued tokens. The first set has 32 original reflections in rotation. Each date seeds distinct mountains, colors and stars. Preserve the original rotation and generator for past dates when adding new work.

Open **Artwork and NFT draft** to download the self-contained SVG and a matching Studio upload JSON file. To generate the same pair on a private server, use Node 24. With no date, the command closes yesterday. It rejects the current day and future days.

```sh
npm run soul:close
npm run soul:close -- 2026-12-24
node --experimental-strip-types --test scripts/close-day.test.mjs
```

By default the command writes locally under `out/soul`. To retain daily exports, use a persistent absolute path in `SOUL_ARCHIVE_DIR` and schedule the command on one host at 00:01 America/New_York. The website preview works without a host job.

### Optional private Studio upload

No job, live project, mint, wallet or payment link is enabled by this repository. For future token preparation, verify the artwork, supply and metadata template in a dedicated [NMKR Studio](https://studio.nmkr.io/) project with selling turned off. Verify that the project's preview pipeline accepts SVG. Use a private job runner with a persistent archive and inject `SOUL_ARCHIVE_DIR`, `NMKR_SOUL_PROJECT_UID` and `NMKR_API_KEY` into its environment. Keep secrets out of browser code and source control. Only the explicit command below calls [UploadNft](https://docs.nmkr.io/nmkr-studio-api/api-examples/project/upload-file-and-metadata).

```sh
npm run soul:close -- --upload
```

A per-date attempt marker prevents duplicate submissions to Studio on the same archive. A successful response creates a receipt with the returned token UID. If a request fails or times out, reconcile the token in Studio before removing an attempt marker. Never retry blindly. The job does not sign or broadcast a Cardano transaction.

When ready, configure minting, distribution and payout in Studio with the beneficiary. Only add a date to `releases` in [the Soul page](app/soul/page.tsx) once the specific edition is approved. The key is YYYY-MM-DD and the value requires `artist`, `beneficiary`, `proceeds` and the confirmed `payUrl` on pay.nmkr.io. Recheck the final token and recipient before opening a sale.

## Single-file preview

Run `npm run preview` to build the production site and export `out/HappyWorld-Preview.html`. Open that one file in a browser to start at the giving tree. Choose **Soul** for the full practice page and **Home** to return. The embedded pages share one document. All routes work offline, including the illustrated exercises, gallery, organization pages and daily store previews. The file uses addresses such as `#causes/water/water-org` so no server is needed. External websites still require internet. The standalone directory links to Every.org for wider searches.

With Chromium installed, run `node scripts/check-preview.mjs` to test offline navigation, history, the gallery, and the Soul controls. The check also accepts an optional path to a downloaded copy.
