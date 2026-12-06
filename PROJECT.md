# My Plants — memoria tecnica
Repository: Nenes92/my-plants; ramo main. Baseline osservata: 54493c7ef668277d9d5af38357743f1fa56b0b49 (4 dicembre 2026).
## Struttura osservata
- index.html: applicazione web italiana, interfaccia e logica principale.
- sw.js: service worker, cache e ricezione media tramite inbox IndexedDB.
- manifest.json: PWA standalone, share target immagini.
- Moduli richiamati: profiles-v21.js, archive.js, share-photos.js, disease-guide.js, cute-icons.js; cute-theme.css. Funzioni rilevate: renderPlants, renderStats, renderCatalog, careDeadlines, plantNetRequest, verifyPlantNet, plantGallery, openDiaryPhoto.
## Funzionalità e preferenze
- Diario botanico: schede piante, foto, diario e cure, promemoria, priorità, statistiche, catalogo, PlantNet e guida malattie. Home giardino visuale, mascotte e card illustrate.
- PWA, tema chiaro/scuro, interfaccia italiana mobile-first.
- I simboli e i comportamenti esistenti vanno preservati salvo richiesta.
## Verifica
Questa mappa deriva da file e commit osservati, non da test funzionali. Consultare TODO.md per verifiche aperte. Git è la fonte autorevole dello stato implementato.

## Cloud (opt-in)
- `cloud-sync.js`: Firebase Auth e Firestore, raccolta individuale sotto `/users/{uid}/my-plants-records`; collegamento al profilo locale con email coincidente. Chiave web configurata nella pagina test My Home, non nel repository.
- Record indipendenti, riconciliazione a tre vie, conflitti conservativi, archivio locale e backup JSON completo separati; foto, video, allegati binari e credenziali esclusi. Contenuti multimediali locali mantenuti nelle modifiche in arrivo; eliminazioni remote con media locali sospese.
- Sincronizzazione mentre l’app è aperta e online; modifiche offline riprese alla riapertura. Condivisione del backup tramite share sheet compatibile o download.

- Aggiornamento v52: foto interne in record cloud separati con impronta SHA-256 e payload limitato; la base locale conserva solo impronte delle foto. Video esclusi dal cloud, backup JSON completo resta disponibile. Tema sincronizzato; primo recupero del profilo in archivio senza eventi o piante consentito.

## Notifiche (v54, predisposizione)
- `plant-notifications.js` usa `careDeadlines` e `suggestWaterRecheck`; impostazioni di attivazione, orario e prova locale. `sw.js` riceve Web Push e consegna l’azione autenticata alla PWA tramite un intento monouso, con controllo del profilo e della scadenza. «Terra ancora umida» registra il controllo e calcola il nuovo promemoria; «Annaffiata» evita duplicati nello stesso giorno.
- Backend separato `functions/` (codebase my-plants-reminders, Firebase europeo) con iscrizioni esplicite e scadenze minime per dispositivo, chiavi VAPID in Secret Manager, deduplica giornaliera per pianta. Niente foto/annotazioni. Le modifiche locali si riflettono negli avvisi alla sincronizzazione del calendario; non è un motore di ricalcolo stagionale indipendente e, con più dispositivi, una copia chiusa può avere scadenze non aggiornate.
- Attivazione server non eseguita: richiede controllo regole Firestore, accesso Firebase e verifica/autorizzazione fatturazione. Vedi NOTIFICATIONS.md. Le azioni Android dipendono dal browser; il tocco apre/focalizza la PWA per aggiornare l’archivio.
