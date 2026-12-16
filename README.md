# Tombola Movi

Tabellone per la tombola di Natale del Movimento Giovanile. Il computer collegato al proiettore mostra i 90 numeri e gli
ultimi 5 usciti; dal telefono si inseriscono, correggono ed eliminano i numeri.

## Avvio

Serve [Node.js](https://nodejs.org) 20 o più recente. Non c'è nulla da installare e non serve internet.

```bash
npm start
```

Il terminale mostra gli indirizzi e il PIN:

1. **Tabellone**: sul computer apri http://localhost:3000 e metti il browser a schermo intero.
2. **Telecomando**: sul telefono apri l'indirizzo che finisce con `/t` e inserisci il PIN.

## Durante la serata

- **Aggiungere**: digita il numero e premi Aggiungi. I numeri già usciti vengono rifiutati.
- **Correggere o eliminare**: tocca il numero nell'elenco, poi digita quello giusto oppure premi Elimina.
- **Nuova partita**: cancella tutti i numeri, dopo una conferma.

I numeri sono salvati in `data/partita.json`: se il computer si riavvia, `npm start` riprende da dove eri.

## Se il telefono non si collega

- Telefono e computer devono essere sulla stessa rete Wi-Fi.
- Se il Mac chiede se Node può accettare connessioni in entrata, scegli Consenti.
- Alcune reti per ospiti bloccano il traffico tra dispositivi: attiva l'hotspot del telefono e collega il computer a
  quello. L'indirizzo cambia: lo trovi sul tabellone prima del primo numero, oppure riavviando `npm start`.

## Sviluppo

`npm test` esegue i test del server. Il font Bricolage Grotesque è distribuito con licenza OFL (`public/font-LICENSE.txt`).
