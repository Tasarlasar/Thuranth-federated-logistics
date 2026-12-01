# Thuranth — Federated Last-Mile Logistics Consolidation

Federated platform for consolidating last-mile deliveries across non-affiliated partners, built for a
logistics-track codeathon (Best Research Team). Each warehouse sees only its own vehicles and requests;
a shared layer computes the globally optimised assignment, so consolidation happens without exposing
commercially sensitive data between partners.

The design question: how to reduce unnecessary vehicle dispatch — a major source of urban transport
emissions — without violating delivery commitments or partners' data boundaries.

## What's in the repo

- **`src/`** — shared optimisation/assignment layer (TypeScript, Node)
- **`chaincode/`** — Hyperledger Fabric chaincode: custody tracking, decision audit trails, trust scores
- **`network/`** — local Fabric network config for development
- **`tests`** — Jest suites (run with `npx jest`)

## Trust scoring policy

Trust scores change only above configurable thresholds: denial sequences reduce a partner's score only
past a limit, and missing-package flags open an investigation before any score moves. This keeps
incentives fair in a network where partners cannot fully verify each other.

## Blockchain service

The chaincode provides immutable custody transfer records, consolidation decision logs, trust score
management, local backup with offline capability, retry with exponential backoff, and external audit
APIs for compliance. Certificate-authority and network configuration live under `network/` and are
read from the environment (see `.env.example`).

## Setup

```bash
npm install
cp .env.example .env       # then fill in local paths
npx jest
```

Requires Node 18+, Docker Compose for the Fabric network, and Jest.
