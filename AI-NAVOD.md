# AI v StudyForge (PERUN)

## Čo pribudlo
Backend:
- `services/TextExtractionService.java` – číta text z PDF, DOCX, PPTX a textových súborov
- `services/AiService.java` – volá PERUN (OpenAI-kompatibilné API), kľúč berie z `.env`
- `services/GameGeneratorService.java` – zadania (prompty) pre jednotlivé hry
- `controllers/AiController.java` – `POST /ai/generate` (files + mode), `GET /ai/status`
- `build.gradle` – pridané knižnice PDFBox a Apache POI
- `application.properties` – nastavenia AI, `/ai/generate` povolené bez prihlásenia
- `.gitignore` – pridaný `.env`

Frontend (`frontend/src`):
- `lib/ai.js` – volanie backendu + hook `useAiContent`
- `modes/ui.jsx`, `modes/modes.css` – načítavacia obrazovka a pruh „Vygenerované AI“
- `modes/EscapeRoom.jsx` (Únikovka), `modes/Memory.jsx` (Pexeso),
  `modes/MaterialModes.jsx` (Debata, Hádaj pojem, Spoj dvojice, Doplň slajd)

## Spustenie
1. V koreni projektu `kofistack` vytvor súbor `.env` (podľa `.env.example`) a vlož kľúč:
   `PERUN_API_KEY=sk-...`
2. V IntelliJ: Gradle → Reload All Projects (stiahnu sa nové knižnice).
3. Spusti backend. Kontrola: http://localhost:8090/ai/status → `{"configured":true}`
4. Spusti frontend (`npm run dev`), nahraj k predmetu PDF do záložky Materiály a otvor hru.

Ak AI zlyhá, hra sa spustí s ukážkovými otázkami a hore ukáže dôvod.
