# Org Landing Pages

Investor-facing landing pages for Seed Company (campaigns, partner pages, donations, Global Translation Leaders).
Astro (SSR, Node adapter) + React islands + Tailwind 3.
Read this file for context that tools do not enforce and the code does not show.

## Orientation

- **Two data sources.**
  - **Sanity** holds editorial content. Studio runs inside this app at `/studio`. Schemas are in `src/schemaTypes/`. Some schema fields live with their feature (for example `src/features/donate/sanity/`).
  - **Seed GraphQL API** (`PUBLIC_API_URL`) handles donations, campaign totals, and GTL sponsors.
- **GROQ queries** use `defineQuery` in a `*.groq.ts` file next to the page that uses them (for example `src/pages/partner/partnerBySlug.groq.ts`).
- **GraphQL operations** use the `graphql()` tag from `~/graphql`. Codegen hashes each operation for persisted queries. Do not send raw query strings or add a second client.
- **`~/` alias** resolves to `src/integrations/*` first, then `src/*`. So `~/sanity`, `~/graphql`, and `~/stripe` are integrations, and `~/features/...` is `src/features/...`.
- **`.astro` files render only on the server.** Interactive UI is a React `.tsx` component hydrated with `client:load`.

## Folder architecture

Folders go in "building-block" order. A file can import from a smaller block. It must not import from a larger block.

`pages/` → `features/` → `layouts/` → `integrations/` → `common/`

Group files by business feature, not by file type.

- `pages/`: routes, plus all code that only one route uses. Use a folder per route (`foo/index.astro`) and put route-only code in `_`-prefixed files or folders (`foo/_components/`).
- `features/`: business features that more than one page uses. Move code here from `pages/` only when a second page needs it.
- `layouts/`: page shells and app-wide setup.
- `integrations/`: third-party plumbing, one folder per service. No business logic.
- `common/`: generic, reusable UI and helpers. No business logic. Do not add to it casually. It is fine to keep a generic component in a page or feature and promote it later.
- `schemaTypes/`: Sanity document schemas.
- `theme/`, `styles/`: fonts and global CSS.

Do not use these folders:

- `public/`: put assets next to the page or feature that uses them.
- `assets/` and `components/`: put the file next to the code that uses it. `src/assets/images/` is older code that does not follow this rule.

## Traps

- **Astro makes every `.astro`, `.ts`, and `.js` file in `src/pages/` a route** unless the file or a parent folder starts with `_`. `src/pages/partner/` breaks this rule: `/partner/hero`, `/partner/partner-totals`, and others are public URLs. Do not copy that pattern. Use `_components/` or a `_` prefix.
- **The church and partner templates are near-copies.** Find the live copy before you edit:
  - `/campaigns/[slug]` with template `church` renders `src/pages/campaigns/watermark/_components/ChurchTemplate.astro`.
  - `src/pages/campaigns/_templates/Church/` is not imported. It is dead code.
  - `/partner/[slug]` is a separate fork with its own Sanity type (`partnerCampaign`) and its own donation form schema.
- **High-sensitivity language projects must not expose `country`.** The GROQ query removes it (`select(sensitivity == "high" => null, country)`). Keep this filter in the query, not in the component, so the data never reaches the client.
- **Partner theme colors** come from Sanity. `toSafeHex` in `PartnerTemplate.astro` validates them and sets `--partner-*` CSS variables. Defaults are the `DEFAULT_*` constants in that file. Do not add hex fallbacks in CSS.
- **Sanity schema changes affect live content.** Editors use the Studio with real documents. If you rename or remove a field, existing content loses that data. Prefer additive changes.
- **Stale chunk errors in dev** (Vite re-optimizes deps): add the dependency that Vite finds late to `vite.optimizeDeps.include` in `astro.config.mjs`.
- **The production build needs more heap** after the Sanity 6 upgrade. If `yarn build` runs out of memory, use `NODE_OPTIONS=--max-old-space-size=4096 yarn build`, the same as the Dockerfile.

## Setup and environment

- Yarn uses the `node-modules` linker (not Plug'n'Play). Do not use npm.
- `.env` is committed and points to staging. Put local overrides in `.env.local`, which is gitignored. Yarn injects both files into every `yarn` script.
- To add an environment variable, update these places:
  1. `src/env.d.ts` (types)
  2. `Dockerfile` (`ARG` and `ENV`)
  3. `.env`, if a safe default exists

## Generated code

Generated files are gitignored. Regenerate them after these changes:

| Change                                 | Command                                                   |
| -------------------------------------- | --------------------------------------------------------- |
| GraphQL operation (a `graphql()` call) | `yarn gql:gen` (`yarn dev` watches operations)            |
| API schema                             | `yarn gql:gen` (needs network access to `PUBLIC_API_URL`) |
| Sanity schema or GROQ query            | `yarn sanity:gen`                                         |

Do not edit files in `generated/` folders or `*.generated.*` files.

## Verification

Run the same checks as CI:

```bash
yarn type-check
yarn lint:check
yarn test
```

- The pre-commit hook formats files and runs a relaxed ESLint config that does not block the commit. A clean commit does not mean that lint passes.
- CI does not run `yarn test`. Run it yourself.
- Put tests next to the code they test, as `*.test.ts`. In `src/pages/`, add the `_` prefix (for example `_funding.test.ts`).
- `eslint-suppressions.json` holds old lint debt. Do not add new suppressions. `yarn lint` removes suppressions that are no longer needed.
