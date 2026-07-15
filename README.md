# Private Access Counter

> A Midnight (Compact) smart contract that increments a public counter only for a
> caller who proves they know a secret access code — without ever revealing that
> code on-chain.

## Contract Address

| Network  | Address                          |
|----------|----------------------------------|
| Preview  | [PASTE ADDRESS AFTER DEPLOY]     |
| Preprod  | [PASTE ADDRESS AFTER DEPLOY]     |

> **Not deployed yet.** Deploying requires a wallet funded at the Midnight faucet
> (a manual, browser step). See [Deploy](#deploy) for the runbook, then paste the
> printed address here.

## What This Does

A counter lives on-chain. Anyone can *see* how many times it has been incremented
(`round`) and the most recently disclosed amount (`lastAmount`). But **only** a
caller who supplies the correct secret access code can increment it. The code is
checked inside a zero-knowledge circuit, so the chain learns *that the code was
correct* — never *what the code is*.

Each successful call:
1. Proves (in ZK) the caller knows the access code (`assert(code == 42)`).
2. Proves the caller's chosen amount is positive.
3. Increments the public `round` counter by 1.
4. Deliberately discloses the chosen amount into public `lastAmount`.

## Privacy Model

- **PUBLIC (on-chain, visible to anyone):**
  - `round` — count of successful increments (`Counter` ledger ADT)
  - `lastAmount` — the most recent amount, revealed on purpose via `disclose()`
- **PRIVATE (witness inputs, never stored on-chain):**
  - `accessCode()` — the secret gate. Proven, **never** disclosed.
  - `secretAmount()` — chosen privately, then *deliberately* disclosed.
- **What the caller PROVES without revealing:**
  - "I know the correct access code." The value never leaves the proof; only the
    fact that the constraint held is committed to the chain.

> **Honest limitation (Level 1 scope):** `lastAmount` is disclosed by design, so
> the amount is public once revealed. The genuine zero-knowledge property here is
> the *access code*, which is only ever proven, never disclosed.

## Tech Stack

- **Midnight network** (Preview / Preprod testnets)
- **Compact** language — compiler `0.31.1`, language version `0.23.0`
- **`@midnight-ntwrk/compact-runtime`** `0.16.0` (off-chain circuit simulation)
- **Node.js v22**, **Docker** (proof server)
- **Vitest** for the test suite

## Prerequisites

- **Node.js v22** (`nvm install 22 && nvm use 22`)
- **Docker** running (for the proof server)
- **Compact toolchain** — installs the `compact` manager + a compiler:
  ```bash
  curl --proto '=https' --tlsv1.2 -LsSf \
    https://github.com/midnightntwrk/compact/releases/latest/download/compact-installer.sh | sh
  export PATH="$HOME/.local/bin:$PATH"
  compact update          # installs the compiler toolchain (0.31.1)
  compact --version
  ```

## Setup

```bash
git clone <your-repo-url>
cd level-1
nvm use 22
npm install
npm run compile         # compact compile contracts/counter.compact managed
```

Compiling regenerates `managed/` with the circuit IR (`managed/zkir/`) and the
prover/verifier keys (`managed/keys/`).

## Run Tests

```bash
npm test                # vitest run — 4 tests
```

Covers: circuit logic, state transitions across multiple calls, rejection of a
wrong access code (proof constraint failure), and that the private code never
appears in public ledger state.

## Deploy

Deployment is a manual step (it needs a faucet-funded wallet):

1. Start the proof server:
   ```bash
   docker pull midnightnetwork/proof-server
   docker run -p 6300:6300 midnightnetwork/proof-server
   ```
2. Generate a wallet and print its unshielded address (seed saved to the
   gitignored `wallet-seed.json` so it's reusable):
   ```bash
   npm run wallet -- preview        # or: preprod
   ```
3. Fund the printed `mn_addr_...` address with tNight at the **Midnight faucet**:
   - Preview: https://midnight-tmnight-preview.nethermind.dev
   - Preprod: https://midnight-tmnight-preprod.nethermind.dev
4. Deploy using the harness in [`deploy/`](./deploy) (its README has the steps):
   ```bash
   cd deploy && npm install
   npm run check-balance -- --network preview   # confirm funding landed
   npm run deploy -- --network preview          # prints the contract address
   ```
   The funded seed is already shared with the harness. Copy the printed **contract
   address** into the table above.

## Initial Idea

**Private Access Counter** is the smallest contract that proves Midnight's core
value: publishing a *fact* on-chain without publishing the *secret behind it*.
The product it grows into is a **privacy-preserving access / usage meter** — a
gated community, a paid API, or an event check-in where the operator needs a
public, tamper-proof count of valid entries, but members must never expose their
credential on-chain. Each member proves knowledge of a secret access code inside
a zero-knowledge circuit, so the chain records only that a *valid* entry occurred
(the public `round` counter) plus whatever the member deliberately discloses — no
wallet-linkable identity, no leaked credentials, just a verifiable tally. From
this Level 1 core the roadmap is clear: swap the hard-coded code for per-member
commitments, add nullifiers to stop double-counting, and surface the live count
in a frontend dashboard (Level 2+).

> _You can rewrite this in your own words before submitting — it's a starting draft._

## Screenshots

[LEAVE PLACEHOLDER — I will add compile output and contract address screenshots]
