import test from 'node:test';
import assert from 'node:assert/strict';
import { brands, releases } from '../src/marques.js';
import { presentations } from '../src/presentations.js';
import { existsSync } from 'node:fs';
import { photos } from '../src/photos.js';
import { drawing } from '../src/dessin.js';
import { index, brand, model, day } from '../src/pages/marques.js';

const all = brands.flatMap(b => b.models.flatMap(m => m.refs.map(ref => ({ b, m, ref }))));
test('chaque référence est complète et renvoie vers le site officiel de sa marque', () => {
  for (const { b, m, ref } of all) {
    const { protocol, hostname } = new URL(ref.url);
    assert.ok(protocol === 'https:' && (hostname === b.site || hostname.endsWith(`.${b.site}`)), ref.url);
    assert.ok(ref.code && ref.color && m.info_fr && m.info_en, ref.code);
    assert.ok(ref.price_cents === null || Number.isInteger(ref.price_cents) && ref.price_cents > 1000, ref.code);
    assert.ok(ref.tones.length === 5 && ref.tones.every(c => /^#[0-9a-f]{6}$/.test(c)), ref.code);
    if (ref.out) assert.match(ref.out, /^\d{4}-\d\d(-\d\d)?$/);
    if (ref.sizes) assert.ok(ref.sizes[0] < ref.sizes[1], ref.code);
  }
});
test('aucune adresse ni référence en double', () => {
  const unique = list => assert.equal(new Set(list).size, list.length);
  unique(all.map(x => x.ref.code)); unique(brands.map(b => b.slug));
  for (const b of brands) unique(b.models.map(m => m.slug));
});
test('chaque marque et chaque modèle a sa page, sans panier', () => {
  assert.match(String(index().body), /marques\/nike/);
  for (const b of brands) {
    assert.match(String(brand({ arg: b.slug }).body), new RegExp(`marques/${b.slug}/`));
    for (const m of b.models) {
      const body = String(model({ arg: `${b.slug}/${m.slug}` }).body);
      for (const ref of m.refs) assert.ok(body.includes(ref.code), ref.code);
      assert.doesNotMatch(body, /<button|<form/);
    }
  }
  assert.equal(brand({ arg: 'inconnue' }), null);
  assert.equal(model({ arg: 'nike/inconnu' }), null);
});
test('sorties dans l’ordre, dates lisibles, nom du site sur le dessin', () => {
  const dates = releases().map(x => x.ref.out);
  assert.deepEqual(dates, [...dates].sort().reverse());
  assert.equal(day('2026-12-30'), '30 décembre 2026');
  assert.equal(day('2027-01'), 'janvier 2027');
  assert.match(String(drawing('court', all[0].ref.tones)), />Two<.*>two</);
});
test('chaque modèle a sa présentation, en français et en anglais', () => {
  const keys = brands.flatMap(b => b.models.map(m => `${b.slug}/${m.slug}`));
  assert.deepEqual(Object.keys(presentations).sort(), keys.sort());
  for (const [k, [fr, en]] of Object.entries(presentations)) assert.ok(fr.length > 80 && en.length > 60 && fr !== en, k);
});

test('chaque photo a son fichier, un modèle existant et son crédit sur la fiche', () => {
  for (const [key, p] of Object.entries(photos)) {
    const [b, m] = key.split('/');
    assert.ok(brands.find(x => x.slug === b)?.models.some(x => x.slug === m), key);
    assert.ok(existsSync(new URL(`../public/photos/${b}-${m}.webp`, import.meta.url)), key);
    assert.match(p.lic, /^(CC0|CC BY(-SA)? \d\.\d)$/, key);
    const body = String(model({ arg: key }).body);
    assert.ok(body.includes(p.by) && body.includes(p.licurl) && body.includes(`/photos/${b}-${m}.webp`), key);
  }
});
