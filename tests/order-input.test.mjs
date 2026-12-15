import test from 'node:test';
import assert from 'node:assert/strict';
import { validateCreateOrder } from '../backend/src/orders/order-input.ts';

const validOrder = () => ({
  customer_name: 'Test Customer',
  phone: '0551234567',
  wilaya: 'Tiaret',
  commune: 'Tiaret',
  address: 'Main street, building 10',
  items: [{ product_id: '550e8400-e29b-41d4-a716-446655440000', quantity: 2, size: 'M', color: 'Black' }],
});

test('accepts a valid order and normalizes customer text and options', () => {
  const input = validOrder();
  input.customer_name = '  Test Customer  ';
  input.items[0].size = ' M ';
  const result = validateCreateOrder(input);
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.customer_name, 'Test Customer');
    assert.equal(result.data.items[0].size, 'M');
    assert.equal(result.data.items[0].color, 'Black');
  }
});

test('rejects non-object request bodies', () => {
  for (const value of [null, undefined, [], 'order', 12]) {
    assert.equal(validateCreateOrder(value).success, false);
  }
});

test('rejects missing or invalid customer information', () => {
  const cases = [
    (input) => { input.customer_name = 'ab'; },
    (input) => { input.phone = 'abc123456'; },
    (input) => { input.wilaya = ' '; },
    (input) => { input.commune = ''; },
    (input) => { input.address = 'x'.repeat(301); },
  ];
  for (const mutate of cases) {
    const input = validOrder();
    mutate(input);
    assert.equal(validateCreateOrder(input).success, false);
  }
});

test('rejects an empty, oversized, or malformed item collection', () => {
  const empty = validOrder();
  empty.items = [];
  assert.equal(validateCreateOrder(empty).success, false);
  const tooMany = validOrder();
  tooMany.items = Array.from({ length: 31 }, () => validOrder().items[0]);
  assert.equal(validateCreateOrder(tooMany).success, false);
  const malformed = validOrder();
  malformed.items = [null];
  assert.equal(validateCreateOrder(malformed).success, false);
});

test('rejects invalid product IDs and quantities', () => {
  for (const [productId, quantity] of [
    ['not-a-uuid', 1],
    ['550e8400-e29b-41d4-a716-446655440000', 0],
    ['550e8400-e29b-41d4-a716-446655440000', 1.5],
    ['550e8400-e29b-41d4-a716-446655440000', 21],
  ]) {
    const input = validOrder();
    input.items[0].product_id = productId;
    input.items[0].quantity = quantity;
    assert.equal(validateCreateOrder(input).success, false);
  }
});

test('accepts null options but rejects invalid or overlong options', () => {
  const noOptions = validOrder();
  noOptions.items[0].size = null;
  noOptions.items[0].color = null;
  assert.equal(validateCreateOrder(noOptions).success, true);
  const invalidType = validOrder();
  invalidType.items[0].size = 42;
  assert.equal(validateCreateOrder(invalidType).success, false);
  const tooLong = validOrder();
  tooLong.items[0].color = 'x'.repeat(61);
  assert.equal(validateCreateOrder(tooLong).success, false);
});
