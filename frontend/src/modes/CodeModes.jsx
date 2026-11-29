
import { useEffect, useMemo, useState } from 'react';
import { Button } from 'primereact/button';
import { InputTextarea } from 'primereact/inputtextarea';
import { InputText } from 'primereact/inputtext';
import { CodeView, Bubble, ScoreRing, Steps, Panel, DemoNote, normalize, AiLoading, AiSourceBar } from './ui.jsx';
import { useAiContent, isText, clean, reviewTranslation, reviewRequirements, defenseQuestions, defenseAnswer, mirrorBlocks, mirrorCompare } from '../lib/ai.js';
import { runMutants, sameValue } from '../lib/codeRunner.js';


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


function useCodeChoice(files) {
  const [chosen, setChosen] = useState(null); // { id, name, code, demo }
  useEffect(() => {
    if (files.length === 0) setChosen({ id: 'demo', name: 'Hangman.java', code: DEMO_CODE, demo: true });
    else if (files.length === 1) pick(files[0]);
    else setChosen(null);
  }, [files]); // eslint-disable-line react-hooks/exhaustive-deps

  async function pick(f) {
    const text = await f.blob.text();
    setChosen({ id: f.id, name: f.name, code: text.slice(0, 15000), demo: false });
  }
  return { chosen, pick, reset: () => setChosen(null), canChange: files.length > 1 };
}


const pendingAi = new Map();
function aiOnce(key, fn) {
  if (!pendingAi.has(key)) {
    const p = fn();
    pendingAi.set(key, p);
    p.finally(() => setTimeout(() => pendingAi.delete(key), 3000)).catch(() => {});
  }
  return pendingAi.get(key);
}

function CodeFilePicker({ files, onPick, title }) {
  const [info, setInfo] = useState({});
  useEffect(() => {
    let alive = true;
    Promise.all(files.map(async (f) => {
      const t = await f.blob.text();
      return [f.id, { lines: t.split('\n').length, preview: t.split('\n').find((l) => l.trim() && !/^\s*(import|package|#include|using|from)\b/.test(l)) || '' }];
    })).then((entries) => alive && setInfo(Object.fromEntries(entries)));
    return () => { alive = false; };
  }, [files]);

  return (
    <Panel title={title} icon="pi pi-file-edit" className="code-picker">
      <p className="code-picker__hint">Máš nahratých viac súborov s kódom. Vyber jeden, AI sa bude pýtať len na neho.</p>
      <div className="code-picker__grid">
        {files.map((f) => (
          <button key={f.id} type="button" className="code-picker__item" onClick={() => onPick(f)}>
            <span className="code-picker__icon">{langOf(f.name).slice(0, 2)}</span>
            <span className="code-picker__body">
              <strong>{f.name}</strong>
              <span className="code-picker__meta">{langOf(f.name)}{info[f.id] ? ` · ${info[f.id].lines} riadkov` : ''}</span>
              {info[f.id]?.preview && <code className="code-picker__preview">{info[f.id].preview.trim().slice(0, 60)}</code>}
            </span>
            <i className="pi pi-arrow-right" />
          </button>
        ))}
      </div>
    </Panel>
  );
}

function CodeFileBar({ chosen, canChange, onChange, ai, aiText = 'otázky pripravila AI', demoText = 'AI nie je dostupná, používam jednoduché otázky' }) {
  return (
    <div className={`ai-bar ${ai === 'demo' ? 'is-error' : 'is-ai'}`}>
      <i className="pi pi-file" />
      <span>Súbor: <strong>{chosen.name}</strong>{chosen.demo ? ' (ukážka – nahraj vlastný kód v záložke Kód)' : ''}
        {ai === 'ai' && ` · ${aiText}`}{ai === 'demo' && ` · ${demoText}`}</span>
      {canChange && <Button label="Zmeniť súbor" icon="pi pi-sync" text size="small" onClick={onChange} />}
    </div>
  );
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

const LEVEL_SCORE = { good: 100, ok: 65, weak: 25 };
const LEVEL_TEXT = {
  good: 'Výborne. Odpoveď sedí s tým, čo kód naozaj robí.',
  ok: 'Smer je dobrý, ale chýba konkrétny dôvod alebo príklad.',
  weak: 'Tu si neistý. Pozri sa ešte raz na zvýraznený riadok.',
};

export function CodeDefense({ files = [] }) {
  const { chosen, pick, reset, canChange } = useCodeChoice(files);
  if (!chosen) return <CodeFilePicker files={files} onPick={pick} title="Ktorý kód chceš obhajovať?" />;
  return <DefenseSession key={chosen.id} chosen={chosen} canChange={canChange} onChange={reset} />;
}

function DefenseSession({ chosen, canChange, onChange }) {
  const { code, name } = chosen;
  const [qs, setQs] = useState({ status: 'loading', list: [] });
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState('');
  const [history, setHistory] = useState([]); // {q, a, level, feedback, model}
  const [pending, setPending] = useState(false);
  const [round, setRound] = useState(0);
  const maxLine = code.split('\n').length;

  useEffect(() => {
    let alive = true;
    setQs({ status: 'loading', list: [] });
    aiOnce(`dq|${name}|${code.length}|${round}`, () => defenseQuestions({ name, code }))
      .then((r) => {
        const list = (r.questions || []).filter((q) => isText(q?.text)).slice(0, 5).map((q) => {
          const line = Number(q.line);
          return { text: clean(q.text), area: isText(q.area) ? clean(q.area) : 'Kód', expected: isText(q.expected) ? clean(q.expected) : '', line: line >= 1 && line <= maxLine ? line : null };
        });
        if (!list.length) throw new Error('AI nevrátila otázky.');
        alive && setQs({ status: 'ai', list });
      })
      .catch((e) => alive && setQs({ status: 'demo', error: e.message, list: buildQuestions(code) }));
    return () => { alive = false; };
  }, [code, name, maxLine, round]);

  const questions = qs.list;
  const done = qs.status !== 'loading' && step >= questions.length;
  const q = questions[step];

  const submit = async (skip = false) => {
    const a = skip ? '' : answer.trim();
    setPending(true);
    let entry;
    if (qs.status === 'ai') {
      try {
        const r = await defenseAnswer({ name, code, question: q.text, line: q.line || 0, expected: q.expected, answer: a });
        const level = ['good', 'ok', 'weak'].includes(r.level) ? r.level : 'ok';
        entry = { q, a, level, feedback: isText(r.feedback) ? clean(r.feedback) : LEVEL_TEXT[level], model: isText(r.answer) ? clean(r.answer) : q.expected, ai: true };
      } catch (e) {
        entry = null;
      }
    }
    if (!entry) {
      const level = !a ? 'weak' : a.length > 80 ? 'good' : a.length > 25 ? 'ok' : 'weak';
      entry = { q, a, level, feedback: LEVEL_TEXT[level], model: q.expected || '', ai: false };
    }
    setHistory((h) => [...h, entry]);
    setAnswer('');
    setStep((x) => x + 1);
    setPending(false);
  };

  const restart = (newQuestions) => { setStep(0); setHistory([]); setAnswer(''); if (newQuestions) setRound((r) => r + 1); };
  const score = history.length ? Math.round(history.reduce((s, h) => s + LEVEL_SCORE[h.level], 0) / history.length) : 0;

  if (qs.status === 'loading') return <AiLoading title={`AI číta ${name} a pripravuje otázky na obhajobu`} />;

  return (
    <div className="m-stack">
      <CodeFileBar chosen={chosen} canChange={canChange} onChange={onChange} ai={qs.status} />
      <div className="m-layout m-layout--split">
        <CodeView code={code} title={name} lang={langOf(name)} highlightLines={q?.line ? [q.line] : []} scrollTo={q?.line} maxHeight={560} />

        <Panel title="Obhajoba" icon="pi pi-comments" className="defense-chat"
          actions={!done && <span className="pill">Otázka {step + 1} / {questions.length}</span>}>
          <div className="chat-scroll">
            <Bubble from="ai" name="Vyučujúci (AI)">
              Dobrý deň. Prejdeme si spolu tvoj kód <code>{name}</code>. Odpovedaj vlastnými slovami.
            </Bubble>
            {history.map((h, i) => (
              <div key={i} className="chat-group">
                <Bubble from="ai">{h.q.line && <span className="line-ref">riadok {h.q.line}</span>} {h.q.text}</Bubble>
                <Bubble from="me">{h.a || <em>(neviem)</em>}</Bubble>
                <Bubble from="ai" tone={h.level}>
                  {h.feedback}
                  {h.model && <details className="model-answer"><summary>Vzorová odpoveď</summary>{h.model}</details>}
                </Bubble>
              </div>
            ))}
            {!done && (
              <Bubble from="ai">{q.line && <span className="line-ref">riadok {q.line}</span>} {q.text}</Bubble>
            )}
            {pending && <Bubble from="ai"><i className="pi pi-spin pi-spinner" /> Vyučujúci premýšľa nad tvojou odpoveďou…</Bubble>}
          </div>

          {!done ? (
            <div className="answer-box">
              <InputTextarea autoResize rows={3} value={answer} disabled={pending}
                onChange={(e) => setAnswer(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && answer.trim()) submit(); }}
                placeholder="Napíš odpoveď… (Ctrl + Enter odošle)" />
              <div className="answer-box__actions">
                <Button label="Neviem" text severity="secondary" disabled={pending} onClick={() => submit(true)} />
                <Button label="Odoslať" icon="pi pi-send" className="btn-primary" disabled={pending || !answer.trim()} onClick={() => submit()} />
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
                    <span>{h.q.area}{h.q.line ? ` · r. ${h.q.line}` : ''}</span>
                    <span className="area-list__bar"><span style={{ width: h.level === 'good' ? '95%' : h.level === 'ok' ? '62%' : '25%' }} /></span>
                  </li>
                ))}
              </ul>
              {history.some((h) => h.level !== 'good') && (
                <ul className="tips">
                  {history.filter((h) => h.level !== 'good').map((h, i) => (
                    <li key={i}><i className="pi pi-lightbulb" /> <span><b>{h.q.area}{h.q.line ? ` (riadok ${h.q.line})` : ''}:</b> {h.model || h.feedback}</span></li>
                  ))}
                </ul>
              )}
              <div className="m-actions">
                <Button label="Tie isté otázky znova" icon="pi pi-refresh" outlined onClick={() => restart(false)} />
                {qs.status === 'ai' && <Button label="Nové otázky od AI" icon="pi pi-sparkles" className="btn-primary" onClick={() => restart(true)} />}
              </div>
            </div>
          )}
        </Panel>
      </div>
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
  // AI: sem príde skutočné vysvetlenie kódu
  const parts = [];
  const m = code.match(/(?:public|private|def)\s+[\w<>[\]]*\s*(\w+)\s*\(/);
  if (m) parts.push(`Definuje metódu ${m[1]}().`);
  if (/\bfor\b|\bwhile\b/.test(code)) parts.push('Prechádza prvky v cykle a pri každom niečo vykoná.');
  if (/\bif\b/.test(code)) parts.push('Podmienkou rozhoduje, ktorá vetva sa vykoná.');
  if (/return/.test(code)) parts.push('Výsledok vracia volajúcemu.');
  if (/new\s+\w+/.test(code)) parts.push('Vytvára nový objekt.');
  return parts.join(' ') || 'Deklaruje premenné a pripravuje dáta pre ďalšiu časť programu.';
}

export function ThinkingMirror({ files = [] }) {
  const { chosen, pick, reset, canChange } = useCodeChoice(files);
  if (!chosen) return <CodeFilePicker files={files} onPick={pick} title="Ktorý kód si chceš overiť?" />;
  return <MirrorSession key={chosen.id} chosen={chosen} canChange={canChange} onChange={reset} />;
}

function MirrorSession({ chosen, canChange, onChange }) {
  const { code, name } = chosen;
  const [blocks, setBlocks] = useState({ status: 'loading', list: [] });
  const [notes, setNotes] = useState({});
  const [result, setResult] = useState(null); // { ai, blocks:[{actual, match, right, wrong}], summary, error }
  const [comparing, setComparing] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let alive = true;
    const lines = code.split('\n');
    setBlocks({ status: 'loading', list: [] });
    aiOnce(`mb|${name}|${code.length}|${round}`, () => mirrorBlocks({ name, code }))
      .then((r) => {
        const list = (r.blocks || [])
          .map((b) => ({ start: Math.max(1, Number(b.start) || 0), end: Math.min(lines.length, Number(b.end) || 0), title: isText(b.title) ? clean(b.title) : '' }))
          .filter((b) => b.end >= b.start + 1)
          .slice(0, 3)
          .map((b) => ({ ...b, end: Math.min(b.end, b.start + 15), code: lines.slice(b.start - 1, Math.min(b.end, b.start + 15)).join('\n') }));
        if (!list.length) throw new Error('AI nevybrala bloky kódu.');
        alive && setBlocks({ status: 'ai', list });
      })
      .catch((e) => alive && setBlocks({ status: 'demo', error: e.message, list: splitBlocks(code).map((b) => ({ ...b, end: b.start + b.code.split('\n').length - 1, title: '' })) }));
    return () => { alive = false; };
  }, [code, name, round]);

  const compare = async () => {
    setComparing(true);
    try {
      const r = await mirrorCompare({ name, code, blocks: blocks.list.map((b, i) => ({ start: b.start, end: b.end, note: notes[i] || '' })) });
      const list = blocks.list.map((_, i) => {
        const x = r.blocks?.[i] || {};
        return {
          actual: isText(x.actual) ? clean(x.actual) : describeBlock(blocks.list[i].code),
          match: Math.max(0, Math.min(100, Math.round(Number(x.match) || 0))),
          right: (x.right || []).filter(isText).map(clean),
          wrong: (x.wrong || []).filter(isText).map(clean),
        };
      });
      setResult({ ai: true, blocks: list, summary: isText(r.summary) ? clean(r.summary) : '' });
    } catch (e) {
      setResult({ ai: false, error: e.message, summary: '', blocks: blocks.list.map((b, i) => ({ actual: describeBlock(b.code), match: localMatch(b, notes[i]), right: [], wrong: [] })) });
    }
    setComparing(false);
  };

  if (blocks.status === 'loading') return <AiLoading title={`AI vyberá z ${name} bloky, ktoré si overíš`} />;
  const avg = result ? Math.round(result.blocks.reduce((s, b) => s + b.match, 0) / result.blocks.length) : 0;

  return (
    <div className="m-stack">
      <CodeFileBar chosen={chosen} canChange={canChange} onChange={onChange} ai={blocks.status} aiText="bloky vybrala AI" demoText="AI nie je dostupná, bloky sú vybrané automaticky" />
      <div className="mirror-intro">
        <i className="pi pi-clone" />
        <p>Ku každému bloku kódu napíš, <strong>čo si myslíš, že robí</strong>. Potom ho AI porovná so skutočnosťou.</p>
      </div>

      {result && (
        <Panel className="mirror-summary">
          {!result.ai && <div className="voice-message"><i className="pi pi-info-circle" /> AI nebola dostupná ({result.error}). Zhoda je len odhad podľa názvov v kóde.</div>}
          <div className="translate-result">
            <ScoreRing value={avg} label="zhoda" />
            <div className="translate-result__body">
              <h4>{avg >= 75 ? 'Rozumieš svojmu kódu' : avg >= 45 ? 'Čiastočne rozumieš' : 'Tvoja predstava sa líši od skutočnosti'}</h4>
              {result.summary && <p className="analogy-result__verdict">{result.summary}</p>}
            </div>
          </div>
        </Panel>
      )}

      {blocks.list.map((b, i) => {
        const r = result?.blocks[i];
        return (
          <div key={`${round}-${i}`} className={`mirror-row ${result ? 'is-compared' : ''}`}>
            <CodeView code={b.code} startLine={b.start} title={`${name} · ${b.title || `blok ${i + 1}`} · r. ${b.start}–${b.end}`} lang={langOf(name)} />
            <div className="mirror-side">
              <label className="mirror-label" htmlFor={`note-${i}`}><i className="pi pi-user" /> Moja predstava</label>
              <InputTextarea id={`note-${i}`} autoResize rows={4} value={notes[i] || ''}
                onChange={(e) => setNotes({ ...notes, [i]: e.target.value })}
                placeholder="Tento kód podľa mňa…" disabled={!!result || comparing} />
              {r && (
                <div className="mirror-result">
                  <div className="mirror-result__head">
                    <span><i className="pi pi-sparkles" /> Čo kód naozaj robí</span>
                    <span className={`pill pill--${r.match > 70 ? 'good' : r.match > 40 ? 'ok' : 'weak'}`}>zhoda {r.match} %</span>
                  </div>
                  <p>{r.actual}</p>
                  {(r.right.length > 0 || r.wrong.length > 0) && (
                    <ul className="mirror-points">
                      {r.right.map((t) => <li key={`r${t}`} className="is-ok"><i className="pi pi-check" /> {t}</li>)}
                      {r.wrong.map((t) => <li key={`w${t}`} className="is-bad"><i className="pi pi-times" /> {t}</li>)}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}

      <div className="m-actions">
        {result ? (
          <>
            <Button label="Skúsiť znova" icon="pi pi-refresh" outlined onClick={() => { setResult(null); setNotes({}); }} />
            {blocks.status === 'ai' && <Button label="Iné bloky od AI" icon="pi pi-sparkles" className="btn-primary" onClick={() => { setResult(null); setNotes({}); setRound((x) => x + 1); }} />}
          </>
        ) : (
          <Button label={comparing ? 'AI porovnáva…' : 'Porovnať so skutočnosťou'} icon={comparing ? 'pi pi-spin pi-spinner' : 'pi pi-clone'}
            className="btn-primary" size="large" disabled={comparing || !Object.values(notes).some((n) => n.trim())} onClick={compare} />
        )}
      </div>
    </div>
  );
}

function localMatch(b, note) {
  const ids = [...new Set(b.code.match(/[A-Za-z_]\w{3,}/g) || [])].map((x) => x.toLowerCase());
  const text = normalize(note || '');
  if (!text) return 0;
  const hits = ids.filter((id) => text.includes(id)).length;
  return Math.round(Math.min(95, 35 + hits * 15 + Math.min(30, text.length / 6)));
}

// =========================================================
// PROGRAMÁTORSKÉ ÚLOHY – zakaždým nová úloha od AI
// Ak AI nie je dostupná, použije sa ukážková úloha.
// =========================================================
function TaskShell({ ai, files, loadingTitle, children }) {
  if (ai.status === 'loading') return <AiLoading files={files} title={loadingTitle} />;
  return (
    <div className="m-stack">
      <AiSourceBar ai={ai} files={files} task />
      {children}
    </div>
  );
}


const DEMO_OUTPUT_TASKS = [
  { lang: 'Python', code: 'x = [1, 2, 3]\ny = x\ny.append(4)\nprint(len(x))', answer: '4', explain: 'y nie je kópia. Obe premenné ukazujú na ten istý zoznam, takže append zmení aj x.' },
  { lang: 'Java', code: 'int a = 7 / 2;\ndouble b = 7 / 2;\nSystem.out.println(a + " " + b);', answer: '3 3.0', explain: '7 / 2 je celočíselné delenie (3) ešte pred priradením do double, preto b = 3.0.' },
  { lang: 'Python', code: 'def f(n):\n    if n <= 1:\n        return 1\n    return n * f(n - 1)\n\nprint(f(4))', answer: '24', explain: 'Rekurzia počíta faktoriál: 4 · 3 · 2 · 1 = 24.' },
  { lang: 'Java', code: 'String s = "ab";\ns.toUpperCase();\nSystem.out.println(s);', answer: 'ab', explain: 'String je nemenný. toUpperCase() vráti nový reťazec, ktorý sme nikam neuložili.' },
];

function normalizeOutputTasks(raw) {
  const list = (Array.isArray(raw?.tasks) ? raw.tasks : [])
    .filter((t) => isText(t?.code) && t.answer !== undefined && String(t.answer).trim() !== '')
    .slice(0, 5)
    .map((t) => ({ lang: isText(t.lang) ? clean(t.lang) : 'Python', code: String(t.code).replace(/\s+$/, ''), answer: String(t.answer).trim(), explain: isText(t.explain) ? clean(t.explain) : '' }));
  return list.length >= 2 ? list : null;
}

function PredictOutputGame({ TASKS, onNew }) {
  const [i, setI] = useState(0);
  const [guess, setGuess] = useState('');
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState(0);
  const task = TASKS[i];
  const finished = i >= TASKS.length;
  const correct = checked && normalize(guess) === normalize(task.answer);

  const check = () => {
    setChecked(true);
    if (normalize(guess) === normalize(task.answer)) setScore(score + 1);
  };
  const next = () => { setI(i + 1); setGuess(''); setChecked(false); };

  if (finished) {
    return (
      <Panel className="finish-card">
        <ScoreRing value={score} max={TASKS.length} label="správne" color="var(--sf-green)" />
        <h2>{score === TASKS.length ? 'Čítaš kód ako počítač!' : 'Dobrá práca'}</h2>
        <p>Predpovedanie výstupu trénuje, aby si kód „spustil v hlave“ skôr, než ho spustíš naozaj.</p>
        <div className="m-actions" style={{ justifyContent: 'center' }}>
          <Button label="Znova tie isté" icon="pi pi-refresh" outlined onClick={() => { setI(0); setScore(0); }} />
          <Button label="Nové úlohy od AI" icon="pi pi-sparkles" className="btn-primary" onClick={onNew} />
        </div>
      </Panel>
    );
  }

  return (
    <div className="m-stack predict">
      <Steps total={TASKS.length} current={i} />
      <div className="m-layout m-layout--split">
        <CodeView code={task.code} title={`uloha_${i + 1}`} lang={task.lang} />
        <Panel title="Čo program vypíše?" icon="pi pi-desktop">
          <div className="terminal">
            <div className="terminal__bar">Výstup</div>
            <div className="terminal__body">
              <span className="terminal__prompt">$</span>
              {checked ? <span className={correct ? 'terminal__ok' : 'terminal__bad'}>{task.answer}</span> : <span className="terminal__cursor">_</span>}
            </div>
          </div>
          <InputText value={guess} onChange={(e) => setGuess(e.target.value)} disabled={checked}
            placeholder="Tvoj tip na výstup…" className="w-full mono-input"
            onKeyDown={(e) => e.key === 'Enter' && !checked && check()} />
          {checked && (
            <div className={`verdict verdict--${correct ? 'good' : 'weak'}`}>
              <i className={correct ? 'pi pi-check-circle' : 'pi pi-times-circle'} />
              <div>
                <strong>{correct ? 'Správne!' : `Nie celkom. Tvoj tip: „${guess || '–'}“`}</strong>
                {task.explain && <p>{task.explain}</p>}
              </div>
            </div>
          )}
          <div className="m-actions m-actions--end">
            {!checked
              ? <Button label="Skontrolovať" icon="pi pi-play" className="btn-primary" onClick={check} />
              : <Button label={i + 1 < TASKS.length ? 'Ďalšia úloha' : 'Výsledky'} icon="pi pi-arrow-right" iconPos="right" className="btn-primary" onClick={next} />}
          </div>
        </Panel>
      </div>
      <div className="score-strip"><i className="pi pi-star-fill" /> Skóre: {score} / {TASKS.length}</div>
    </div>
  );
}

export function PredictOutput({ files = [] }) {
  const ai = useAiContent('predpovedz-vystup', files, DEMO_OUTPUT_TASKS, normalizeOutputTasks, { task: true });
  return (
    <TaskShell ai={ai} files={files} loadingTitle="AI vymýšľa nové programy na predpovedanie">
      <PredictOutputGame key={`${ai.status}-${ai.data.length}-${ai.data[0]?.code}`} TASKS={ai.data} onNew={ai.reload} />
    </TaskShell>
  );
}


const DEMO_MUTANT_TASK = {
  title: 'Známka podľa bodov',
  description: 'Funkcia vráti známku A, B, C alebo FX podľa počtu bodov.',
  inputHint: 'celé číslo 0 – 100',
  python: 'def f(x):\n    if x >= 90:\n        return "A"\n    if x >= 75:\n        return "B"\n    if x >= 50:\n        return "C"\n    return "FX"',
  js: 'function f(x) { if (x >= 90) return "A"; if (x >= 75) return "B"; if (x >= 50) return "C"; return "FX"; }',
  mutants: [
    { line: 2, change: 'x >= 90  →  x > 90', js: 'function f(x) { if (x > 90) return "A"; if (x >= 75) return "B"; if (x >= 50) return "C"; return "FX"; }' },
    { line: 4, change: 'x >= 75  →  x >= 70', js: 'function f(x) { if (x >= 90) return "A"; if (x >= 70) return "B"; if (x >= 50) return "C"; return "FX"; }' },
    { line: 6, change: 'x >= 50  →  x > 50', js: 'function f(x) { if (x >= 90) return "A"; if (x >= 75) return "B"; if (x > 50) return "C"; return "FX"; }' },
    { line: 3, change: 'return "A"  →  return "B"', js: 'function f(x) { if (x >= 90) return "B"; if (x >= 75) return "B"; if (x >= 50) return "C"; return "FX"; }' },
    { line: 6, change: 'x >= 50  →  x >= 40', js: 'function f(x) { if (x >= 90) return "A"; if (x >= 75) return "B"; if (x >= 40) return "C"; return "FX"; }' },
    { line: 4, change: 'x >= 75  →  x >= 76', js: 'function f(x) { if (x >= 90) return "A"; if (x >= 76) return "B"; if (x >= 50) return "C"; return "FX"; }' },
  ],
};

function normalizeMutantTask(raw) {
  if (!isText(raw?.python) || !isText(raw?.js) || !Array.isArray(raw?.mutants)) return null;
  const mutants = raw.mutants
    .filter((m) => isText(m?.js))
    .slice(0, 8)
    .map((m, i) => ({ line: Number.isInteger(m.line) ? m.line : null, change: isText(m.change) ? clean(m.change) : `zmena ${i + 1}`, js: String(m.js) }));
  if (mutants.length < 3) return null;
  return {
    title: isText(raw.title) ? clean(raw.title) : 'Funkcia f(x)',
    description: isText(raw.description) ? clean(raw.description) : '',
    inputHint: isText(raw.inputHint) ? clean(raw.inputHint) : 'celé číslo',
    python: String(raw.python).replace(/\s+$/, ''),
    js: String(raw.js),
    mutants,
  };
}

function MutantsGame({ TASK, onNew }) {
  const [tests, setTests] = useState([{ input: '', expected: '' }, { input: '', expected: '' }]);
  const [run, setRun] = useState(null); // výsledok spustenia
  const [running, setRunning] = useState(false);
  const total = run ? run.mutants.filter((m) => !m.equivalent).length : TASK.mutants.length;
  const killed = run ? run.mutants.filter((m) => m.killed).length : 0;

  const update = (i, key, value) => { setTests(tests.map((t, j) => (j === i ? { ...t, [key]: value } : t))); setRun(null); };

  // vstup môže byť celé aj desatinné číslo (2.5 aj 2,5)
  const toNumber = (v) => Number(String(v).trim().replace(',', '.'));
  const isNumber = (v) => /^-?\d+([.,]\d+)?$/.test(String(v).trim());

  const runTests = async () => {
    const filled = tests.filter((t) => isNumber(t.input));
    setRunning(true);
    const res = await runMutants(TASK.js, TASK.mutants.map((m) => m.js), filled.map((t) => toNumber(t.input)));
    setRunning(false);
    if (!res.ok) { setRun({ error: res.error, mutants: TASK.mutants.map((m) => ({ ...m })), testState: [] }); return; }
    const testState = filled.map((t, k) => ({ ...t, actual: res.origOut[k], valid: sameValue(res.origOut[k], t.expected) }));
    const mutants = TASK.mutants.map((m, mi) => {
      const equivalent = res.equivalent[mi];
      const killer = !equivalent && res.mutOut[mi]
        ? testState.find((t, k) => t.valid && res.mutOut[mi][k] !== res.origOut[k]) : null;
      return { ...m, equivalent, killed: !!killer };
    });
    setRun({ mutants, testState, error: null });
  };

  const badTest = (t) => run?.testState?.find((x) => x.input === t.input && x.expected === t.expected && !x.valid);

  return (
    <div className="m-layout m-layout--mutants">
      <div className="m-stack">
        <Panel className="task-head">
          <span className="task-head__label"><i className="pi pi-bolt" /> {TASK.title}</span>
          {TASK.description && <p>{TASK.description}</p>}
          <span className="pill">Vstup: {TASK.inputHint}</span>
        </Panel>
        <CodeView code={TASK.python} title="f.py – pôvodný kód" lang="Python"
          highlightLines={run ? run.mutants.filter((m) => m.killed && m.line).map((m) => m.line) : []} />
        <Panel title="Tvoje testy" icon="pi pi-check-square"
          actions={<Button label="Pridať test" icon="pi pi-plus" text size="small" onClick={() => { setTests([...tests, { input: '', expected: '' }]); setRun(null); }} />}>
          <div className="test-table">
            <div className="test-table__head"><span>#</span><span>vstup x</span><span>očakávam f(x)</span><span /></div>
            {tests.map((t, i) => {
              const bad = badTest(t);
              return (
                <div key={i} className={`test-table__row ${bad ? 'is-bad' : ''}`}>
                  <span className="test-table__num">{i + 1}</span>
                  <InputText value={t.input} onChange={(e) => update(i, 'input', e.target.value.replace(/[^\d.,-]/g, ''))} placeholder="napr. 75 alebo 2.5" inputMode="decimal" className="mono-input" />
                  <InputText value={t.expected} onChange={(e) => update(i, 'expected', e.target.value)} placeholder="výsledok" className="mono-input" />
                  <Button icon="pi pi-times" rounded text size="small" severity="secondary" aria-label="Odstrániť test"
                    onClick={() => { setTests(tests.filter((_, j) => j !== i)); setRun(null); }} />
                  {bad && <small className="test-table__err">Tento test je zlý. Pôvodný kód vráti „{bad.actual}“.</small>}
                </div>
              );
            })}
          </div>
          <Button label={running ? 'Spúšťam…' : 'Spustiť testy proti mutantom'} icon={running ? 'pi pi-spin pi-spinner' : 'pi pi-bolt'}
            className="btn-primary w-full" disabled={running} onClick={runTests} />
        </Panel>
      </div>

      <Panel title="Mutanti" icon="pi pi-bolt" className="mutants-panel">
        <div className="mutants-score">
          <ScoreRing value={killed} max={Math.max(total, 1)} label="zabitých" color="var(--sf-red)" size={110} />
          <p>{run?.error ? `Testy sa nepodarilo spustiť: ${run.error}`
            : !run ? `V kóde sa skrýva ${TASK.mutants.length} mutantov s drobnou chybou. Napíš testy, ktoré ich odhalia.`
              : killed === total ? 'Všetci mutanti sú mŕtvi. Tvoje testy sú výborné!'
                : 'Niektorí mutanti prežili. Skús hraničné hodnoty a vstupy okolo podmienok v kóde.'}</p>
        </div>
        <div className="mutant-grid">
          {(run?.mutants || TASK.mutants).map((m, i) => {
            const dead = run && m.killed;
            const state = !run || run.error ? 'čaká' : m.equivalent ? 'ekvivalentný' : dead ? 'zabitý' : 'prežil';
            return (
              <div key={i} className={`mutant ${dead ? 'is-dead' : run && !run.error && !m.equivalent ? 'is-alive' : ''} ${m.equivalent ? 'is-equivalent' : ''}`}>
                <span className="mutant__icon"><i className={dead ? 'pi pi-check' : 'pi pi-bolt'} /></span>
                <div>
                  <strong>Mutant #{i + 1}</strong>
                  <span className="mutant__change">{dead || m.equivalent ? m.change : `${m.line ? `riadok ${m.line} · ` : ''}???`}</span>
                </div>
                <span className="mutant__state">{state}</span>
              </div>
            );
          })}
        </div>
        <Button label="Nová úloha od AI" icon="pi pi-sparkles" outlined onClick={onNew} />
      </Panel>
    </div>
  );
}

export function Mutants({ files = [] }) {
  const ai = useAiContent('mutanti', files, DEMO_MUTANT_TASK, normalizeMutantTask, { task: true });
  return (
    <TaskShell ai={ai} files={files} loadingTitle="AI vymýšľa funkciu a schováva do nej mutantov">
      <MutantsGame key={`${ai.status}-${ai.data.js}`} TASK={ai.data} onNew={ai.reload} />
    </TaskShell>
  );
}


const DEMO_CLIENT_TASK = {
  title: 'Cena lístka do kina',
  starter: 'def ticket_price(age):\n    return 5\n',
  steps: [
    { label: 'Základná cena', message: 'Ahoj! Potrebujem funkciu ticket_price(age), ktorá vráti cenu lístka do kina. Zatiaľ platí každý 5 €.' },
    { label: 'Deti', message: 'Super! Ešte jedna vec: deti do 12 rokov platia polovicu.' },
    { label: 'Študenti', message: 'Šéf chce aj študentskú zľavu 30 %. Funkcia musí vedieť, či je zákazník študent.' },
    { label: 'Víkend', message: 'Posledná zmena, sľubujem 😅 Cez víkend je každý lístok o 1 € drahší.' },
  ],
};

function normalizeClientTask(raw) {
  const steps = (Array.isArray(raw?.steps) ? raw.steps : [])
    .filter((st) => isText(st?.message))
    .slice(0, 5)
    .map((st, i) => ({ label: isText(st.label) ? clean(st.label) : `Krok ${i + 1}`, message: clean(st.message) }));
  if (steps.length < 2) return null;
  return { title: isText(raw.title) ? clean(raw.title) : 'Úloha od zákazníka', starter: isText(raw.starter) ? String(raw.starter) : '', steps };
}


export function diffLines(a, b) {
  const A = a.replace(/\t/g, '    ').split('\n');
  const B = b.replace(/\t/g, '    ').split('\n');
  const key = (l) => l.trim();
  const n = A.length, m = B.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
    dp[i][j] = key(A[i]) === key(B[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  }
  const ops = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && key(A[i]) === key(B[j])) { ops.push({ t: 'same', text: B[j] }); i++; j++; }
    else if (j < m && (i >= n || dp[i][j + 1] >= dp[i + 1][j])) { ops.push({ t: 'add', text: B[j] }); j++; }
    else { ops.push({ t: 'del', text: A[i] }); i++; }
  }
  const real = (o) => o.text.trim() !== '';
  return {
    ops,
    added: ops.filter((o) => o.t === 'add' && real(o)).length,
    removed: ops.filter((o) => o.t === 'del' && real(o)).length,
  };
}

const linesWord = (n) => (n === 1 ? 'riadok' : n >= 2 && n <= 4 ? 'riadky' : 'riadkov');

// ---------- Rýchla kontrola kódu bez AI (Python) ----------
function analyzeClientCode(snapshots, starter, steps) {
  const good = [];
  const bad = [];
  const final = snapshots[snapshots.length - 1] || '';
  const lines = final.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));

  // Kroky, kde kód zostal rovnaký alebo prázdny
  snapshots.forEach((sn, i) => {
    if (i === 0) return; // kostra môže prvú požiadavku spĺňať už sama
    if (sn.trim() === snapshots[i - 1].trim()) bad.push(`Krok ${i + 1} (${steps[i].label}): kód si vôbec nezmenil, požiadavka zákazníka ostala nesplnená.`);
  });
  if (/^\s*pass\s*$/m.test(final)) bad.push('Vo finálnom kóde ostalo „pass“, funkcia teda nič nerobí.');
  if (!/\breturn\b/.test(final)) bad.push('Funkcia nič nevracia (chýba return), zákazník nedostane výsledok.');

  // Čísla natvrdo v podmienkach a výpočtoch
  const constLine = /^[A-Z_][A-Z0-9_]*\s*=/;
  const magic = new Set();
  lines.forEach((l) => {
    if (constLine.test(l) || /^def\s/.test(l)) return;
    (l.match(/(?<![\w.])\d+(?:\.\d+)?(?![\w.])/g) || []).forEach((num) => { if (!['0', '1'].includes(num)) magic.add(num); });
  });
  const constants = lines.filter((l) => constLine.test(l)).length;
  if (magic.size >= 3) bad.push(`Čísla natvrdo v kóde (${[...magic].slice(0, 5).join(', ')}). Keď zákazník zmení cenu alebo hranicu, musíš ich hľadať po celom kóde. Daj ich do konštánt, napr. CHILD_DISCOUNT = 0.5.`);
  if (constants > 0) good.push(`Použil si ${constants} ${constants === 1 ? 'konštantu' : 'konštánt'} namiesto čísel natvrdo, zmena hodnoty je potom na jednom mieste.`);

  // Dlhé reťaze if/elif
  const branches = lines.filter((l) => /^(if|elif)\b/.test(l)).length;
  if (branches >= 5) bad.push(`Máš ${branches} vetiev if/elif. Pri každej novej kategórii pribudne ďalšia. Pravidlá môžeš dať do slovníka (napr. DISCOUNTS = {"child": 0.5, "student": 0.3}).`);
  if (/\{[^}]*:[^}]*\}/.test(final) || /dict\(/.test(final)) good.push('Pravidlá máš v slovníku, novú kategóriu pridáš jedným riadkom.');

  // Duplicita
  const count = {};
  lines.filter((l) => l.length > 8 && !/^(else|def)\b/.test(l)).forEach((l) => { count[l] = (count[l] || 0) + 1; });
  const dup = Object.entries(count).filter(([, c]) => c > 1);
  if (dup.length) bad.push(`Rovnaký riadok sa opakuje: „${dup[0][0]}“ (${dup[0][1]}×). Opakovaný kód presuň do premennej alebo funkcie.`);

  // Viac malých funkcií
  const funcs = lines.filter((l) => /^def\s/.test(l)).length;
  if (funcs >= 2) good.push(`Kód si rozdelil do ${funcs} funkcií, každá rieši jednu vec.`);

  // Prepisovanie vs. rozširovanie
  snapshots.forEach((sn, i) => {
    if (i === 0) return;
    const d = diffLines(snapshots[i - 1], sn);
    const name = `Krok ${i + 1} (${steps[i].label})`;
    if (d.removed >= 3 && d.removed >= d.added) bad.push(`${name}: zmazal si ${d.removed} ${linesWord(d.removed)}. Riešenie si prepisoval, namiesto toho, aby si ho len rozšíril.`);
    else if (d.added + d.removed >= 7) bad.push(`${name}: musel si zmeniť ${d.added + d.removed} riadkov (+${d.added} / −${d.removed}). Kód nebol pripravený na túto zmenu, často pomôže nový parameter a jedna úprava výsledku (napr. price += WEEKEND_FEE) namiesto kopírovania podmienok.`);
    else if (d.added + d.removed > 0 && d.removed <= 1 && d.added <= 4) good.push(`${name}: stačilo ti pridať ${d.added} ${linesWord(d.added)}${d.removed ? ` a upraviť ${d.removed}` : ''}, kód bol pripravený na zmenu.`);
  });

  return { good, bad };
}

function DiffView({ ops }) {
  return (
    <div className="diffview">
      {ops.map((o, k) => (
        <div key={k} className={`diffview__line diffview__line--${o.t}`}>
          <span className="diffview__sign">{o.t === 'add' ? '+' : o.t === 'del' ? '−' : ''}</span>
          <code>{o.text || ' '}</code>
        </div>
      ))}
    </div>
  );
}

function ClientResult({ TASK, snapshots, onRetry, onNew }) {
  const STEPS = TASK.steps;
  const diffs = useMemo(() => snapshots.map((sn, i) => diffLines(i === 0 ? TASK.starter : snapshots[i - 1], sn)), [snapshots, TASK.starter]);
  const local = useMemo(() => analyzeClientCode(snapshots, TASK.starter, STEPS), [snapshots, TASK.starter, STEPS]);
  const [review, setReview] = useState({ status: 'loading' });
  const [open, setOpen] = useState(STEPS.length > 1 ? 1 : 0);
  const [showSolution, setShowSolution] = useState(false);

  useEffect(() => {
    let alive = true;
    reviewRequirements({ title: TASK.title, steps: STEPS.map((st, i) => ({ label: st.label, message: st.message, code: snapshots[i] })) })
      .then((r) => {
        if (!alive) return;
        const steps = STEPS.map((_, i) => ({ ok: !!r.steps?.[i]?.ok, comment: isText(r.steps?.[i]?.comment) ? clean(r.steps[i].comment) : '' }));
        setReview({
          status: 'ai',
          steps,
          design: Math.max(0, Math.min(100, Math.round(Number(r.design) || 0))),
          good: (r.good || []).filter(isText).map(clean),
          improve: (r.improve || []).filter(isText).map(clean),
          solution: isText(r.solution) ? String(r.solution) : '',
          verdict: isText(r.verdict) ? clean(r.verdict) : '',
        });
      })
      .catch((e) => alive && setReview({ status: 'error', error: e.message }));
    return () => { alive = false; };
  }, [TASK, STEPS, snapshots]);

  // Náročnosť zmien: kroky 2+ (pridané + zmazané riadky)
  const later = diffs.slice(1).map((d) => d.added + d.removed);
  const avg = later.length ? later.reduce((a, b) => a + b, 0) / later.length : 0;
  const changeScore = Math.round(Math.max(0, Math.min(100, 100 - Math.max(0, avg - 3) * 9)));
  const ai = review.status === 'ai';
  const met = ai ? review.steps.filter((st) => st.ok).length : null;
  const designLocal = Math.max(0, Math.min(100, 60 + local.good.length * 12 - local.bad.length * 12));
  const design = ai ? review.design : designLocal;
  const total = ai
    ? Math.round((met / STEPS.length) * 50 + design * 0.3 + changeScore * 0.2)
    : Math.round(design * 0.5 + changeScore * 0.5);
  const maxBar = Math.max(1, ...diffs.map((d) => Math.max(d.added, d.removed)));
  const good = ai && review.good.length ? review.good : local.good;
  const improve = ai && review.improve.length ? review.improve : local.bad;

  return (
    <div className="m-stack">
      <Panel title="Vyhodnotenie" icon="pi pi-chart-bar">
        {review.status === 'loading' && <div className="voice-message"><i className="pi pi-spin pi-spinner" /> AI kontroluje, či tvoj kód spĺňa každú požiadavku zákazníka…</div>}
        {review.status === 'error' && <div className="voice-message"><i className="pi pi-info-circle" /> AI nebola dostupná ({review.error}). Správnosť kódu sa nedá overiť, zobrazujem len rýchlu kontrolu kódu a počty zmien.</div>}
        <div className="client-summary">
          <ScoreRing value={total} label="celkovo" size={130} />
          <div className="client-summary__stats">
            <div className="client-stat">
              <span className="client-stat__icon client-stat__icon--green"><i className="pi pi-check-square" /></span>
              <div><strong>{ai ? `${met} z ${STEPS.length}` : '–'}</strong><span>splnených požiadaviek</span></div>
            </div>
            <div className="client-stat">
              <span className="client-stat__icon client-stat__icon--indigo"><i className="pi pi-sitemap" /></span>
              <div><strong>{design} / 100</strong><span>návrh kódu{ai ? '' : ' (rýchla kontrola)'}</span></div>
            </div>
            <div className="client-stat">
              <span className="client-stat__icon client-stat__icon--amber"><i className="pi pi-pencil" /></span>
              <div><strong>{avg.toFixed(1).replace('.', ',')} {linesWord(Math.round(avg))}</strong><span>priemerne zmenených na krok (od kroku 2)</span></div>
            </div>
          </div>
        </div>
        {ai && review.verdict && <p className="analogy-result__verdict">{review.verdict}</p>}
        <p className="client-howto">
          <i className="pi pi-info-circle" /><span>Celkové skóre: {ai ? '50 % splnené požiadavky, 30 % návrh kódu, 20 % koľko riadkov si musel meniť.' : '50 % rýchla kontrola kódu, 50 % koľko riadkov si musel meniť.'} Dobre navrhnutý kód zvládne novú požiadavku tak, že pár riadkov <b>pridáš</b>, nie že veľa <b>prepisuješ</b>.</span>
        </p>
      </Panel>

      <Panel title="Krok po kroku" icon="pi pi-list">
        <div className="client-steps">
          {STEPS.map((st, i) => {
            const d = diffs[i];
            const r = ai ? review.steps[i] : null;
            return (
              <button key={i} type="button" className={`client-step ${open === i ? 'is-open' : ''} ${r ? (r.ok ? 'is-ok' : 'is-bad') : ''}`} onClick={() => setOpen(i)}>
                <span className="client-step__head">
                  <span className="client-step__num">{i + 1}</span>
                  <strong>{st.label}</strong>
                  {r && <i className={r.ok ? 'pi pi-check-circle' : 'pi pi-times-circle'} />}
                </span>
                <span className="client-step__counts">
                  <span className="chg chg--add">+{d.added}</span>
                  <span className="chg chg--del">−{d.removed}</span>
                </span>
                <span className="client-step__comment">{r ? (r.comment || (r.ok ? 'Požiadavka splnená.' : 'Požiadavka nie je splnená.')) : review.status === 'loading' ? 'AI kontroluje…' : 'Správnosť neoverená.'}</span>
              </button>
            );
          })}
        </div>
        <div className="client-detail">
          <Bubble from="client" name={`Zákazník · požiadavka ${open + 1}`}>{STEPS[open].message}</Bubble>
          <div className="client-detail__legend">
            Zmeny oproti {open === 0 ? 'pôvodnej kostre' : `kroku ${open}`}:
            <span className="chg chg--add">pridané: +{diffs[open].added}</span>
            <span className="chg chg--del">zmazané: −{diffs[open].removed}</span>
          </div>
          <DiffView ops={diffs[open].ops} />
        </div>
      </Panel>

      <div className="m-layout m-layout--split">
        <Panel title="Čo si spravil dobre" icon="pi pi-thumbs-up" className="client-list client-list--good">
          {good.length ? <ul>{good.map((t) => <li key={t}><i className="pi pi-check" /> {t}</li>)}</ul> : <p className="client-empty">Zatiaľ nič výrazné. Skús pri ďalšej úlohe konštanty alebo slovník s pravidlami.</p>}
        </Panel>
        <Panel title="Čo zlepšiť" icon="pi pi-lightbulb" className="client-list client-list--bad">
          {improve.length ? <ul>{improve.map((t) => <li key={t}><i className="pi pi-arrow-right" /> {t}</li>)}</ul> : <p className="client-empty">Nenašla som žiadny problém. Výborne!</p>}
        </Panel>
      </div>

      <Panel title="Pridané a zmazané riadky v každom kroku" icon="pi pi-bars" className="client-chart">
        <div className="bars bars--split">
          {diffs.map((d, i) => (
            <div key={i} className="bars__col">
              <span className="bars__pair">
                <span className="bars__bar bars__bar--add" style={{ height: `${(d.added / maxBar) * 120}px` }} title={`+${d.added}`} />
                <span className="bars__bar bars__bar--del" style={{ height: `${(d.removed / maxBar) * 120}px` }} title={`−${d.removed}`} />
              </span>
              <span className="bars__label">Krok {i + 1}</span>
            </div>
          ))}
        </div>
        <div className="bars-legend"><span className="chg chg--add">pridané riadky</span><span className="chg chg--del">zmazané riadky</span></div>
      </Panel>

      {ai && review.solution && (showSolution
        ? <CodeView code={review.solution} title="Vzorové riešenie od AI" lang="Python" />
        : <Button label="Ukáž vzorové riešenie" icon="pi pi-eye" outlined onClick={() => setShowSolution(true)} />)}

      <div className="m-actions">
        <Button label="Skúsiť znova" icon="pi pi-refresh" outlined onClick={onRetry} />
        <Button label="Nový zákazník od AI" icon="pi pi-sparkles" className="btn-primary" onClick={onNew} />
      </div>
    </div>
  );
}

function ChangingRequirementsGame({ TASK, onNew }) {
  const STEPS = TASK.steps;
  const [step, setStep] = useState(0);
  const [code, setCode] = useState(TASK.starter);
  const [snapshots, setSnapshots] = useState([]);
  const done = step >= STEPS.length;

  const submit = () => { setSnapshots([...snapshots, code]); setStep(step + 1); };
  const diffs = snapshots.map((sn, i) => diffLines(i === 0 ? TASK.starter : snapshots[i - 1], sn));

  return (
    <div className="m-stack">
      <Panel className="task-head">
        <span className="task-head__label"><i className="pi pi-briefcase" /> {TASK.title}</span>
      </Panel>
      <Steps total={STEPS.length} current={Math.min(step, STEPS.length)} labels={STEPS.map((st) => st.label)} />

      {done ? (
        <ClientResult TASK={TASK} snapshots={snapshots} onNew={onNew}
          onRetry={() => { setStep(0); setSnapshots([]); setCode(TASK.starter); }} />
      ) : (
        <div className="m-layout m-layout--split">
          <Panel title="Správy od zákazníka" icon="pi pi-briefcase" className="client-chat">
            <div className="chat-scroll">
              {STEPS.slice(0, step + 1).map((st, i) => (
                <div key={i} className="chat-group">
                  <Bubble from="client" name={`Zákazník · požiadavka ${i + 1}`}>{st.message}</Bubble>
                  {i < step && (
                    <Bubble from="me">Hotovo ✔ <span className="chg chg--on-dark">+{diffs[i].added} / −{diffs[i].removed}</span></Bubble>
                  )}
                </div>
              ))}
            </div>
          </Panel>
          <Panel title="Tvoj kód" icon="pi pi-code" dark className="editor-panel" actions={<span className="pill pill--dark">Python</span>}>
            <InputTextarea className="code-editor" value={code} onChange={(e) => setCode(e.target.value)} rows={14} spellCheck={false} />
            <div className="m-actions m-actions--end">
              <Button label={step === STEPS.length - 1 ? 'Odovzdať' : 'Hotovo, ďalšia požiadavka'} icon="pi pi-send" className="btn-primary" onClick={submit} />
            </div>
          </Panel>
        </div>
      )}
    </div>
  );
}

export function ChangingRequirements({ files = [] }) {
  const ai = useAiContent('zakaznik', files, DEMO_CLIENT_TASK, normalizeClientTask, { task: true });
  return (
    <TaskShell ai={ai} files={files} loadingTitle="AI hľadá nového zákazníka so zadaním">
      <ChangingRequirementsGame key={`${ai.status}-${ai.data.title}-${ai.data.steps[0]?.message}`} TASK={ai.data} onNew={ai.reload} />
    </TaskShell>
  );
}


const DEMO_TRANSLATE_TASK = {
  title: 'Spočítaj párne čísla v zozname',
  python: {
    code: 'def count_even(numbers):\n    count = 0\n    for n in numbers:\n        if n % 2 == 0:\n            count += 1\n    return count',
    idiomatic: 'def count_even(numbers):\n    return sum(1 for n in numbers if n % 2 == 0)',
    starter: 'def count_even(numbers):\n    ',
  },
  java: {
    code: 'public static int countEven(List<Integer> numbers) {\n    int count = 0;\n    for (int n : numbers) {\n        if (n % 2 == 0) {\n            count++;\n        }\n    }\n    return count;\n}',
    idiomatic: 'public static long countEven(List<Integer> numbers) {\n    return numbers.stream()\n                  .filter(n -> n % 2 == 0)\n                  .count();\n}',
    starter: 'public static int countEven(List<Integer> numbers) {\n    \n}',
  },
};

function normalizeTranslateTask(raw) {
  const ok = (l) => isText(l?.code) && isText(l?.idiomatic);
  if (!ok(raw?.python) || !ok(raw?.java)) return null;
  const lang = (l) => ({ code: String(l.code), idiomatic: String(l.idiomatic), starter: isText(l.starter) ? String(l.starter) : '' });
  return { title: isText(raw.title) ? clean(raw.title) : 'Preklad algoritmu', python: lang(raw.python), java: lang(raw.java) };
}

// Náhradné hodnotenie bez AI – základné kontroly syntaxe a konvencií
function localTranslationChecks(to, code) {
  if (to === 'Java') {
    return [
      { label: 'Bodkočiarky a zložené zátvorky', ok: /;/.test(code) && /\{[\s\S]*\}/.test(code) },
      { label: 'Deklarované typy', ok: /\b(int|long|double|boolean|String|List<|void)\b/.test(code) },
      { label: 'Názvy v štýle camelCase', ok: !/\b[a-z]+_[a-z]+\s*\(/.test(code) },
      { label: 'Obsahuje return', ok: /return/.test(code) },
    ];
  }
  return [
    { label: 'Funkcia cez def', ok: /\bdef\s+\w+\s*\(/.test(code) },
    { label: 'Bez bodkočiarok a { }', ok: !/;|\{|\}/.test(code) },
    { label: 'Odsadenie namiesto blokov', ok: /\n\s{2,}\S/.test(code) },
    { label: 'Názvy v štýle snake_case', ok: !/\bdef\s+[a-z]+[A-Z]\w*\s*\(/.test(code) },
  ];
}

function TranslateGame({ TASK, onNew }) {
  const [dir, setDir] = useState('py-java');
  const from = dir === 'py-java' ? 'Python' : 'Java';
  const to = dir === 'py-java' ? 'Java' : 'Python';
  const src = dir === 'py-java' ? TASK.python : TASK.java;
  const target = dir === 'py-java' ? TASK.java : TASK.python;
  const [code, setCode] = useState(target.starter);
  const [review, setReview] = useState(null);
  const [reviewing, setReviewing] = useState(false);
  const [showIdiomatic, setShowIdiomatic] = useState(false);

  const switchDir = (d) => {
    setDir(d); setReview(null); setShowIdiomatic(false);
    setCode((d === 'py-java' ? TASK.java : TASK.python).starter);
  };

  const check = async () => {
    setReviewing(true);
    try {
      const r = await reviewTranslation({ from, to, source: src.code, translation: code });
      setReview({
        ai: true,
        score: Math.max(0, Math.min(100, Math.round(Number(r.score) || 0))),
        checks: (r.checks || []).filter((c) => isText(c?.label)).map((c) => ({ label: clean(c.label), ok: !!c.ok })),
        tips: (r.tips || []).filter(isText),
        verdict: isText(r.verdict) ? r.verdict : '',
        idiomatic: isText(r.idiomatic) ? r.idiomatic : target.idiomatic,
      });
    } catch (e) {
      const checks = localTranslationChecks(to, code);
      setReview({ ai: false, error: e.message, score: Math.round((checks.filter((c) => c.ok).length / checks.length) * 100), checks, tips: [], verdict: '', idiomatic: target.idiomatic });
    }
    setReviewing(false);
  };

  const badge = (l) => (l === 'Python' ? <span className="lang-badge lang-badge--py">Py</span> : <span className="lang-badge lang-badge--java">J</span>);

  return (
    <div className="m-stack">
      <Panel className="task-head">
        <span className="task-head__label"><i className="pi pi-arrow-right-arrow-left" /> {TASK.title}</span>
      </Panel>
      <div className="lang-switch">
        <button type="button" className={dir === 'py-java' ? 'is-active' : ''} onClick={() => switchDir('py-java')}>
          {badge('Python')} Python <i className="pi pi-arrow-right" /> {badge('Java')} Java
        </button>
        <button type="button" className={dir === 'java-py' ? 'is-active' : ''} onClick={() => switchDir('java-py')}>
          {badge('Java')} Java <i className="pi pi-arrow-right" /> {badge('Python')} Python
        </button>
      </div>

      <div className="m-layout m-layout--split">
        <CodeView code={src.code} title={`Pôvodný kód · ${from}`} lang={from} />
        <Panel title={`Tvoj preklad · ${to}`} icon="pi pi-pencil" dark className="editor-panel">
          <InputTextarea className="code-editor" value={code} rows={11} spellCheck={false}
            onChange={(e) => { setCode(e.target.value); setReview(null); }} />
          <div className="m-actions m-actions--end">
            <Button label={reviewing ? 'AI kontroluje…' : 'Skontrolovať preklad'} icon={reviewing ? 'pi pi-spin pi-spinner' : 'pi pi-check'}
              className="btn-primary" disabled={reviewing || !code.trim()} onClick={check} />
          </div>
        </Panel>
      </div>

      {review && (
        <Panel title="Vyhodnotenie" icon="pi pi-sparkles">
          {!review.ai && <div className="voice-message"><i className="pi pi-info-circle" /> AI nebola dostupná ({review.error}). Zobrazujem len základné kontroly.</div>}
          <div className="translate-result">
            <ScoreRing value={review.score} label={`štýl ${to}`} />
            <div className="translate-result__body">
              {review.verdict && <p className="analogy-result__verdict">{review.verdict}</p>}
              <ul className="checklist">
                {review.checks.map((r) => (
                  <li key={r.label} className={r.ok ? 'is-ok' : 'is-bad'}><i className={r.ok ? 'pi pi-check-circle' : 'pi pi-times-circle'} /> {r.label}</li>
                ))}
              </ul>
              {review.tips.length > 0 && (
                <ul className="tips">{review.tips.map((t) => <li key={t}><i className="pi pi-lightbulb" /> {t}</li>)}</ul>
              )}
            </div>
          </div>
          {showIdiomatic ? (
            <CodeView code={review.idiomatic} title={`Typický zápis v jazyku ${to}`} lang={to} />
          ) : (
            <Button label={`Ukáž, ako by to napísal skúsený ${to === 'Java' ? 'Javista' : 'Pythonista'}`} icon="pi pi-eye" outlined onClick={() => setShowIdiomatic(true)} />
          )}
        </Panel>
      )}
      <div className="m-actions"><Button label="Nový algoritmus od AI" icon="pi pi-sparkles" outlined onClick={onNew} /></div>
    </div>
  );
}

export function Translate({ files = [] }) {
  const ai = useAiContent('preklad', files, DEMO_TRANSLATE_TASK, normalizeTranslateTask, { task: true });
  return (
    <TaskShell ai={ai} files={files} loadingTitle="AI vymýšľa algoritmus na preklad">
      <TranslateGame key={`${ai.status}-${ai.data.python.code}`} TASK={ai.data} onNew={ai.reload} />
    </TaskShell>
  );
}
