# Attivazione gratuita dei promemoria My Plants (v55)

**Stato:** backend Cloudflare Workers Free distribuito sul conto gratuito dell’utente il 06/12/2026; ricezione della notifica locale di prova confermata su Android. Push reale ad app chiusa ancora da verificare. Il Firebase Functions di v54 non è mai stato attivato ed è stato rimosso dal ramo attivo. Non cambiare piano Firebase o Cloudflare: l’utente non vuole pagare.

## Una tantum sul Mac
Serve Node.js 22.13 o superiore e un account Cloudflare **Workers Free**. Verificare il piano sul [dashboard Cloudflare](https://dash.cloudflare.com/) (non attivare Workers Paid). Le quote Free, compresa D1, bloccano l’esecuzione al superamento: non è richiesto aggiornare il piano. Verificare anche che ci sia un Cron Trigger libero nell’account (il Worker ne usa uno).

Dal Terminale, in una cartella a scelta:

```sh
git clone https://github.com/Nenes92/my-plants.git my-plants-push
cd my-plants-push/notifications-free
npm ci
npm run setup
```

Lo script chiede conferma del piano gratuito, apre il login Cloudflare, crea/riusa un solo database D1 in UE, applica lo schema idempotente, pubblica il Worker dedicato, configura i segreti e stampa il collegamento **privato**. Non modifica le altre app. La coppia VAPID e il codice sono in un file locale escluso da Git; conservare la stessa copia per aggiornamenti. Non incollare chiavi in chat. Se il nome Worker non è disponibile o il conto selezionato non è Free, interrompere e verificare; non accettare piani a pagamento. Se Node/npm non sono disponibili, installare Node LTS prima di avviare.

## Telefono Android
1. Aprire My Plants aggiornata → Impostazioni → Promemoria sul telefono. «Prova notifica» funziona anche senza backend e non modifica lo storico.
2. Incollare il collegamento privato stampato dal Terminale, scegliere orario, premere Attiva promemoria e consentire le notifiche Android. Dalla v73 l'app sincronizza subito all'apertura, mostra l'ultima conferma del server e tenta il ripristino dell'iscrizione browser mancante; «Prova locale» non verifica la consegna push remota. Non è necessario collegare Firebase per i promemoria; Firebase continua a gestire solo la sincronizzazione esistente.
3. Chiudere l’app. Quando una pianta ha cure in scadenza, espandere la notifica. «💧 Annaffiata» (prima azione) registra senza duplicati; «🪴 Terra ancora umida» (seconda azione) registra il controllo e riprogramma in base allo storico. Dalla v56 il badge richiama il germoglio dell’app; Android decide la resa dei pulsanti e delle icone. Il tocco apre/focalizza la PWA; se Android non espone azioni, toccare il corpo per aprire la pianta.
4. Verificare promemoria, cronologia, scadenze, assenza duplicati, disattivazione e uscita. Ripetere per concime/potatura/rinvaso.

## Sicurezza e limiti
Accesso tramite collegamento personale con codice casuale 256 bit, verificato dal Worker. Nessun token Firebase o credenziale utente viene condiviso. Il codice resta nel profilo locale; segreti privati del Worker fuori da Git. CORS limitato al dominio GitHub Pages, provider push consentiti tramite allowlist, max 5 dispositivi e 400 scadenze per dispositivo. Il payload push è cifrato e il calendario memorizzato sul proprio D1; contiene ID, nomi e scadenze, non foto o note. Le iscrizioni inattive dopo 90 giorni e i marcatori dopo 7 giorni sono rimossi. Le tre azioni del worker sono registrazione, configurazione e disattivazione. Deduplica atomica per pianta/giorno. Il cron si attiva ogni 10 minuti, al massimo tre invii per esecuzione; eventuali ritardi per quote, rete o dispositivo. I promemoria derivano dal calendario trasmesso quando l'app è online, non da un ricalcolo indipendente dello storico: aggiornamenti offline o su altro dispositivo aspettano che quel dispositivo sincronizzi. La ricezione della prova locale è confermata; l’invio remoto programmato rimane da verificare.

## Test
`npm test` in notifications-free verifica API, D1 con SQLite locale, deduplica, orari e cifratura Web Push (decrittazione indipendente). `npx wrangler deploy --dry-run` compila senza pubblicare. Sono stati verificati anche bundle e D1 in Miniflare, con configurazione locale. Dalla radice, `node tests/notifications-client.cjs` e `node tests/notifications-worker.cjs` verificano azioni e collegamento in simulazione. Prova end-to-end Android ancora aperta.
