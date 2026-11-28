
import { useEffect, useMemo, useState } from 'react';
import { Button } from 'primereact/button';
import { InputTextarea } from 'primereact/inputtextarea';
import { InputText } from 'primereact/inputtext';
import { CodeView, Bubble, ScoreRing, Steps, Panel, DemoNote, normalize } from './ui.jsx';


const DEMO_CODE = `import java.util.HashSet;
import java.util.Scanner;
import java.util.Set;

public class Hangman {
    private static final int MAX_MISTAKES = 6;
    private final String word;
    private final Set<Character> guessed = new HashSet<>();
    private int mistakes = 0;

    public Hangman(String word) {
        this.word = word.toLowerCase();
    }

    public boolean guess(char letter) {
        letter = Character.toLowerCase(letter);
        if (guessed.contains(letter)) {
            return false;
        }
        guessed.add(letter);
        if (word.indexOf(letter) < 0) {
            mistakes++;
            return false;
        }
        return true;
    }

    public String mask() {
        StringBuilder sb = new StringBuilder();
        for (char c : word.toCharArray()) {
            sb.append(guessed.contains(c) ? c : '_');
        }
        return sb.toString();
    }

    public boolean isLost() {
        return mistakes >= MAX_MISTAKES;
    }
}`;


function useCode(files) {
  const [state, setState] = useState({ code: DEMO_CODE, name: 'Hangman.java', demo: true });
  useEffect(() => {
    const f = files[0];
    if (!f?.blob) return;
    f.blob.text().then((text) => setState({ code: text.slice(0, 20000), name: f.name, demo: false }));
  }, [files]);
  return state;
}

const langOf = (name) => {
  const ext = name.split('.').pop().toLowerCase();
  return { java: 'Java', py: 'Python', js: 'JavaScript', jsx: 'React', ts: 'TypeScript', tsx: 'React TS', c: 'C', cpp: 'C++', cs: 'C#', kt: 'Kotlin' }[ext] || ext.toUpperCase();
};


function buildQuestions(code) {
  const rules = [
    [/HashSet|HashMap|ArrayList|List<|Set<|Map<|dict\(|\[\]/, 'Prečo si tu zvolil práve túto dátovú štruktúru? Akú inú by si mohol použiť a čo by sa zmenilo?', 'Dátové štruktúry'],
    [/\bfor\b|\bwhile\b/, 'Vysvetli, čo robí tento cyklus a kedy skončí. Čo sa stane pri prázdnom vstupe?', 'Cykly a okrajové prípady'],
    [/\bif\b/, 'Akú situáciu ošetruje táto podmienka? Existuje vstup, ktorý ňou prekĺzne?', 'Podmienky'],
    [/static|final/, 'Prečo je tento prvok static alebo final? Čo by sa zmenilo, keby nebol?', 'Modifikátory'],
    [/(public|private|def)\s+[\w<>[\]]+\s*\w*\s*\(/, 'Akú zodpovednosť má táto metóda? Prečo je to samostatná metóda?', 'Návrh metód'],
  ];
  const lines = code.split('\n');
  const qs = [];
  rules.forEach(([re, text, area]) => {
    const idx = lines.findIndex((l) => re.test(l));
    if (idx >= 0) qs.push({ line: idx + 1, text, area });
  });
  if (qs.length < 3) qs.push({ line: null, text: 'Ako by si otestoval, že program funguje správne?', area: 'Testovanie' });
  return qs.slice(0, 5);
}

export function CodeDefense({ files }) {
  const { code, name, demo } = useCode(files);
  const questions = useMemo(() => buildQuestions(code), [code]);
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState('');
  const [history, setHistory] = useState([]); // {q, a, level}
  const done = step >= questions.length;
  const q = questions[step];

  const submit = () => {
    const level = answer.length > 80 ? 'good' : answer.length > 25 ? 'ok' : 'weak';
    setHistory([...history, { q, a: answer, level }]);
    setAnswer('');
    setStep(step + 1);
  };

  const score = history.length
    ? Math.round(history.reduce((s, h) => s + (h.level === 'good' ? 100 : h.level === 'ok' ? 65 : 25), 0) / history.length)
    : 0;
  const feedback = {
    good: 'Výborne. Odpoveď sedí s tým, čo kód naozaj robí.',
    ok: 'Smer je dobrý, ale chýba konkrétny dôvod alebo príklad.',
    weak: 'Tu si neistý. Pozri sa ešte raz na zvýraznený riadok.',
  };

  return (
    <div className="m-layout m-layout--split">
      <CodeView
        code={code}
        title={name}
        lang={langOf(name)}
        highlightLines={q?.line ? [q.line] : []}
        scrollTo={q?.line}
        maxHeight={560}
      />

      <Panel title="Obhajoba" icon="pi pi-comments" className="defense-chat"
        actions={!done && <span className="pill">Otázka {step + 1} / {questions.length}</span>}>
        {demo && <DemoNote>Ukážka na kóde Hangman.java. Nahraj vlastný kód v záložke Kód.</DemoNote>}

        <div className="chat-scroll">
          <Bubble from="ai" name="Vyučujúci (AI)">
            Dobrý deň. Prejdeme si spolu tvoj kód <code>{name}</code>. Odpovedaj vlastnými slovami.
          </Bubble>
          {history.map((h, i) => (
            <div key={i} className="chat-group">
              <Bubble from="ai">{h.q.line && <span className="line-ref">riadok {h.q.line}</span>} {h.q.text}</Bubble>
              <Bubble from="me">{h.a || <em>(bez odpovede)</em>}</Bubble>
              <Bubble from="ai" tone={h.level}>{feedback[h.level]}</Bubble>
            </div>
          ))}
          {!done && (
            <Bubble from="ai">
              {q.line && <span className="line-ref">riadok {q.line}</span>} {q.text}
            </Bubble>
          )}
        </div>

        {!done ? (
          <div className="answer-box">
            <InputTextarea
              autoResize rows={3} value={answer} onChange={(e) => setAnswer(e.target.value)}
              placeholder="Napíš odpoveď… (napr. HashSet som použil, lebo…)"
            />
            <div className="answer-box__actions">
              <Button label="Neviem" text severity="secondary" onClick={submit} />
              <Button label="Odoslať" icon="pi pi-send" className="btn-primary" onClick={submit} />
            </div>
          </div>
        ) : (
          <div className="report">
            <div className="report__top">
              <ScoreRing value={score} label="pochopenie" />
              <div>
                <h4>{score >= 75 ? 'Na obhajobu si pripravený' : score >= 50 ? 'Skoro to máš' : 'Ešte treba potrénovať'}</h4>
                <p>Takto rozumieš jednotlivým častiam svojho kódu:</p>
              </div>
            </div>
            <ul className="area-list">
              {history.map((h, i) => (
                <li key={i} className={`area-list__item is-${h.level}`}>
                  <span>{h.q.area}</span>
                  <span className="area-list__bar"><span style={{ width: h.level === 'good' ? '95%' : h.level === 'ok' ? '62%' : '25%' }} /></span>
                </li>
              ))}
            </ul>
            <Button label="Skúsiť znova" icon="pi pi-refresh" outlined onClick={() => { setStep(0); setHistory([]); }} />
          </div>
        )}
      </Panel>
    </div>
  );
}


function splitBlocks(code) {
  const lines = code.split('\n');
  const blocks = [];
  let cur = [];
  let start = 1;
  lines.forEach((l, i) => {
    if (l.trim() === '') {
      if (cur.length >= 3) blocks.push({ start, code: cur.join('\n') });
      cur = [];
      start = i + 2;
    } else cur.push(l);
  });
  if (cur.length >= 3) blocks.push({ start, code: cur.join('\n') });
  return blocks.slice(0, 3).map((b) => ({ ...b, code: b.code.split('\n').slice(0, 12).join('\n') }));
}

function describeBlock(code) {
  const parts = [];
  const m = code.match(/(?:public|private|def)\s+[\w<>[\]]*\s*(\w+)\s*\(/);
  if (m) parts.push(`Definuje metódu ${m[1]}().`);
  if (/\bfor\b|\bwhile\b/.test(code)) parts.push('Prechádza prvky v cykle a pri každom niečo vykoná.');
  if (/\bif\b/.test(code)) parts.push('Podmienkou rozhoduje, ktorá vetva sa vykoná.');
  if (/return/.test(code)) parts.push('Výsledok vracia volajúcemu.');
  if (/new\s+\w+/.test(code)) parts.push('Vytvára nový objekt.');
  return parts.join(' ') || 'Deklaruje premenné a pripravuje dáta pre ďalšiu časť programu.';
}

export function ThinkingMirror({ files }) {
  const { code, name } = useCode(files);
  const blocks = useMemo(() => splitBlocks(code), [code]);
  const [notes, setNotes] = useState({});
  const [compared, setCompared] = useState(false);

  const matchOf = (b, i) => {
    const ids = [...new Set(b.code.match(/[A-Za-z_]\w{3,}/g) || [])].map((s) => s.toLowerCase());
    const text = normalize(notes[i] || '');
    if (!text) return 0;
    const hits = ids.filter((id) => text.includes(id)).length;
    return Math.min(95, 35 + hits * 15 + Math.min(30, text.length / 6));
  };

  return (
    <div className="m-stack">
      <div className="mirror-intro">
        <i className="pi pi-clone" />
        <p>Ku každému bloku kódu napíš, <strong>čo si myslíš, že robí</strong>. Potom ho porovnáme so skutočnosťou.</p>
      </div>

      {blocks.map((b, i) => (
        <div key={i} className={`mirror-row ${compared ? 'is-compared' : ''}`}>
          <CodeView code={b.code} startLine={b.start} title={`${name} · blok ${i + 1}`} lang={langOf(name)} />
          <div className="mirror-side">
            <label className="mirror-label" htmlFor={`note-${i}`}><i className="pi pi-user" /> Moja predstava</label>
            <InputTextarea
              id={`note-${i}`} autoResize rows={4} value={notes[i] || ''}
              onChange={(e) => setNotes({ ...notes, [i]: e.target.value })}
              placeholder="Tento kód podľa mňa…"
              disabled={compared}
            />
            {compared && (
              <div className="mirror-result">
                <div className="mirror-result__head">
                  <span><i className="pi pi-sparkles" /> Čo kód naozaj robí</span>
                  <span className={`pill pill--${matchOf(b, i) > 70 ? 'good' : matchOf(b, i) > 40 ? 'ok' : 'weak'}`}>
                    zhoda {Math.round(matchOf(b, i))} %
                  </span>
                </div>
                <p>{describeBlock(b.code)}</p>
              </div>
            )}
          </div>
        </div>
      ))}

      <div className="m-actions">
        {compared ? (
          <Button label="Skúsiť znova" icon="pi pi-refresh" outlined onClick={() => { setCompared(false); setNotes({}); }} />
        ) : (
          <Button label="Porovnať so skutočnosťou" icon="pi pi-clone" className="btn-primary" size="large" onClick={() => setCompared(true)} />
        )}
      </div>
    </div>
  );
}


const OUTPUT_TASKS = [
  {
    lang: 'Python',
    code: 'x = [1, 2, 3]\ny = x\ny.append(4)\nprint(len(x))',
    answer: '4',
    explain: 'y nie je kópia. Obe premenné ukazujú na ten istý zoznam, takže append zmení aj x.',
  },
  {
    lang: 'Java',
    code: 'int a = 7 / 2;\ndouble b = 7 / 2;\nSystem.out.println(a + " " + b);',
    answer: '3 3.0',
    explain: '7 / 2 je celočíselné delenie (3) ešte pred priradením do double, preto b = 3.0.',
  },
  {
    lang: 'Python',
    code: 'def f(n):\n    if n <= 1:\n        return 1\n    return n * f(n - 1)\n\nprint(f(4))',
    answer: '24',
    explain: 'Rekurzia počíta faktoriál: 4 · 3 · 2 · 1 = 24.',
  },
  {
    lang: 'Java',
    code: 'String s = "ab";\ns.toUpperCase();\nSystem.out.println(s);',
    answer: 'ab',
    explain: 'String je nemenný. toUpperCase() vráti nový reťazec, ktorý sme nikam neuložili.',
  },
];

export function PredictOutput() {
  const [i, setI] = useState(0);
  const [guess, setGuess] = useState('');
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const task = OUTPUT_TASKS[i];
  const finished = i >= OUTPUT_TASKS.length;
  const correct = checked && normalize(guess) === normalize(task.answer);

  const check = () => {
    setChecked(true);
    if (normalize(guess) === normalize(task.answer)) setScore(score + 1);
  };
  const next = () => { setI(i + 1); setGuess(''); setChecked(false); };

  if (finished) {
    return (
      <Panel className="finish-card">
        <ScoreRing value={score} max={OUTPUT_TASKS.length} label="správne" color="var(--sf-green)" />
        <h2>{score === OUTPUT_TASKS.length ? 'Čítaš kód ako počítač!' : 'Dobrá práca'}</h2>
        <p>Predpovedanie výstupu trénuje, aby si kód „spustil v hlave“ skôr, než ho spustíš naozaj.</p>
        <Button label="Znova" icon="pi pi-refresh" className="btn-primary" onClick={() => { setI(0); setScore(0); }} />
      </Panel>
    );
  }

  return (
    <div className="m-stack predict">
      <Steps total={OUTPUT_TASKS.length} current={i} />
      <div className="m-layout m-layout--split">
        <CodeView code={task.code} title={`uloha_${i + 1}`} lang={task.lang} />
        <Panel title="Čo program vypíše?" icon="pi pi-desktop">
          <div className="terminal">
            <div className="terminal__bar">Výstup</div>
            <div className="terminal__body">
              <span className="terminal__prompt">$</span>
              {checked ? (
                <span className={correct ? 'terminal__ok' : 'terminal__bad'}>{task.answer}</span>
              ) : (
                <span className="terminal__cursor">_</span>
              )}
            </div>
          </div>
          <InputText
            value={guess} onChange={(e) => setGuess(e.target.value)} disabled={checked}
            placeholder="Tvoj tip na výstup…" className="w-full mono-input"
            onKeyDown={(e) => e.key === 'Enter' && !checked && check()}
          />
          {checked && (
            <div className={`verdict verdict--${correct ? 'good' : 'weak'}`}>
              <i className={correct ? 'pi pi-check-circle' : 'pi pi-times-circle'} />
              <div>
                <strong>{correct ? 'Správne!' : `Nie celkom. Tvoj tip: „${guess || '–'}“`}</strong>
                <p>{task.explain}</p>
              </div>
            </div>
          )}
          <div className="m-actions m-actions--end">
            {!checked
              ? <Button label="Skontrolovať" icon="pi pi-play" className="btn-primary" onClick={check} />
              : <Button label="Ďalšia úloha" icon="pi pi-arrow-right" iconPos="right" className="btn-primary" onClick={next} />}
          </div>
        </Panel>
      </div>
      <div className="score-strip"><i className="pi pi-star-fill" /> Skóre: {score} / {OUTPUT_TASKS.length}</div>
    </div>
  );
}


const ORIGINAL_FN = `def grade(points):
    if points >= 90:
        return "A"
    if points >= 75:
        return "B"
    if points >= 50:
        return "C"
    return "FX"`;

const orig = (p) => (p >= 90 ? 'A' : p >= 75 ? 'B' : p >= 50 ? 'C' : 'FX');
const MUTANTS = [
  { id: 1, line: 2, change: 'points >= 90  →  points > 90', fn: (p) => (p > 90 ? 'A' : p >= 75 ? 'B' : p >= 50 ? 'C' : 'FX') },
  { id: 2, line: 4, change: 'points >= 75  →  points >= 70', fn: (p) => (p >= 90 ? 'A' : p >= 70 ? 'B' : p >= 50 ? 'C' : 'FX') },
  { id: 3, line: 6, change: 'points >= 50  →  points > 50', fn: (p) => (p >= 90 ? 'A' : p >= 75 ? 'B' : p > 50 ? 'C' : 'FX') },
  { id: 4, line: 3, change: 'return "A"  →  return "B"', fn: (p) => (p >= 90 ? 'B' : p >= 75 ? 'B' : p >= 50 ? 'C' : 'FX') },
  { id: 5, line: 6, change: 'points >= 50  →  points >= 40', fn: (p) => (p >= 90 ? 'A' : p >= 75 ? 'B' : p >= 40 ? 'C' : 'FX') },
  { id: 6, line: 4, change: 'points >= 75  →  points >= 76', fn: (p) => (p >= 90 ? 'A' : p >= 76 ? 'B' : p >= 50 ? 'C' : 'FX') },
];

export function Mutants() {
  const [tests, setTests] = useState([{ input: '95', expected: 'A' }, { input: '60', expected: 'C' }]);
  const [ran, setRan] = useState(false);

  const results = useMemo(() => {
    const valid = tests.filter((t) => t.input !== '' && orig(Number(t.input)) === t.expected.trim().toUpperCase());
    return MUTANTS.map((m) => ({
      ...m,
      killedBy: valid.find((t) => m.fn(Number(t.input)) !== orig(Number(t.input))),
    }));
  }, [tests]);
  const killed = results.filter((r) => r.killedBy).length;

  const update = (i, key, value) => { setTests(tests.map((t, j) => (j === i ? { ...t, [key]: value } : t))); setRan(false); };

  return (
    <div className="m-layout m-layout--mutants">
      <div className="m-stack">
        <CodeView code={ORIGINAL_FN} title="grade.py – pôvodný kód" lang="Python" highlightLines={ran ? results.filter((r) => r.killedBy).map((r) => r.line) : []} />
        <Panel title="Tvoje testy" icon="pi pi-check-square"
          actions={<Button label="Pridať test" icon="pi pi-plus" text size="small" onClick={() => { setTests([...tests, { input: '', expected: '' }]); setRan(false); }} />}>
          <div className="test-table">
            <div className="test-table__head"><span>#</span><span>vstup: points</span><span>očakávam</span><span /></div>
            {tests.map((t, i) => {
              const bad = ran && t.input !== '' && orig(Number(t.input)) !== t.expected.trim().toUpperCase();
              return (
                <div key={i} className={`test-table__row ${bad ? 'is-bad' : ''}`}>
                  <span className="test-table__num">{i + 1}</span>
                  <InputText value={t.input} onChange={(e) => update(i, 'input', e.target.value.replace(/[^\d]/g, ''))} placeholder="napr. 75" className="mono-input" />
                  <InputText value={t.expected} onChange={(e) => update(i, 'expected', e.target.value)} placeholder="A / B / C / FX" className="mono-input" />
                  <Button icon="pi pi-times" rounded text size="small" severity="secondary" aria-label="Odstrániť test"
                    onClick={() => { setTests(tests.filter((_, j) => j !== i)); setRan(false); }} />
                  {bad && <small className="test-table__err">Tento test je zlý. Pôvodný kód vráti „{orig(Number(t.input))}“.</small>}
                </div>
              );
            })}
          </div>
          <Button label="Spustiť testy proti mutantom" icon="pi pi-bolt" className="btn-primary w-full" onClick={() => setRan(true)} />
        </Panel>
      </div>

      <Panel title="Mutanti" icon="pi pi-bolt" className="mutants-panel">
        <div className="mutants-score">
          <ScoreRing value={ran ? killed : 0} max={MUTANTS.length} label="zabitých" color="var(--sf-red)" size={110} />
          <p>{!ran ? 'V kóde sa skrýva 6 mutantov s drobnou chybou. Napíš testy, ktoré ich odhalia.'
            : killed === MUTANTS.length ? 'Všetci mutanti sú mŕtvi. Tvoje testy sú výborné!'
              : 'Niektorí mutanti prežili. Skús hraničné hodnoty: 49, 50, 74, 75, 89, 90.'}</p>
        </div>
        <div className="mutant-grid">
          {results.map((m) => {
            const dead = ran && m.killedBy;
            return (
              <div key={m.id} className={`mutant ${dead ? 'is-dead' : ran ? 'is-alive' : ''}`}>
                <span className="mutant__icon"><i className={dead ? 'pi pi-check' : 'pi pi-bolt'} /></span>
                <div>
                  <strong>Mutant #{m.id}</strong>
                  <span className="mutant__change">{dead ? m.change : `riadok ${m.line} · ???`}</span>
                </div>
                <span className="mutant__state">{dead ? 'zabitý' : ran ? 'prežil' : 'čaká'}</span>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}


const REQUIREMENTS = [
  'Ahoj! Potrebujem funkciu ticket_price(age), ktorá vráti cenu lístka do kina. Zatiaľ platí každý 5 €.',
  'Super! Ešte jedna vec: deti do 12 rokov platia polovicu.',
  'Šéf chce aj študentskú zľavu 30 %. Funkcia musí vedieť, či je zákazník študent.',
  'Posledná zmena, sľubujem 😅 Cez víkend je každý lístok o 1 € drahší.',
];

const changedLines = (a, b) => {
  const A = a.split('\n').map((l) => l.trim()).filter(Boolean);
  const B = b.split('\n').map((l) => l.trim()).filter(Boolean);
  return B.filter((l) => !A.includes(l)).length + A.filter((l) => !B.includes(l)).length;
};

export function ChangingRequirements() {
  const [step, setStep] = useState(0);
  const [code, setCode] = useState('def ticket_price(age):\n    return 5\n');
  const [snapshots, setSnapshots] = useState([]);
  const done = step >= REQUIREMENTS.length;

  const submit = () => {
    setSnapshots([...snapshots, code]);
    setStep(step + 1);
  };

  const diffs = snapshots.map((s, i) => (i === 0 ? s.split('\n').filter((l) => l.trim()).length : changedLines(snapshots[i - 1], s)));
  const maxDiff = Math.max(1, ...diffs);

  return (
    <div className="m-stack">
      <Steps total={REQUIREMENTS.length} current={Math.min(step, REQUIREMENTS.length)}
        labels={['Základná cena', 'Deti', 'Študenti', 'Víkend']} />

      <div className="m-layout m-layout--split">
        <Panel title="Správy od zákazníka" icon="pi pi-briefcase" className="client-chat">
          <div className="chat-scroll">
            {REQUIREMENTS.slice(0, Math.min(step + 1, REQUIREMENTS.length)).map((r, i) => (
              <div key={i} className="chat-group">
                <Bubble from="client" name={`Zákazník · požiadavka ${i + 1}`}>{r}</Bubble>
                {i < step && <Bubble from="me">Hotovo ✔ <span className="muted">({diffs[i]} {i === 0 ? 'riadkov' : 'zmenených riadkov'})</span></Bubble>}
              </div>
            ))}
          </div>
        </Panel>

        {!done ? (
          <Panel title="Tvoj kód" icon="pi pi-code" dark className="editor-panel"
            actions={<span className="pill pill--dark">Python</span>}>
            <InputTextarea
              className="code-editor" value={code} onChange={(e) => setCode(e.target.value)}
              rows={14} spellCheck={false}
            />
            <div className="m-actions m-actions--end">
              <Button label={step === REQUIREMENTS.length - 1 ? 'Odovzdať' : 'Hotovo, ďalšia požiadavka'}
                icon="pi pi-send" className="btn-primary" onClick={submit} />
            </div>
          </Panel>
        ) : (
          <Panel title="Ako dobre bol kód pripravený na zmeny?" icon="pi pi-chart-bar">
            <div className="bars">
              {diffs.map((d, i) => (
                <div key={i} className="bars__col">
                  <span className="bars__value">{d}</span>
                  <span className="bars__bar" style={{ height: `${(d / maxDiff) * 140}px` }} />
                  <span className="bars__label">Krok {i + 1}</span>
                </div>
              ))}
            </div>
            <div className="verdict verdict--good">
              <i className="pi pi-sparkles" />
              <div>
                <strong>Hodnotenie</strong>

                <p>Čím menej riadkov musíš meniť pri novej požiadavke, tým lepšie je kód navrhnutý. Skús ceny a zľavy oddeliť do konštánt alebo slovníka.</p>
              </div>
            </div>
            <Button label="Skúsiť znova" icon="pi pi-refresh" outlined onClick={() => { setStep(0); setSnapshots([]); setCode('def ticket_price(age):\n    return 5\n'); }} />
          </Panel>
        )}
      </div>
    </div>
  );
}


const SOURCES = {
  'py-java': {
    from: 'Python', to: 'Java',
    code: 'def count_even(numbers):\n    count = 0\n    for n in numbers:\n        if n % 2 == 0:\n            count += 1\n    return count',
    starter: 'public static int countEven(List<Integer> numbers) {\n    \n}',
    idiomatic: 'public static long countEven(List<Integer> numbers) {\n    return numbers.stream()\n                  .filter(n -> n % 2 == 0)\n                  .count();\n}',
    checks: [
      ['Názov v štýle camelCase', (c) => /countEven/.test(c)],
      ['Typy parametrov a návratovej hodnoty', (c) => /(int|long)\s+countEven\s*\(\s*List<Integer>/.test(c)],
      ['Bodkočiarky a zložené zátvorky', (c) => /;/.test(c) && /\{[\s\S]*\}/.test(c)],
      ['Idiomatický zápis (stream / filter)', (c) => /stream\(\)/.test(c)],
    ],
  },
  'java-py': {
    from: 'Java', to: 'Python',
    code: 'public static int countEven(List<Integer> numbers) {\n    int count = 0;\n    for (int n : numbers) {\n        if (n % 2 == 0) {\n            count++;\n        }\n    }\n    return count;\n}',
    starter: 'def count_even(numbers):\n    ',
    idiomatic: 'def count_even(numbers):\n    return sum(1 for n in numbers if n % 2 == 0)',
    checks: [
      ['Názov v štýle snake_case', (c) => /count_even/.test(c)],
      ['Bez bodkočiarok a zátvoriek { }', (c) => !/;|\{|\}/.test(c)],
      ['Odsadenie namiesto blokov', (c) => /\n\s{4}\S/.test(c)],
      ['Idiomatický zápis (generátor / sum)', (c) => /sum\(|len\(\[/.test(c)],
    ],
  },
};

export function Translate() {
  const [dir, setDir] = useState('py-java');
  const src = SOURCES[dir];
  const [code, setCode] = useState(src.starter);
  const [checked, setChecked] = useState(false);
  const [showIdiomatic, setShowIdiomatic] = useState(false);

  const switchDir = (d) => { setDir(d); setCode(SOURCES[d].starter); setChecked(false); setShowIdiomatic(false); };
  const results = src.checks.map(([label, fn]) => ({ label, ok: fn(code) }));
  const score = Math.round((results.filter((r) => r.ok).length / results.length) * 100);

  return (
    <div className="m-stack">
      <div className="lang-switch">
        <button type="button" className={dir === 'py-java' ? 'is-active' : ''} onClick={() => switchDir('py-java')}>
          <span className="lang-badge lang-badge--py">Py</span> Python <i className="pi pi-arrow-right" /> <span className="lang-badge lang-badge--java">J</span> Java
        </button>
        <button type="button" className={dir === 'java-py' ? 'is-active' : ''} onClick={() => switchDir('java-py')}>
          <span className="lang-badge lang-badge--java">J</span> Java <i className="pi pi-arrow-right" /> <span className="lang-badge lang-badge--py">Py</span> Python
        </button>
      </div>

      <div className="m-layout m-layout--split">
        <CodeView code={src.code} title={`Pôvodný kód · ${src.from}`} lang={src.from} />
        <Panel title={`Tvoj preklad · ${src.to}`} icon="pi pi-pencil" dark className="editor-panel">
          <InputTextarea className="code-editor" value={code} rows={11} spellCheck={false}
            onChange={(e) => { setCode(e.target.value); setChecked(false); }} />
          <div className="m-actions m-actions--end">
            <Button label="Skontrolovať preklad" icon="pi pi-check" className="btn-primary" onClick={() => setChecked(true)} />
          </div>
        </Panel>
      </div>

      {checked && (
        <Panel title="Vyhodnotenie" icon="pi pi-sparkles">
          <div className="translate-result">
            <ScoreRing value={score} label={`štýl ${src.to}`} />
            <ul className="checklist">
              {results.map((r) => (
                <li key={r.label} className={r.ok ? 'is-ok' : 'is-bad'}>
                  <i className={r.ok ? 'pi pi-check-circle' : 'pi pi-times-circle'} /> {r.label}
                </li>
              ))}
            </ul>
          </div>
          {showIdiomatic ? (
            <CodeView code={src.idiomatic} title={`Typický zápis v jazyku ${src.to}`} lang={src.to} />
          ) : (
            <Button label={`Ukáž, ako by to napísal skúsený ${src.to === 'Java' ? 'Javista' : 'Pythonista'}`}
              icon="pi pi-eye" outlined onClick={() => setShowIdiomatic(true)} />
          )}
        </Panel>
      )}
    </div>
  );
}

