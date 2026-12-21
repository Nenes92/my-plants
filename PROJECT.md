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

## Notifiche (v55, piano gratuito)
- `plant-notifications.js` usa `careDeadlines` e `suggestWaterRecheck`; impostazioni con collegamento privato, orario, opt-in, prova locale. `sw.js` riceve Web Push e consegna l’azione autenticata all’archivio locale tramite intento monouso, con controllo di profilo e scadenza. «Terra ancora umida» calcola il nuovo controllo; «Annaffiata» evita duplicati nello stesso giorno.
- Il backend v54 Firebase Functions non è stato distribuito ed è sostituito da `notifications-free/`: Cloudflare Workers Free + D1, cron ogni 10 minuti, Web Push cifrato con VAPID, deduplica atomica per dispositivo/pianta/giorno, massimo 5 dispositivi e 3 invii per esecuzione. Nessuna fatturazione Firebase, nessun token Google inviato al nuovo servizio; chiave privata di collegamento e chiavi VAPID in Worker Secrets, fuori da Git. Solo nomi, scadenze e iscrizione push, niente foto o note. Firebase Auth/Firestore per sincronizzazione rimangono invariati.
- Calendario aggiornato quando l’app è online; una copia chiusa su un altro dispositivo può avere scadenze non aggiornate. Ora selezionata indicativa, eventuali ritardi per rete/browser/quote. Tocco apre/focalizza la PWA. Deploy Cloudflare da effettuare sul proprio account gratuito, poi prova reale Android. Vedi NOTIFICATIONS.md.

- Riepilogo minimo in My Home (piante da controllare e annaffiature), solo iframe same-origin verificato. Nessuna modifica agli archivi.

## Standard zoom My Home (08/12/2026)
- Pinch globale disabilitato; zoom interno 1–4× delle foto personali, di riferimento e diario, con trascinamento a scala ingrandita e swipe tra foto a scala normale. Reset al cambio foto. Future app seguono lo standard My Home; verifica reale Android/iOS richiesta.

## Navigazione ad albero (v68)
- La Home è la radice della cronologia; i cambi di scheda riavvolgono il ramo, preservando la navigazione dei dialoghi e i dati. Quando aperta da My Home, delega i soli stati di navigazione al contenitore same-origin; rimosso il doppio Indietro di uscita. I frame di riepilogo usano una cronologia in memoria. La radice non genera un livello fittizio; l’uscita autonoma segue la normale cronologia. Il contenitore con versione precedente continua a ricevere il messaggio di uscita esplicita, ma l’aggiornamento coordinato alla v145 è richiesto. Collaudo Android ancora aperto.

## Sticker fotografici della serra (v69)
- plant-sticker-core.js: segmentazione deterministica per modelli di colore e contorni, senza rete o generazione di immagini; plant-sticker-worker.js esegue il ritaglio fuori dal thread UI, plant-stickers.js cura anteprima, maschera e modifiche. Sorgente: foto personale di profilo; fallback per foto assente o ritaglio non valido.
- Cache derivata nella store settings di IndexedDB (prefisso sticker: + account + pianta), verificata tramite impronta del file. Il ritaglio si rigenera se cambia foto; si rimuove al cancellare pianta/foto o profilo. Nessuna modifica alle foto originali, alle entità cloud, al formato del backup o alle notifiche. Le correzioni manuali restano sul dispositivo, il backup originale permette di ricreare automaticamente lo sticker.

- v70: il caricamento Home non esegue più segmentazione automatica; ritratto 3D curato per specie e vasi, con fallback illustrato, e solo maschere salvate esplicitamente (manual=true, impronta valida) possono sostituirlo. Editor locale e pulizia dati derivati invariati.

- v71: l’utente ha rifiutato la reinterpretazione artistica. Home visualizza soltanto immagini personali (nessun asset generato). Il worker usa U²-NetP di Qin et al., *U2-Net: Going Deeper with Nested U-Structure for Salient Object Detection*, Pattern Recognition 106 (2020), Apache-2.0, https://github.com/xuebinqin/U-2-Net; peso ONNX rembg https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx, mirror CORS https://huggingface.co/edgetools/u2netp e https://huggingface.co/nfa04/u2netp-onnx. Dimensione 4.574.861 byte, SHA-256 verificata prima dell’inferenza. Runtime Microsoft ONNX Runtime Web 1.18.0 (MIT), URL CDN versionato, WASM a un thread nel worker; https://onnxruntime.ai/docs/tutorials/web/env-flags-and-session-options.html. I soli GET esterni scaricano pesi e runtime, non le foto. Modello salvato in cache separata, risultato locale IndexedDB v2; le foto si vedono subito anche offline, le maschere salvate restano disponibili, una nuova elaborazione richiede il motore già in cache o rete. Controllo conservativo di confidenza, bordi e connessione; se incerto rimane la foto intatta. Scartate le bozze cromatiche automatiche v1, mantenuti i ritagli esplicitamente approvati. Nessuna garanzia di scontorno perfetto su foto complesse; test del contratto worker con simulazione, download/inferenza effettiva non verificati sul dispositivo utente.

- v72: eliminato il percorso di scontorno (automatico e manuale) in seguito alla richiesta dell’utente. La serra usa direttamente la foto personale originale, intera e alle proporzioni naturali. Rimosse le dipendenze del motore e le cache derivate dal prefisso sticker: nella sola store settings e dalla cache del modello; nessuna modifica a gardens, foto, backup, account o notifiche.

## 2026-12-18 — Backup privato NAS
- Copia JSON completa nel NAS, separata per app e archivio locale/dispositivo, una al giorno quando l’app è aperta, online e i dati disponibili. Conserva le copie precedenti; attivazione con chiave dedicata di sola scrittura. Nessun cambiamento a Firebase, archivi o recupero esistente. Installazione servizio e collaudo Android da completare.

- Backup NAS condiviso v2: chiave locale esistente, una copia attuale e precedente per app; sincronizzazione cloud prima dell’invio, CAS lato NAS e protezione omissioni. Le vecchie copie v1 sono migrate in archivio iniziale.

## Versione globale My Home (v210)
Il footer confronta la build locale con il registro pubblico My Home e mostra il numero comune solo se la build coincide; offline segnala la verifica mancante. Nessuna modifica a dati, account, backup o notifiche. Vedi AGENTS.md.

## Calendario promemoria centralizzato (v214)
- Un unico calendario del servizio personale D1, revisionato con CAS; registrazioni push indipendenti e compatibilità in lettura con iscrizioni già attive. Il cron usa il calendario centrale, non le copie per dispositivo; conserva deduplica e priorità Web Push alta.
- Il client pubblica da record piante/eventi riconciliati e verificati nuovamente sul server Firebase, anche su un tablet senza iscrizione push. L’identità locale resta per le azioni rapide. Il link privato viene condiviso solo cifrato AES-GCM con chiave derivata dalla chiave NAS già configurata e autenticato dal UID; nessuna chiave NAS o token Google esce verso il Worker. I dispositivi recuperano il link dopo il ripristino NAS/cloud, ma richiedono il permesso Android individuale.
- Migrazione additiva D1; fallback su vecchie iscrizioni finché non viene creato il calendario. Limiti: configurazione cloud/NAS raggiungibile, app aperta sul dispositivo che registra una cura fino alla conferma; la consegna push resta soggetta ad Android e rete.

### v215: promemoria condivisi My Home
Il Worker conserva un calendario separato di Vita di Amara e deduplicazione distinta. Iscrizione personale per ciascun dispositivo; il ricevitore aggiornato instrada le notifiche Amara alla propria app.
