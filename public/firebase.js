// Live game state in Firestore, in the same Firebase project as DashboardMovi.
// Each game is the document tombola/{code}: whoever knows the 6-digit code can
// read and change it (see firestore.rules). The board creates it with numbers
// only; updatedAt appears once a controller has connected or changed it.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js'
import {
  doc, getDoc, getFirestore, onSnapshot, runTransaction, serverTimestamp, updateDoc,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js'
import { apply } from './game.js?v=3'

// Web config, not a secret: access is controlled by the Firestore rules.
const app = initializeApp({
  apiKey: 'AIzaSyCgJV58bxMZo6bP4WSY5LWAVJyejz4jM14',
  authDomain: 'dashboardmovi.firebaseapp.com',
  projectId: 'dashboardmovi',
  storageBucket: 'dashboardmovi.firebasestorage.app',
  messagingSenderId: '588855471902',
  appId: '1:588855471902:web:76dc34b94e9631507aa30f',
})
const db = getFirestore(app)
const gameRef = (code) => doc(db, 'tombola', code)

const OFFLINE = 'Nessuna risposta, controlla la connessione'

function withTimeout(promise) {
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error(OFFLINE)), 8000))
  return Promise.race([promise, timeout]).catch((error) => {
    if (error.code) console.error(error)
    throw error.code ? new Error(OFFLINE) : error
  })
}

/** Creates an empty game under a new random code and returns the code. */
export async function createGame() {
  for (;;) {
    const code = String(Math.floor(Math.random() * 1e6)).padStart(6, '0')
    const created = await withTimeout(runTransaction(db, async (tx) => {
      if ((await tx.get(gameRef(code))).exists()) return false
      tx.set(gameRef(code), { numbers: [] })
      return true
    }))
    if (created) return code
  }
}

export async function gameExists(code) {
  return (await withTimeout(getDoc(gameRef(code)))).exists()
}

/** Tells the board that a controller is connected, so it can hide the code. */
export function markPaired(code) {
  return withTimeout(updateDoc(gameRef(code), { updatedAt: serverTimestamp() }))
}

/** Calls onState(numbers, paired) or onState(null) if the game is gone, and onOnline(bool). */
export function watchGame(code, { onState, onOnline }) {
  let stopped = false
  let unsubscribe = onSnapshot(gameRef(code), { includeMetadataChanges: true }, (snap) => {
    onOnline(!snap.metadata.fromCache)
    if (snap.exists()) onState(snap.data().numbers, 'updatedAt' in snap.data())
    else if (!snap.metadata.fromCache) onState(null) // only the server can say it is gone
  }, (error) => {
    // A failed listener stops for good: start a new one after a pause.
    console.error(error)
    onOnline(false)
    setTimeout(() => { if (!stopped) unsubscribe = watchGame(code, { onState, onOnline }) }, 5000)
  })
  return () => { stopped = true; unsubscribe() }
}

/** Applies one change on the server; throws an Error with a message for the user. */
export function change(code, action, args) {
  return withTimeout(runTransaction(db, async (tx) => {
    const snap = await tx.get(gameRef(code))
    if (!snap.exists()) throw new Error('Questa partita non esiste più')
    const numbers = apply(snap.data().numbers, action, args)
    tx.set(gameRef(code), { numbers, updatedAt: serverTimestamp() })
    return numbers
  }))
}
