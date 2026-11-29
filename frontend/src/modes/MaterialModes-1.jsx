
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from 'primereact/button';
import { InputTextarea } from 'primereact/inputtextarea';
import { InputText } from 'primereact/inputtext';
import { Bubble, ScoreRing, Steps, Panel, Stat, DemoNote, normalize, formatTime, AiLoading, AiSourceBar } from './ui.jsx';
import { useAiContent, isText, clean, evaluateAnalogy, saveAnalogy, fetchAnalogies, evaluateExplanation } from '../lib/ai.js';
import { getUser } from '../lib/storage.js';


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


const DEMO_THESES = [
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
  const t = normalize(text);
  let s = Math.min(55, t.length / 3);
  ['pretoze', 'napriklad', 'priklad', 'preto', 'avsak', 'ale', 'data', 'skusenost', 'vysledok'].forEach((k) => { if (t.includes(k)) s += 9; });
  return Math.min(100, Math.round(s));
};

function DebateGame({ THESES }) {
  const [thesis, setThesis] = useState(null);
  const [round, setRound] = useState(0);
  const [answer, setAnswer] = useState('');
  const [log, setLog] = useState([]); // {counter, answer, score}
  const done = thesis && round >= thesis.counters.length;
  const avg = log.length ? Math.round(log.reduce((s, l) => s + l.score, 0) / log.length) : 0;

  if (!thesis) {
    return (
      <div className="m-stack">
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

const DEMO_TOPICS = [
  { topic: 'Vysvetli, ako funguje rekurzia', points: ['Funkcia volá sama seba', 'Potrebuje ukončovaciu podmienku', 'Problém sa zmenšuje pri každom volaní', 'Volania sa ukladajú na zásobník'] },
  { topic: 'Opíš dátovú štruktúru zásobník', points: ['Princíp LIFO', 'Operácie push a pop', 'Pracuje sa len s vrchom', 'Príklad použitia: volania funkcií'] },
  { topic: 'Vysvetli rozdiel medzi triedou a objektom', points: ['Trieda je šablóna', 'Objekt je inštancia triedy', 'Objekt má vlastný stav', 'Z jednej triedy viac objektov'] },
];


function normalizeTopics(raw) {
  const list = (Array.isArray(raw?.topics) ? raw.topics : [])
    .filter((t) => isText(t?.topic) && Array.isArray(t.points) && t.points.filter(isText).length >= 2)
    .slice(0, 4)
    .map((t) => ({ topic: clean(t.topic), points: t.points.filter(isText).slice(0, 6).map(clean) }));
  return list.length ? list : null;
}

function analyseLocally(segments) {
  return segments.map((s) => {
    const t = normalize(s.text);
    const fill = (t.match(FILLERS) || []).length;
    if (/neviem|nie som si isty|zabudol/.test(t)) return { ...s, level: 'bad', note: 'Tu si sa stratil. Túto časť si zopakuj.' };
    if (fill >= 2 || t.split(' ').length < 4) return { ...s, level: 'warn', note: 'Váhanie alebo príliš krátka veta.' };
    return { ...s, level: 'good', note: '' };
  });
}

const SpeechRecognitionApi = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;

function VoiceGame({ TOPICS, files }) {
  const [topicIdx, setTopicIdx] = useState(0);
  const [topic, setTopic] = useState(TOPICS[0].topic);
  const [recording, setRecording] = useState(false);
  const [segments, setSegments] = useState([]);
  const [interim, setInterim] = useState('');
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState(null);
  const [evaluating, setEvaluating] = useState(false);
  const [message, setMessage] = useState('');
  const [sec, setSec] = useTimer(recording);
  const recRef = useRef(null);
  const wantRef = useRef(false); // používateľ chce nahrávať – po pauze mikrofón znova zapneme
  const startRef = useRef(0);
  const interimRef = useRef(''); // rozpracovaná veta – pri pauze alebo stope ju uložíme
  const points = TOPICS[topicIdx]?.points || [];


  const flushInterim = () => {
    const text = interimRef.current.trim();
    interimRef.current = '';
    setInterim('');
    if (text) {
      const t = Math.round((Date.now() - startRef.current) / 1000);
      setSegments((prev) => [...prev, { t, text }]);
    }
  };

  useEffect(() => () => { wantRef.current = false; recRef.current?.stop(); }, []);

  const pickTopic = (i) => {
    if (recording) return;
    setTopicIdx(i); setTopic(TOPICS[i].topic); setSegments([]); setTyped(''); setResult(null); setMessage(''); setSec(0);
  };

  const start = () => {
    setSegments([]); setResult(null); setMessage(''); setInterim(''); setSec(0);
    if (!SpeechRecognitionApi) return;
    const rec = new SpeechRecognitionApi();
    rec.lang = 'sk-SK';
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let live = '';
      for (let k = e.resultIndex; k < e.results.length; k++) {
        const r = e.results[k];
        if (!r || !r[0]) continue;
        const text = r[0].transcript.trim();
        if (r.isFinal) {
          if (text) {
            const t = Math.round((Date.now() - startRef.current) / 1000);
            setSegments((prev) => [...prev, { t, text }]);
          }
        } else {
          live += r[0].transcript;
        }
      }
      interimRef.current = live;
      setInterim(live);
    };
    rec.onerror = (e) => {
      const messages = {
        'not-allowed': 'Prehliadač nepovolil mikrofón. Klikni na ikonu vľavo od adresy a povoľ ho.',
        'service-not-allowed': 'Prehliadač nepovolil rozpoznávanie reči. Skús Google Chrome.',
        'audio-capture': 'Nenašiel sa mikrofón. Skontroluj, či je pripojený a povolený vo Windows.',
        network: 'Rozpoznávanie reči potrebuje internet (Chrome a Edge ho robia na svojich serveroch).',
        'language-not-supported': 'Prehliadač nepodporuje slovenčinu. Skús Google Chrome.',
      };
      if (e.error === 'no-speech' || e.error === 'aborted') return; // ticho – mikrofón len znova zapneme
      if (['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(e.error)) wantRef.current = false;
      setMessage(messages[e.error] || `Chyba rozpoznávania reči: ${e.error}`);
    };
    rec.onend = () => {
      flushInterim();
      if (wantRef.current) {
        try { rec.start(); return; } catch { /* nepodarilo sa – ukončíme */ }
      }
      setRecording(false);
    };
    startRef.current = Date.now();
    wantRef.current = true;
    recRef.current = rec;
    try { rec.start(); setRecording(true); } catch { setMessage('Mikrofón sa nepodarilo spustiť.'); }
  };

  const stop = () => {
    wantRef.current = false;
    recRef.current?.stop(); // onend uloží aj rozpracovanú vetu
    setRecording(false);
    setTimeout(flushInterim, 400); // poistka, ak by prehliadač onend nezavolal
  };

  const collectSegments = () => {
    if (segments.length) return segments;
    if (!typed.trim()) return [];
    let t = 0;
    return typed.split(/(?<=[.!?])\s+/).filter((x) => x.trim()).map((text) => {
      const seg = { t, text: text.trim() };
      t += Math.max(2, Math.round(text.split(' ').length / 2.3));
      return seg;
    });
  };

  const evaluate = async () => {
    const segs = collectSegments();
    if (!segs.length) {
      setMessage(SpeechRecognitionApi ? 'Najprv stlač mikrofón a niečo povedz.' : 'Najprv napíš svoj výklad.');
      return;
    }
    setMessage('');
    setEvaluating(true);
    try {
      const res = await evaluateExplanation(files, { topic, points, segments: segs });
      const byIndex = new Map((res.segments || []).map((x) => [Number(x.i), x]));
      const evaluated = segs.map((sg, i) => {
        const r = byIndex.get(i) || {};
        const level = ['good', 'warn', 'bad'].includes(r.level) ? r.level : 'good';
        return { ...sg, level, note: isText(r.note) ? clean(r.note) : '' };
      });
      setResult({
        segments: evaluated,
        score: Math.max(0, Math.min(100, Math.round(Number(res.score) || 0))),
        covered: (res.covered || []).filter(isText),
        missing: (res.missing || []).filter(isText),
        summary: isText(res.summary) ? res.summary : '',
        ai: true,
      });
    } catch (e) {
      const evaluated = analyseLocally(segs);
      setResult({
        segments: evaluated,
        score: Math.round((evaluated.filter((x) => x.level === 'good').length / evaluated.length) * 100),
        covered: [], missing: [], summary: '', ai: false, error: e.message,
      });
    }
    setEvaluating(false);
  };

  const res = result;
  const total = res ? Math.max(1, res.segments[res.segments.length - 1].t + 4) : 1;
  const count = (lvl) => (res ? res.segments.filter((x) => x.level === lvl).length : 0);
  const canEvaluate = !recording && !evaluating && (segments.length > 0 || typed.trim());

  return (
    <div className="m-stack">
      <Panel className="voice-panel">
        <span className="mirror-label"><i className="pi pi-bookmark" /> Vyber tému výkladu</span>
        <div className="topic-list">
          {TOPICS.map((t, i) => (
            <button key={i} type="button" className={`topic-item ${i === topicIdx ? 'is-active' : ''}`} onClick={() => pickTopic(i)} disabled={recording}>
              <span className="topic-item__num">{i + 1}</span>
              <span>{t.topic}</span>
            </button>
          ))}
        </div>
        <InputText value={topic} onChange={(e) => setTopic(e.target.value)} className="w-full" disabled={recording} aria-label="Téma výkladu" />

        <div className="voice-center">
          <button type="button" className={`mic ${recording ? 'is-on' : ''}`} onClick={recording ? stop : start}
            disabled={!SpeechRecognitionApi || evaluating} aria-label={recording ? 'Zastaviť nahrávanie' : 'Začať nahrávať'}>
            <i className={recording ? 'pi pi-stop' : 'pi pi-microphone'} />
          </button>
          <div className="voice-time">{formatTime(sec)}</div>
          <p className="muted">
            {!SpeechRecognitionApi ? 'Tvoj prehliadač nepodporuje rozpoznávanie reči (použi Chrome alebo Edge). Výklad môžeš napísať.'
              : recording ? 'Nahrávam… vysvetľuj, akoby si bol na skúške. Na konci stlač stop.'
                : 'Stlač mikrofón a vysvetli tému nahlas.'}
          </p>
          {recording && (
            <p className="voice-live">
              <span className="voice-live__dot" /> Počúvam · zachytené vety: <b>{segments.length}</b>
            </p>
          )}
          {recording && <div className="wave">{Array.from({ length: 24 }).map((_, i) => <span key={i} style={{ animationDelay: `${i * 0.05}s` }} />)}</div>}
        </div>

        {(segments.length > 0 || interim) && (
          <div className="transcript">
            {segments.map((s, i) => <p key={i}><span>{formatTime(s.t)}</span> {s.text}</p>)}
            {interim && <p className="transcript__live"><span>…</span> {interim}</p>}
          </div>
        )}

        {!SpeechRecognitionApi && (
          <InputTextarea autoResize rows={4} value={typed} onChange={(e) => setTyped(e.target.value)}
            placeholder="Napíš svoj výklad sem…" className="w-full" />
        )}

        {message && <div className="voice-message"><i className="pi pi-exclamation-circle" /> {message}</div>}

        <div className="m-actions">
          <Button label={evaluating ? 'AI hodnotí výklad…' : 'Vyhodnotiť výklad'} icon={evaluating ? 'pi pi-spin pi-spinner' : 'pi pi-chart-bar'}
            className="btn-primary" size="large" onClick={evaluate} disabled={!canEvaluate} />
          {segments.length > 0 && !recording && !evaluating && (
            <Button label="Nahrať znova" icon="pi pi-refresh" text onClick={() => { setSegments([]); setResult(null); setSec(0); }} />
          )}
        </div>
      </Panel>

      {res && (
        <Panel title="Časová os pochopenia" icon="pi pi-clock">
          {!res.ai && (
            <div className="voice-message"><i className="pi pi-info-circle" /> AI nebola dostupná ({res.error}). Hodnotené len podľa váhania v reči.</div>
          )}

          <div className="voice-score">
            <ScoreRing value={res.score} label="výklad" size={110} />
            <div>
              <h4>{res.score >= 80 ? 'Výborný výklad!' : res.score >= 55 ? 'Dobrý základ, niečo chýba' : 'Túto tému si ešte zopakuj'}</h4>
              {res.summary && <p>{res.summary}</p>}
            </div>
          </div>

          <div className="timeline">
            {res.segments.map((s, i) => {
              const end = res.segments[i + 1]?.t ?? total;
              return <div key={i} className={`timeline__seg is-${s.level}`} style={{ flexGrow: Math.max(1, end - s.t) }} title={`${formatTime(s.t)} – ${s.text}`} />;
            })}
          </div>
          <div className="timeline__axis"><span>00:00</span><span>{formatTime(total)}</span></div>

          <div className="timeline-stats">
            <Stat icon="pi pi-check-circle" value={count('good')} label="správne vety" color="green" />
            <Stat icon="pi pi-exclamation-triangle" value={count('warn')} label="nepresné / mimo témy" color="amber" />
            <Stat icon="pi pi-times-circle" value={count('bad')} label="chybné vety" color="rose" />
          </div>

          {res.ai && (res.covered.length > 0 || res.missing.length > 0) && (
            <div className="points-check">
              <div>
                <h4 className="ok"><i className="pi pi-check-circle" /> Čo si vysvetlil</h4>
                <ul>{res.covered.length ? res.covered.map((p) => <li key={p}>{p}</li>) : <li className="muted">Zatiaľ nič z kľúčových bodov</li>}</ul>
              </div>
              <div>
                <h4 className="bad"><i className="pi pi-exclamation-circle" /> Čo ti chýbalo</h4>
                <ul>{res.missing.length ? res.missing.map((p) => <li key={p}>{p}</li>) : <li className="muted">Nič, pokryl si všetko!</li>}</ul>
              </div>
            </div>
          )}

          <ul className="moments">
            {res.segments.map((s, i) => (
              <li key={i} className={`moments__item is-${s.level}`}>
                <span className="moments__time">{formatTime(s.t)}</span>
                <div><p>„{s.text}“</p>{s.note && <span>{s.note}</span>}</div>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}

export function VoiceTimeline({ files = [] }) {
  const ai = useAiContent('casova-os', files, DEMO_TOPICS, normalizeTopics);
  return (
    <AiGame ai={ai} files={files} loadingTitle="AI pripravuje témy na výklad">
      <VoiceGame key={ai.status} TOPICS={ai.data} files={files} />
    </AiGame>
  );
}


const DEMO_TERMS = [
  { term: 'Rekurzia', hints: ['Súvisí s tým, ako sa funkcie volajú.', 'Bez ukončovacej podmienky skončí chybou.', 'Využíva zásobník volaní.', 'Faktoriál sa často počíta práve takto.', 'Funkcia volá sama seba.'] },
  { term: 'Zásobník', hints: ['Je to dátová štruktúra.', 'Má len jeden „koniec“, s ktorým pracuješ.', 'Operácie push a pop.', 'Princíp LIFO.', 'Anglicky stack.'] },
  { term: 'Polymorfizmus', hints: ['Jeden zo štyroch pilierov OOP.', 'Súvisí s dedičnosťou a rozhraniami.', 'Rovnaké volanie môže robiť rôzne veci.', 'Prekrytie metód (override) je jeho príkladom.', 'Z gréčtiny „mnoho tvarov“.'] },
];
const POINTS = [100, 80, 60, 40, 20];

function GuessTermGame({ TERMS }) {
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

// =========================================================
// 4. SPOJ DVOJICE
// =========================================================
const DEMO_PAIRS = [
  ['Zásobník', 'Posledný dnu, prvý von (LIFO)'],
  ['Fronta', 'Prvý dnu, prvý von (FIFO)'],
  ['Rekurzia', 'Funkcia volá sama seba'],
  ['Zapuzdrenie', 'Skrytie vnútorného stavu objektu'],
  ['Big O', 'Odhad rastu zložitosti algoritmu'],
  ['Hashovanie', 'Prevod kľúča na index v tabuľke'],
];

function MatchPairsGame({ PAIRS }) {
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

// =========================================================
// 5. ÚNIKOVKA
// =========================================================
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

// =========================================================
// 6. VYMYSLI PRIROVNANIE
// Pojmy generuje AI z materiálov, prirovnanie hodnotí AI,
// galéria spolužiakov sa načíta z databázy až po ohodnotení.
// =========================================================
const DEMO_CONCEPTS = [
  { name: 'Fronta', definition: 'Dátová štruktúra, z ktorej sa prvky vyberajú v poradí, v akom boli vložené.', keys: ['Kto príde prvý, odchádza prvý', 'Zachováva poradie prvkov', 'Nové prvky sa pridávajú na koniec'] },
  { name: 'Cache', definition: 'Malá rýchla pamäť, ktorá uchováva často používané dáta.', keys: ['Je rýchlejšia ako hlavná pamäť', 'Má obmedzenú veľkosť', 'Drží často používané veci'] },
  { name: 'API', definition: 'Rozhranie, cez ktoré spolu programy komunikujú podľa daných pravidiel.', keys: ['Má jasne dané pravidlá', 'Skrýva vnútornú implementáciu', 'Komunikuje cez požiadavky a odpovede'] },
  { name: 'Rekurzia', definition: 'Funkcia, ktorá na vyriešenie problému volá sama seba.', keys: ['Problém sa delí na menšie rovnaké', 'Potrebuje ukončovaciu podmienku', 'Funkcia volá sama seba'] },
  { name: 'Zásobník', definition: 'Dátová štruktúra, z ktorej sa ako prvý vyberá naposledy vložený prvok.', keys: ['Posledný vložený ide von prvý', 'Pracuje sa len s vrchom', 'Operácie push a pop'] },
];

// { concepts: [{ name, definition, keys: [3×] }] }
function normalizeConcepts(raw) {
  const list = (Array.isArray(raw?.concepts) ? raw.concepts : [])
    .filter((c) => isText(c?.name) && Array.isArray(c.keys) && c.keys.filter(isText).length >= 1)
    .slice(0, 5)
    .map((c) => ({ name: clean(c.name), definition: isText(c.definition) ? clean(c.definition) : '', keys: c.keys.filter(isText).slice(0, 3).map(clean) }));
  return list.length >= 2 ? list : null;
}

// Náhradné hodnotenie, keď AI nie je dostupná: hľadá slová z kľúčových vlastností
function localEvaluate(concept, text) {
  const t = normalize(text);
  const hit = (key) => normalize(key).split(' ').filter((w) => w.length >= 4).some((w) => t.includes(w.slice(0, 5)));
  const fits = concept.keys.filter(hit);
  const misses = concept.keys.filter((k) => !hit(k)).map((k) => `Chýba: ${k.charAt(0).toLowerCase()}${k.slice(1)}`);
  return {
    score: Math.min(100, 30 + fits.length * 22 + (t.includes(' ako ') ? 4 : 0)),
    fits,
    misses,
    verdict: 'Hodnotené offline podľa kľúčových slov (AI nebola dostupná).',
    offline: true,
  };
}

function AnalogyGame({ CONCEPTS }) {
  const [idx, setIdx] = useState(0);
  const [texts, setTexts] = useState({}); // text prirovnania pre každý pojem
  const [results, setResults] = useState({}); // výsledok hodnotenia pre každý pojem
  const [evaluating, setEvaluating] = useState(false);
  const [gallery, setGallery] = useState({ status: 'idle', items: [], error: null, ownId: null });
  const c = CONCEPTS[idx];
  const text = texts[idx] || '';
  const rated = results[idx];
  const doneCount = Object.keys(results).length;

  const loadGallery = async (concept, ownId) => {
    setGallery({ status: 'loading', items: [], error: null, ownId });
    try {
      const items = await fetchAnalogies(concept);
      setGallery({ status: 'ok', items: Array.isArray(items) ? items : [], error: null, ownId });
    } catch (e) {
      setGallery({ status: 'error', items: [], error: e.message, ownId });
    }
  };

  const rate = async () => {
    setEvaluating(true);
    let result;
    try {
      result = await evaluateAnalogy({ concept: c.name, definition: c.definition, keys: c.keys, analogy: text });
      result = {
        score: Math.max(0, Math.min(100, Math.round(Number(result.score) || 0))),
        fits: (result.fits || []).filter(isText),
        misses: (result.misses || []).filter(isText),
        verdict: isText(result.verdict) ? result.verdict : '',
      };
    } catch (e) {
      result = { ...localEvaluate(c, text), error: e.message };
    }
    setResults((r) => ({ ...r, [idx]: result }));
    setEvaluating(false);


    let ownId = null;
    try {
      const saved = await saveAnalogy({ concept: c.name, text: text.trim(), score: result.score, author: getUser()?.name || 'Anonym' });
      ownId = saved?.id ?? null;
    } catch { /* databáza nedostupná – galéria ukáže dôvod */ }
    loadGallery(c.name, ownId);
  };

  const pick = (i) => {
    setIdx(i);
    setGallery({ status: 'idle', items: [], error: null, ownId: null });
    if (results[i]) loadGallery(CONCEPTS[i].name, null);
  };

  return (
    <div className="m-stack">
      <div className="concept-chips">
        {CONCEPTS.map((x, i) => (
          <button key={x.name} type="button" className={`concept-chip ${i === idx ? 'is-active' : ''} ${results[i] ? 'is-done' : ''}`} onClick={() => pick(i)}>
            {results[i] && <i className="pi pi-check" />} {x.name}
            {results[i] && <span className="concept-chip__score">{results[i].score} %</span>}
          </button>
        ))}
        <span className="concept-progress">{doneCount} / {CONCEPTS.length} hotovo</span>
      </div>

      <div className="m-layout m-layout--split">
        <Panel className="analogy-card">
          <span className="analogy-card__label">Vysvetli prirovnaním · pojem {idx + 1} z {CONCEPTS.length}</span>
          <h2>{c.name} je ako…</h2>
          <InputTextarea autoResize rows={4} value={text} disabled={evaluating}
            onChange={(e) => { setTexts({ ...texts, [idx]: e.target.value }); }}
            placeholder={`${c.name} je ako… (niečo zo života, napr. z kuchyne, školy, športu)`} />
          <div className="m-actions m-actions--end">
            {rated && idx + 1 < CONCEPTS.length && (
              <Button label="Ďalší pojem" icon="pi pi-arrow-right" iconPos="right" outlined onClick={() => pick(idx + 1)} />
            )}
            <Button label={evaluating ? 'AI hodnotí…' : rated ? 'Ohodnotiť znova' : 'Ohodnotiť prirovnanie'}
              icon={evaluating ? 'pi pi-spin pi-spinner' : 'pi pi-sparkles'} className="btn-primary"
              disabled={!text.trim() || evaluating} onClick={rate} />
          </div>

          {rated && (
            <div className="analogy-result">
              <ScoreRing value={rated.score} label="presnosť" size={100} />
              <div className="analogy-result__lists">
                {rated.verdict && <p className="analogy-result__verdict">{rated.verdict}</p>}
                <div>
                  <h4 className="ok"><i className="pi pi-check-circle" /> Čo sedí</h4>
                  <ul>{rated.fits.length ? rated.fits.map((d) => <li key={d}>{d}</li>) : <li className="muted">Zatiaľ nič konkrétne</li>}</ul>
                </div>
                <div>
                  <h4 className="bad"><i className="pi pi-exclamation-circle" /> Kde to pokrivká</h4>
                  <ul>{rated.misses.length ? rated.misses.map((d) => <li key={d}>{d}</li>) : <li className="muted">Nikde, výborné!</li>}</ul>
                </div>
                {rated.offline && <small className="muted"><i className="pi pi-info-circle" /> {rated.error}</small>}
              </div>
            </div>
          )}
        </Panel>

        <Panel title="Prirovnania spolužiakov" icon="pi pi-users">
          {!rated ? (
            <div className="gallery-locked">
              <span className="gallery-locked__icon"><i className="pi pi-lock" /></span>
              <strong>Najprv vymysli vlastné prirovnanie</strong>
              <p>Prirovnania spolužiakov k pojmu „{c.name}“ sa odomknú, keď to svoje necháš ohodnotiť.</p>
            </div>
          ) : gallery.status === 'loading' || gallery.status === 'idle' ? (
            <p className="muted"><i className="pi pi-spin pi-spinner" /> Načítavam prirovnania…</p>
          ) : gallery.status === 'error' ? (
            <div className="gallery-locked">
              <span className="gallery-locked__icon"><i className="pi pi-database" /></span>
              <strong>Galéria je nedostupná</strong>
              <p>Nepodarilo sa spojiť s databázou ({gallery.error}).</p>
            </div>
          ) : gallery.items.length === 0 ? (
            <p className="muted">Zatiaľ tu nie je žiadne prirovnanie. Buď prvý!</p>
          ) : (
            <ul className="gallery">
              {gallery.items.map((g, i) => (
                <li key={g.id ?? i} className={g.id === gallery.ownId ? 'is-own' : ''}>
                  <p>„{g.text}“</p>
                  <span className="gallery__meta">
                    {i === 0 && <i className="pi pi-trophy" />} <b>{g.score} %</b> · {g.id === gallery.ownId ? 'Ty' : (g.author || 'Anonym').split(' ')[0]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

export function Analogy({ files = [] }) {
  const ai = useAiContent('prirovnanie', files, DEMO_CONCEPTS, normalizeConcepts);
  return (
    <AiGame ai={ai} files={files} loadingTitle="AI vyberá pojmy na prirovnania">
      <AnalogyGame key={ai.status} CONCEPTS={ai.data} />
    </AiGame>
  );
}

// =========================================================
// 7. DOPLŇ SLAJD
// =========================================================
// {{slovo}} = zakryté miesto
const DEMO_SLIDE = {
  title: 'Zásobník (Stack)',
  lecture: 'Prednáška 4 · Dátové štruktúry',
  bullets: [
    'Zásobník pracuje na princípe {{LIFO}}: posledný vložený prvok ide von ako prvý.',
    'Vloženie prvku sa nazýva {{push}}, odobratie prvku {{pop}}.',
    'Prvok na vrchu si pozrieme bez odobratia operáciou {{peek}}.',
    'Volania funkcií si program ukladá na {{zásobník}} volaní.',
  ],
};

function FillSlideGame({ SLIDE }) {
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


function normalizeTheses(raw) {
  const list = (Array.isArray(raw?.theses) ? raw.theses : [])
    .filter((t) => isText(t?.text) && Array.isArray(t.counters) && t.counters.filter(isText).length >= 2)
    .slice(0, 3)
    .map((t) => ({ text: clean(t.text).replace(/^[„"]|[“"]$/g, ''), counters: t.counters.filter(isText).slice(0, 3).map(clean) }));
  return list.length ? list : null;
}


function normalizeTerms(raw) {
  const list = (Array.isArray(raw?.terms) ? raw.terms : [])
    .filter((t) => isText(t?.term) && Array.isArray(t.hints) && t.hints.filter(isText).length >= 3)
    .slice(0, 5)
    .map((t) => {
      const hints = t.hints.filter(isText).map(clean).slice(0, 5);
      while (hints.length < 5) hints.push(`Začína na „${clean(t.term).charAt(0)}“ a má ${clean(t.term).length} znakov.`);
      return { term: clean(t.term), hints };
    });
  return list.length ? list : null;
}


function normalizeMatchPairs(raw) {
  const list = (Array.isArray(raw?.pairs) ? raw.pairs : [])
    .filter((p) => isText(p?.term) && isText(p?.def))
    .slice(0, 8)
    .map((p) => [clean(p.term), clean(p.def)]);
  return list.length >= 3 ? list : null;
}

function normalizeSlide(raw) {
  const bullets = (Array.isArray(raw?.bullets) ? raw.bullets : [])
    .filter((b) => isText(b) && /\{\{[^{}]+\}\}/.test(b))
    .slice(0, 6)
    .map(clean);
  if (bullets.length < 2) return null;
  return {
    title: isText(raw.title) ? clean(raw.title) : 'Zhrnutie témy',
    lecture: isText(raw.lecture) ? clean(raw.lecture) : 'Tvoje materiály',
    bullets,
  };
}

function AiGame({ ai, files, loadingTitle, children }) {
  if (ai.status === 'loading') return <AiLoading files={files} title={loadingTitle} />;
  return (
    <div className="m-stack">
      <AiSourceBar ai={ai} files={files} />
      {children}
    </div>
  );
}

export function Debate({ files = [] }) {
  const ai = useAiContent('debata', files, DEMO_THESES, normalizeTheses);
  return (
    <AiGame ai={ai} files={files} loadingTitle="AI hľadá v látke sporné tvrdenia">
      <DebateGame key={ai.status} THESES={ai.data} />
    </AiGame>
  );
}

export function GuessTerm({ files = [] }) {
  const ai = useAiContent('hadaj-pojem', files, DEMO_TERMS, normalizeTerms);
  return (
    <AiGame ai={ai} files={files} loadingTitle="AI vyberá pojmy a píše nápovedy">
      <GuessTermGame key={ai.status} TERMS={ai.data} />
    </AiGame>
  );
}

export function MatchPairs({ files = [] }) {
  const ai = useAiContent('spoj-dvojice', files, DEMO_PAIRS, normalizeMatchPairs);
  return (
    <AiGame ai={ai} files={files} loadingTitle="AI pripravuje dvojice pojmov">
      <MatchPairsGame key={ai.status} PAIRS={ai.data} />
    </AiGame>
  );
}

export function FillSlide({ files = [] }) {
  const ai = useAiContent('dopln-slajd', files, DEMO_SLIDE, normalizeSlide);
  return (
    <AiGame ai={ai} files={files} loadingTitle="AI pripravuje slajd z tvojej prednášky">
      <FillSlideGame key={ai.status} SLIDE={ai.data} />
    </AiGame>
  );
}
