import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAiConsent } from './aiConsentCore.ts';

const setup = (answer: boolean) => {
  const data = new Map<string, string>();
  const c = createAiConsent({
    getItem: async (k) => data.get(k) ?? null,
    setItem: async (k, v) => void data.set(k, v),
  });
  let asked = 0;
  return { c, ask: async () => (asked++, answer), asked: () => asked };
};

test('asks once, then remembers a yes', async () => {
  const { c, ask, asked } = setup(true);
  assert.equal(await c.get('a'), null);
  assert.equal(await c.ensure('a', ask), true);
  assert.equal(await c.ensure('a', ask, true), true);
  assert.equal(asked(), 1);
});

test('a no is kept when saving, but tapping an AI feature asks again', async () => {
  const { c, ask, asked } = setup(false);
  assert.equal(await c.ensure('a', ask), false);
  assert.equal(await c.ensure('a', ask), false);
  assert.equal(asked(), 1);
  assert.equal(await c.ensure('a', ask, true), false);
  assert.equal(asked(), 2);
});

test('the answer belongs to one account and can be withdrawn', async () => {
  const { c, ask } = setup(true);
  await c.ensure('a', ask);
  assert.equal(await c.get('b'), null);
  await c.set('a', false);
  assert.equal(await c.ensure('a', ask), false);
});

test('unreadable storage counts as not answered', async () => {
  const c = createAiConsent({ getItem: async () => Promise.reject(new Error('x')), setItem: async () => {} });
  assert.equal(await c.get('a'), null);
});
