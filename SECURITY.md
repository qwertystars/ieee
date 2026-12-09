# Security Policy

ResQNet is intended for disaster situational awareness and response coordination. Security reports may involve sensitive operational data, so please disclose vulnerabilities privately.

## Supported versions

Security fixes are currently handled against the latest code on the default branch. No formal release-support or backport policy has been established yet.

## Reporting a vulnerability

Please use GitHub's **Report a vulnerability** feature on this repository (Security tab) when it is enabled. If private vulnerability reporting is unavailable, contact a repository maintainer through the contact information on the maintainer's GitHub profile and request a private channel.

Please include:
- A concise description and potential impact.
- Affected commit, branch, component, and configuration.
- Reproduction steps or a minimal proof of concept.
- Any suggested mitigation.

Do not include real personal data, survivor identities, live incident locations, credentials, tokens, or production secrets.

## What to expect

Maintainers will acknowledge a report when reasonably possible, assess severity and affected versions, coordinate a fix, and agree with the reporter on disclosure timing. There is currently no guaranteed response-time SLA.

## Security-sensitive areas

Please pay particular attention to authentication and authorization, organization isolation, privacy precision, audit provenance, offline outbox replay, ingestion validation, file/model handling, and external field-service integrations.

## Deployment warning

The repository includes development/demo configuration. Follow the production deployment and security documentation before exposing an instance to the internet. Do not use demo credentials or development secrets in production.
