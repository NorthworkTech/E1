# E1 handoff notes

What a new thread needs to pick up E1 work. Kept current by whoever ships; secrets are never
written here (names only).

## Current state (Dec 19, 2026)

- Firmware: **Frost Paper 2.6.7**, build `POCKET-LIVE-v127-inter` (Inter / Inter Display UI font;
  book text stays Source Serif 4).
- E Series Cloud server: build string `scram-api-v31-signup` (new accounts only via
  Continue with Northwork; `/v1/auth/register` answers 403 `signup_closed`).
- E Series Companion: live at https://northwork.app/e1/app/ (Inter, self-hosted).
- Repo: GitHub `NorthworkTech/E1` (old names `bighappysmiley/Pocket`, `NorthworkTech/Pocket`
  redirect). Pushing to `main` runs `.github/workflows/deploy.yml`.

## Shipping

### Firmware
1. Bump `fw_version` + `kConsumerVersion` (`components/pocket_ui/include/pocket/config.hpp`),
   `kBuildId` (`main/app_main.cpp`) and `firmware/release.json` (newest note first, keep about 4),
   then `python3 firmware/tools/gen_release.py`.
2. Host tests, `cloud` `npm test`, `companion` `npm run build`; commit
   `Firmware X.Y.Z (vNNN): summary`; push to `main`.
3. Wait until
   `https://github.com/NorthworkTech/E1/releases/download/firmware-latest/firmware-manifest.json`
   shows the new build id, then deploy Companion (its Worker mirrors the manifest at
   `northwork.app/pocket/firmware-manifest.json`).

### Companion
`cd companion && CLOUDFLARE_API_TOKEN=dummy CLOUDFLARE_ACCOUNT_ID=a464339742f7a2946723614c52cb9522 bash northwork/deploy.sh`
(in cloud sessions the proxy injects the real Cloudflare token). Worker `pocket-companion` serves
`/e1/app/*`, 301s `/pocket/app/*` there, and keeps a kill-switch `/pocket/app/sw.js`.

### E Series Cloud (production Neon Function)
Production is `cloud/neon-fn/scram-api.mjs`, loaded by `cloud/neon-fn/bootstrap.mjs` from a pinned
commit on raw.githubusercontent.com (see `cloud/neon-fn/README.md`). `cloud/src` is the TypeScript
implementation with the tests; change both.
1. Edit `scram-api.mjs`, bump its build string, commit and push.
2. Put that commit's sha in bootstrap `const P="…"`, bump its `cb=` value, commit and push.
3. Deploy `bootstrap.mjs` as `index.mjs` with Neon `deploy_function`: project
   `noisy-union-60607264`, branch `br-super-hill-b40yvyrj`, slug `api`, runtime `nodejs24`.
   **Leave `environment` out** so the existing variables stay (CORS_ORIGIN, CORS_ORIGINS,
   DATABASE_URL, DEVICE_API_KEY, GUIDE_CLIENT_ID, GUIDE_CLIENT_SECRET, NODE_ENV,
   POCKET_REGISTRY_SECRET, PUBLIC_BASE_URL, PWA_ORIGIN, SESSION_COOKIE_NAME, SESSION_SECRET).
   If you must change variables, patches merge (multipart `environment=<file>`).
4. Check `https://api.pocket.northwork.app/health` reports the new build string.

## Northwork context

- Owner decisions for all products: `docs/decisions.md` in NorthworkTech/bighappysmiley. Read it
  before asking the owner anything; cross-product questions go to the Northwork coordinator.
- Ask the owner with the clickable question tool (options, recommendation first).
- Wording: plain and professional, American English, no slogans, jokes, emoji or exclamation marks,
  no promised features or dates. Public names: Northwork E1, E Series, E Series Cloud, E Series
  Companion, Frost Paper (FrostOS family). Never "Pocket" or "Connect" in user-facing text.
- Type: Inter (text) and Inter Display (titles) across Northwork.
- Internal only, never public: the E1 gets no app store and is expected to be discontinued around
  mid-2028, so keep E1 changes small. Leave the registry apps as they are.

## Open items

- **Billing is in mock mode:** E Series Cloud has the Stripe price
  (`stripe_price_monthly_id`, $2.99/month) but no Stripe secret key, so checkout is simulated.
  Needs the owner to add the key before real billing.
- `ScreenId::LedgerComingSoon` stays in `nav.hpp` unused so later screen ids keep their values;
  `HomeApp::Ledger` has no screen and is hidden from Home.
- Fio (formerly Guide) sign-in keeps the internal provider key `guide`, the `GUIDE_*` variables and
  the callback `/pocket/app/oauth/guide/callback`; issuer is `https://fiolearning.org`.
- Internal identifiers (`pocket` paths, build ids `POCKET-LIVE-…`, D1 tables, `api.pocket.northwork.app`)
  keep the old name on purpose.
