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
