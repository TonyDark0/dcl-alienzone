# Deployment

## Local validation

```bash
npm ci
npm run ci
```

Use the native Explorer preview for final camera, input, audio and multiplayer checks. Use `npm run start:multi` for multiple local clients.

The pinned SDK rewrites `package.json` during its preparation step without a final newline. The `postbuild` script restores its formatting, and CI checks formatting again after building. After starting a preview, run `npx prettier --write package.json` before staging if the SDK has rewritten it.

Run only one authoritative preview/server for this project at a time. Separate HTTP ports do not create separate authoritative scene identities: duplicate servers can disconnect one another with `DUPLICATE_IDENTITY`. Use the SDK-generated native preview link without adding `debug=true` or overriding the Explorer's trust warning.

### Boot and asset checks

- Test a cold start in Explorer. The loading overlay counts completed asset requests while it waits for the authoritative snapshot. The logo and story use the same UI image manifest as the preloader.
- After nine seconds the client can enter with a valid snapshot even if some assets are pending. If the snapshot is missing, the overlay offers Retry while automatic connection attempts continue.
- Check the console for [BOOT] failures and pending paths. The SDK reports NOT_FOUND (2), FINISHED_WITH_ERROR (3) and FINISHED (4). Missing files should not block entry once a valid snapshot has arrived.
- Check passing, running, takeover, the carrier outline and material effects on the preview. Verify that the World runs the intended build after any later deployment.

## Public repository

Requested public remote: <https://github.com/TonyDark0/dcl-alienzone>.

GLBs, images and audio use **Git LFS**. Install it before cloning or staging art; GitHub Actions checks out LFS objects before running validation. Do not publish `node_modules`, `bin`, `tmp`, logs, `.env` files or local server state.

For a fresh clone:

```bash
git clone https://github.com/TonyDark0/dcl-alienzone.git
cd dcl-alienzone
git lfs install
git lfs pull
npm ci
npm run ci
```

Do not publish secrets, wallet keys, tokens, `.env` files or unlicensed assets.

## World deployment

The exact DCL NAME must be supplied by the owner. Never invent it.

1. Confirm the DCL NAME owner is signed into Creator Hub / CLI.
2. Verify `scene.json` metadata, thumbnail and the approved eight-parcel 4×2 layout (64×32m). Verify the revised 30×15m gameplay area and camera are centered on the existing room at (16,16), with no mesh stretching or translation.
3. Run the approved World deployment flow.
4. Verify authoritative multiplayer, Scene Storage and leaderboard in the deployed World.
5. Test desktop and mobile deep links.
6. Record deployed version and rollback reference.

No external server or paid service is required.

Production: [alienzone.dcl.eth](https://decentraland.org/jump?realm=alienzone.dcl.eth). The owner smoke-tested the first Creator Hub release.

## Releases from GitHub

Pushes run CI only. Before enabling manual production releases, protect `main` with review and passing CI. Create the GitHub `production` environment, restrict it to `main`, require a trusted reviewer, and disallow bypass. Enable prevention of self-review if a second reviewer is available.

Authorize a dedicated, unfunded deploy wallet in Decentraland, limited to the existing parcels if supported. If this requires changing World settings or broadening access, review that separately. Never use the owner wallet. Store the dedicated key only as the `production` environment secret `DCL_PRIVATE_KEY`; never share it in chat or Git. Set the environment variable `DCL_PRODUCTION_ENABLED` to `true` only after verifying those protections.

Run **Deploy Alienzone to production** from `main` and approve the reviewed commit. Verify the published entity and test in Explorer. Roll back through a reviewed revert. To disable publishing, unset the variable, remove the secret and revoke the wallet's permissions. Until enabled, publish reviewed Git revisions with Creator Hub and the owner's signature.
