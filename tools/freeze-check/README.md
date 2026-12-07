# freeze-check

Is this address frozen by a stablecoin issuer? This small tool asks the token contracts themselves and prints
their answer. No account, no API key, no dependencies.

```
node freeze-check.mjs TS1YoDbdqZf3b5xFrhNgRzW7yy2Dwyc3MN --history
```

```
TS1YoDbdqZf3b5xFrhNgRzW7yy2Dwyc3MN
  USDT on tron: FROZEN
  recorded actions:
    2026-12-06T19:38:57Z  frozen  USDT on tron  https://tronscan.org/#/transaction/1098556f…
Result: frozen by the issuer.
```

## What it checks

| Token | Network | Contract | Function |
|---|---|---|---|
| USDT | TRON | `TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t` | `isBlackListed(address)` |
| USDT | Ethereum | `0xdAC17F958D2ee523a2206206994597C13D831ec7` | `isBlackListed(address)` |
| USDC | Ethereum | `0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48` | `isBlacklisted(address)` |

A freeze is per token and per network: an address frozen on TRON is not automatically frozen on Ethereum.

## Options

- `--history` also prints every freeze and release recorded for the address in
  [`data/stablecoin-freeze-events.csv`](../../data/stablecoin-freeze-events.csv) (read locally, or downloaded when the
  tool is used outside this repository).
- `--json` prints the result as JSON.
- `--rpc <url>` uses your own Ethereum endpoint; `--tron <url>` your own TRON API. The defaults are public
  endpoints, which can be slow or rate limited.

Exit code: `0` not frozen, `1` frozen, `2` could not be confirmed.

## Use it from code

```js
import { check, history } from './freeze-check.mjs';
const r = await check('0x008fe40574e881e7247b50b991c0cc057d66647f');
console.log(r.frozen, r.contracts);
```

## What the answer means

"Not frozen" means the contracts answered and none lists the address right now. It is not a clearance: nobody
traced where the address got its funds. "Could not be confirmed" means an endpoint did not answer, and must never
be read as "not frozen". A freeze can be lifted at any time.

For a browser version with the freeze history and more, see the free
[USDT freeze checker](https://trustsniffer.com/usdt-freeze-checker).

Requires Node 18 or newer. MIT licence.
