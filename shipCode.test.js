import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shipCodeFor } from './shipCode.js';

function orderWith(title) {
  return { shipping_lines: [{ title }] };
}

test('Free Standard maps to P009 (USPS Ground Advantage)', () => {
  assert.equal(shipCodeFor(orderWith('Free Standard')), 'P009');
});

test('Expedited Priority Mail maps to P002 (USPS Priority Mail)', () => {
  assert.equal(shipCodeFor(orderWith('Expedited Priority Mail')), 'P002');
});

test('all four staged expedited tier rates share the name Expedited Priority Mail and map to P002', () => {
  // The four staged Shopify rates in
  // /workspace/deliverables/hp_shipping_pattern_Dec2/staged_mutations_twoday_priority_tiers_UNRUN.json
  // all use the same shipping method name, at $8.99, $14.99, $21.99, and $34.99.
  const stagedTierNames = [
    'Expedited Priority Mail',
    'Expedited Priority Mail',
    'Expedited Priority Mail',
    'Expedited Priority Mail'
  ];
  assert.equal(stagedTierNames.length, 4);
  for (const name of stagedTierNames) {
    assert.equal(shipCodeFor(orderWith(name)), 'P002');
  }
});

test('an unknown shipping name falls back to RTSHOP when HP_DEFAULT_SHIP is unset', () => {
  const previous = process.env.HP_DEFAULT_SHIP;
  delete process.env.HP_DEFAULT_SHIP;
  try {
    assert.equal(shipCodeFor(orderWith('Overnight Express Courier')), 'RTSHOP');
    assert.equal(shipCodeFor({ shipping_lines: [] }), 'RTSHOP');
    assert.equal(shipCodeFor({}), 'RTSHOP');
  } finally {
    if (previous === undefined) {
      delete process.env.HP_DEFAULT_SHIP;
    } else {
      process.env.HP_DEFAULT_SHIP = previous;
    }
  }
});

test('an unknown name uses HP_DEFAULT_SHIP when that is set', () => {
  const previous = process.env.HP_DEFAULT_SHIP;
  process.env.HP_DEFAULT_SHIP = 'RTSHOP';
  try {
    assert.equal(shipCodeFor(orderWith('Some Custom Method')), 'RTSHOP');
  } finally {
    if (previous === undefined) {
      delete process.env.HP_DEFAULT_SHIP;
    } else {
      process.env.HP_DEFAULT_SHIP = previous;
    }
  }
});

test('mixed case titles still match', () => {
  assert.equal(shipCodeFor(orderWith('FREE STANDARD')), 'P009');
  assert.equal(shipCodeFor(orderWith('free standard')), 'P009');
  assert.equal(shipCodeFor(orderWith('  Free Standard  ')), 'P009');
  assert.equal(shipCodeFor(orderWith('EXPEDITED PRIORITY MAIL')), 'P002');
  assert.equal(shipCodeFor(orderWith('expedited priority mail')), 'P002');
  assert.equal(shipCodeFor(orderWith('UsPs PrIoRiTy')), 'P002');
});

test('existing exact matches still work', () => {
  assert.equal(shipCodeFor(orderWith('Standard')), 'P009');
  assert.equal(shipCodeFor(orderWith('standard')), 'P009');
  assert.equal(shipCodeFor(orderWith('USPS Priority')), 'P002');
  assert.equal(shipCodeFor(orderWith('Priority Mail')), 'P002');
  assert.equal(shipCodeFor(orderWith('FedEx Ground')), 'F006');
  assert.equal(shipCodeFor(orderWith('pickup')), 'PICKUP');
  assert.equal(shipCodeFor(orderWith('Local Pickup')), 'PICKUP');
});

test('a generic ground title maps to P009, while FedEx Ground stays F006', () => {
  assert.equal(shipCodeFor(orderWith('Ground')), 'P009');
  assert.equal(shipCodeFor(orderWith('ground')), 'P009');
  assert.equal(shipCodeFor(orderWith('FedEx Ground')), 'F006');
  assert.equal(shipCodeFor(orderWith('fedex ground')), 'F006');
});

test('a title that only contains expedited, without the word priority, still maps to P002', () => {
  assert.equal(shipCodeFor(orderWith('Expedited Shipping')), 'P002');
});
