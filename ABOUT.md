# O projekte

*Study Forge AI* je hackathon‑štýlová full‑stack aplikácia, ktorá umožňuje študentom nahrať študijný materiál (PDF, DOCX, obyčajný text atď.) a získať z neho AI‑generované zhrnutia. Nápad vznikol z každodennej frustrácie pri prezeraní dlhých prednáškových poznámok alebo učebníc – chceme „jedným kliknutím“ premeniť surový materiál na stručné poznámky.

*Study Forge AI* bola vyvinutá tímom **Kofistack**.

### Čo som sa naučil

| Oblasť | Získané poznatky |
|--------|-------------------|
| **Spring Boot (Java 17)** | Vytváranie REST endpointov, spracovanie multipart uploadov, zabezpečenie trás pomocou JWT a prepojenie JPA repozitárov pre entity `User`, `Summary` a `StudyMaterial`. |
| **Manipulácia so súbormi** | Validácia veľkosti a prípony, ukladanie súborov pod UUID názvom a extrakcia textu z PDF/DOCX/PPTX pomocou PDFBox a Apache POI. |
| **Integrácia AI** | Volanie OpenAI‑kompatibilného API (PERUN) z `AiService`, návrh promptov (`GameGeneratorService`) a spracovanie asynchrónneho stavu (`REQUESTED`, `PENDING`, `DONE`, `FAILED`). |
| **React + Vite** | Používanie hookov (`useAiContent`), manažment UI pre nahrávanie súborov a tvorba interaktívnych „herných“ módov (Escape Room, Memory a pod.), ktoré používajú generované zhrnutia. |
| **DevOps** | Externalizácia tajomstiev v `.env`, nastavenie Gradle a npm skriptov pre plynulý vývojársky workflow. |
| **Testovanie** | Vytvorenie HTTP‑client test súborov (`src/test/http/*.http`) a základného JUnit testu na overenie REST vrstvy. |

### Ako bol projekt postavený

1. **Backend** – Začali sme s typickým Spring Boot projektom, pridali som JPA entity (`UserEntity`, `SummaryEntity`, `StudyMaterialEntity`) a enum `SummaryState`.
2. **Služba pre súbory** – Implementovali sme `FileStorageService` na ukladanie uploadov a `TextExtractionService` na získanie čistého textu z rôznych formátov dokumentov.
3. **AI vrstva** – `AiService` vytvára prompt, odosiela extrahovaný text na PERUN endpoint a ukladá výsledné zhrnutie. Endpoint `/ai/status` vracia informáciu o konfigurácii.
4. **Frontend** – Scaffold pomocou Vite + React, vytvorené opakujúce sa UI komponenty (auth layout, protected routes, file uploader). Priečinok *modes* obsahuje herné rozhrania, ktoré načítavajú AI obsah cez `lib/ai.js`.
5. **Databáza** – Schéma definovaná v `database/init.sql`, migrovaná PostgreSQL a prepojená cez Spring Data repozitáre.

### Prekonané výzvy

* **Robustná extrakcia textu** – PDF často obsahujú obrázky alebo komplikované rozloženie; preto sme implementovali jednoduchý text‑extraction pipeline a pridali sme „fallback“ (ukážkové otázky), keď extrakcia zlyhá.
* **Prompt inžinierstvo** – Navrhovanie promptov, ktoré vedú k stručným a presným zhrnutiam si vyžadovalo niekoľko iterácií a zavedenie “herného” módu na formovanie výstupu LLM.
* **CORS a JWT** – Synchronizácia CORS nastavení a šírenie JWT medzi Spring backendom a Vite frontendom si vyžadovalo precíznu konfiguráciu `application.properties` aj proxy serveru Vite.
* **Synchronizácia stavu** – UI muselo odrážať asynchrónne spracovanie AI; riešili sme to pomocou hooku s pollingom, ktorý číta enum `request_status` a v reálnom čase aktualizuje UI.

**Zhrnutie** – *Study Forge AI* poskytuje kompletný postup: registrácia používateľa, nahranie materiálu, generovanie AI‑zhrnutia a interaktívne vzdelávacie hry. Projekt prehĺbil naše znalosti ekosystému Java‑Spring, moderného React vývoja a integrácie LLM, pričom časové obmedzenia hackathonu nás prinútili dodať funkčný a nasaditeľný produkt v krátkom čase.