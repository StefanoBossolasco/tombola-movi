# Tombola Movi

Tabellone per la tombola di Natale del Movimento Giovanile, online su https://tombolatamovi.stefanobossolasco.me.

- **Tabellone** (computer collegato al proiettore): https://tombolatamovi.stefanobossolasco.me, a schermo intero. Mostra
  i 90 numeri e gli ultimi 5 usciti. Chiunque può aprirlo, anche dal proprio telefono.
- **Telecomando** (telefono): https://tombolatamovi.stefanobossolasco.me/telecomando. Si entra con Google: possono
  inserire numeri solo gli amministratori di DashboardMovi.

## Durante la serata

- **Aggiungere**: digita il numero e premi Aggiungi. I numeri già usciti vengono rifiutati.
- **Correggere o eliminare**: tocca il numero nell'elenco, poi digita quello giusto oppure premi Elimina.
- **Nuova partita**: cancella tutti i numeri, dopo una conferma.

Serve internet sia sul computer sia sul telefono. Se la connessione cade, il tabellone mostra un avviso e si riaggancia
da solo; i numeri non si perdono.

## Come funziona

Pagine statiche su GitHub Pages; i numeri stanno nel documento Firestore `tombola/partita` del progetto Firebase
`dashboardmovi`. Le regole sono in `firestore.rules` di DashboardMovi (copia di riferimento in `firestore.rules` qui).
Ogni push su `main` esegue i test e pubblica la cartella `public` (`.github/workflows/pages.yml`).

## Sviluppo

```bash
npm start   # http://localhost:3000
npm test
```

Il font Bricolage Grotesque è distribuito con licenza OFL (`public/font-LICENSE.txt`).
