# KoloPot

Group goal pots on Stellar: aso-ebi, wedding and school-fees collections with a target, a deadline, transparent receipts, and a policy-bound agent treasurer.

Hit the goal by the deadline and the beneficiary is paid. Miss it and every contributor is refunded in full, to the address they paid from. The treasurer cannot settle early, exceed its cap, or settle twice: policy code in `lib/policy.mjs` allows exactly those two moves.

## How a pot works

1. **Open a pot.** Title, beneficiary name and Stellar address, goal, deadline, expected contributors (2 to 12). You get an invite link (`/?pot=<id>`) to share.
2. **Contributors pay from their own wallets**, two ways:
   - **Freighter:** connect on Testnet, sign the payment in the extension. The server verifies the transaction on-chain (destination, amount, memo `kp:<potId>:<name>`) before stamping the card.
   - **Pay by address:** send testnet XLM from any Stellar wallet to the treasurer address with the memo shown, then tap **Check for payments**. Sync reads Horizon payments, matches the memo, and dedupes by transaction hash.
3. **Settle.** Goal met: payout to the beneficiary address. Deadline missed: full refunds to each contributor's source address.

**Demo mode** is a clearly labelled fallback with Friendbot play-money members held by the server, for trying the card without a wallet. Real mode is the default.

## Run locally

```bash
npm install
npm test
npm run build
npm start
```

Open http://localhost:3000. For a real pot you need a beneficiary testnet address; contributors need testnet XLM (Friendbot) in Freighter or any Stellar wallet.

## Shared pots and storage

Set these environment variables and pots are stored in Upstash Redis (key prefix `kolopot:`), so invite links work for anyone:

- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

Without them, the pot record rides in an httpOnly cookie and the link only opens in the same browser. The treasurer key is server-side only (Redis, or the httpOnly cookie in fallback mode) and is never sent to the client.

## Evidence

Stellar testnet transactions for a goal-met payout and a missed-goal refund are in `docs/EVIDENCE.md`.

## Honest limits

Testnet only, XLM not USDC. The treasurer is a server-held hot wallet bound by policy code, not a Soroban escrow or multisig, so production needs that contract plus mainnet hardening. There is no auth: anyone with the invite link can view the pot and anyone can trigger settlement, but policy code only permits the two correct moves. Contributor identity is the name in the memo, not verified identity. Demo mode member keys are server-side play money. Shared pots need the Upstash env vars above; without them storage is per-browser.
