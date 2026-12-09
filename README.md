# Stablecoin freezes and releases: open data and research

Every time Tether (USDT) or Circle (USDC) froze or released an address, as a free dataset that updates daily, with a
small tool to check any address and four research notes on how to read risk signals. Published by
[TrustSniffer](https://trustsniffer.com).

**Dataset page:** https://trustsniffer.github.io/trustsniffer-security-research/data/stablecoin-freezes.html

## The dataset

<!--stats-->
| | |
|---|---|
| Actions recorded (freezes and releases) | 12,625 |
| Addresses frozen right now | 10,970 |
| Addresses frozen and later released | 1,357 |
| Held by the frozen addresses when frozen | $5,479,247,818 |
| First action | 2017-11-28 |
| Last update | 2026-12-09 |
<!--/stats-->

| File | What it holds |
|---|---|
| [`data/stablecoin-freeze-events.csv`](data/stablecoin-freeze-events.csv) ([jsonl](data/stablecoin-freeze-events.jsonl)) | The full history: one row per freeze or release, with time, token, network, address, transaction and the balance held at the freeze |
| [`data/frozen-wallets-tron.csv`](data/frozen-wallets-tron.csv) ([jsonl](data/frozen-wallets-tron.jsonl)) | Addresses frozen right now on TRON |
| [`data/frozen-wallets-ethereum.csv`](data/frozen-wallets-ethereum.csv) ([jsonl](data/frozen-wallets-ethereum.jsonl)) | Addresses frozen right now on Ethereum |
| [`data/frozen-wallets-other-networks.csv`](data/frozen-wallets-other-networks.csv) ([jsonl](data/frozen-wallets-other-networks.jsonl)) | USDC addresses frozen on Polygon, Arbitrum, Optimism, Base and Avalanche |
| [`data/dataset-manifest.json`](data/dataset-manifest.json) | Counts, columns and caveats, machine-readable |

```
time_utc,action,token,network,address,tx_hash,tx_url,balance_at_freeze,block
2026-12-06T19:38:57Z,frozen,USDT,tron,TS1YoDbdqZf3b5xFrhNgRzW7yy2Dwyc3MN,1098556f…,https://tronscan.org/#/transaction/1098556f…,854992.86,88635771
```

### What a row is, and is not

A row is one action an issuer executed on a public blockchain: adding an address to the token contract's blacklist
(`frozen`) or removing it (`released`). Each row carries the transaction that did it, so anyone can verify it.

A row is not a government sanction, does not say who controls an address, and does not say why the issuer acted.
The issuers do not publish a reason per address. Nothing in these files comes from a third-party list: it is our own
reading of public blockchains.

### Updates

A job on our side rebuilds the files every day from the freezes and releases we record as they happen, and commits
them here only when something changed. The commit history is therefore a day-by-day record.

## Check one address

```
node tools/freeze-check/freeze-check.mjs <address> --history
```

[`tools/freeze-check`](tools/freeze-check) asks the token contracts directly (USDT on TRON and Ethereum, USDC on
Ethereum) and can print the address's recorded history from the dataset. No account, no key, no dependencies.

In a browser: the free [USDT freeze checker](https://trustsniffer.com/usdt-freeze-checker).

## Research notes

Methodology writing, not product documentation: what each kind of risk signal can support, where it breaks, and how
to write a finding so that someone can disagree with it on the evidence.

- [Website risk intelligence](https://trustsniffer.github.io/trustsniffer-security-research/research/website-risk-intelligence.html)
- [On-chain wallet risk](https://trustsniffer.github.io/trustsniffer-security-research/research/on-chain-wallet-risk.html)
- [Sanctions research](https://trustsniffer.github.io/trustsniffer-security-research/research/sanctions-screening-research.html)
- [Multi-signal analysis](https://trustsniffer.github.io/trustsniffer-security-research/research/multi-signal-risk-analysis.html)

## The same data, live

- [USDT freeze tracker](https://trustsniffer.com/usdt-freeze-tracker): wallets flagged before the issuer froze them
- [Freeze cases](https://trustsniffer.com/usdt-freeze-tracker/cases): frozen wallets that are linked to each other
- [Scam networks](https://trustsniffer.com/scam-networks): scam websites built from the same toolkit
- [Website checker](https://trustsniffer.com/web-intelligence) and [API](https://trustsniffer.com/developers)

## Our other open projects

- [kitprint](https://github.com/trustsniffer/kitprint): structural fingerprints for phishing-kit scripts, the method behind the scam networks
- [trustsniffer-extension](https://github.com/trustsniffer/trustsniffer-extension): the source of our browser extension

## Licence and credit

The data and the texts are under [CC BY 4.0](LICENSE): use them for anything, including commercial work, and credit
"TrustSniffer" with a link to https://trustsniffer.com/usdt-freeze-tracker. The code in `tools/` is under the
[MIT licence](tools/freeze-check/LICENSE).

A freeze can be lifted at any time. For a decision, read the token contract itself. This is not legal or compliance
advice.

## Corrections

Found a wrong or missing row? Open an issue with the transaction hash, or write to support@trustsniffer.com.
