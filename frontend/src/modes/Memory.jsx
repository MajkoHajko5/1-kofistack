import { useEffect, useMemo, useState } from 'react';
import { useAiContent, isText, clean } from '../lib/ai.js';
import { AiLoading, AiSourceBar } from './ui.jsx';
import './memory.css';

const DEMO_PAIRS = [
    { term: 'Zásobník', def: 'Posledný dnu, prvý von (LIFO)', icon: 'pi pi-server' },
    { term: 'Fronta', def: 'Prvý dnu, prvý von (FIFO)', icon: 'pi pi-users' },
    { term: 'Rekurzia', def: 'Funkcia volá sama seba', icon: 'pi pi-replay' },
    { term: 'Zapuzdrenie', def: 'Skrytie vnútorného stavu objektu', icon: 'pi pi-lock' },
    { term: 'Big O', def: 'Odhad rastu zložitosti algoritmu', icon: 'pi pi-chart-line' },
    { term: 'Hashovanie', def: 'Prevod kľúča na index v tabuľke', icon: 'pi pi-hashtag' },
    { term: 'Polymorfizmus', def: 'Rovnaké volanie, rôzne správanie', icon: 'pi pi-clone' },
    { term: 'Dedičnosť', def: 'Trieda preberá vlastnosti rodiča', icon: 'pi pi-sitemap' },
    { term: 'Deadlock', def: 'Vlákna navzájom čakajú navždy', icon: 'pi pi-ban' },
    { term: 'API', def: 'Rozhranie na komunikáciu programov', icon: 'pi pi-link' },
];

const LEVELS = [
    { id: 'easy', label: 'Ľahké', pairs: 6, cols: 4, icon: 'pi pi-star' },
    { id: 'medium', label: 'Stredné', pairs: 8, cols: 4, icon: 'pi pi-star-half-fill' },
    { id: 'hard', label: 'Ťažké', pairs: 10, cols: 5, icon: 'pi pi-star-fill' },
];

const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
};

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

const ICONS = ['pi pi-bookmark', 'pi pi-box', 'pi pi-bolt', 'pi pi-cog', 'pi pi-database', 'pi pi-sitemap', 'pi pi-code', 'pi pi-link', 'pi pi-chart-line', 'pi pi-key'];


function normalizePairs(raw) {
    const seen = new Set();
    const pairs = (Array.isArray(raw?.pairs) ? raw.pairs : [])
        .filter((p) => isText(p?.term) && isText(p?.def))
        .filter((p) => { const k = clean(p.term).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; })
        .slice(0, 10)
        .map((p, i) => ({ term: clean(p.term), def: clean(p.def), icon: ICONS[i % ICONS.length] }));
    return pairs.length >= 4 ? pairs : null;
}

function makeDeck(source, count) {
    const chosen = shuffle(source).slice(0, count);
    return shuffle(
        chosen.flatMap((p, i) => [
            { id: `t${i}`, pair: i, kind: 'term', text: p.term, icon: p.icon },
            { id: `d${i}`, pair: i, kind: 'def', text: p.def, icon: p.icon, term: p.term },
        ])
    );
}

export default function Memory({ files = [] }) {
    const ai = useAiContent('pexeso', files, DEMO_PAIRS, normalizePairs);
    const PAIRS = ai.data;
    const [level, setLevel] = useState(null);
    const [deck, setDeck] = useState([]);
    const [open, setOpen] = useState([]); // indexy otočených kariet (max 2)
    const [matched, setMatched] = useState([]); // čísla párov
    const [wrong, setWrong] = useState(false);
    const [lastMatch, setLastMatch] = useState(null);
    const [moves, setMoves] = useState(0);
    const [confused, setConfused] = useState({}); // "A ↔ B": počet
    const [sec, setSec] = useState(0);
    const [running, setRunning] = useState(false);

    const total = deck.length / 2;
    const done = level && matched.length === total;
    const bestKey = level ? `sf_pexeso_best_${level.id}` : '';
    const best = useMemo(() => (level ? Number(localStorage.getItem(bestKey)) || null : null), [level, done]); // eslint-disable-line react-hooks/exhaustive-deps
    const [newRecord, setNewRecord] = useState(false);

    useEffect(() => {
        if (!running || done) return;
        const t = setInterval(() => setSec((s) => s + 1), 1000);
        return () => clearInterval(t);
    }, [running, done]);

    useEffect(() => {
        if (!done) return;
        setRunning(false);
        const prev = Number(localStorage.getItem(bestKey)) || null;
        if (!prev || sec < prev) {
            try { localStorage.setItem(bestKey, String(sec)); } catch { /* ignore */ }
            setNewRecord(true);
        }
    }, [done]); // eslint-disable-line react-hooks/exhaustive-deps

    const start = (lv) => {
        setLevel(lv); setDeck(makeDeck(PAIRS, Math.min(lv.pairs, PAIRS.length))); setOpen([]); setMatched([]); setMoves(0);
        setConfused({}); setSec(0); setRunning(false); setNewRecord(false); setLastMatch(null);
    };

    const flip = (i) => {
        const card = deck[i];
        // Nesprávna dvojica ostáva otočená, aby si ju hráč mohol prečítať.
        // Až klik na ďalšiu (ľubovoľnú) kartu ich otočí späť a zároveň odkryje kliknutú kartu.
        if (wrong) {
            setWrong(false);
            setOpen(matched.includes(card.pair) ? [] : [i]);
            return;
        }
        if (open.length === 2 || open.includes(i) || matched.includes(card.pair)) return;
        if (!running) setRunning(true);
        const next = [...open, i];
        setOpen(next);
        if (next.length < 2) return;

        setMoves((m) => m + 1);
        const [a, b] = next.map((k) => deck[k]);
        if (a.pair === b.pair) {
            setTimeout(() => {
                setMatched((m) => [...m, a.pair]);
                setLastMatch(a.pair);
                setOpen([]);
            }, 450);
        } else {
            const label = [a, b].map((c) => (c.kind === 'term' ? c.text : c.term)).sort().join(' ↔ ');
            setConfused((c) => ({ ...c, [label]: (c[label] || 0) + 1 }));
            setWrong(true);
        }
    };

    const stars = moves <= total * 1.4 ? 3 : moves <= total * 2 ? 2 : 1;
    const confusedList = Object.entries(confused).sort((x, y) => y[1] - x[1]).slice(0, 4);


    if (ai.status === 'loading') {
        return <AiLoading files={files} title="AI vyberá pojmy na pexeso" />;
    }

    if (!level) {
        return (
            <div className="mm mm--start">
                <div className="mm-start">
                    <div className="mm-start__cards" aria-hidden="true">
                        <span className="mm-mini mm-mini--back" />
                        <span className="mm-mini mm-mini--term">Rekurzia</span>
                        <span className="mm-mini mm-mini--def">Funkcia volá sama seba</span>
                    </div>
                    <h2>Pexeso pojmov</h2>
                    <p>Otáčaj karty a hľadaj dvojice: <strong>pojem</strong> a jeho <strong>definíciu</strong>. Čím menej ťahov, tým viac hviezdičiek.</p>
                    <div className="mm-levels">
                        {LEVELS.map((lv) => (
                            <button key={lv.id} type="button" className={`mm-level mm-level--${lv.id}`} onClick={() => start(lv)}>
                                <i className={lv.icon} />
                                <strong>{lv.label}</strong>
                                <span>{Math.min(lv.pairs, PAIRS.length)} dvojíc · {Math.min(lv.pairs, PAIRS.length) * 2} kariet</span>
                            </button>
                        ))}
                    </div>
                    <AiSourceBar ai={ai} files={files} />
                </div>
            </div>
        );
    }

    return (
        <div className="mm">
            {/* HUD */}
            <div className="mm-hud">
                <div className="mm-hud__stat"><i className="pi pi-clock" /><div><strong>{fmt(sec)}</strong><span>čas</span></div></div>
                <div className="mm-hud__stat"><i className="pi pi-sync" /><div><strong>{moves}</strong><span>ťahy</span></div></div>
                <div className="mm-hud__progress">
                    <div className="mm-hud__bar"><span style={{ width: `${(matched.length / total) * 100}%` }} /></div>
                    <span>{matched.length} / {total} dvojíc</span>
                </div>
                <div className="mm-hud__stat"><i className="pi pi-trophy" /><div><strong>{best ? fmt(best) : '–'}</strong><span>rekord</span></div></div>
                <div className="mm-hud__actions">
                    <button type="button" className="mm-btn mm-btn--ghost" onClick={() => start(level)} title="Zamiešať znova"><i className="pi pi-refresh" /></button>
                    <button type="button" className="mm-btn mm-btn--ghost" onClick={() => setLevel(null)}>{level.label}</button>
                </div>
            </div>

            {/* STÔL */}
            <div className="mm-table">
                <div className="mm-grid" style={{ '--cols': level.cols }}>
                    {deck.map((c, i) => {
                        const isOpen = open.includes(i) || matched.includes(c.pair);
                        const isMatched = matched.includes(c.pair);
                        return (
                            <button
                                key={c.id}
                                type="button"
                                className={`mm-card ${isOpen ? 'is-open' : ''} ${isMatched ? 'is-matched' : ''} ${wrong && open.includes(i) ? 'is-wrong' : ''} ${lastMatch === c.pair ? 'is-pop' : ''}`}
                                onClick={() => flip(i)}
                                aria-label={isOpen ? c.text : 'Otočená karta'}
                                style={{ animationDelay: `${i * 0.03}s` }}
                            >
                <span className="mm-card__inner">
                  <span className="mm-card__back">
                    <span className="mm-card__logo"><i className="pi pi-book" /></span>
                  </span>
                  <span className={`mm-card__front mm-card__front--${c.kind}`}>
                    <span className="mm-card__kind">{c.kind === 'term' ? 'Pojem' : 'Definícia'}</span>
                      {c.kind === 'term' && <i className={`${c.icon} mm-card__icon`} />}
                      <span className="mm-card__text">{c.text}</span>
                      {isMatched && <span className="mm-card__check"><i className="pi pi-check" /></span>}
                  </span>
                </span>
                            </button>
                        );
                    })}
                </div>

                <p className={`mm-hint ${wrong ? 'is-visible' : ''}`} role="status" aria-live="polite">
                    <i className="pi pi-info-circle" /> Toto nie je dvojica. Prečítaj si obe karty a klikni na ďalšiu kartu.
                </p>

                {done && (
                    <div className="mm-win">
                        <div className="mm-win__card">
                            <div className="mm-confetti" aria-hidden="true">{Array.from({ length: 18 }).map((_, k) => <i key={k} style={{ '--k': k }} />)}</div>
                            <span className="mm-win__icon"><i className="pi pi-trophy" /></span>
                            <h2>Všetky dvojice nájdené!</h2>
                            {newRecord && <span className="mm-win__record"><i className="pi pi-bolt" /> Nový rekord</span>}
                            <div className="mm-win__stars">
                                {[1, 2, 3].map((s) => <i key={s} className={`pi pi-star-fill ${s <= stars ? 'is-on' : ''}`} style={{ animationDelay: `${0.2 + s * 0.15}s` }} />)}
                            </div>
                            <div className="mm-win__stats">
                                <div><span>Čas</span><strong>{fmt(sec)}</strong></div>
                                <div><span>Ťahy</span><strong>{moves}</strong></div>
                                <div><span>Presnosť</span><strong>{Math.round((total / Math.max(moves, 1)) * 100)} %</strong></div>
                            </div>
                            {confusedList.length > 0 && (
                                <div className="mm-win__confused">
                                    <h4><i className="pi pi-exclamation-circle" /> Tieto pojmy si si plietol</h4>
                                    <ul>{confusedList.map(([pair, n]) => <li key={pair}><span>{pair}</span><b>{n}×</b></li>)}</ul>
                                </div>
                            )}
                            <div className="mm-win__actions">
                                <button type="button" className="mm-btn mm-btn--ghost" onClick={() => setLevel(null)}>Zmeniť obtiažnosť</button>
                                <button type="button" className="mm-btn" onClick={() => start(level)}><i className="pi pi-refresh" /> Hrať znova</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
