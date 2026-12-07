// node --test tools/freeze-check/test.mjs   (no network: the address logic and the dataset lookup)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { tronToHex, kindOf, history, CONTRACTS } from './freeze-check.mjs';

test('a TRON address is decoded with its checksum; a wrong one is refused', () => {
  assert.equal(tronToHex('TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t'), 'a614f803b6fd780986a42c78ec9c7f77e6ded13c');
  assert.equal(tronToHex('TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6u'), null);
  assert.equal(tronToHex('not-an-address'), null);
});

test('the kind of an address', () => {
  assert.equal(kindOf('0x008fe40574e881e7247b50b991c0cc057d66647f'), 'ethereum');
  assert.equal(kindOf('TS1YoDbdqZf3b5xFrhNgRzW7yy2Dwyc3MN'), 'tron');
  assert.equal(kindOf('hello'), null);
});

test('the history of an address is read from the dataset, oldest first, exact address only', async () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fc-')), 'e.csv');
  fs.writeFileSync(f, ['time_utc,action,token,network,address,tx_hash,tx_url,balance_at_freeze,block',
    '2026-12-04T03:26:06Z,frozen,USDT,tron,TBNs31NyxLNEjdCnUsJP3DLFngxKMk8EeA,aa,https://x/aa,10,1',
    '2026-12-05T13:07:00Z,released,USDT,tron,TBNs31NyxLNEjdCnUsJP3DLFngxKMk8EeA,bb,https://x/bb,,2',
    '2026-12-05T13:07:00Z,frozen,USDT,tron,TBNs31NyxLNEjdCnUsJP3DLFngxKMk8EeB,cc,https://x/cc,5,3'].join('\n'));
  const h = await history('TBNs31NyxLNEjdCnUsJP3DLFngxKMk8EeA', { file: f });
  assert.deepEqual(h.map((e) => e.action), ['frozen', 'released']);
});

test('the contracts are the issuers\' own', () => {
  assert.equal(CONTRACTS.tron[0].address, 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t');
  assert.deepEqual(CONTRACTS.ethereum.map((c) => c.token), ['USDT', 'USDC']);
});
