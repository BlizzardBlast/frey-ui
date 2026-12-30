# Frey UI Monorepo

This repository contains the Frey UI component library, Storybook docs app, and Playwright end-to-end test app.

## Workspaces

- `packages/frey-ui`: published React component library (`frey-ui`)
- `apps/storybook`: local docs and development environment for components
- `apps/playwright`: browser E2E tests against Storybook

## Requirements

- Node.js `24.23.0` (see `.nvmrc`)
- pnpm `11.29.1`

## Getting Started

```bash
pnpm install
```

## Common Commands

```bash
pnpm storybook        # run Storybook locally
pnpm docs:check       # verify Storybook API docs coverage
pnpm playwright:install  # install Playwright Chromium browser
pnpm test:e2e         # run Playwright overlay e2e tests
pnpm test:package     # after build, verify a packed install on React 18 and 19
pnpm test:coverage    # run frey-ui unit tests with coverage
pnpm build            # build all workspaces
pnpm test             # run tests across workspaces
pnpm lint             # lint all workspaces
pnpm typecheck        # type-check all workspaces
```

## Package Documentation

For install, usage, API, accessibility details, and theming docs, see:

- [`packages/frey-ui/README.md`](./packages/frey-ui/README.md)

## Development Priorities

Library status and priorities evolve quickly.

- For package-level usage and support notes, see [`packages/frey-ui/README.md`](./packages/frey-ui/README.md).
- For the current library-wide roadmap and recommended next work, see [`docs/development-priorities.md`](./docs/development-priorities.md).
- For the latest implemented component APIs and usage, see Storybook.

## Storybook

- Local: `pnpm storybook`
- Hosted: [BlizzardBlast.github.io/frey-ui](https://BlizzardBlast.github.io/frey-ui)

## Release Workflow

`pnpm version-packages` requires a pending changeset and exits with code 1 when there are none.
Run `pnpm exec changeset status --verbose` to validate pending changesets and preview version bumps.
Use `pnpm format` for generated release files if needed. Automatic formatting is disabled in the Changesets configuration.

```bash
pnpm changeset
pnpm version-packages
pnpm release
```

## License

[MIT](./LICENSE)

### Browser verification

Local Playwright runs use Chromium by default. For the CI suite, install
Firefox and WebKit with `pnpm --filter @frey-ui/playwright exec playwright install firefox webkit`.
Set `PLAYWRIGHT_CROSS_BROWSER=1` in the environment before running
`pnpm test:e2e`. Leave `PLAYWRIGHT_BASE_URL` unset to serve the static Storybook build.
The extra projects run tests marked `@regression`. Run `pnpm test:package` after
`pnpm build` to check the tarball in temporary projects outside the monorepo.
The install needs registry access or a populated pnpm store.
