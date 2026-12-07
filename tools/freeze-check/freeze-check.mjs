#!/usr/bin/env node
// freeze-check: is this address frozen by a stablecoin issuer?
//
// It asks the token contracts themselves, on public endpoints, and prints what they answer:
//   USDT (Tether)  isBlackListed(address)   on Ethereum and on TRON
//   USDC (Circle)  isBlacklisted(address)   on Ethereum
// With --history it also prints every freeze and release recorded for the address in the open dataset
// in this repository (data/stablecoin-freeze-events.csv).
//
//   node freeze-check.mjs <address> [--history] [--json] [--rpc <ethereum rpc url>] [--tron <tron api url>]
//
// Exit code: 0 not frozen, 1 frozen, 2 could not be confirmed (an endpoint did not answer).
// No dependencies (Node 18 or newer). MIT licence. Not legal advice; a freeze can be lifted at any time.
import crypto from 'node:crypto';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const CONTRACTS = {
  ethereum: [
    { token: 'USDT', address: '0xdAC17F958D2ee523a2206206994597C13D831ec7', selector: '0xe47d6060', fn: 'isBlackListed(address)' },
    { token: 'USDC', address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', selector: '0xfe575a87', fn: 'isBlacklisted(address)' },
  ],
  tron: [{ token: 'USDT', address: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', fn: 'isBlackListed(address)' }],
};
const ETH_RPCS = ['https://ethereum-rpc.publicnode.com', 'https://eth.llamarpc.com', 'https://cloudflare-eth.com'];
const TRON_API = 'https://api.trongrid.io';
const DATASET = 'https://raw.githubusercontent.com/trustsniffer/trustsniffer-security-research/main/data/stablecoin-freeze-events.csv';

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
/** A TRON address (base58check) as its 20-byte hex, or null when it is not one. */
export function tronToHex(addr) {
  if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(String(addr))) return null;
  let n = 0n;
  for (const ch of addr) { const i = B58.indexOf(ch); if (i < 0) return null; n = n * 58n + BigInt(i); }
  const raw = Buffer.from(n.toString(16).padStart(50, '0'), 'hex');           // 21 bytes + 4 checksum
  if (raw.length !== 25 || raw[0] !== 0x41) return null;
  const body = raw.subarray(0, 21);
  const sum = crypto.createHash('sha256').update(crypto.createHash('sha256').update(body).digest()).digest().subarray(0, 4);
  return sum.equals(raw.subarray(21)) ? body.subarray(1).toString('hex') : null;
}
export function kindOf(address) {
  if (/^0x[0-9a-fA-F]{40}$/.test(String(address))) return 'ethereum';
  return tronToHex(address) ? 'tron' : null;
}

async function post(url, body, ms = 12_000) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(`http ${r.status}`);
  return r.json();
}

async function ethCall(rpcs, to, data) {
  let last;
  for (const rpc of rpcs) {
    try {
      const j = await post(rpc, { jsonrpc: '2.0', id: 1, method: 'eth_call', params: [{ to, data }, 'latest'] });
      if (typeof j.result === 'string' && /^0x[0-9a-f]*$/i.test(j.result) && j.result.length >= 66) return BigInt(j.result) !== 0n;
      last = new Error(j.error?.message || 'no result');
    } catch (e) { last = e; }
  }
  throw last || new Error('no endpoint answered');
}

/** Ask the contracts. Each answer is true (frozen), false (not frozen) or null (the endpoint did not answer). */
export async function check(address, { rpc = null, tron = TRON_API } = {}) {
  const kind = kindOf(address);
  if (!kind) throw new Error('not an Ethereum (0x…) or TRON (T…) address');
  const out = [];
  if (kind === 'ethereum') {
    const arg = address.slice(2).toLowerCase().padStart(64, '0');
    for (const c of CONTRACTS.ethereum) {
      let frozen = null; let error = null;
      try { frozen = await ethCall(rpc ? [rpc] : ETH_RPCS, c.address, c.selector + arg); } catch (e) { error = String(e.message || e); }
      out.push({ network: 'ethereum', token: c.token, contract: c.address, function: c.fn, frozen, error });
    }
  } else {
    const c = CONTRACTS.tron[0];
    let frozen = null; let error = null;
    try {
      const j = await post(`${tron}/wallet/triggerconstantcontract`, { owner_address: c.address, contract_address: c.address, function_selector: c.fn,
        parameter: tronToHex(address).padStart(64, '0'), visible: true });
      const res = j?.constant_result?.[0];
      if (typeof res !== 'string') throw new Error('no result');
      frozen = BigInt(`0x${res || '0'}`) !== 0n;
    } catch (e) { error = String(e.message || e); }
    out.push({ network: 'tron', token: c.token, contract: c.address, function: c.fn, frozen, error });
  }
  return { address, kind, checked_at: new Date().toISOString(), contracts: out,
    frozen: out.some((x) => x.frozen === true) ? true : out.every((x) => x.frozen === false) ? false : null };
}

/** Every recorded freeze and release of the address, oldest first, from the open dataset. */
export async function history(address, { file = null } = {}) {
  const local = file || fileURLToPath(new URL('../../data/stablecoin-freeze-events.csv', import.meta.url));
  let text;
  if (fs.existsSync(local)) text = fs.readFileSync(local, 'utf8');
  else { const r = await fetch(DATASET, { signal: AbortSignal.timeout(30_000) }); if (!r.ok) throw new Error(`dataset http ${r.status}`); text = await r.text(); }
  const want = kindOf(address) === 'ethereum' ? address.toLowerCase() : address;
  const [head, ...lines] = text.trim().split('\n');
  const cols = head.split(',');
  return lines.filter((l) => l.includes(want)).map((l) => Object.fromEntries(l.split(',').map((v, i) => [cols[i], v]))).filter((e) => e.address === want);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const args = process.argv.slice(2);
  const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
  const address = args.find((a) => !a.startsWith('--') && a !== opt('--rpc') && a !== opt('--tron'));
  if (!address) { console.error('usage: freeze-check.mjs <address> [--history] [--json] [--rpc <url>] [--tron <url>]'); process.exit(2); }
  try {
    const res = await check(address, { rpc: opt('--rpc'), tron: opt('--tron') || TRON_API });
    if (args.includes('--history')) { try { res.history = await history(address); } catch (e) { res.history_error = String(e.message || e); } }
    if (args.includes('--json')) console.log(JSON.stringify(res, null, 2));
    else {
      console.log(`${address}`);
      for (const c of res.contracts) console.log(`  ${c.token} on ${c.network}: ${c.frozen === true ? 'FROZEN' : c.frozen === false ? 'not frozen' : `not confirmed (${c.error})`}`);
      if (res.history) {
        console.log(res.history.length ? '  recorded actions:' : '  no freeze or release is recorded for this address in the dataset');
        for (const e of res.history) console.log(`    ${e.time_utc}  ${e.action}  ${e.token} on ${e.network}  ${e.tx_url}`);
      }
      console.log(res.frozen === true ? 'Result: frozen by the issuer.' : res.frozen === false ? 'Result: not frozen right now. This is not a clearance: nobody traced where the funds came from.' : 'Result: could not be confirmed. Try again, or pass your own --rpc endpoint.');
    }
    process.exit(res.frozen === true ? 1 : res.frozen === false ? 0 : 2);
  } catch (e) { console.error(String(e.message || e)); process.exit(2); }
}
