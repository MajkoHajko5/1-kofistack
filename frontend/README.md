# StudyForge AI – frontend (úvod, prihlásenie, registrácia)

React + Vite + PrimeReact + PrimeIcons.

## Spustenie
```bash
npm install
npm run dev
```
Potom otvor adresu, ktorú vypíše terminál (zvyčajne http://localhost:5173).

## Stránky
| Cesta | Súbor | Popis |
|---|---|---|
| `/` | `src/pages/Landing.jsx` | Úvodná stránka |
| `/prihlasenie` | `src/pages/Login.jsx` | Prihlásenie |
| `/registracia` | `src/pages/Register.jsx` | Registrácia (študent / učiteľ) |
| `/app` | `src/pages/Dashboard.jsx` | Dočasná stránka po prihlásení |

Prihlásenie a registrácia sú zatiaľ **demo** (bez backendu). Formuláre majú validáciu
a po odoslaní presmerujú na `/app`. Backend sa pripojí v `onSubmit` funkciách.

## Farby
- Primárna: indigo `#6366F1` → fialová `#8B5CF6` (gradient)
- Akcent: jantárová `#F59E0B` – len na hlavné CTA a odmeny
- Úspech `#10B981`, chyba `#EF4444`

Všetky premenné sú na začiatku `src/styles.css`.
