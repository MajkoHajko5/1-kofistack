
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { InputTextarea } from 'primereact/inputtextarea';
import { InputText } from 'primereact/inputtext';
import { Bubble, ScoreRing, Steps, Panel, Stat, DemoNote, normalize, formatTime } from './ui.jsx';


function useTimer(running) {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [running]);
  return [sec, setSec];
}

const shuffle = (arr) => [...arr].sort(() => Math.random() - 0.5);


const THESES = [
  {
    text: 'Agilný vývoj je pre študentský projekt lepší ako waterfall.',
    counters: [
      'Waterfall má jasné fázy a termíny. Pri pevnom zadaní od vyučujúceho je predvídateľnejší. Prečo by ste mali meniť plán?',
      'Agilné metódy predpokladajú stály kontakt so zákazníkom. Kto je zákazník pri školskom projekte?',
      'Krátke šprinty znamenajú viac stretnutí. Nie je to pre tím študentov, ktorí majú aj iné predmety, zbytočná réžia?',
    ],
  },
  {
    text: 'Unit testy sa oplatia písať aj pri malom projekte.',
    counters: [
      'Malý projekt sa dá otestovať ručne za pár minút. Prečo strácať čas písaním testov?',
      'Testy treba udržiavať. Pri každej zmene ich musíš prepisovať, nie je to dvojitá práca?',
      'Aj so 100 % pokrytím môže mať program chyby. Čo teda testy naozaj zaručia?',
    ],
  },
  {
    text: 'Dobre napísaný kód nepotrebuje komentáre.',
    counters: [
      'Kód povie ČO robí, ale nie PREČO. Ako zistí kolega, prečo si zvolil práve toto riešenie?',
      'Pri zložitých algoritmoch ani dobré názvy nestačia. Nie je komentár rýchlejší ako čítať 50 riadkov?',
      'Verejné API potrebuje dokumentáciu. Nie sú dokumentačné komentáre tiež komentáre?',
    ],
  },
];

const rateArgument = (text) => {
  // AI: sem príde skutočné hodnotenie argumentu
  const t = normalize(text);
  let s = Math.min(55, t.length / 3);
  ['pretoze', 'napriklad', 'priklad', 'preto', 'avsak', 'ale', 'data', 'skusenost', 'vysledok'].forEach((k) => { if (t.includes(k)) s += 9; });
  return Math.min(100, Math.round(s));
};

export function Debate() {
  const [thesis, setThesis] = useState(null);
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState('');
  const [log, setLog] = useState([]); // {counter, answer, score}
  const done = thesis && round >= thesis.counters.length;
  const avg = log.length ? Math.round(log.reduce((s, l) => s + l.score, 0) / log.length) : 0;

  if (!thesis) {
    return (
      <div className="m-stack">
        <DemoNote>Tvrdenia sa po napojení AI vyberú z tvojich materiálov.</DemoNote>
        <h2 className="m-title">Vyber si tvrdenie, ktoré budeš obhajovať</h2>
        <div className="thesis-grid">
          {THESES.map((t, i) => (
            <button key={i} type="button" className="thesis-card" onClick={() => setThesis(t)}>
              <i className="pi pi-megaphone" />
              <p>„{t.text}“</p>
              <span>Obhajovať <i className="pi pi-arrow-right" /></span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const send = () => {
    setLog([...log, { counter: thesis.counters[round], answer, score: rateArgument(answer) }]);
    setAnswer('');
    setRound(round + 1);
  };

  return (
    <div className="m-layout m-layout--debate">
      <Panel className="debate-main">
        <div className="debate-thesis">
          <span className="debate-thesis__label">Obhajuješ</span>
          <p>„{thesis.text}“</p>
        </div>

        <div className="versus">
          <div className="versus__side"><span className="dash-user__avatar">TY</span> Ty</div>
          <span className="versus__vs">VS</span>
          <div className="versus__side versus__side--ai">AI oponent <span className="bubble__avatar"><i className="pi pi-sparkles" /></span></div>
        </div>

        <div className="chat-scroll">
          {log.map((l, i) => (
            <div key={i} className="chat-group">
              <Bubble from="ai" name={`Protiargument ${i + 1}`}>{l.counter}</Bubble>
              <Bubble from="me">{l.answer || <em>(bez odpovede)</em>}</Bubble>
            </div>
          ))}
          {!done && <Bubble from="ai" name={`Protiargument ${round + 1}`}>{thesis.counters[round]}</Bubble>}
        </div>

        {!done ? (
          <div className="answer-box">
            <InputTextarea autoResize rows={3} value={answer} onChange={(e) => setAnswer(e.target.value)}
              placeholder="Vyvráť to. Použi dôvod a príklad…" />
            <div className="answer-box__actions">
              <span className="muted"><i className="pi pi-lightbulb" /> Tip: „pretože…“, „napríklad…“</span>
              <Button label="Odpovedať" icon="pi pi-send" className="btn-primary" onClick={send} />
            </div>
          </div>
        ) : (
          <div className="m-actions">
            <Button label="Nová debata" icon="pi pi-refresh" outlined onClick={() => { setThesis(null); setRound(0); setLog([]); }} />
          </div>
        )}
      </Panel>

      <div className="m-stack">
        <Panel title="Presvedčivosť" icon="pi pi-chart-line">
          <div className="meter">
            <div className="meter__track"><div className="meter__fill" style={{ width: `${avg}%` }} /></div>
            <div className="meter__labels"><span>AI vyhráva</span><strong>{avg} %</strong><span>Ty vyhrávaš</span></div>
          </div>
          <Steps total={thesis.counters.length} current={round} />
        </Panel>

        {done && (
          <Panel title="Verdikt poroty" icon="pi pi-trophy" className="verdict-panel">
            <ScoreRing value={avg} label="celkovo" />
            <ul className="criteria">
              {[
                ['Logika argumentov', Math.min(100, avg + 8)],
                ['Príklady a dôkazy', log.some((l) => normalize(l.answer).includes('priklad')) ? 85 : 35],
                ['Reakcia na protiargument', Math.max(20, avg - 5)],
              ].map(([label, v]) => (
                <li key={label}>
                  <span>{label}</span>
                  <span className="area-list__bar"><span style={{ width: `${v}%` }} /></span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </div>
  );
}


const FILLERS = /\b(ehm|eee|proste|vlastne|asi|akoze|nejako|tak nejak|neviem)\b/g;

function analyse(segments) {

  return segments.map((s) => {
    const t = normalize(s.text);
    const fill = (t.match(FILLERS) || []).length;
    let level = 'good';
    let note = 'Jasné a sebaisté vysvetlenie.';
    if (/neviem|nie som si isty|zabudol/.test(t)) { level = 'bad'; note = 'Tu si sa stratil. Túto časť si zopakuj.'; }
    else if (fill >= 2 || t.split(' ').length < 4) { level = 'warn'; note = 'Váhanie a výplňové slová. Možno si tu neistý.'; }
    return { ...s, level, note };
  });
}

export function VoiceTimeline() {
  const [topic, setTopic] = useState('Vysvetli, ako funguje rekurzia');
  const [recording, setRecording] = useState(false);
  const [segments, setSegments] = useState([]);
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState(null);
  const [sec, setSec] = useTimer(recording);
  const recRef = useRef(null);
  const startRef = useRef(0);
  const supported = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);

  const start = () => {
    setSegments([]); setResult(null); setSec(0);
    if (supported) {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      const rec = new SR();
      rec.lang = 'sk-SK'; rec.continuous = true; rec.interimResults = false;
      startRef.current = Date.now();
      rec.onresult = (e) => {
        const r = e.results[e.results.length - 1];
        if (r.isFinal) setSegments((prev) => [...prev, { t: Math.round((Date.now() - startRef.current) / 1000), text: r[0].transcript }]);
      };
      rec.onend = () => setRecording(false);
      rec.start();
      recRef.current = rec;
    }
    setRecording(true);
  };

  const stop = () => {
    recRef.current?.stop();
    setRecording(false);
  };

  const evaluate = () => {
    let segs = segments;
    if (!segs.length && typed.trim()) {
      let t = 0;
      segs = typed.split(/(?<=[.!?])\s+/).filter(Boolean).map((text) => {
        const s = { t, text };
        t += Math.max(2, Math.round(text.split(' ').length / 2.3));
        return s;
      });
    }
    if (!segs.length) segs = DEMO_SPEECH;
    setResult(analyse(segs));
  };

  const total = result ? Math.max(1, result[result.length - 1].t + 4) : 1;
  const goodPct = result ? Math.round((result.filter((s) => s.level === 'good').length / result.length) * 100) : 0;

  return (
    <div className="m-stack">
      <Panel className="voice-panel">
        <label className="mirror-label" htmlFor="topic"><i className="pi pi-bookmark" /> Téma výkladu</label>
        <InputText id="topic" value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full" />

        <div className="voice-center">
          <button type="button" className={`mic ${recording ? 'is-on' : ''}`} onClick={recording ? stop : start}
            aria-label={recording ? 'Zastaviť nahrávanie' : 'Začať nahrávať'}>
            <i className={recording ? 'pi pi-stop' : 'pi pi-microphone'} />
          </button>
          <div className="voice-time">{formatTime(sec)}</div>
          <p className="muted">{recording ? 'Nahrávam… vysvetľuj, akoby si bol na skúške.' : 'Stlač mikrofón a vysvetli tému nahlas.'}</p>
          {recording && <div className="wave">{Array.from({ length: 24 }).map((_, i) => <span key={i} style={{ animationDelay: `${i * 0.05}s` }} />)}</div>}
        </div>

        {segments.length > 0 && (
          <div className="transcript">
            {segments.map((s, i) => <p key={i}><span>{formatTime(s.t)}</span> {s.text}</p>)}
          </div>
        )}

        {!supported && (
          <InputTextarea autoResize rows={3} value={typed} onChange={(e) => setTyped(e.target.value)}
            placeholder="Tvoj prehliadač nepodporuje rozpoznávanie reči. Napíš výklad sem (alebo nechaj prázdne pre ukážku)." className="w-full" />
        )}

        <div className="m-actions">
          <Button label="Vyhodnotiť výklad" icon="pi pi-chart-bar" className="btn-primary" size="large" onClick={evaluate} disabled={recording} />
        </div>
      </Panel>

      {result && (
        <Panel title="Časová os pochopenia" icon="pi pi-clock">
          <div className="timeline">
            {result.map((s, i) => {
              const end = result[i + 1]?.t ?? total;
              return (
                <div key={i} className={`timeline__seg is-${s.level}`} style={{ flexGrow: Math.max(1, end - s.t) }}
                  title={`${formatTime(s.t)} – ${s.note}`} />
              );
            })}
          </div>
          <div className="timeline__axis"><span>00:00</span><span>{formatTime(total)}</span></div>

          <div className="timeline-stats">
            <Stat icon="pi pi-check-circle" value={`${goodPct} %`} label="sebaisté časti" color="green" />
            <Stat icon="pi pi-exclamation-triangle" value={result.filter((s) => s.level === 'warn').length} label="miesta váhania" color="amber" />
            <Stat icon="pi pi-times-circle" value={result.filter((s) => s.level === 'bad').length} label="miesta, kde si sa stratil" color="rose" />
          </div>

          <ul className="moments">
            {result.filter((s) => s.level !== 'good').map((s, i) => (
              <li key={i} className={`moments__item is-${s.level}`}>
                <span className="moments__time">{formatTime(s.t)}</span>
                <div><p>„{s.text}“</p><span>{s.note}</span></div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}

const DEMO_SPEECH = [
  { t: 0, text: 'Rekurzia je, keď funkcia volá sama seba.' },
  { t: 5, text: 'Každá rekurzia potrebuje ukončovaciu podmienku, inak by sa volala donekonečna.' },
  { t: 12, text: 'Napríklad faktoriál čísla n je n krát faktoriál n mínus jedna.' },
  { t: 19, text: 'No a potom sa to vlastne ukladá na zásobník, asi proste nejako.' },
  { t: 26, text: 'A prečo nastane stack overflow, to neviem presne.' },
  { t: 32, text: 'Rekurzia sa hodí na stromy a na problémy, ktoré sa dajú rozdeliť na menšie.' },
];


const TERMS = [
  { term: 'Rekurzia', hints: ['Súvisí s tým, ako sa funkcie volajú.', 'Bez ukončovacej podmienky skončí chybou.', 'Využíva zásobník volaní.', 'Faktoriál sa často počíta práve takto.', 'Funkcia volá sama seba.'] },
  { term: 'Zásobník', hints: ['Je to dátová štruktúra.', 'Má len jeden „koniec“, s ktorým pracuješ.', 'Operácie push a pop.', 'Princíp LIFO.', 'Anglicky stack.'] },
  { term: 'Polymorfizmus', hints: ['Jeden zo štyroch pilierov OOP.', 'Súvisí s dedičnosťou a rozhraniami.', 'Rovnaké volanie môže robiť rôzne veci.', 'Prekrytie metód (override) je jeho príkladom.', 'Z gréčtiny „mnoho tvarov“.'] },
];
const POINTS = [100, 80, 60, 40, 20];

export function GuessTerm() {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(1);
  const [guess, setGuess] = useState('');
  const [state, setState] = useState('playing'); // playing | won | lost
  const [wrong, setWrong] = useState(false);
  const [total, setTotal] = useState(0);
  const item = TERMS[i];
  const finished = i >= TERMS.length;

  const check = () => {
    if (normalize(guess) && normalize(item.term).includes(normalize(guess)) && normalize(guess).length > 3) {
      setState('won'); setTotal(total + POINTS[shown - 1]);
    } else {
      setWrong(true); setTimeout(() => setWrong(false), 500);
      if (shown < 5) setShown(shown + 1);
    }
  };
  const next = () => { setI(i + 1); setShown(1); setGuess(''); setState('playing'); };

  if (finished) {
    return (
      <Panel className="finish-card">
        <ScoreRing value={total} max={TERMS.length * 100} label="bodov" color="var(--sf-amber)" />
        <h2>Koniec hry!</h2>
        <p>Získal si {total} z {TERMS.length * 100} bodov.</p>
        <Button label="Hrať znova" icon="pi pi-refresh" className="btn-primary" onClick={() => { setI(0); setTotal(0); setShown(1); setState('playing'); }} />
      </Panel>
    );
  }

  return (
    <div className="m-stack guess">
      <div className="guess-top">
        <span className="pill">Pojem {i + 1} / {TERMS.length}</span>
        <span className="guess-points"><i className="pi pi-star-fill" /> {state === 'won' ? '+' : ''}{POINTS[shown - 1]} bodov za pokus</span>
        <span className="pill pill--amber">Spolu: {total}</span>
      </div>

      <div className="hint-stack">
        {item.hints.map((h, k) => (
          <div key={k} className={`hint ${k < shown || state !== 'playing' ? 'is-open' : ''}`}>
            <span className="hint__num">{k + 1}</span>
            <span className="hint__text">{k < shown || state !== 'playing' ? h : 'Zakrytá nápoveda'}</span>
            <span className="hint__pts">{POINTS[k]}</span>
          </div>
        ))}
      </div>

      {state === 'playing' ? (
        <div className={`guess-input ${wrong ? 'shake' : ''}`}>
          <InputText value={guess} onChange={(e) => setGuess(e.target.value)} placeholder="Tvoj tip…"
            onKeyDown={(e) => e.key === 'Enter' && check()} className="w-full" />
          <Button label="Tipnúť" icon="pi pi-check" className="btn-primary" onClick={check} />
          <Button label="Ďalšia nápoveda" text disabled={shown >= 5} onClick={() => setShown(shown + 1)} />
          <Button label="Vzdať sa" text severity="secondary" onClick={() => setState('lost')} />
        </div>
      ) : (
        <div className={`reveal reveal--${state}`}>
          <span>{state === 'won' ? 'Správne! 🎉' : 'Hľadaný pojem bol'}</span>
          <strong>{item.term}</strong>
          <Button label={i + 1 < TERMS.length ? 'Ďalší pojem' : 'Výsledky'} icon="pi pi-arrow-right" iconPos="right" className="btn-primary" onClick={next} />
        </div>
      )}
    </div>
  );
}


const PAIRS = [
  ['Zásobník', 'Posledný dnu, prvý von (LIFO)'],
  ['Fronta', 'Prvý dnu, prvý von (FIFO)'],
  ['Rekurzia', 'Funkcia volá sama seba'],
  ['Zapuzdrenie', 'Skrytie vnútorného stavu objektu'],
  ['Big O', 'Odhad rastu zložitosti algoritmu'],
  ['Hashovanie', 'Prevod kľúča na index v tabuľke'],
];

export function MatchPairs() {
  const makeTiles = () => shuffle(PAIRS.flatMap(([a, b], i) => [{ id: `t${i}`, pair: i, text: a, kind: 'term' }, { id: `d${i}`, pair: i, text: b, kind: 'def' }]));
  const [tiles, setTiles] = useState(makeTiles);
  const [picked, setPicked] = useState(null);
  const [matched, setMatched] = useState([]);
  const [wrongPair, setWrongPair] = useState([]);
  const [mistakes, setMistakes] = useState(0);
  const [started, setStarted] = useState(false);
  const done = matched.length === PAIRS.length;
  const [sec, setSec] = useTimer(started && !done);
  const best = useMemo(() => Number(localStorage.getItem('sf_match_best')) || null, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (done && (!best || sec < best)) localStorage.setItem('sf_match_best', String(sec));
  }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

  const click = (t) => {
    if (matched.includes(t.pair) || wrongPair.length) return;
    if (!started) setStarted(true);
    if (!picked) { setPicked(t); return; }
    if (picked.id === t.id) { setPicked(null); return; }
    if (picked.pair === t.pair && picked.kind !== t.kind) {
      setMatched([...matched, t.pair]);
      setPicked(null);
    } else {
      setMistakes(mistakes + 1);
      setWrongPair([picked.id, t.id]);
      setTimeout(() => { setWrongPair([]); setPicked(null); }, 650);
    }
  };

  const restart = () => { setTiles(makeTiles()); setMatched([]); setMistakes(0); setStarted(false); setSec(0); setPicked(null); };

  return (
    <div className="m-stack">
      <div className="match-stats">
        <Stat icon="pi pi-clock" value={formatTime(sec)} label="čas" color="indigo" />
        <Stat icon="pi pi-check" value={`${matched.length} / ${PAIRS.length}`} label="spojené" color="green" />
        <Stat icon="pi pi-times" value={mistakes} label="chyby" color="rose" />
        <Stat icon="pi pi-trophy" value={best ? formatTime(best) : '–'} label="tvoj rekord" color="amber" />
      </div>

      {done ? (
        <Panel className="finish-card">
          <span className="feature__icon feature__icon--green big"><i className="pi pi-trophy" /></span>
          <h2>Všetko spojené za {formatTime(sec)}!</h2>
          <p>{mistakes === 0 ? 'Bez jedinej chyby. Paráda!' : `Urobil si ${mistakes} ${mistakes === 1 ? 'chybu' : mistakes < 5 ? 'chyby' : 'chýb'}.`}</p>
          <Button label="Hrať znova" icon="pi pi-refresh" className="btn-primary" onClick={restart} />
        </Panel>
      ) : (
        <div className="match-grid">
          {tiles.map((t) => {
            const isMatched = matched.includes(t.pair);
            return (
              <button key={t.id} type="button" onClick={() => click(t)} disabled={isMatched}
                className={`match-tile match-tile--${t.kind} ${picked?.id === t.id ? 'is-picked' : ''} ${isMatched ? 'is-matched' : ''} ${wrongPair.includes(t.id) ? 'is-wrong' : ''}`}>
                <span className="match-tile__kind">{t.kind === 'term' ? 'Pojem' : 'Definícia'}</span>
                {t.text}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}


const ROOMS = [
  { q: 'Ktorá štruktúra pracuje na princípe FIFO?', options: ['Zásobník', 'Fronta', 'Strom', 'Graf'], correct: 1, digit: 4 },
  { q: 'Aká je zložitosť binárneho vyhľadávania?', options: ['O(n)', 'O(n²)', 'O(log n)', 'O(1)'], correct: 2, digit: 7 },
  { q: 'Čo musí mať každá rekurzívna funkcia?', options: ['Cyklus', 'Ukončovaciu podmienku', 'Globálnu premennú', 'Výnimku'], correct: 1, digit: 1 },
  { q: 'Ktorý pilier OOP skrýva vnútorný stav objektu?', options: ['Dedičnosť', 'Polymorfizmus', 'Abstrakcia', 'Zapuzdrenie'], correct: 3, digit: 9 },
  { q: 'Čo vráti 7 % 3?', options: ['1', '2', '2.33', '0'], correct: 0, digit: 3 },
];

export function EscapeRoom() {
  const [room, setRoom] = useState(0);
  const [wrong, setWrong] = useState(null);
  const [code, setCode] = useState('');
  const [escaped, setEscaped] = useState(false);
  const [sec, setSec] = useTimer(!escaped);
  const allOpen = room >= ROOMS.length;
  const secret = ROOMS.map((r) => r.digit).join('');

  const answer = (k) => {
    if (k === ROOMS[room].correct) { setRoom(room + 1); setWrong(null); }
    else { setWrong(k); setTimeout(() => setWrong(null), 600); }
  };

  return (
    <div className="m-stack escape">
      <div className="escape-top">
        <span className="escape-timer"><i className="pi pi-stopwatch" /> {formatTime(sec)}</span>
        <div className="code-slots">
          {ROOMS.map((r, i) => <span key={i} className={i < room ? 'is-found' : ''}>{i < room ? r.digit : '?'}</span>)}
        </div>
      </div>

      <div className="doors">
        {ROOMS.map((_, i) => (
          <div key={i} className={`door ${i < room ? 'is-open' : ''} ${i === room ? 'is-current' : ''}`}>
            <i className={i < room ? 'pi pi-lock-open' : 'pi pi-lock'} />
            <span>Dvere {i + 1}</span>
          </div>
        ))}
      </div>

      {escaped ? (
        <Panel className="finish-card escape-win">
          <span className="feature__icon feature__icon--green big"><i className="pi pi-sun" /></span>
          <h2>Unikol si za {formatTime(sec)}! 🎉</h2>
          <p>Všetkých 5 dverí odomknutých a kód {secret} správne zadaný.</p>
          <Button label="Hrať znova" icon="pi pi-refresh" className="btn-primary" onClick={() => { setRoom(0); setCode(''); setEscaped(false); setSec(0); }} />
        </Panel>
      ) : !allOpen ? (
        <Panel className="room-card">
          <span className="room-card__label">Dvere {room + 1} z {ROOMS.length}</span>
          <h2>{ROOMS[room].q}</h2>
          <div className="options">
            {ROOMS[room].options.map((o, k) => (
              <button key={k} type="button" className={`option ${wrong === k ? 'is-wrong shake' : ''}`} onClick={() => answer(k)}>
                <span className="option__letter">{String.fromCharCode(65 + k)}</span> {o}
              </button>
            ))}
          </div>
        </Panel>
      ) : (
        <Panel className="room-card room-card--final">
          <span className="room-card__label">Posledné dvere</span>
          <h2>Zadaj 5-miestny kód a unikni</h2>
          <InputText value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 5))}
            className="code-input" placeholder="_ _ _ _ _" />
          <Button label="Odomknúť" icon="pi pi-key" className="btn-primary" size="large" disabled={code.length !== 5}
            onClick={() => code === secret && setEscaped(true)} />
          {code.length === 5 && code !== secret && <small className="field__error"><i className="pi pi-exclamation-circle" /> Nesprávny kód. Pozri sa na číslice hore.</small>}
        </Panel>
      )}
    </div>
  );
}

const CONCEPTS = [
  { name: 'Fronta', keys: [['prv', 'Kto príde prvý, odchádza prvý'], ['poradi', 'Zachováva poradie'], ['koniec', 'Pridáva sa na koniec']], examples: ['Fronta je ako rad v jedálni: kto prišiel prvý, prvý dostane obed.', 'Ako tlačiareň v knižnici, ktorá tlačí dokumenty v poradí, ako prišli.'] },
  { name: 'Cache', keys: [['rychl', 'Je rýchlejšia ako hlavná pamäť'], ['mal', 'Má obmedzenú veľkosť'], ['cast', 'Drží často používané veci']], examples: ['Cache je ako vrecko na bunde, kam si dáš kľúče, aby si ich nehľadal v taške.', 'Ako poličká pri pokladni: malá, ale to najžiadanejšie je hneď po ruke.'] },
  { name: 'API', keys: [['pravidl', 'Má jasne dané pravidlá'], ['nevidi', 'Skrýva, čo je vnútri'], ['poziad', 'Komunikuje cez požiadavky']], examples: ['API je ako čašník: povieš mu, čo chceš, a nemusíš vedieť, čo sa deje v kuchyni.', 'Ako diaľkový ovládač. Tlačidlá sú jasné, elektroniku vnútri vidieť nemusíš.'] },
];

export function Analogy() {
  const [c, setC] = useState(CONCEPTS[0]);
  const [text, setText] = useState('');
  const [rated, setRated] = useState(null);

  const rate = () => {

    const t = normalize(text);
    const hits = c.keys.filter(([k]) => t.includes(k));
    const misses = c.keys.filter(([k]) => !t.includes(k));
    setRated({ score: Math.min(100, 30 + hits.length * 22 + (t.includes(' ako ') ? 4 : 0)), hits, misses });
  };

  return (
    <div className="m-stack">
      <div className="concept-chips">
        {CONCEPTS.map((x) => (
          <button key={x.name} type="button" className={`concept-chip ${x.name === c.name ? 'is-active' : ''}`}
            onClick={() => { setC(x); setText(''); setRated(null); }}>{x.name}</button>
        ))}
      </div>

      <div className="m-layout m-layout--split">
        <Panel className="analogy-card">
          <span className="analogy-card__label">Vysvetli prirovnaním</span>
          <h2>{c.name} je ako…</h2>
          <InputTextarea autoResize rows={4} value={text} onChange={(e) => { setText(e.target.value); setRated(null); }}
            placeholder={`${c.name} je ako… (niečo zo života, napr. z kuchyne, školy, športu)`} />
          <div className="m-actions m-actions--end">
            <Button label="Ohodnotiť prirovnanie" icon="pi pi-sparkles" className="btn-primary" disabled={!text.trim()} onClick={rate} />
          </div>

          {rated && (
            <div className="analogy-result">
              <ScoreRing value={rated.score} label="presnosť" size={100} />
              <div className="analogy-result__lists">
                <div>
                  <h4 className="ok"><i className="pi pi-check-circle" /> Čo sedí</h4>
                  <ul>{rated.hits.length ? rated.hits.map(([, d]) => <li key={d}>{d}</li>) : <li className="muted">Zatiaľ nič konkrétne</li>}</ul>
                </div>
                <div>
                  <h4 className="bad"><i className="pi pi-exclamation-circle" /> Kde to pokrivká</h4>
                  <ul>{rated.misses.length ? rated.misses.map(([, d]) => <li key={d}>Chýba: {d.toLowerCase()}</li>) : <li className="muted">Nikde, výborné!</li>}</ul>
                </div>
              </div>
            </div>
          )}
        </Panel>

        <Panel title="Prirovnania spolužiakov" icon="pi pi-users">
          <DemoNote>Najlepšie prirovnania z tvojej triedy.</DemoNote>
          <ul className="gallery">
            {c.examples.map((e, i) => (
              <li key={i}>
                <p>„{e}“</p>
                <span className="gallery__meta"><i className="pi pi-heart-fill" /> {24 - i * 9} · Študent {i + 1}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}


const SLIDE = {
  title: 'Zásobník (Stack)',
  lecture: 'Prednáška 4 · Dátové štruktúry',
  bullets: [
    'Zásobník pracuje na princípe {{LIFO}}: posledný vložený prvok ide von ako prvý.',
    'Vloženie prvku sa nazýva {{push}}, odobratie prvku {{pop}}.',
    'Prvok na vrchu si pozrieme bez odobratia operáciou {{peek}}.',
    'Volania funkcií si program ukladá na {{zásobník}} volaní.',
  ],
};

export function FillSlide({ files }) {
  const blanks = useMemo(() => SLIDE.bullets.flatMap((b) => [...b.matchAll(/\{\{(.+?)\}\}/g)].map((m) => m[1])), []);
  const [values, setValues] = useState({});
  const [checked, setChecked] = useState(false);
  const correct = blanks.filter((b, i) => normalize(values[i] || '') === normalize(b)).length;

  let counter = -1;
  const renderBullet = (b) =>
    b.split(/(\{\{.+?\}\})/).map((part, k) => {
      const m = part.match(/^\{\{(.+)\}\}$/);
      if (!m) return <span key={k}>{part}</span>;
      counter += 1;
      const idx = counter;
      const ok = normalize(values[idx] || '') === normalize(m[1]);
      return (
        <input
          key={k}
          className={`blank ${checked ? (ok ? 'is-ok' : 'is-bad') : ''}`}
          style={{ width: `${Math.max(4, m[1].length + 2)}ch` }}
          value={checked && !ok && values.reveal ? m[1] : values[idx] || ''}
          onChange={(e) => { setValues({ ...values, [idx]: e.target.value }); setChecked(false); }}
          aria-label={`Doplň slovo ${idx + 1}`}
        />
      );
    });

  return (
    <div className="m-stack">
      <DemoNote>{files.length ? `Slajd sa po napojení AI vyberie zo súboru „${files[0].name}“.` : 'Ukážkový slajd. Po napojení AI sa vyberie z tvojich prednášok.'}</DemoNote>

      <div className="slide">
        <div className="slide__bar">
          <span>{SLIDE.lecture}</span>
          <span>12 / 34</span>
        </div>
        <div className="slide__content">
          <h2>{SLIDE.title}</h2>
          <ul>
            {SLIDE.bullets.map((b, i) => <li key={i}>{renderBullet(b)}</li>)}
          </ul>
        </div>
        <div className="slide__footer">
          <span className="slide__logo">FEI TUKE</span>
          <span className="slide__dots"><i /><i /><i /></span>
        </div>
      </div>

      <div className="slide-actions">
        <span className="pill">{checked ? `${correct} / ${blanks.length} správne` : `${blanks.length} zakrytých slov`}</span>
        <div className="m-actions">
          {checked && correct < blanks.length && (
            <Button label="Ukázať riešenie" icon="pi pi-eye" outlined onClick={() => setValues({ ...values, reveal: true })} />
          )}
          <Button label="Skontrolovať" icon="pi pi-check" className="btn-primary" onClick={() => setChecked(true)} />
        </div>
      </div>
    </div>
  );
}
