# Deploy harness — Private Access Counter

Deploys `../contracts/counter.compact` to a Midnight network. Adapted from the
`create-mn-app` **hello-world** scaffold (proven wallet + provider + deploy
plumbing), pointed at our counter contract.

> Self-contained: it has its own `package.json` / `node_modules` to avoid version
> conflicts with the root project's wallet SDK.

## Prereqs

- Node 22, Docker running, proof server up on `:6300`
  (`docker run -p 6300:6300 midnightnetwork/proof-server`)
- A wallet seed **already funded** at the faucet. The funded seed is pre-loaded in
  `.midnight-state.json` (gitignored) — the same address `gen-wallet.ts` printed.

## Deploy

```bash
cd deploy
npm install
npm run compile                              # → contracts/managed/counter (circuits + keys)
npm run check-balance -- --network preview   # verify funding landed first
npm run deploy -- --network preview          # sync → DUST → deploy → prints address
```

The deploy:
1. Rebuilds the wallet from the pre-loaded seed and **syncs** (can take minutes).
2. If tNIGHT balance is 0, waits and points you at the faucet.
3. Registers NIGHT UTXOs for **DUST** generation (needed for tx fees).
4. Submits the deploy tx and prints the **contract address**, saving it to
   `.midnight-state.json`.

Copy the printed address into the root `README.md` Contract Address table.

## Faucet (preview)

The current first-party faucet used by this tooling is:
**https://midnight-tmnight-preview.nethermind.dev**

If your wallet shows `0 tNIGHT` after funding, you likely used a different faucet —
re-fund the address (printed by `npm run check-balance`) at the URL above.

## Notes

- `withVacantWitnesses` is used for deploy because the counter's constructor calls
  no witnesses. Calling `increment` (which uses `accessCode`/`secretAmount`) would
  need real witness wiring — out of scope for Level 1 (deploy only).
- Reset everything: `npm run clean`.
