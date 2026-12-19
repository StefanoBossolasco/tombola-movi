# Tombola Movi

Tabellone per la tombola di Natale del Movimento Giovanile, online su https://tombolatamovi.stefanobossolasco.me.

Apri il sito e scegli:

- **Tabellone** sul computer collegato al proiettore, a schermo intero. Mostra i 90 numeri, gli ultimi 5 usciti e, finché
  nessun telefono è collegato, il codice di 6 cifre.
- **Controller** sul telefono: digita il codice del tabellone e premi Collega. Da lì il codice si vede solo in fondo al
  controller. Per rivederlo sul tabellone (per esempio per collegare un altro telefono) clicca sul cerchio grande o
  premi C: resta visibile 20 secondi.

Ricaricare la pagina non perde nulla: il tabellone tiene il suo codice e il telefono resta collegato.

## Durante la serata

- **Aggiungere**: digita il numero e premi Aggiungi. I numeri già usciti vengono rifiutati.
- **Correggere o eliminare**: tocca il numero nell'elenco, poi digita quello giusto oppure premi Elimina.
- **Nuova partita**: cancella tutti i numeri, dopo una conferma.

Serve internet sia sul computer sia sul telefono. Se la connessione cade, il tabellone mostra un avviso e si riaggancia
da solo; i numeri non si perdono.

## Come funziona

Pagine statiche su GitHub Pages; ogni partita è il documento Firestore `tombola/{codice}` del progetto Firebase
`dashboardmovi`. Chi conosce il codice può leggere e modificare la partita; non si possono elencare le partite. Le regole sono in `firestore.rules` di DashboardMovi (copia di riferimento in `firestore.rules` qui).
Ogni push su `main` esegue i test e pubblica la cartella `public` (`.github/workflows/pages.yml`). Quando cambi
`firebase.js` o `game.js`, aumenta il `?v=` negli import: GitHub Pages fa tenere i file in cache per 10 minuti.

## Sviluppo

```bash
npm start   # http://localhost:3000
npm test
```

Il font Bricolage Grotesque è distribuito con licenza OFL (`public/font-LICENSE.txt`).
