import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MEASURE_STATES, shift } from '../../../src/lib/measure.ts';
import { IMAGE_PX, metersPerPixel, photoUrl, SOURCES } from './providers.ts';

test('the states listed in the app are exactly the ones the server supports', () => {
  assert.deepEqual(MEASURE_STATES.map((s) => s.code).sort(), Object.keys(SOURCES).sort());
});

test('every source has a credit, terms and a service address', () => {
  for (const [code, s] of Object.entries(SOURCES)) {
    assert.match(s.url, /^https:\/\/.+\/(ImageServer|MapServer)$/, code);
    assert.ok(s.credit && s.terms, code);
  }
});

test('the photo covers the ground size it claims', () => {
  const at = { lat: 36.06026, lng: -80.24494 };
  const u = new URL(photoUrl(SOURCES.NC, at, 'far'));
  const [x1, , x2] = u.searchParams.get('bbox')!.split(',').map(Number);
  const ground = (x2 - x1) * Math.cos((at.lat * Math.PI) / 180);
  assert.ok(Math.abs(ground - 90) < 0.01);
  assert.ok(Math.abs(metersPerPixel('far') * IMAGE_PX - 90) < 1e-9);
  assert.ok(u.pathname.endsWith('/exportImage'));
  assert.ok(new URL(photoUrl(SOURCES.TN, at, 'near')).pathname.endsWith('/MapServer/export'));
});

test('moving the photo moves it by the right distance', () => {
  const at = { lat: 40, lng: -83 };
  const b = shift(at, 10, 20);
  assert.ok(Math.abs((b.lat - at.lat) * 111319.49 - 20) < 0.01);
  assert.ok(Math.abs((b.lng - at.lng) * 111319.49 * Math.cos((40 * Math.PI) / 180) - 10) < 0.01);
});
