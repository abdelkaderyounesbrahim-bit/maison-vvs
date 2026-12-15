import test from 'node:test';
import assert from 'node:assert/strict';
import { getClientAddress } from '../backend/src/shared/http.ts';

test('prefers the real-IP header when present', () => {
  const headers = new Headers({
    'x-real-ip': ' 203.0.113.10 ',
    'x-forwarded-for': '198.51.100.20, 192.0.2.1',
  });
  assert.equal(getClientAddress(headers), '203.0.113.10');
});

test('uses the first forwarded address as fallback', () => {
  const headers = new Headers({ 'x-forwarded-for': '198.51.100.20, 192.0.2.1' });
  assert.equal(getClientAddress(headers), '198.51.100.20');
});

test('uses a stable fallback when proxy headers are absent', () => {
  assert.equal(getClientAddress(new Headers()), 'unknown');
});
