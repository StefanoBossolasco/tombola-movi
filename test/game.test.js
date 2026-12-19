import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../public/game.js'

test('adds, changes in place, removes and resets', () => {
  let numbers = apply([], 'add', { n: 5 })
  numbers = apply(numbers, 'add', { n: 90 })
  numbers = apply(numbers, 'add', { n: 1 })
  assert.deepEqual(numbers, [5, 90, 1])
  assert.deepEqual(apply(numbers, 'change', { from: 90, to: 89 }), [5, 89, 1])
  assert.deepEqual(apply(numbers, 'change', { from: 90, to: 90 }), [5, 90, 1])
  assert.deepEqual(apply(numbers, 'remove', { n: 5 }), [90, 1])
  assert.deepEqual(apply(numbers, 'reset'), [])
})

test('refuses duplicates, missing numbers and numbers outside 1-90', () => {
  assert.throws(() => apply([7, 8], 'add', { n: 7 }), /già uscito/)
  assert.throws(() => apply([7, 8], 'change', { from: 7, to: 8 }), /già uscito/)
  assert.throws(() => apply([7, 8], 'change', { from: 9, to: 10 }), /non c'è più/)
  for (const n of [0, 91, 1.5, '7', null]) assert.throws(() => apply([], 'add', { n }), /da 1 a 90/)
})
