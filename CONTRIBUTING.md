# Contributing to ResQNet

Thank you for considering a contribution. ResQNet is a disaster situational-awareness and response-coordination platform. Contributions should improve reliability, safety, explainability, accessibility, or developer experience without overstating operational readiness.

## Before you start

1. Read the [README](README.md), [engineering contract](DESIGN.md), [security model](docs/SECURITY_MODEL.md), and [known limitations](docs/KNOWN_LIMITATIONS.md).
2. Check existing issues and pull requests before starting substantial work.
3. For architecture, API, schema, event-contract, or security changes, open an issue first so maintainers can agree on the approach.
4. Never use real survivor, patient, responder, or other sensitive personal data in tests, screenshots, fixtures, or issue reports.

## Development setup

The supported local and Docker workflows are documented in the README. The main checks currently exposed by the repository are:

```bash
# Backend tests (uses the repository's documented exclusions)
make test

# Frontend tests
cd frontend && npm ci && npm test

# Frontend static checks and production build
cd frontend && npm run lint && npm run typecheck && npm run build

# Full documented verification (requires configured database/services)
make verify
```

Use Python 3.11 for backend work. Follow the existing lockfiles and avoid ad-hoc dependency upgrades.

## Contribution guidelines

- Keep changes focused and explain the problem they solve.
- Preserve existing API, database, event, and interface contracts unless a change is explicitly approved.
- Add or update tests for bug fixes and behavior changes.
- Include migrations for database schema changes and test both upgrade and downgrade paths.
- Treat disaster-response recommendations as decision support: life-critical actions require human approval.
- Preserve source attribution, confidence, data freshness, privacy controls, and audit provenance.
- Handle missing, stale, conflicting, and offline data explicitly.
- Do not commit credentials, tokens, private keys, production data, model weights, or generated artifacts.
- Do not claim a model or feature is validated, calibrated, deployed, or operational unless reproducible evidence supports that claim.

## Pull request process

1. Create a focused branch from the current default branch.
2. Make the smallest coherent change.
3. Run the relevant tests and checks; report any checks you could not run.
4. Update documentation and configuration examples when behavior changes.
5. Open a pull request using the repository template. Explain the motivation, implementation, tests, risks, and any follow-up work.
6. Respond to review feedback and keep the pull request up to date.

A passing CI run is necessary but does not replace review. Do not merge your own change unless repository policy explicitly permits it.

## Commit messages

Use clear, imperative messages. Suggested prefixes: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `security:`, and `chore:`.

## Reporting vulnerabilities

Do not disclose exploitable security issues in public issues. Follow [SECURITY.md](SECURITY.md) for responsible reporting.

## Community expectations

Be respectful, constructive, and patient. Harassment, discrimination, personal attacks, and disclosure of private information are not acceptable. See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
