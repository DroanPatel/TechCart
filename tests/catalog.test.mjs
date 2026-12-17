import test from 'node:test'
import assert from 'node:assert/strict'

import { accessories, money } from '../src/catalog.ts'

// Test 1: Catalog contains products
test('Product catalog is not empty', () => {
  assert.ok(accessories.length > 0)
})

// Test 2: Unique product IDs
test('Every product has a unique ID', () => {
  const ids = accessories.map(product => product.id)

  assert.equal(new Set(ids).size, accessories.length)
})

// Test 3: Valid product names
test('Every product has a valid name', () => {
  for (const product of accessories) {
    assert.equal(typeof product.name, 'string')
    assert.ok(product.name.trim().length > 0)
  }
})

// Test 4: Valid product prices
test('Product prices are positive integers', () => {
  for (const product of accessories) {
    assert.ok(Number.isInteger(product.priceCents))
    assert.ok(product.priceCents > 0)
  }
})

// Test 5: Valid stock quantities
test('Product stock cannot be negative', () => {
  for (const product of accessories) {
    assert.ok(Number.isInteger(product.stock))
    assert.ok(product.stock >= 0)
  }
})

// Test 6: Valid product categories
test('Every product has a category', () => {
  for (const product of accessories) {
    assert.equal(typeof product.category, 'string')
    assert.ok(product.category.trim().length > 0)
  }
})

// Test 7: Currency conversion
test('Money function converts cents to dollars', () => {
  assert.equal(money(8999), '$89.99')
})

// Test 8: Zero-price formatting
test('Money function handles zero correctly', () => {
  assert.equal(money(0), '$0.00')
})

// Test 9: Decimal formatting
test('Money function handles single-digit cents', () => {
  assert.equal(money(5), '$0.05')
})

// Test 10: Valid product IDs
test('Every product has a valid ID', () => {
  for (const product of accessories) {
    assert.ok(product.id != null)
    assert.ok(String(product.id).trim().length > 0)
  }
})