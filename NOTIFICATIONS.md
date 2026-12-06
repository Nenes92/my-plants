# Attivazione delle notifiche My Plants (v54)

**Stato:** codice predisposto, non ancora pubblicato su Firebase. La notifica locale di prova non necessita del server e non registra cure. Le notifiche ad app chiusa richiedono attivazione esplicita del backend e possono comportare costi. Usare le impostazioni di My Plants, non installare una seconda app.

## Prima del deploy
- Verificare progetto Firebase condiviso `my-home-bfc89`, accesso amministrativo e piano Blaze; non abilitare fatturazione senza autorizzazione. Controllare preventivo, quote e budget. Cloud Scheduler esegue il controllo ogni 30 minuti; la singola finestra di invio dura un’ora.
- Verificare che le regole Firestore esistenti impediscano qualunque accesso diretto client alla raccolta top-level `myPlantsPushDevices` (Admin SDK soltanto). Non sovrascrivere le regole usate da Amara/My Home/Plants. Una regola permissiva concorrente non è annullata da un deny specifico.
- In un checkout locale, creare una coppia VAPID con `npx web-push generate-vapid-keys --json`; salvare il JSON come segreto `MY_PLANTS_VAPID` via `firebase functions:secrets:set MY_PLANTS_VAPID --project my-home-bfc89`. Mai salvare la chiave privata nel repository. Conservare la stessa coppia per mantenere le iscrizioni.
- Installare le dipendenze sotto `functions/` con npm. Distribuire **solo** il codebase `my-plants-reminders` con `firebase deploy --only functions:my-plants-reminders --project my-home-bfc89`; controllare che non siano coinvolte funzioni di altre app.
- La funzione callable `myPlantsPush` accetta solo autenticazione email verificata; limita a cinque dispositivi per UID, controlla input e provider push. La funzione programmata `myPlantsPushTick` usa il calendario locale e raggruppa le cure in un avviso per pianta/giorno. Iscrizioni inattive oltre 90 giorni eliminate. Non ci sono nuove regole client o credenziali incorporate.

## Verifica sul telefono
1. Aggiornare la PWA e aprire Impostazioni → Promemoria sul telefono → Prova notifica. Espandere la notifica e provare le azioni: non modificano i dati.
2. Collegare lo stesso account Google alla sincronizzazione; scegliere l’orario, attivare le notifiche e consentire le notifiche Android. Chiudere My Plants.
3. Alla prossima scadenza, espandere l’avviso: «Terra ancora umida» apre/focalizza l’app per registrare il controllo e rinviare in base allo storico; «Annaffiata» registra senza duplicare. Un tocco sul corpo apre la scheda. Se Android non offre le azioni, aprire la pianta e usare i comandi esistenti.
4. Verificare che il prossimo controllo e lo storico siano aggiornati e che l’avviso non ripeta la stessa pianta nello stesso giorno; provare concime, potatura e rinvaso. Controllare anche disattivazione e uscita dal profilo.

## Limiti
I promemoria derivano dall’ultimo calendario ricevuto dall’app mentre è online; cambiamenti offline o su un altro dispositivo non arrivano al server finché l’app che invia quel calendario non si aggiorna. L’orario è indicativo: scheduler, rete e browser possono ritardare la consegna. Non c’è scrittura diretta dello storico dal worker, per conservare isolamento del profilo e regole del diario. Le notifiche sono per dispositivo, non un servizio condiviso multiutente automatico.
