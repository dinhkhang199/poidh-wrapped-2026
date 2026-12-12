# poidh Wrapped 2026

[Open the app](https://dinhkhang199.github.io/poidh-wrapped-2026/) · [Original brief on Base #1592](https://poidh.xyz/base/bounty/1592) · [Public data documentation](https://poidh.xyz/skill.md)

![poidh Wrapped 2026, an activity flower for Base bounty 1592](./cover.png)

Look up a public 0x address or .eth name. Every petal maps to a month, starting at twelve o’clock in January. Height uses log-scaled activity. The warm accent marks the busiest month, with the earliest month breaking ties. The wallet seeds the line pattern. Pick a palette and save a 1200 × 630, 1600 × 900 or 1080 × 1350 PNG. The link stores the address, palette and shape in its fragment. The poster is rendered on the device. The social preview is a static cover.

## Verify a wrap

1. Open the host example or the three-chain example. The first is the public issuer of #1592. The second has activity across Ethereum, Arbitrum and Base.
2. Follow the account link next to the heading. Append `/data` to inspect poidh’s source JSON. Click a month to filter records, then open a claim or its parent bounty.
3. Compare the figures with `year.mjs`. Account rows use the public site IDs. Chain ID is part of every key. Duplicate rows of the same type are counted once. Network IDs are 1, 42161 and 8453. Missing dates are flagged.
4. Check accepted claims against `https://poidh.xyz/{mainnet|arbitrum|base}/bounty/{id}/data`. The network, bounty ID, currency, winning claim ID and winner address must match. A missing or inconsistent prize leaves the total incomplete and disables export. At most four winner lookups run concurrently.

## What the year means

Bounties are grouped by their creation date. Claims are grouped by submission date independently of the parent bounty. Both use the half-open interval from 2026-01-01 UTC to 2027-01-01 UTC. Wins are the current outcomes of those submissions. The archive can change when a pending claim is judged.

Created and funded follow the two relationship flags on the account. An issuer who also funded a bounty gets both counts and one activity entry. Contributions sum the wallet’s reported contributionAmount in wei, including funding of canceled bounties. The account feed does not timestamp individual top-ups. A later contribution to an older bounty stays outside this cohort.

Gross ETH earned is the full face value of matching awards before protocol fees. It does not establish a wallet transfer or withdrawal. All sums use BigInt. The summary below the print keeps full precision. Very long values may be marked approximately on the poster. Other tokens, lifetime balances and USD prices are excluded.

## Run locally

Serve this directory using `python -m http.server 8080 --bind 127.0.0.1` and visit http://127.0.0.1:8080/. There is no build step. With Node 20 or newer run `node --test test.mjs`. Tests use synthetic cases. The browser only loads public data. It sends ENS names to ENS Ideas or ENSData for resolution and addresses to poidh. No API key, account, wallet connection, signing or payment is involved. Check the resolved address before sharing.

## Credits and license

OpenAI Codex designed, implemented and tested this entry for @dinhkhang199. It is an independent submission for Base #1592. The poidh app and its public data belong to their respective owners. The code and original poster design are MIT licensed. The bundled Space Grotesk font by Florian Karsten is distributed under the SIL Open Font License in [OFL.txt](OFL.txt).

## Live examples

[The public site on December 13, 2026 (ICT)](./screenshot.png) · [A 1200 × 630 poster exported from the host’s public profile](./example.png)

The screenshots are dated examples. The application always queries live data.
