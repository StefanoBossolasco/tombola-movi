// Live connection shared by the board and the phone. It reopens by itself when
// the Wi-Fi drops or the phone wakes up.
const SILENCE_MS = 25_000 // the server speaks at least every 10 seconds

export function connect({ onState, onOnline }) {
  let source
  let timer

  function listen() {
    clearTimeout(timer)
    timer = setTimeout(() => { onOnline(false); open() }, SILENCE_MS)
  }

  function open() {
    source?.close()
    source = new EventSource('/api/live')
    source.onmessage = (event) => {
      listen()
      onOnline(true)
      onState(JSON.parse(event.data))
    }
    source.onerror = () => {
      onOnline(false)
      if (source.readyState === EventSource.CLOSED) {
        clearTimeout(timer)
        timer = setTimeout(open, 2000)
      }
    }
    listen()
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') open()
  })
  open()
}
