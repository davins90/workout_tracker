# Progress Tracking: Workout Tracker (workout-tracker-uexmt)

## 📌 Panoramica del Progetto
Applicazione web moderna per il tracciamento degli allenamenti, progressioni di carico e routine fitness (Scheda A, Scheda B, Grafici, Backup).

---

## 🚀 Stato Attuale (aggiornato al 23/10/2026)
- [x] **Programma**: due schede full-body con focus sulla parte alta (A e B, circa 55 minuti, 2 sedute a settimana), con superserie solo tra attrezzi vicini. Definite in `src/lib/workout-data.ts`. Rivista il 31/10/2026: a settimana petto 10 serie, dorso 11 (più 3 di face pull), alzate 7, bicipiti/avambracci 8, tricipiti 6, gambe al minimo per scelta. Nella B c'è anche la lat machine presa neutra e, facoltative, 2 serie di croci (pec deck, cavi o manubri) per salire a 12 serie di petto quando c'è tempo. Rivista di nuovo il 06/11/2026, dopo le prime due sedute (A circa 55 min, B circa 65 min con le croci): le croci diventano fisse (in palestra si fanno alla Pectoral Technogym), il pulley passa a 3 serie, i recuperi della B scendono (chest press e pulley 75", Romanian deadlift 90"). Ora a settimana: petto 12 serie, dorso 10. Durata stimata di entrambe le schede: circa 55 minuti. Nella A aggiunte 2 serie di curl al polso, subito dopo la coppia face pull + pushdown (manubrio vicino ai cavi).
- [x] **Stack Tecnologico**:
  - **Frontend/Backend:** Next.js 16.4.6 + React 19 (App Router, `src/app/page.tsx`, `src/app/api/workout/route.ts`).
  - **UI/Styling:** Tailwind CSS, Radix UI (`src/components/ui/`), Lucide React.
  - **Componenti Chiave:** `WorkoutExerciseCard.tsx`, `FloatingRestTimer.tsx`, `ProgressCharts.tsx`, `SyncSettings.tsx`.
  - **Logica dati:** `src/lib/history.ts` (validazione e unione dello storico), test in `tests/history.test.mjs`.
- [x] **Funzioni**: kg e ripetizioni per serie precaricati dall'ultima seduta della stessa scheda (dal 30/11/2026; se non c'è storico, ripetizioni in cima al range); i valori precaricati si salvano solo quando la serie viene spuntata o le ripetizioni modificate, salvataggio automatico, varianti con storico separato (si apre l'ultima usata), riquadro "ultimo allenamento" con la scheda di oggi, scheda aperta salvata per tutto il giorno, suggerimento di progressione adatto anche alla piramide (30/12/2026: "+1 rip." su una delle serie più pesanti dopo due sedute uguali; "+kg" solo sulle serie più pesanti quando arrivano in cima al range, con il salto più piccolo già usato per quell'esercizio), durata media reale per scheda (dal primo all'ultimo salvataggio), pulsante "Inizia allenamento" con media dall'inizio a parte (campi `startTs` e `sessionStart` nello storico, 30/11/2026), timer di recupero, grafici, backup JSON.
- [x] **Produzione Live**: Cloud Run in `europe-west8`, progetto `workout-tracker-uexmt`: [`https://workout-tracker-746817612779.europe-west8.run.app/`](https://workout-tracker-746817612779.europe-west8.run.app/).
- [x] **Accesso**: Identity-Aware Proxy con login Google; autorizzato solo `daniele.davino12@gmail.com`. Client OAuth personalizzato (file in `~/.keys/workout-tracker-iap-oauth.json`, fuori dal repository). Codice di accesso di riserva nel secret `workout-access-code`.
- [x] **Dati**: bucket `workout-tracker-uexmt-data` (europe-west8, versioning attivo), file `data/workout_history.json`.
- [x] **Deploy**: GitHub Actions a ogni push su `main` (typecheck, test, build, poi deploy), autenticazione con Workload Identity Federation, nessuna chiave salvata.
- [x] **App installabile (PWA, 19/10/2026)**: manifest, icone e service worker (`public/sw.js`). Si installa da Chrome sul telefono con "Installa app". Il service worker salva la pagina e i file della build, così l'app si apre anche con poco segnale; non salva mai l'API né i passaggi del login. Quando il login Google scade, l'API riceve 401 da IAP (grazie all'header `X-Requested-With`) e l'app mostra il pulsante "Riaccedi", che fa partire un login nuovo da `/`. Così si evita l'errore IAP 9, che nasce quando un login lasciato a metà viene ripreso dopo più di 10 minuti.
  - **Installata sul telefono il 23/10/2026** (Android, Chrome, "Installa app"). Verificato nei log di Cloud Run: manifest, `sw.js`, icona maskable e `/api/workout` rispondono 200 anche dietro IAP. Da ora l'app si apre dall'icona.
- [x] **Archivio Prototipo**: il vecchio codice Streamlit è in `old_streamlit_prototype/`.

---

## 📋 Prossimi Passi (To-Do)
- [x] Commit e push del codice Next.js su GitHub.
- [x] CI/CD GitHub Actions con controlli (typecheck, test, build) e deploy su Cloud Run.
- [x] API protetta da codice di accesso, sincronizzazione con unione dei dati, registrazione delle ripetizioni.
- [x] Login con Google tramite IAP (client OAuth personalizzato), accesso pubblico chiuso.
- [x] App installabile (PWA) con pulsante "Riaccedi"; installata e verificata sul telefono il 23/10/2026.
- [x] Eliminato il vecchio backend Firebase App Hosting `studio` (us-central1) il 20/11/2026.
- [ ] Decidere se eliminare il vecchio bucket `ai-studio-bucket-746817612779-us-west1` (dati già migrati; contiene anche un archivio di build di AI Studio di marzo 2026).
- [x] Aggiornato a Next.js 16.4.6 + React 19, immagine Node 24, `npm audit` a zero (20/11/2026, revisione 00017).
- [ ] Pianificare la migrazione del servizio Cloud Run su `dani-lab-507314` (quando vorrai consolidare i progetti).
