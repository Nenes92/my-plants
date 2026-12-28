# Registro modifiche

## 2026-12-28 — La conifera del giardino (v244)
- In seguito al feedback positivo v243, sostituita la chioma di latifoglie con una silhouette originale a palchi di conifera, aghi stilizzati in verde bosco e punte non tagliate. Mantenuti tronco, radici, rametti e foglie interattive colorate. Applicata ai menu ad albero esistenti.
- Corretto il gruppo Acqua e terriccio: aperto di default quando si apre una scheda, ma aprendo qualsiasi altro ramo si chiudono tutti gli altri. Stato tutto chiuso conservato durante il refresh; i vecchi stati con due rami aperti sono normalizzati. Test automatici sui quattro rami, nove destinazioni e stato ARIA passati. Nessun altro comportamento, dato, foto o account modificato. Resa visiva sul dispositivo da verificare.
- Ripristino v243 con chioma di latifoglie: `restore/v243-broadleaf-2026-12-28`. Mantenuti i precedenti punti di ripristino.

## 2026-12-28 — La quercia delle cure (v243)
- Il feedback sulla v242 conferma la preferenza per i colori nuovi ma chiede di recuperare la forma ad albero. Ripristinati i menu ad albero in scheda pianta, coltivazione/stagioni, filtri statistici, editor e impostazioni con chioma di latifoglie, fusto spesso con radici, rametti in rilievo e foglie interattive colorate. I gruppi della scheda conservano apertura e chiusura preesistenti; le foglie aprono le stesse finestre.
- Corretto il conflitto CSS della modalità scura che rendeva il testo delle foglie della scheda quasi illeggibile. Controllo contrasto delle quattro famiglie di foglie, funzionalità e regressioni in Node; verifica visiva reale ancora aperta. Lasciati invariati i quattro vasetti, ricettario terriccio, calendario, foto, dati, account, backup, promemoria e logica. Aggiornata cache PWA.
- Punto di ripristino v242: `restore/v242-before-oak-2026-12-28`. Mantenuti v241 e v215.

## 2026-12-28 — La serra giocosa (v242)
- L’utente ha approvato la grafica dei quattro vasetti v241; estesa a tutta l’app la grammatica di tessere colorate, arrotondate, in rilievo e fumetti. Coltivazione e stagioni: griglia compatta, colori specifici, scelta evidenziata e pannelli coordinati. Terriccio: ricettario illustrato con grafico-vaso, ingredienti selezionabili e barre percentuali fedeli ai dati. Statistiche: sei contatori/tessere, calendario e navigazione originali con maggiore contrasto.
- Schede pianta, riepiloghi Home, catalogo, impostazioni, editor, finestre e fumetti ridisegnati; foto originali, serra, accessibilità dei pulsanti, temi, funzioni e dati mantenuti. Corretto contrasto del testo delle tessere v241. Aggiornata cache PWA; test Node superati, resa su browser e dispositivo ancora da verificare.
- Ripristino della grafica v241 approvata: `restore/v241-approved-2026-12-28`. Mantenuto il precedente ripristino v215.

## 2026-12-28 — Laboratorio delle cure (v241)
- In seguito al feedback sul restyling v240: ridisegnata la schermata attività, con conferma rapida in una placca colorata, quattro vasetti selezionabili per l’umidità e scelta «Non rilevata», sei attività illustrate a richiesta, data/quantità/note/foto in pannelli colorati e pulsante di salvataggio evidente. Conservati valori, gestione foto, modifica di una registrazione esistente, salvataggio e promemoria. Nessuna quantità preselezionata.
- Ricontrollo del terriccio con tessere data e intervallo suggerito, filtri statistici/catalogo come pulsanti, cornici colorate delle cure, delle azioni Home e schede. Nessun dato, algoritmo, schema o account modificato. Test automatici passati; verifica visiva sul POCO/Teclast ancora necessaria.

## 2026-12-27 — Serra incantata (v240)
- Restyling originale botanico: cornici in legno e ceramica, pulsanti in rilievo, icone illustrate con smalto sfumato, finestre sovrapposte e fumetti animati. Conservati struttura della serra, foto originali intere, palette, stato, navigazione nativa, dati e funzioni. Cache PWA aggiornata. Punto di ripristino: restore/pre-serra-illustrata-2026-12-27 (build 215).
- Test automatici delle regressioni e sintassi superati. Verifica visiva e installazione PWA su telefono/tablet da confermare.

## 2026-12-21 — Centro notifiche My Home (v215)
- Servizio push condiviso con Vita di Amara: calendario separato e notifiche generiche, supporto dichiarato solo dai nuovi client. Nessun cambiamento alle cure delle piante. Collaudo dei dispositivi da completare.

## 2026-12-21 — Calendario promemoria condiviso (v214)
- Scadenze unificate lato Worker/D1 con revisioni CAS; dispositivo senza notifiche può aggiornarle dopo riconciliazione Firebase. Priorità push alta, registrazioni e deduplica preservate. Collegamento recuperabile da record cloud cifrato con chiave backup NAS, senza credenziali in chiaro; autorizzazione Android resta per dispositivo. Migrazione e deploy Worker effettuati; test locali del calendario, compatibilità, deduplica e client; prova fisica su POCO/tablet da confermare.

## 2026-12-20 — Versione comune My Home (v210)
- Numero di rilascio condiviso nel footer, controllo build locale e fallback offline. Cache shell aggiornata per il nuovo client; dati, sincronizzazione, backup e notifiche invariati. Test del contratto centralizzato eseguiti; verifica su dispositivo da completare.

## 2026-12-19 — Riepilogo My Home sincronizzato (v77)
- L’anteprima in background sincronizza i record essenziali senza elaborare foto o video, mantenendo la riconciliazione conservativa esistente; invia lo stato confermato soltanto a sincronizzazione completata. Offline e profili non collegati riportano l’ultimo dato locale. Gli archivi e il formato dei backup restano invariati. Verifica Android su due dispositivi ancora necessaria.

## 2026-12-18 — Backup NAS condiviso (v76)
- Una copia attuale e una precedente per app sul NAS, condivise tra dispositivi. Invio solo dopo una sincronizzazione completata; il NAS protegge i record mancanti e le scritture concorrenti.

## 2026-12-18 — Recupero del giardino su tablet (v75)
- Sincronizzazione: importa configurazione e piante prima di eventi e foto; un singolo record in sospeso o un errore temporaneo non interrompe il recupero degli altri. Contatore della prima scansione non riparte in continuazione; numero e tipo dei record in attesa visibili, nuovo tentativo dopo 10 s. Controllo dell’identità durante le operazioni; regole di confronto, conflitti, dati e formato dei backup invariati.
- Test simulato con eventi prima delle piante, foto in errore, recupero degli altri record e successivo tentativo riuscito. Verifica Firebase reale sul tablet ancora necessaria.

## 2026-12-18 — Backup privato NAS (v74)
- Copia JSON completa nel NAS, separata per app e archivio locale/dispositivo, una al giorno quando l’app è aperta, online e i dati disponibili. Conserva le copie precedenti; attivazione con chiave dedicata di sola scrittura. Nessun cambiamento a Firebase, archivi o recupero esistente. Installazione servizio e collaudo Android da completare.

## 2026-12-18 — Verifica registrazione dei promemoria (v73)
- Il database remoto mostrava zero dispositivi registrati nonostante l'indicatore locale di attivazione; dopo una nuova attivazione è stata verificata la registrazione di un dispositivo con nove scadenze.
- Il client sincronizza il calendario subito all'apertura, prova a ricreare l'iscrizione browser assente/scaduta, ripristina il marcatore locale di profilo e distingue la conferma del server da una prova soltanto locale. Errori espliciti in Impostazioni; modalità offline e disattivazione preservate.
- Nessun cambio al worker Cloudflare, alle credenziali, ai dati delle piante o al piano gratuito. Test client/worker simulati; consegna push reale da verificare.

## 2026-12-16 — Foto originali nella serra (v72)
- Su richiesta, rimosso completamente lo scontorno automatico/manuale: la Home visualizza soltanto le foto personali intere, senza ritagli né miniature generate. Segnaposto neutro se la foto manca.
- Serra, lampade, ripiani, densità, stato, azioni, foto/zoom e cambio foto invariati. Eliminato l’editor sticker e le relative risorse e cache derivate, senza toccare alcuna foto originale.
- Aggiornati cache v72, linee guida e test; verifica su Android ancora da confermare.

## 2026-12-16 — Soltanto fotografie autentiche (v71)
- L’utente ha rifiutato i ritratti illustrati v70. Rimosso ogni ritratto inventato dalla Home e dalla cache; foto personale realmente archiviata o segnaposto neutro se manca.
- Segmentazione del soggetto U²-NetP/ONNX Runtime Web nel worker, file originali intatti, maschera alpha e ombra tridimensionale. Peso verificato SHA-256, nessuna trasmissione delle foto. Foto reale visibile subito, conservata se rete/modello o qualità maschera insufficienti. Editor e scelta foto intera disponibili; bozze automatiche cromatiche v1 ignorate.
- Cache v71, test Node del rendering, maschere, soglie, cache, regressioni e contratto worker simulato superati. Non verificata l’inferenza reale su Android o la qualità sulle fotografie dell’utente.

## 2026-12-16 — Ritratti 3D della serra (v70)
- L’utente ha segnalato ritagli automatici v69 di scarsa qualità su foto reali. Realizzati nove ritratti botanici 3D originali, ispirati a forme e colori dei vasi del suo screenshot: pothos bianco, palma in terracotta, olivo in ciotola gialla, olmo crema, pachira blu, maranta bianca, falso cipresso, dracena e Monstera adansonii. WebP trasparenti 192 px, ottimizzati e in cache.
- Il ritratto illustrato è predefinito; non applicare bozze automatiche. Ritaglio fotografico disponibile su scelta e salvataggio espliciti, ripristino del ritratto 3D dall’editor. Altre specie usano le miniature esistenti. Serra, layout, navigazione e foto originali invariati.
- Test Node e ispezione degli asset completati; resa finale Android da confermare.

## 2026-12-16 — Sticker fotografici della serra (v69)
- La serra v67 resta invariata; il vasetto generico diventa uno sticker trasparente ricavato dalla foto di profilo reale, con ombre leggere e oscillazione. Miniatura provvisoria solo in assenza di foto personale. Se il ritaglio non è valido, resta visibile la foto.
- Ritaglio stimato localmente (worker e algoritmo colore/contorni, nessun invio o generazione); editor dalla fotocamera: tocco per sfondo simile, pennello togli/ripristina, annulla, anteprima, salvataggio. Cache per account, pianta e impronta; nessuna modifica alle foto, al backup o al cloud.
- Cache offline v69, linee guida aggiornate. Test Node: segmentazione su forme e sfondi sintetici, trasparenza, fori, pennello, cache/isolamento e tutte le regressioni. Foto reali dell’utente e resa su Android da verificare.

## 2026-12-16 — Navigazione ad albero (v68)
- La Home è la radice della cronologia; i cambi di scheda riavvolgono il ramo, preservando la navigazione dei dialoghi e i dati. Quando aperta da My Home, delega i soli stati di navigazione al contenitore same-origin; rimosso il doppio Indietro di uscita. I frame di riepilogo usano una cronologia in memoria.
- Sintassi e test mirati Node sui cambi di scheda e sul reset della radice superati; prova reale Android da confermare.

## 2026-12-16 — Serra illuminata e miniature 3D (v67)
- Serra con tetto, montanti, vetri discreti e una lampada calda su ogni ripiano. Piante su miniature 3D stilizzate in vaso, 16 soggetti botanici originali (WebP trasparenti), ordinate come prima; piccoli dondolii e rispetto del movimento ridotto.
- Riconoscimento da specie/catalogo, analogie per famiglie e fallback generico; miniatura e nome aprono la scheda, fotocamera apre foto originale, zoom e caricamento. Foto personali, diario, archivio, priorità e azioni rapide invariati.
- Cache v67 comprende tutti gli asset; DESIGN.md aggiornato. Test Node e ispezione delle miniature; verifica layout sulla PWA Android ancora aperta.

## 2026-12-16 — Piccola serra (v66)
- Home con mascotte e riepiloghi uniti, strumenti illustrati, ripiani in legno e vasi di terracotta/sabbia dalle forme e tonalità variate. Foto personali e di riferimento come chiome, aloni di scadenza reali, cartellino del nome e stato, foglie con azioni rapide; animazione lieve e rispettosa del movimento ridotto.
- Vista serra a tre colonne (nove piante su tre ripiani), vista dettagliata a due; layout dinamico per piante aggiunte, rimosse e filtrate. Conservati ordine per acqua e riordino, foto/zoom/attribuzioni, ultima acqua/prossimo controllo, scadenze, annaffiatura e rinvio su terreno umido. Nessuna modifica ad archivi e servizi.
- Aggiornati DESIGN.md e cache v66. Test Node: ordine, ripiani da 0 a 14 piante, ricerca, riordino, entrambe le viste e azioni, regressioni catalogo e notifiche, sintassi. Resa fisica Android non verificata; binario Chromium non presente.

## 2026-12-16 — Rami tematici e sabbia (v65)
- Bosco e Sottobosco con superfici sabbia, crema e corteccia, accenti muschio; tema scuro caldo, identificatori delle palette, altre palette e colori delle scadenze preservati.
- Scheda con quattro rami ramificati e aloni tematici: acqua/terriccio prioritari, cure/salute, diario/ricordi, botanica/gestione; nove destinazioni e azioni conservate. Piantina parlante compatta, spiegazioni e dettagli di annaffiatura a richiesta, avvisi essenziali visibili.
- Tronchi curvi e rastremati, disposizione sfalsata, foglie colorate; coltivazione con acqua in primo piano e approfondimenti contestuali, stagioni espandibili. Catalogo raggruppato per radici, ambiente e crescita. Animazioni leggere a pause sfalsate e supporto movimento ridotto.
- Aggiornati DESIGN.md, cache v65. Test Node: 99 specie, 98 miscele, 99 stagioni, nove destinazioni, apertura dei rami e contrasto delle palette; suite promemoria e sintassi. Resa fisica Android non verificata; Chromium locale non dispone del binario richiesto.

## 2026-12-16 — Identità Bosco e albero di foglie (v64)
- Sostituite le scie tratteggiate con fusti, rami curvi solidi, foglie interattive e nervature. Albero per scheda, catalogo, cure, statistiche, impostazioni, scelta attività e compilazione; rosetta per le quattro stagioni, ramo cronologico per lo storico e rametto per il riepilogo Home. Controlli, popup, dati e ordine di lettura conservati.
- Bosco e Sottobosco (id precedente earth) ribilanciati verso muschio, salvia, verde foglia, legno chiaro e scuro; altri stili salvati, tema scuro e colori di scadenza preservati. Linee guida DESIGN.md aggiornate; cache v64.
- Sintassi e test Node sul catalogo, interazioni selettive e notifiche verificati; controlli di contrasto dei nuovi token e bilanciamento lessicale CSS. Resa su browser/PWA reali non verificata.

## 2026-12-16 — Giardino illustrato (v63)
- Filosofia Vita di Amara adattata al mondo botanico: tappe illustrate e sentieri, fumetti contestuali, aloni e microanimazioni rispettose del movimento ridotto. Home, catalogo, statistiche, impostazioni, schede, salute, storico, onboarding e moduli rivisti; attività e promemoria con selezioni illustrate e campi nativi.
- Coltivazione con quattro stagioni interattive e stagione corrente, approfondimenti di luce/temperatura/acqua/concime al tocco. Terriccio con vaso a fasce proporzionali e legenda selezionabile, senza suggerire la stratificazione reale. Palette, dati, logica di cura, servizi e funzioni esistenti preservati; cache aggiornata.
- DESIGN.md e AGENTS.md definiscono le regole permanenti. Sintassi, test Node del markup per 99 specie, interazioni selettive e suite notifiche verificati; Chromium locale non disponibile e browser cloud non raggiunge il server locale: verifica grafica, flussi completi e PWA Android/iOS ancora aperti.

## 2026-12-09 — Ritorno esplicito a My Home (v62)
- Freccia e seconda pressione di Indietro confermano direttamente l’uscita al contenitore same-origin; in apertura autonoma navigano alla dashboard. Prima pressione con avviso di 2,5 s; ripresa della navigazione annulla la conferma. Pop-up, schede, dati e gesti invariati.
- Sintassi e percorsi simulati superati; verifica Android reale e aggiornamento PWA aperti.

## 2026-12-08 — Zoom contestuale (v61)
- Blocco pinch globale; zoom interno delle foto fino a 4× e trascinamento. Swipe del diario preservato a scala normale. Sintassi helper verificata; test fisici ancora aperti.

## 2026-12-08 — Diagnostica push remota
- Normalizzato trasporto Fetch (corpo binario, lunghezza gestita dal runtime); registrazione esito HTTP e fase di errore senza dati privati. Tre casi simulati verificati. Deploy Worker personale e consegna Android da verificare.

## 2026-12-08 — Riepilogo My Home (v60)
- Riepilogo minimo in My Home (piante da controllare e annaffiature), solo iframe same-origin verificato. Nessuna modifica agli archivi. Sintassi helper verificata, test Android aperto.

## 2026-12-07 — Ritorno My Home (v57)
- Piccola freccia nell’intestazione verso My Home; dati e navigazione interna invariati. Prova Android aperta.

## 2026-12-06 — Notifiche illustrate (v56)
- Aggiunto badge monocromatico ricavato dal germoglio dell’icona My Plants; pulsanti «💧 Annaffiata» prima e «🪴 Terra ancora umida» seconda, sia in prova sia nei push reali. Icona grande invariata; aspetto finale deciso da Android. Nessun cambio alle azioni, al backend o alla configurazione. Test Node verificati; resa Android da provare. Deploy gratuito v55 e ricezione della prova locale confermati dall’utente.

## 2026-12-06 — Promemoria gratuiti (v55)
- Sostituita la predisposizione Firebase Functions (mai distribuita) con Cloudflare Workers Free e D1, configurazione personale guidata da terminale e collegamento privato in Impostazioni. Preservate azioni rapide, rinvio intelligente, promemoria e sincronizzazione Firebase preesistente. Test Node, cifratura Web Push, D1/deduplica e bundle in runtime locale verificati; deploy e notifica Android reale da verificare. Nessun piano a pagamento attivato.

## 2026-12-06 — Promemoria sul telefono (v54, predisposizione)
- Impostazione orario e opt-in; notifica di prova locale; azioni rapide «Terra ancora umida» (rinvio intelligente) e «Annaffiata», con controllo profilo, scadenza e duplicati. Preparato backend Firebase Web Push; non distribuito né attivo ad app chiusa. Sintassi e simulazioni logiche di worker, client e calendario verificate; prova Android e configurazione Firebase aperte.

## 2026-12-06 — Dimensione backup (v53)
- Indicatore del peso del backup nella scheda di sincronizzazione. Sintassi verificata; prova Android aperta.

## 2026-12-06 — Foto e aspetto nel cloud (v52)
- Foto interne sincronizzate in documenti indipendenti, copie fino a 150 KiB, impronte SHA-256 per riconciliazione, originali locali preservati; video esclusi. Aspetto e tema inclusi; profilo remoto recuperabile in archivio nuovo senza dati. Sintassi e quattro casi di confronto verificati; prova reale su due dispositivi aperta.

## 2026-12-06 — Cloud senza comandi superflui (v50)
- Stato automatico, account collegato e scaricamento backup; importazione visibile solo senza collegamento cloud. Rimossi dalla schermata i controlli manuali ridondanti; backup già configurati e dati conservati. Foto ancora locali. Sintassi verificata.

## 2026-12-06 — Sincronizzazione essenziale (v48)
- Stato cloud e unico comando principale; backup completo, file automatico, disconnessione e ripristino nelle opzioni avanzate chiuse. Nessun cambio ai dati o al motore. Sintassi verificata.

## 2026-12-06 — Cloud e condivisione backup (v47)
- Collegamento Google opt-in, sincronizzazione per record con confronto a tre vie e conflitti non sovrascritti; media esclusi dal cloud, backup completo condivisibile. Cache aggiornata.
- Verificati sintassi e sei casi di riconciliazione/filtraggio; test end-to-end Firebase e Android su due dispositivi ancora da effettuare.

## 2026-12-06 — Sincronizzazione e sicurezza (v46)
- Unificati backup e protezione dati; azione principale di aggiornamento del file, stato e ultimo salvataggio, opzioni avanzate separate. Nessuna modifica allo schema o al ripristino; non è ancora sincronizzazione cloud bidirezionale.
- Sintassi JavaScript verificata; prova su Android aperta.

## 2026-12-05 — v45
- Indietro ripercorre schede e pop-up, ripristinando bozze, allegati, filtri e scorrimento. I tocchi sulla barra aprono la schermata iniziale della scheda, anche se è già selezionata.
- Alla fine della cronologia compare «Tocca di nuovo Indietro per chiudere l’app». Una seconda pressione entro 2,5 secondi lascia proseguire il browser. Riferimento: Vita di Amara, commit `10934b2`.
- File: `index.html`, `profiles-v21.js`, `share-photos.js`, `sw.js`. Verificati in Chromium con viewport mobile il ripristino di pop-up sovrapposti, bozza, allegato, scorrimento e filtro, il reset delle schede, la chiusura del dialogo e il doppio Indietro con scadenza dell’avviso. Verifica nella PWA installata su Android aperta.

## 2026-12-05 — v44
- «Terra umida» suggerisce la data di controllo usando le osservazioni di umido e secco della pianta nella stessa stagione. Con pochi dati usa la cadenza personalizzata, stagionale o impostata. Il suggerimento si conferma con un tocco e resta disponibile la scelta manuale.
- File: `index.html`, `sw.js`. Verificati in Node sintassi, intervallo di riferimento, storico stagionale, esclusione dei dati ambigui e limiti. Verifica visiva su Android aperta.

## 2026-12-05 — v43
- Nelle card del giardino, foto e nome aprono la scheda della pianta. La lente separata ingrandisce la foto e «Terra umida» apre la scelta del rinvio accanto ad «Annaffia».
- File: `index.html`, `cute-theme.css`, `sw.js`. Verificati in Node sintassi e azioni nel markup per foto personale, di riferimento e assente. Verifica visiva su Android aperta.

## 2026-12-05 — v42
- Dalla scheda e dalle scadenze, «Terriccio ancora umido» registra il controllo e rinvia il promemoria dell’acqua di 1, 2, 3, 7 giorni o di un intervallo personalizzato. Un’annaffiatura successiva ripristina la cadenza normale.
- File: `index.html`, `sw.js`. Verificati in Node sintassi, rinvio, ripetizione, scadenze, indipendenza tra piante e ritorno alla cadenza ordinaria dopo l’annaffiatura. Verifica visiva e su PWA Android aperta.

## 2026-12-04 — v41
- Cerca apre una finestra centrata con risultati selezionabili e filtro della Home.
- L’aggiunta di una pianta propone scelte illustrate e apre un gruppo di campi per volta; usa lo stesso salvataggio locale e mantiene l’aggiunta dal catalogo.
- Il catalogo mostra quattro schede per riga. Aggiornata la versione della cache PWA.
- File: `index.html`, `cute-theme.css`, `sw.js`. Verificati in Chromium apertura e chiusura del popup, ricerca e filtro, creazione e salvataggio locale, aggiunta dal catalogo precompilata, tema scuro e griglia a 320/360/800 px. Verifica PWA Android aperta.

## 2026-12-04 — baseline documentale
Ultimi commit osservati (messaggi GitHub, non attestazione di test):
- `54493c7` Open plant detail topics in independent illustrated popups (v40)
- `b31487b` Add Italian plant health guidance, two ranked hypotheses and visual secondary pages (v39)
- `2d0e471` Make home a visual garden with animated mascot, compact tools and care celebrations (v38)
- `cb9c6e7` Extend illustrated cute botanical style across My Plants (v37)
- `da0ff7a` Make home summary compact and interactive with illustrated icons (v36)
- `d9bf35a` Learn individual watering reminder cadence from consistent seasonal history (v35)
- `4a891c7` Add garden briefing and personalized plant conversation topics (v34)
- `98da0a7` Color plant cards by urgency and add configurable care reminders (v33)
- Predisposta documentazione di continuità, senza modifiche al codice applicativo.
Per lo storico completo consultare Git. Aggiungere nuove voci sintetiche con data, modifiche, file e test.
