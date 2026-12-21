# KoloPot

Group goal pots on Stellar: aso-ebi, wedding and school-fees collections with a target, a deadline, transparent receipts, and a policy-bound agent treasurer.

Hit the goal by the deadline and the beneficiary is paid. Miss it and every contributor is refunded in full. The treasurer cannot settle early, exceed its cap, or settle twice: policy code in `lib/policy.mjs` allows exactly those two moves.

## Run locally

```bash
npm install
npm test
npm run build
npm start
```

Open http://localhost:3000, click **Create goal pot on testnet**, contribute 25 XLM as demo members, then **Settle now** for the payout path, or **Demo: deadline passed, refund all** for the refund path.

Testnet only. Demo member keys are generated server-side and Friendbot-funded; no secrets or real funds needed. State and keys live in `data/` (gitignored).

## Evidence

Stellar testnet transactions for a goal-met payout and a missed-goal refund are in `docs/EVIDENCE.md`.

## Honest limits

Demo keys are server-side (testnet only), there is no auth or member invites yet, pots are XLM not USDC, and demo state is a local JSON file so it is ephemeral on serverless hosting. A production version needs a Soroban escrow or multisig treasurer, real member wallets, and persistent storage.
