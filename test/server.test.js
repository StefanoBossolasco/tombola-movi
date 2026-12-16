import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createTombola } from '../server.js'

async function start(t, dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tombola-'))) {
  const { server, pin } = createTombola({ dataDir })
  await new Promise((done) => server.listen(0, done))
  t.after(() => { server.closeAllConnections(); server.close() })
  const url = `http://localhost:${server.address().port}`
  const send = async (action, body, usedPin = pin) => {
    const res = await fetch(`${url}/api/${action}`, {
      method: 'POST', headers: { 'x-pin': usedPin }, body: JSON.stringify(body ?? {}),
    })
    return { status: res.status, ...(await res.json()) }
  }
  return { url, send, pin, dataDir }
}

test('adds, changes in place, removes and resets', async (t) => {
  const { send } = await start(t)
  await send('add', { n: 5 })
  await send('add', { n: 90 })
  assert.deepEqual((await send('add', { n: 1 })).numbers, [5, 90, 1])
  assert.deepEqual((await send('change', { from: 90, to: 89 })).numbers, [5, 89, 1])
  assert.deepEqual((await send('remove', { n: 5 })).numbers, [89, 1])
  assert.deepEqual((await send('reset')).numbers, [])
})

test('refuses duplicates and numbers outside 1-90', async (t) => {
  const { send } = await start(t)
  await send('add', { n: 7 })
  await send('add', { n: 8 })
  assert.equal((await send('add', { n: 7 })).status, 409)
  assert.equal((await send('change', { from: 7, to: 8 })).status, 409)
  for (const n of [0, 91, 1.5, '7', null]) assert.equal((await send('add', { n })).status, 400)
  assert.deepEqual((await send('check')).numbers, [7, 8])
})

test('needs the PIN and locks after repeated mistakes', async (t) => {
  const { send } = await start(t)
  for (let i = 0; i < 10; i++) assert.equal((await send('add', { n: 1 }, 'no')).status, 401)
  assert.equal((await send('add', { n: 1 })).status, 429)
})

test('keeps numbers and PIN after a restart', async (t) => {
  const first = await start(t)
  await first.send('add', { n: 42 })
  const second = await start(t, first.dataDir)
  assert.equal(second.pin, first.pin)
  assert.deepEqual((await second.send('check')).numbers, [42])
})

test('pushes changes to open screens', async (t) => {
  const { url, send } = await start(t)
  const reader = (await fetch(`${url}/api/live`)).body.getReader()
  const next = async () => JSON.parse(new TextDecoder().decode((await reader.read()).value).slice(6))
  assert.deepEqual((await next()).numbers, [])
  await send('add', { n: 33 })
  assert.deepEqual((await next()).numbers, [33])
})
