# Attività e verifiche
Nessuna nuova funzionalità autorizzata da questo documento. Le verifiche sono aperte, non bug accertati.
## Da verificare sul dispositivo
- [ ] v244 — Verificare su POCO F6 e Teclast la chioma a conifera verde scura nei menu, chiaro/scuro e 320 px/tablet. Aprire una scheda: Acqua e terriccio aperto di default; toccare Cure, Diario e La pianta, poi Acqua; in ogni caso un solo ramo aperto; chiuderlo e verificare lo stato. Utente ha approvato l’aspetto dell’albero v243 ma non la chioma e il comportamento doppio. Test automatici superati; prova visiva su dispositivo aperta.
- [ ] v243 — Verificare su POCO F6 e Teclast la chioma, il tronco e le foglie colorate del nuovo albero, a partire dalla scheda pianta; aprire ogni ramo e foglia, controllare il contrasto oscuro/chiaro, coltivazione, stagioni, statistiche, editor, impostazioni, scorrimento e 320 px. Test automatici passati; il binario Chromium locale è assente, quindi resa visiva sul dispositivo non ancora verificata.
- [ ] v242 — Verificare su POCO F6 e Teclast la nuova grafica giocosa su coltivazione/stagioni, composizione terriccio, statistiche, schede pianta, Home, catalogo, impostazioni ed editor. Testare temi, 320 px/tablet, finestre annidate, contrasto, foto, modifica e scroll. Utente ha approvato l’aspetto dei quattro vasetti v241; non equivale a verifica funzionale completa. Test Node e sintassi superati; browser locale non disponibile.
- [ ] v241 — Feedback utente sulla v240: verificare su POCO e Teclast la nuova registrazione già salvata, scelta di tutti gli stati del terreno, cambio attività, data/quantità/note/foto, rinvio terriccio e filtri, apertura/chiusura dei pannelli, salvataggio, entrambi i temi e schermi 320 px/tablet. Test di markup, binding, regressioni e sintassi superati; browser locale non disponibile.
- [ ] v240 — Serra incantata: verificare su POCO e Teclast cornici, fumetti, icone sfumate, dialoghi sovrapposti, chiusura X/tocco fuori/Indietro, scrolling interno, temi chiaro/scuro e movimento ridotto; verificare foto originali, date e azioni rapide, aggiornamento cache e offline. Test automatici superati, non ancora confermata la resa visiva.
- [ ] Verificare su telefono e tablet il riepilogo aggiornato in My Home senza aprire l’app, anche al ritorno in primo piano e dopo perdita/ripristino della rete.
- [ ] v75: verificare su tablet il recupero dei 74 record, stato finale e contenuti; se rimangono record in attesa, leggere conteggio e categoria prima di qualsiasi intervento sui dati.
- [ ] v73 — Verificare su Android il ripristino dell'iscrizione all'apertura, stato sincronizzazione ed eventuali errori, recapito push ad app chiusa e azioni rapide. Il 18/12 il database aveva zero dispositivi; dopo la riattivazione è stato verificato un dispositivo con nove scadenze. Il motivo originario della perdita di registrazione e la consegna reale non sono ancora confermati.
- [ ] v68 / My Home v145: verificare Home → sezione → dettaglio → Home (freccia e tasto Indietro) → altra sezione → Home → uscita, in PWA autonoma e da My Home. Test Node mirati superati; dispositivo reale ancora da verificare.
- [ ] v64 — Verificare su PWA Android/iOS e tablet la resa di albero, rosetta, rami e foglie a 320–430 px, palette Bosco/Sottobosco in chiaro e scuro, tap su ogni foglia, accordion aperti e filtri. Bilanciamento lessicale CSS, contrasto base, sintassi JS e regressioni Node verificati; prova visiva su dispositivo reale da fare.
- [ ] v63 — Restyling botanico: verificare su PWA Android/iOS le quattro stagioni, i fumetti (chiusura esterna/Indietro), vaso e selezione delle percentuali, tappe scheda, filtri statistiche, impostazioni, creazione/modifica pianta, nuova attività, promemoria, foto e zoom. Provare 320–430 px, tablet, tema chiaro/scuro, palette e movimento ridotto; verificare anche cache offline e aggiornamento da v62. Test Node di markup per 99 specie e selezione superati; prova browser reale non eseguita.
- [ ] Verificare indicatore peso backup.
- [ ] Popup delle schede: apertura indipendente, chiusura esterna e leggibilità.
- [ ] Diagnosi PlantNet: massimo due ipotesi, spiegazioni italiane e gestione errori API.
- [ ] Promemoria e apprendimento cadenza annaffiature, priorità card.
- [ ] Verificare account separati, persistenza IndexedDB e backup/ripristino, senza presumere equivalenza con Amara.
- [ ] Installazione PWA, aggiornamento cache, importazione foto da condivisione Android, funzionamento offline.
- [ ] Backup e ripristino senza perdita dati e separazione account dove prevista.
## Nuove richieste
Aggiungere solo richieste effettive dell'utente con priorità, stato, evidenza e commit. Non segnare confermato senza conferma esplicita.
- [ ] Priorità normale — Home Cerca/Nuova e catalogo a quattro colonne: implementati e verificati in Chromium (320, 360 e 800 px per il catalogo); verifica su PWA Android da fare. Riferimento: commit della v41 nel CHANGELOG.
- [ ] Priorità normale — Rinvio del controllo del terriccio umido: implementato e verificato nella logica (v42). Da verificare popup, salvataggio e ripristino su PWA Android.
- [ ] Priorità normale — Azioni delle card (v43): markup e azioni verificati in Node. Da provare su Android il tocco su foto, lente e «Terra umida» nelle due viste del giardino.
- [ ] Priorità normale — Suggerimento di ricontrollo (v44): logica verificata in Node. Da provare su Android conferma e scelta manuale nel popup.
- [ ] Priorità normale — Indietro e reset delle schede (v45): verificati in Chromium con viewport mobile. Su Android installare o aggiornare la PWA e provare il tasto o gesto di sistema tra dialoghi, il ripristino della bozza dopo un cambio scheda e il doppio Indietro entro e oltre 2,5 secondi.

- [ ] Verificare su Android la scheda unificata Sincronizzazione e sicurezza, rinnovo permessi, aggiornamento file esterno, esportazione e protezione locale. Futuro: sincronizzazione cloud bidirezionale con autenticazione, gestione conflitti e backup indipendente; configurazione e test da completare.

- [ ] Cloud v47: verificare su due dispositivi reali login, caricamento iniziale, ricezione eventi, offline/riapertura, conflitti, eliminazioni con media locali, profili indipendenti, condivisione e ripristino JSON. NAS e gestione interattiva dei conflitti da sviluppare.

- [ ] v48: verificare su Android pannello compatto, accesso Google, sincronizzazione e accessibilità delle opzioni avanzate.

- [ ] v50: verificare su Android stato e account, scaricamento e recupero locale; ripristino su dispositivo nuovo e foto cloud ancora da completare.

- [ ] v52: verificare su Android caricamento foto preesistenti, nuova foto, modifica e rimozione, ricezione su tablet, tema, recupero su nuovo dispositivo e backup completo. Video rimangono locali; configurazione iniziale Firebase per un nuovo browser ancora richiesta.

- [ ] v55 — Web Push gratuito: backend Cloudflare Workers Free + D1 al posto di Firebase Functions; test Node (cifratura, API, deduplica, orari, azioni) e runtime Cloudflare locale con D1 verificati. Deploy sul conto gratuito dell’utente completato; ricezione della notifica locale di prova ed espansione confermate dall’utente il 06/12/2026. Da verificare push reale ad app chiusa, azioni, scadenze, disattivazione, duplicati e sincronizzazione telefono/tablet. Nessun acquisto o attivazione fatturazione autorizzati.

- [ ] v56 — Notifiche: verificare su Android germoglio nella barra/notifica e visualizzazione delle azioni «💧 Annaffiata» (prima) e «🪴 Terra ancora umida» (seconda). Simulazioni Node confermate.

- [ ] v62 / My Home v84: utente segnala ancora uscita dal contenitore su v83 con My Plants. Ora entrambi i moduli usano il percorso reale `?app=...` e la stessa guardia nel contenitore. Verificare su Android la freccia e doppio Indietro verso My Home, come prima app e dopo un'altra, cronologia di schede e popup, scadenza e annullamento della conferma, aggiornamento PWA.

- [ ] Verificare riepilogo My Home su Android, aggiornamento dopo modifiche e cambio account. Riepilogo minimo in My Home (piante da controllare e annaffiature), solo iframe same-origin verificato. Nessuna modifica agli archivi.

- [ ] Push remoto: log del 08/12 confermano tentativi falliti; fix trasporto e diagnostica in Git. Distribuire sul Worker esistente conservando chiavi e DB; verificare esito HTTP e ricezione Android.

- [ ] v61: provare pinch globale disabilitato, zoom e pan foto personali/riferimento/diario, swipe, reset al cambio foto, scroll dei popup e aggiornamento offline su Android/iOS.

- [ ] v65 — Verificare su Android in tema chiaro e scuro: palette calda, rami e sottofoglie a 320 px e sul tablet, stato e fumetti della pianta, ritorno dai nove popup, stagioni e indicazioni, animazioni con movimento ridotto. Test Node su catalogo, gruppi e contrasto superati; resa grafica fisica non verificata.

- [ ] v66 — Verificare su Android la serra con le nove piante, larghezza 320 px e tablet, tema scuro/chiaro, foto personali/di riferimento, nomi lunghi, apertura schede, zoom, azioni rapide, ricerca, cambio vista, riordino e movimento ridotto. Test Node con 0–14 piante superati; resa fisica non verificata.

- [ ] v67 — Verificare su Android la serra illuminata in entrambi i temi e a 320 px/tablet: miniature per le specie salvate, foto/zoom e carica foto dalla fotocamera, controllo acqua/terriccio, ricerca, 2/3 colonne, riordino e offline. Test di rendering markup e cache asset superati; non verificato layout su browser reale.

- [x] v69 — Provare le foto personali effettive su Android e tablet: ritaglio per piante con sfondo complesso o foglie sottili, correzione/salvataggio dalla fotocamera, persistenza, sostituzione della foto, eliminazione profilo/pianta e uso offline. Le correzioni manuali sono locali; algoritmo verificato su immagini sintetiche; l’utente ha confermato risultati insoddisfacenti sulle proprie foto. Dalla v70 il ritaglio è solo facoltativo. Superata dalla v72: scontorno e ritratti rimossi su richiesta.

- [x] v70 — L’utente ha rifiutato i ritratti 3D perché non erano fotografici. Dalla v71 le illustrazioni sono escluse dalla serra; test precedenti sugli asset non confermano accettazione utente. Superata dalla v72: scontorno e ritratti rimossi su richiesta.

- [x] v71 — Verificare sul POCO: download iniziale runtime WASM/peso U²-NetP, tempi di inferenza, qualità dei nove sticker reali (foglie sottili/forate, vaso e tronco autentici), fallback della foto originale se maschera incerta o offline, editor/foto intera e nuova foto, cache e profilo. Contratto worker ONNX simulato e regressioni Node superati; inferenza reale non eseguita nel workspace. Superata dalla v72: scontorno e ritratti rimossi su richiesta.

- [ ] v72 — Verificare su Android le nove foto originali complete, la serra illuminata in entrambi i temi e nelle viste 2/3 colonne, zoom e sostituzione foto. Nessuno scontorno o immagine inventata; test Node di rendering e pulizia dei soli dati derivati, resa sul dispositivo da confermare.

- [ ] v74: installazione backup NAS e collaudo su POCO/tablet; verificare completezza e ripristino delle copie.

- [ ] Verificare su telefono e tablet il backup NAS condiviso dopo aggiornamento del servizio (attuale/precedente, nessuna perdita di dati).

- [ ] v210: verificare indicatore versione comune, aggiornamento incrociato e fallback offline su telefono e tablet.

- [ ] v214: aprire My Plants aggiornato prima sul POCO (creazione calendario e segreto cifrato), poi sul tablet con NAS/cloud già configurati; verificare collegamento recuperato, autorizzare il push una volta, registrare una cura reale sul tablet e verificare la revisione centrale e la ricezione del promemoria successivo su entrambi.

- [ ] v215: verifica autorizzazione centralizzata, ricezione Amara e piante separata su POCO e Teclast (nessuna modifica dei dati).
