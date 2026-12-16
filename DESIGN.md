# My Plants — Linee guida grafiche e interattive

## Filosofia: un piccolo giardino da esplorare
My Plants deve sembrare un giardino vivo, non un gestionale o un manuale. Un bambino deve poter riconoscere le azioni principali dalla loro illustrazione e da una breve etichetta. Il testo specialistico non va eliminato: si legge quando si sceglie un argomento, in un fumetto, in una scheda dedicata o in un approfondimento.

Riferimento autorizzato: **Vita di Amara**, repository Nenes92/amara, in particolare la composizione illustrata della zampa, le animazioni amara-bounce/amara-wiggle, i fumetti amaraGuideButton/showAmaraGuide, i percorsi settingsTrailArt e la cronologia eventTrail. My Plants riprende la grammatica (icone, aloni, fumetti), non i simboli né le scie del cane: germogli, foglie, sole, gocce, vasi, radici e stagioni sono i suoi protagonisti.

## Regole obbligatorie
- Interfaccia italiana, mobile-first, chiara anche a 320 px. Il tema di riferimento è **Bosco**, con verde muschio e foglia dominanti, superfici salvia/crema vegetale e legno/marrone chiaro e scuro riservati a tronchi, rami, radici, vasi e dettagli. La variante preesistente Terra (id earth) diventa **Sottobosco**, verde muschio caldo; mantenere gli identificatori di profilo e le altre palette e il tema scuro. Usare i token esistenti --paper, --bg, --ink, --mut, --green, --light, --line, --care-accent e --care-tint. Non cambiare il significato verde/giallo/rosso delle scadenze. Accompagnare il colore con una parola o un simbolo.
- Icona illustrata grande (indicativamente 40–64 px) + etichetta breve nelle tappe. Riutilizzare cute-icons.js; aggiungere nuovi soggetti alla stessa libreria. Le foto personali e quelle botaniche restano vere foto, non vengono sostituite da disegni.
- Preferire **alberi, fusti con foglie interattive, ramificazioni, rosette vegetali, bolle, vasi** alle griglie di rettangoli ripetitivi. Le foglie devono costituire i bersagli delle azioni, non essere solo decorazioni a margine. Non riutilizzare scie tratteggiate, anelli di percorso o tracce da passeggiata di Amara. La composizione deve avere un fusto o ramo riconoscibile e nervature vegetali, con colori coerenti. I fiori sono un accento occasionale, non il motivo dominante. Elementi naturali discreti, non ostacoli alla lettura. Le griglie di fotografie e i grafici con dati rimangono griglie quando sono il modo più leggibile di mostrare informazioni reali.
- Gerarchia: stato e azione che serve ora → esplorazione → approfondimenti. Non ripetere una descrizione già incorporata nel titolo; non nascondere scadenze, conferme distruttive, errori, avvisi importanti o informazioni indispensabili per agire in sicurezza.
- Aggiungere piccoli punti interrogativi presso funzioni non ovvie; gardenHelp(key) e gardenHelpCopy in index.html sono il modello. Il fumetto deve essere specifico, breve e chiudibile con X, tocco fuori e Indietro usando showAppModal/closeAppModal. Niente tooltip indispensabili accessibili solo al passaggio del mouse.
- Un tocco su un'icona deve avere un esito reale (aprire, selezionare, filtrare, mostrare informazioni); non far passare una decorazione per un pulsante. Mantenere focus visibile, nomi accessibili, aree di tocco comode e tastiera; usare aria-expanded/aria-pressed/aria-current dove pertinenti.
- Animazioni leggere: piccoli dondolii, pop all'apertura, aloni di priorità o selezione. Non animare tutta la schermata simultaneamente, non spostare i bersagli mentre l'utente interagisce. Rispettare prefers-reduced-motion. Le animazioni non devono suggerire dati o esiti non reali.
- La rappresentazione grafica deve essere fedele ai dati. Il vaso è una visualizzazione delle percentuali, non una tecnica di stratificazione; non inventare proporzioni per ricette senza dati. Il termometro mostra indicazioni della specie, non una misurazione reale. Non confondere promemoria di controllo con obbligo di annaffiare.
- Non convertire i controlli reali (password, date, quantità, immagini, backup) in giocattoli ambigui: mantenerli standard e leggibili, suddividendoli in tappe e rivelandoli quando servono. Preservare etichette, convalida, messaggi, salvataggio, conferme, stato e cronologia.

## Applicazione per schermata
- **Home:** mascotte e fumetto, riepiloghi illustrati come un rametto a tre foglie, azioni rapide e foto delle piante in primo piano; lo stato della prossima cura è sempre visibile. Vista compatta a tre colonne, dettagli a due colonne e ricercabilità conservati.
- **Scheda pianta:** albero a nove foglie illustrate, con aloni selettivi e popup indipendenti. Le azioni per annaffiare, rimandare, registrare e modificare restano immediate.
- **Coltivazione:** gardenExplorer con fusto e foglie per sole, temperatura, acqua e concime; rosetta di quattro foglie per primavera, estate, autunno e inverno, con stagione corrente riconoscibile. Una sola spiegazione aperta alla volta; non duplicare le formule di cura.
- **Schede botaniche / catalogo:** foto e rami tematici per luce, acqua, temperatura, miscela, rinvaso, concimazione, potatura e filatura quando prevista. Fonti e consigli completi nel relativo approfondimento.
- **Terriccio:** disegno del vaso in sezione, bande proporzionali ai dati e legenda interattiva; ricetta consigliata e terriccio realmente usato distinti. Informazioni senza percentuali leggibili, non trasformate in grafici inventati.
- **Cure:** foglie con colori di priorità coerenti e scadenza leggibile; tocco apre la relativa impostazione. I campi di data/ripetizione rimangono nativi.
- **Storico e foto:** fusto cronologico con foglie-evento con date, simboli e fumetti; azioni modifica/elimina accessibili. Foto in griglia, ingrandimento, swipe e zoom contestuale invariati.
- **Statistiche:** filtri sui rami con conteggi in evidenza; calendario leggibile e interattivo preservato. Non sacrificare precisione dei dati per decorazioni.
- **Salute:** mascotte e fumetto, istruzioni essenziali, scelta foto e risultato a richiesta; mantenere avvertenze, fonti, limiti del servizio e massimo due ipotesi.
- **Aggiunta/modifica, attività e onboarding:** scelte illustrate prima dei campi, conferma chiara e nessuna perdita di bozza.
- **Impostazioni:** albero con foglie per i gruppi di opzioni; account, sincronizzazione, backup, notifiche e sicurezza mantengono le operazioni esistenti.

## Componenti botanici riutilizzabili (v64)
- botanical-tree: fusto centrale, rami solidi per coppie di foglie, ultimo nodo dispari centrato; mantiene l’ordine DOM e cresce con contenuti e larghezze. Le foglie contengono l’icona funzionale con etichetta e dato essenziale.
- botanical-rosette: quattro foglie attorno a un germoglio; stagioni in ordine di lettura e stagione attuale distinta.
- botanical-settings: albero di accordion nativi con pannelli aperti a larghezza intera; botanical-vine: ramo cronologico; rametto a tre foglie per i riepiloghi in Home.
- I token --botanic-moss, --botanic-sage, --botanic-stem, --botanic-bark, --botanic-bark-light, --botanic-leaf e --botanic-vein sono in cute-theme.css. Non cambiare i colori semantici di urgenza o i dati dei grafici. Gli elementi decorativi sono CSS, non controlli o hitbox, e non intercettano il tocco.

## Checklist prima di un nuovo rilascio
1. Il motivo è davvero botanico, non una scia? Le azioni importanti sono riconoscibili in entrambi i temi e a schermo stretto? Il colore non è l'unico indicatore?
2. Il testo secondario è accessibile con un gesto semplice? I dettagli continuano a funzionare anche con tastiera, back e movimento ridotto?
3. La grafica è fedele ai dati? Le fotografie e lo storico non sono stati alterati?
4. Le informazioni non si sovrappongono, i bersagli non si spostano, i popup si chiudono come prima?
5. Sono conservati account, dati, backup, notifiche, sincronizzazione, gestione offline e zoom contestuale?
6. Testare sintassi, regressioni dei dati e interazioni coinvolte. Specificare i test non effettuati; verifica finale sulla PWA installata nei due temi.
