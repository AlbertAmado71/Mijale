import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accessFrom, eventUserIds } from './access.ts';

const now = Date.parse('2027-01-10T00:00:00Z');
const past = '2027-01-09T00:00:00.000Z';
const soon = '2027-01-20T00:00:00.000Z';
const later = '2027-02-10T00:00:00.000Z';
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';

test('old Pro plan ending after an upgrade keeps Plus and Pro access', () => {
  const r = accessFrom({ entitlements: { mijale_pro: { expires_date: past }, mijale_plus: { expires_date: later } } }, now);
  assert.deepEqual(r, { pro_until: later, plus_until: later });
});
test('Plus ending while Pro is active removes only Plus', () => {
  const r = accessFrom({ entitlements: { mijale_pro: { expires_date: soon }, mijale_plus: { expires_date: past } } }, now);
  assert.deepEqual(r, { pro_until: soon, plus_until: null });
});
test('Pro only never grants Plus', () => {
  assert.deepEqual(accessFrom({ entitlements: { mijale_pro: { expires_date: soon } } }, now), { pro_until: soon, plus_until: null });
});
test('everything expired or nothing bought means no access', () => {
  const none = { pro_until: null, plus_until: null };
  assert.deepEqual(accessFrom({ entitlements: { mijale_pro: { expires_date: past }, mijale_plus: { expires_date: past } } }, now), none);
  assert.deepEqual(accessFrom({}, now), none);
});
test('Plus product without its entitlement attached still grants Plus', () => {
  const r = accessFrom({ entitlements: {}, subscriptions: { mijale_plus_monthly: { expires_date: later } } }, now);
  assert.deepEqual(r, { pro_until: later, plus_until: later });
});
test('grace period and lifetime grants', () => {
  assert.equal(accessFrom({ entitlements: { mijale_pro: { expires_date: past, grace_period_expires_date: soon } } }, now).pro_until, soon);
  assert.match(accessFrom({ entitlements: { mijale_pro: { expires_date: null } } }, now).pro_until!, /^9999/);
});
test('user ids: no duplicates or anonymous ids, transfers cover both users', () => {
  assert.deepEqual(eventUserIds({ type: 'RENEWAL', app_user_id: A, original_app_user_id: '$RCAnonymousID:x', aliases: [A] }), [A]);
  assert.deepEqual(eventUserIds({ type: 'TRANSFER', transferred_from: [A], transferred_to: [B] }), [A, B]);
});
