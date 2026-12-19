// Live game state in Firestore, in the same Firebase project as DashboardMovi.
// Anyone can read it; only DashboardMovi admins can write (see firestore.rules).
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js'
import {
  getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js'
import {
  doc, getFirestore, onSnapshot, runTransaction, serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js'
import { apply } from './game.js'

// Web config, not a secret: access is controlled by the Firestore rules.
const app = initializeApp({
  apiKey: 'AIzaSyCgJV58bxMZo6bP4WSY5LWAVJyejz4jM14',
  authDomain: 'dashboardmovi.firebaseapp.com',
  projectId: 'dashboardmovi',
  storageBucket: 'dashboardmovi.firebasestorage.app',
  messagingSenderId: '588855471902',
  appId: '1:588855471902:web:76dc34b94e9631507aa30f',
})
const auth = getAuth(app)
const db = getFirestore(app)
const gameRef = doc(db, 'tombola', 'partita')
const provider = new GoogleAuthProvider()
provider.setCustomParameters({ prompt: 'select_account' })

/** Calls onState(numbers) on every change and onOnline(bool) when the connection changes. */
export function watchGame({ onState, onOnline }) {
  onSnapshot(gameRef, { includeMetadataChanges: true }, (snap) => {
    onOnline(!snap.metadata.fromCache)
    onState(snap.data()?.numbers ?? [])
  }, (error) => {
    // A failed listener stops for good: start a new one after a pause.
    console.error(error)
    onOnline(false)
    setTimeout(() => watchGame({ onState, onOnline }), 5000)
  })
}

export const watchUser = (callback) => onAuthStateChanged(auth, callback)
export const logIn = () => signInWithPopup(auth, provider)
export const logOut = () => signOut(auth)

/** Applies one change on the server; throws an Error with a message for the user. */
export async function change(action, args) {
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('Nessuna risposta, riprova')), 8000))
  const write = runTransaction(db, async (tx) => {
    const snap = await tx.get(gameRef)
    const numbers = apply(snap.data()?.numbers ?? [], action, args)
    tx.set(gameRef, { numbers, updatedAt: serverTimestamp(), updatedBy: auth.currentUser.email })
    return numbers
  })
  try {
    return await Promise.race([write, timeout])
  } catch (error) {
    if (error.code === 'permission-denied') {
      throw new Error(`${auth.currentUser?.email} non è amministratore di DashboardMovi`)
    }
    if (error.code) throw new Error('Nessuna risposta, riprova')
    throw error
  }
}
