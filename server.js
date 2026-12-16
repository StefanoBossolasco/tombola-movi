import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomInt } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const ROOT = path.dirname(fileURLToPath(import.meta.url))
const PUBLIC = path.join(ROOT, 'public')

const FILES = {
  '/': ['board.html', 'text/html; charset=utf-8'],
  '/t': ['remote.html', 'text/html; charset=utf-8'],
  '/live.js': ['live.js', 'text/javascript; charset=utf-8'],
  '/base.css': ['base.css', 'text/css; charset=utf-8'],
  '/logo.png': ['logo.png', 'image/png'],
  '/font.woff2': ['font.woff2', 'font/woff2'],
}

const HEARTBEAT_MS = 10_000
const MAX_WRONG_PINS = 10
const LOCK_MS = 60_000

/** Address the phone should use to reach this computer. */
export function lanAddress() {
  const found = Object.entries(os.networkInterfaces()).flatMap(([name, list]) =>
    list.filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'))
      .map((a) => ({ name, address: a.address })))
  // Wi-Fi/Ethernet first, so a VPN or virtual machine is not picked by mistake.
  const main = found.find((a) => /^(en|eth|wl|wi-?fi)/i.test(a.name)) ?? found[0]
  return main?.address ?? 'localhost'
}

const isValid = (n) => Number.isInteger(n) && n >= 1 && n <= 90

class Rejected extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function createTombola({ dataDir = path.join(ROOT, 'data') } = {}) {
  const file = path.join(dataDir, 'partita.json')
  fs.mkdirSync(dataDir, { recursive: true })

  let game = { pin: String(randomInt(1000, 10000)), numbers: [] }
  if (fs.existsSync(file)) game = { ...game, ...JSON.parse(fs.readFileSync(file, 'utf8')) }
  persist(game)

  const clients = new Set()
  const wrongPins = new Map()

  // Write to a temporary file first: a crash mid-write cannot lose the game.
  function persist(next) {
    fs.writeFileSync(`${file}.tmp`, JSON.stringify(next))
    fs.renameSync(`${file}.tmp`, file)
  }

  function setNumbers(numbers) {
    const next = { ...game, numbers }
    persist(next)
    game = next
    broadcast()
  }

  const message = () => `data: ${JSON.stringify({
    numbers: game.numbers,
    remote: `${lanAddress()}:${server.address()?.port}/t`,
  })}\n\n`

  function broadcast() {
    const text = message()
    for (const res of clients) res.write(text)
  }

  const actions = {
    check() {},
    add({ n }) {
      if (!isValid(n)) throw new Rejected(400, 'Inserisci un numero da 1 a 90')
      if (game.numbers.includes(n)) throw new Rejected(409, `Il ${n} è già uscito`)
      setNumbers([...game.numbers, n])
    },
    change({ from, to }) {
      if (!isValid(to)) throw new Rejected(400, 'Inserisci un numero da 1 a 90')
      if (!game.numbers.includes(from)) throw new Rejected(404, `Il ${from} non c'è più`)
      if (from === to) return
      if (game.numbers.includes(to)) throw new Rejected(409, `Il ${to} è già uscito`)
      setNumbers(game.numbers.map((n) => (n === from ? to : n)))
    },
    remove({ n }) {
      setNumbers(game.numbers.filter((x) => x !== n))
    },
    reset() {
      setNumbers([])
    },
  }

  function checkPin(req) {
    const ip = req.socket.remoteAddress
    const seen = wrongPins.get(ip)
    if (seen?.until > Date.now()) throw new Rejected(429, 'Troppi tentativi: riprova tra un minuto')
    if (req.headers['x-pin'] === game.pin) {
      wrongPins.delete(ip)
      return
    }
    const count = (seen?.count ?? 0) + 1
    wrongPins.set(ip, count >= MAX_WRONG_PINS ? { count: 0, until: Date.now() + LOCK_MS } : { count })
    throw new Rejected(401, 'PIN sbagliato')
  }

  async function readJson(req) {
    let body = ''
    for await (const chunk of req) {
      body += chunk
      if (body.length > 1000) throw new Rejected(413, 'Richiesta troppo grande')
    }
    try {
      return Object(JSON.parse(body || '{}'))
    } catch {
      throw new Rejected(400, 'Richiesta non valida')
    }
  }

  const server = http.createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://x')
    const json = (status, data) => {
      res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' })
      res.end(JSON.stringify(data))
    }
    try {
      if (req.method === 'GET' && pathname === '/api/live') {
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' })
        res.write(message())
        clients.add(res)
        res.on('close', () => clients.delete(res))
        return
      }
      const action = pathname.startsWith('/api/') && pathname.slice(5)
      if (req.method === 'POST' && Object.hasOwn(actions, action)) {
        checkPin(req)
        actions[action](await readJson(req))
        return json(200, { numbers: game.numbers })
      }
      if (req.method === 'GET' && Object.hasOwn(FILES, pathname)) {
        const [name, type] = FILES[pathname]
        res.writeHead(200, { 'content-type': type, 'cache-control': 'no-cache' })
        return res.end(fs.readFileSync(path.join(PUBLIC, name)))
      }
      json(404, { error: 'Pagina non trovata' })
    } catch (error) {
      if (!(error instanceof Rejected)) console.error(error)
      json(error.status ?? 500, { error: error.status ? error.message : 'Errore del server' })
    }
  })

  const heartbeat = setInterval(broadcast, HEARTBEAT_MS)
  server.on('close', () => clearInterval(heartbeat))

  return { server, pin: game.pin }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000
  const { server, pin } = createTombola()
  server.on('error', (error) => {
    console.error(error.code === 'EADDRINUSE'
      ? `La porta ${port} è occupata. Forse la tombola è già aperta? Altrimenti: PORT=3001 npm start`
      : error)
    process.exit(1)
  })
  server.listen(port, () => {
    console.log(`
  TOMBOLA MOVI

  Tabellone (questo computer)   http://localhost:${port}
  Telecomando (telefono)        http://${lanAddress()}:${port}/t
  PIN del telecomando           ${pin}

  Il telefono deve essere sulla stessa rete Wi-Fi. Per chiudere: Ctrl+C
`)
  })
}
