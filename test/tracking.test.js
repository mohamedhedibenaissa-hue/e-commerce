import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parcel, frameUrl, pageUrl } from '../src/pages/tracking.js';

test('numéro de suivi : nettoyé, ou refusé', () => {
  assert.equal(parcel(' rr 123 456 789 cn '), 'RR123456789CN');
  assert.equal(parcel('1Z-999-AA1'), '1Z-999-AA1');
  for (const bad of ['', '1234', 'bonjour', '12345&fc=3', '12345#x', '1'.repeat(51)]) assert.equal(parcel(bad), '', bad);
});
test('le cadre de suivi est autorisé par les règles de sécurité du site', () => {
  assert.match(frameUrl('RR123456789CN', 560), /^https:\/\/extcall\.17track\.net\/fr\/track#.*nums=RR123456789CN&fc=0$/);
  assert.equal(pageUrl('RR123456789CN'), 'https://t.17track.net/fr#nums=RR123456789CN');
  const csp = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8');
  assert.match(csp, /frame-src [^;]*https:\/\/\*\.17track\.net/);
  assert.doesNotMatch(csp.match(/script-src [^;]*/)[0], /17track/);
});
