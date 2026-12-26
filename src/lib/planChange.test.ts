import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planChange } from './planChange.ts';

const sub = (productIdentifier: string, store = 'PLAY_STORE', isActive = true, willRenew = true) => ({
  productIdentifier, store, isActive, willRenew, expiresDate: '2027-02-01T00:00:00Z',
});
const PRO = 'contractor_monthly:monthly';
const PLUS = 'mijale_plus_monthly:monthly';

test('Android: Pro to Plus replaces the Pro plan', () => {
  assert.deepEqual(planChange({ a: sub(PRO) }, 'android', PLUS), { replace: PRO });
});
test('Android: first purchase or expired plan replaces nothing', () => {
  assert.deepEqual(planChange({}, 'android', PLUS), {});
  assert.deepEqual(planChange({ a: sub(PRO, 'PLAY_STORE', false, false) }, 'android', PLUS), {});
});
test('Android: a renewing plan is replaced before a cancelled one', () => {
  assert.deepEqual(planChange({ a: sub('old', 'PLAY_STORE', true, false), b: sub(PRO) }, 'android', PLUS), { replace: PRO });
});
test('iPhone: Apple handles the change', () => {
  assert.deepEqual(planChange({ a: sub('contractor_monthly', 'APP_STORE') }, 'ios', 'mijale_plus_monthly'), {});
});
test('a plan renewing in the other store blocks the purchase', () => {
  assert.deepEqual(planChange({ a: sub('contractor_monthly', 'APP_STORE') }, 'android', PLUS), { otherStore: 'APP_STORE' });
  assert.deepEqual(planChange({ a: sub(PRO) }, 'ios', 'mijale_plus_monthly'), { otherStore: 'PLAY_STORE' });
});
test('a cancelled plan in the other store, or a gift, does not block', () => {
  assert.deepEqual(planChange({ a: sub(PRO, 'PLAY_STORE', true, false), b: sub('gift', 'PROMOTIONAL') }, 'ios', 'x'), {});
});
