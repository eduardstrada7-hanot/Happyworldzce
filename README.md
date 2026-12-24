# HappyWorld

HappyWorld connects digital art collectors with humanitarian and environmental causes. Follow the illuminated tree into nine artworks, open a cause to learn about the nonprofit, or search **All causes**. The featured organizations have public giving links. The original preview art is independent and no affiliation, approved sale, or donation percentage is implied.

## Run locally

Use Node.js 22 or 24 with npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Use a Next.js server or compatible hosting platform so the wider directory can run its server route. Production uses `npm run build` and `npm start`.

## Explore

- Scroll, swipe or use arrow keys and Page Up or Page Down. Home and End jump to the opening and contact scenes.
- Select a glowing branch marker, a panel or the name below it. Escape returns to the same position.
- Use **All causes** to search the featured works and filter by topic. Hearts save cause IDs in this browser’s local storage.
- Use the motion control to stop ambient movement. Reduced motion, data saver and devices without WebGL 2 start with a lightweight version. The same version is available at [/?lite=1](http://localhost:3000/?lite=1).

The fixed canvas uses React Three Fiber. The tree uses a textured relief with orbiting geometry and thousands of separately animated leaves. ScrollTrigger and Lenis share a normalized scroll position with the camera, the shader particles and the helical gallery. The panels are individually raycast 3D meshes with a refractive edge shader. The renderer reduces pixel density and particle count and drops bloom on slower devices.

## Publish a fundraising edition

The gallery is curated through [src/causes.ts](src/causes.ts). The default checkout is off for every entry. A direct donation opens the nonprofit’s own site and does not mint a token.

1. Get the organization’s authorization, the artist’s permission and a written allocation of proceeds. Confirm the official website and beneficiary.
2. Create the project in [NMKR Studio](https://studio.nmkr.io/) with the nonprofit’s artist or HappyWorld. Configure the Cardano policy, artwork, metadata, supply, prices and payout destination there.
3. Enable the intended sale and copy its [hosted NMKR Pay link](https://docs.nmkr.io/nmkr-studio/how-to-quick-start-tutorials/how-to-sell-tokens). Check that the project or specific token, payout, network and pricing are correct before publishing.
4. Update the corresponding cause and use its authorized preview in `public/art/`. Image filenames use the zero-based array position, such as `0.webp` for the first entry. Set the optional `edition` fields on that entry.

```ts
edition: {
  artist: 'Approved display name',
  proceeds: 'Insert the agreed allocation, fees and beneficiary here.',
  payUrl: 'Paste the approved HTTPS payment link here'
}
```

5. Rebuild and check the displayed terms and checkout destination. A valid link on `pay.nmkr.io` and nonempty artist and proceeds fields expose **Collect on NMKR**. Link checks cannot verify who controls the payout wallet. NMKR handles wallet connection, payment and minting. HappyWorld does not sign transactions or receive wallet credentials.
6. To close an edition, disable it in Studio, remove the edition field and redeploy.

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

Playwright starts the production app on port 3366. Set `CHROMIUM_PATH` to use an existing Chromium executable. The suite covers WebGL selection, closing a panel, wheel and keyboard travel, mobile swipes, reduced motion, the saved list, contact validation, directory results and checkout gating. External search results are simulated. Tests never transfer funds or publish a message.
