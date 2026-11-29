import { useEffect, useMemo, useRef, useState } from 'react';
import { CodeView, normalize, AiLoading, AiSourceBar } from '../ui.jsx';
import { useAiContent, detectiveAsk } from '../../lib/ai.js';
import { DEMO_CASE, normalizeCase } from './caseData.js';
import './detective.css';

const MAX_ATTEMPTS = 3;

export default function Detective({ files = [] }) {
    const ai = useAiContent('detektivka', files, DEMO_CASE, normalizeCase, { task: true });
    if (ai.status === 'loading') return <AiLoading files={files} title="AI vymýšľa nový zločin v kóde, podozrivých a stopy" />;
    return (
        <div className="m-stack">
            <AiSourceBar ai={ai} files={files} task />
            <DetectiveGame key={`${ai.status}-${ai.data.CASE.title}-${ai.data.CODE.length}`} data={ai.data} onNew={ai.reload} />
        </div>
    );
}

function DetectiveGame({ data, onNew }) {
    const { CASE, CODE, SUSPECTS, CLUES, ARCHIVE, FIXES } = data;
    const suspectById = (id) => SUSPECTS.find((s) => s.id === id);
    const [phase, setPhase] = useState('intro');
    const [view, setView] = useState('room');
    const [tab, setTab] = useState('code');
    const [selected, setSelected] = useState(SUSPECTS[0].id);
    const [chats, setChats] = useState(() => Object.fromEntries(SUSPECTS.map((s) => [s.id, [{ from: 'them', text: s.intro }]])));
    const [asked, setAsked] = useState([]);
    const [clues, setClues] = useState(['c1']);
    const [readNotes, setReadNotes] = useState([]);
    const [question, setQuestion] = useState('');
    const [typing, setTyping] = useState(false);
    const [newClue, setNewClue] = useState(null);
    const [accused, setAccused] = useState(null);
    const [evidence, setEvidence] = useState([]);
    const [attempts, setAttempts] = useState(0);
    const [verdict, setVerdict] = useState(null);
    const [fixChoice, setFixChoice] = useState(null);
    const [seconds, setSeconds] = useState(0);
    const [freeAsked, setFreeAsked] = useState(0);
    const chatEnd = useRef(null);

    const suspect = suspectById(selected);
    const questionsCount = asked.length + freeAsked;

    useEffect(() => {
        if (phase !== 'investigate' && phase !== 'accuse') return;
        const t = setInterval(() => setSeconds((s) => s + 1), 1000);
        return () => clearInterval(t);
    }, [phase]);

    useEffect(() => {
        chatEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, [chats, selected, typing]);

    const addClue = (id) => {
        if (!id || clues.includes(id)) return;
        setClues((c) => [...c, id]);
        setNewClue(id);
        setTimeout(() => setNewClue((cur) => (cur === id ? null : cur)), 3200);
    };

    const ask = (q, text) => {
        if (typing) return;
        const sid = selected;
        setChats((c) => ({ ...c, [sid]: [...c[sid], { from: 'me', text: text || q.q }] }));
        setTyping(true);
        setTimeout(() => {
            const answer = q ? q.a : suspectById(sid).fallback;
            setChats((c) => ({ ...c, [sid]: [...c[sid], { from: 'them', text: answer }] }));
            if (q) {
                setAsked((a) => (a.includes(q.id) ? a : [...a, q.id]));
                addClue(q.clue);
            }
            setTyping(false);
        }, 900);
    };

    const askAi = async (text) => {
        const sid = selected;
        const s = suspectById(sid);
        setChats((c) => ({ ...c, [sid]: [...c[sid], { from: 'me', text }] }));
        setTyping(true);
        setFreeAsked((n) => n + 1);
        let answer = s.fallback;
        try {
            const r = await detectiveAsk({ code: CODE, fn: s.fn, nick: s.nick, trait: s.trait, guilty: s.guilty, question: text });
            if (typeof r?.answer === 'string' && r.answer.trim()) answer = r.answer.trim();
        } catch {
            answer = s.fallback;
        }
        setChats((c) => ({ ...c, [sid]: [...c[sid], { from: 'them', text: answer }] }));
        setTyping(false);
    };

    const askFree = () => {
        const text = question.trim();
        if (!text || typing) return;
        const t = normalize(text);
        let best = null;
        let bestScore = 0;
        suspect.questions.forEach((q) => {
            const score = q.keys.filter((k) => t.includes(normalize(k))).length;
            if (score > bestScore) { best = q; bestScore = score; }
        });
        if (best && !asked.includes(best.id)) ask(best, text);
        else askAi(text);
        setQuestion('');
    };

    const readNote = (n) => {
        if (!readNotes.includes(n.id)) setReadNotes([...readNotes, n.id]);
        addClue(n.clue);
    };

    const toggleEvidence = (id) =>
        setEvidence((e) => (e.includes(id) ? e.filter((x) => x !== id) : e.length >= 3 ? e : [...e, id]));

    const accuse = () => {
        const s = suspectById(accused);
        const hasRule = evidence.some((id) => CLUES[id].type === 'lecture' && CLUES[id].key);
        const hasCode = evidence.some((id) => CLUES[id].key && CLUES[id].type !== 'lecture' && CLUES[id].suspect === s.id);
        const n = attempts + 1;
        setAttempts(n);

        if (s.guilty && hasRule && hasCode) {
            setVerdict({ ok: true, title: 'VINNÝ', text: data.verdict });
        } else if (s.guilty) {
            setVerdict({
                ok: false, partial: true, title: 'NEDOSTATOK DÔKAZOV',
                text: !hasRule
                    ? 'Máš správneho podozrivého, ale sudca chce pravidlo, ktoré dokazuje, že to je chyba. Pozri sa do archívu prednášok.'
                    : 'Pravidlo máš, ale chýba dôkaz priamo z kódu alebo z výsluchu. Ukáž, kde sa to stalo.',
            });
        } else {
            const alibi = Object.keys(CLUES).find((id) => CLUES[id].suspect === s.id && ['alibi', 'testimony'].includes(CLUES[id].type) && !CLUES[id].key);
            setVerdict({ ok: false, title: 'NEVINNÝ', text: alibi ? `${s.fn} má alibi: ${CLUES[alibi].text} Vinník je stále na slobode.` : `Proti ${s.fn} nemáš dôkazy. Vinník je stále na slobode.` });
        }
        setPhase('verdict');
    };

    const afterVerdict = () => {
        if (verdict.ok) setPhase('fix');
        else if (attempts >= MAX_ATTEMPTS) setPhase('closed');
        else { setPhase('investigate'); setAccused(null); setEvidence([]); }
    };

    const stars = useMemo(() => {
        let s = 3;
        if (attempts > 1) s -= 1;
        if (questionsCount > 7) s -= 1;
        return Math.max(1, s);
    }, [attempts, questionsCount]);

    const restart = () => {
        setPhase('intro'); setView('room'); setTab('code'); setSelected(SUSPECTS[0].id); setFreeAsked(0);
        setChats(Object.fromEntries(SUSPECTS.map((s) => [s.id, [{ from: 'them', text: s.intro }]])));
        setAsked([]); setClues(['c1']); setReadNotes([]); setAccused(null); setEvidence([]);
        setAttempts(0); setVerdict(null); setFixChoice(null); setSeconds(0);
    };

    const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

    if (phase === 'intro') {
        return (
            <div className="dt dt--intro">
                <div className="dt-rain" aria-hidden="true" />
                <div className="dt-folder">
                    <div className="dt-folder__tab">SPIS č. {CASE.number}</div>
                    <div className="dt-folder__paper">
                        <span className="dt-stamp">PRÍSNE TAJNÉ</span>
                        <p className="dt-type dt-type--small">{CASE.place} · {CASE.time} · prší</p>
                        <h2 className="dt-type">{CASE.title}</h2>
                        <p className="dt-type dt-folder__story">{CASE.story}</p>
                        <div className="dt-output">
                            <div><span>Očakávané</span><code className="ok">{CASE.expected}</code></div>
                            <div><span>Skutočnosť</span><code className="bad">{CASE.actual}</code></div>
                        </div>
                        <div className="dt-folder__suspects">
                            {SUSPECTS.map((s) => (
                                <div key={s.id} className="dt-mugshot" style={{ '--c': s.color }}>
                                    <span className="dt-mugshot__face">{s.emoji}</span>
                                    <span className="dt-mugshot__name">{s.fn}</span>
                                </div>
                            ))}
                        </div>
                        <button type="button" className="dt-btn dt-btn--big" onClick={() => setPhase('investigate')}>
                            <i className="pi pi-search" /> Prevziať prípad
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    if (phase === 'verdict') {
        const s = suspectById(accused);
        return (
            <div className={`dt dt--court ${verdict.ok ? 'is-guilty' : 'is-free'}`}>
                <div className="dt-court">
                    <div className="dt-court__judge"><i className="pi pi-building-columns" /> Súd mesta Košice</div>
                    <div className="dt-court__suspect" style={{ '--c': s.color }}>
                        <span className="dt-court__face">{s.emoji}</span>
                        <strong>{s.fn}</strong>
                        <span>{s.nick}</span>
                    </div>
                    <div className={`dt-verdict-stamp ${verdict.ok ? 'is-ok' : verdict.partial ? 'is-partial' : 'is-bad'}`}>{verdict.title}</div>
                    <p className="dt-court__text">{verdict.text}</p>
                    {!verdict.ok && attempts < MAX_ATTEMPTS && (
                        <p className="dt-court__attempts">Zostávajúce pokusy: {MAX_ATTEMPTS - attempts}</p>
                    )}
                    <button type="button" className="dt-btn dt-btn--big" onClick={afterVerdict}>
                        {verdict.ok ? <><i className="pi pi-wrench" /> Opraviť kód</> : attempts >= MAX_ATTEMPTS ? <><i className="pi pi-times" /> Uzavrieť prípad</> : <><i className="pi pi-arrow-left" /> Späť k vyšetrovaniu</>}
                    </button>
                </div>
            </div>
        );
    }

    if (phase === 'fix') {
        const chosen = FIXES.find((f) => f.id === fixChoice);
        return (
            <div className="dt dt--fix">
                <div className="dt-fix">
                    <span className="dt-kicker"><i className="pi pi-wrench" /> Posledný krok</span>
                    <h2>Ako zabrániť, aby sa to stalo znova?</h2>
                    <p>Vyber opravu riadku {data.fixLine} v <code>{CASE.file}</code>.</p>
                    <div className="dt-fix__grid">
                        {FIXES.map((f) => (
                            <button key={f.id} type="button" disabled={!!chosen?.ok}
                                    className={`dt-fix__opt ${fixChoice === f.id ? (f.ok ? 'is-ok' : 'is-bad') : ''}`}
                                    onClick={() => setFixChoice(f.id)}>
                                <code>{f.code}</code>
                                {fixChoice === f.id && <span className="dt-fix__why"><i className={f.ok ? 'pi pi-check-circle' : 'pi pi-times-circle'} /> {f.why}</span>}
                            </button>
                        ))}
                    </div>
                    {chosen?.ok && (
                        <button type="button" className="dt-btn dt-btn--big" onClick={() => setPhase('closed')}>
                            <i className="pi pi-folder" /> Uzavrieť prípad
                        </button>
                    )}
                </div>
            </div>
        );
    }

    if (phase === 'closed') {
        const solved = verdict?.ok;
        const culprit = suspectById(data.guiltyId);
        return (
            <div className="dt dt--closed">
                <div className="dt-paper">
                    <div className="dt-paper__head">
                        <span>Ročník XLVII · cena 0,80 €</span>
                        <h1>KOŠICKÝ KURIÉR</h1>
                        <span>{new Date().toLocaleDateString('sk-SK')}</span>
                    </div>
                    <h2 className="dt-paper__headline">
                        {solved ? data.headline : `${CASE.title.toUpperCase()} ZOSTÁVA NEVYRIEŠENÝ`}
                    </h2>
                    <div className="dt-paper__body">
                        <div className="dt-paper__photo" style={{ '--c': solved ? culprit.color : '#64748b' }}>
                            <span>{solved ? culprit.emoji : '❓'}</span>
                            <small>{solved ? `${culprit.fn} pri zatýkaní` : 'Vinník je stále na slobode'}</small>
                        </div>
                        <div className="dt-paper__text">
                            <p>
                                {solved
                                    ? `${data.report} Kód je opravený.`
                                    : `Vyšetrovateľ minul všetky pokusy. Vinníkom bola funkcia ${culprit.fn}. ${data.verdict}`}
                            </p>
                            <div className="dt-paper__stats">
                                <div><span>Čas</span><strong>{fmt(seconds)}</strong></div>
                                <div><span>Otázky</span><strong>{questionsCount}</strong></div>
                                <div><span>Stopy</span><strong>{clues.length}/{Object.keys(CLUES).length}</strong></div>
                                <div><span>Pokusy</span><strong>{attempts}</strong></div>
                            </div>
                            {solved && (
                                <div className="dt-paper__stars" aria-label={`${stars} z 3 hviezd`}>
                                    {[1, 2, 3].map((i) => <i key={i} className={`pi pi-star-fill ${i <= stars ? 'is-on' : ''}`} />)}
                                    <span>{stars === 3 ? 'Majster detektív' : stars === 2 ? 'Skúsený vyšetrovateľ' : 'Začínajúci detektív'}</span>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="dt-paper__actions">
                        <button type="button" className="dt-btn dt-btn--ghost" onClick={restart}><i className="pi pi-refresh" /> Hrať tento prípad znova</button>
                        <button type="button" className="dt-btn" onClick={onNew}><i className="pi pi-sparkles" /> Nový prípad od AI</button>
                    </div>
                </div>
            </div>
        );
    }

    if (phase === 'accuse') {
        return (
            <div className="dt dt--accuse">
                <div className="dt-accuse">
                    <span className="dt-kicker"><i className="pi pi-exclamation-triangle" /> Obvinenie</span>
                    <h2>{data.accuseQuestion}</h2>
                    <div className="dt-accuse__suspects">
                        {SUSPECTS.map((s) => (
                            <button key={s.id} type="button" style={{ '--c': s.color }}
                                    className={`dt-accuse__card ${accused === s.id ? 'is-picked' : ''}`} onClick={() => setAccused(s.id)}>
                                <span className="dt-accuse__face">{s.emoji}</span>
                                <strong>{s.fn}</strong>
                                <span>{s.nick}</span>
                                {accused === s.id && <span className="dt-accuse__target"><i className="pi pi-bullseye" /></span>}
                            </button>
                        ))}
                    </div>

                    <h3>Predlož dôkazy <span>(max. 3 · vybraté {evidence.length})</span></h3>
                    <div className="dt-accuse__evidence">
                        {clues.map((id) => {
                            const c = CLUES[id];
                            return (
                                <button key={id} type="button" className={`dt-ev dt-ev--${c.type} ${evidence.includes(id) ? 'is-picked' : ''}`} onClick={() => toggleEvidence(id)}>
                                    <i className={c.icon} />
                                    <span><strong>{c.title}</strong>{c.mono ? <code>{c.text}</code> : c.text}</span>
                                    {evidence.includes(id) && <i className="pi pi-check dt-ev__check" />}
                                </button>
                            );
                        })}
                    </div>

                    <div className="dt-accuse__actions">
                        <button type="button" className="dt-btn dt-btn--ghost" onClick={() => setPhase('investigate')}>
                            <i className="pi pi-arrow-left" /> Ešte vyšetrovať
                        </button>
                        <button type="button" className="dt-btn dt-btn--red dt-btn--big" disabled={!accused || evidence.length === 0} onClick={accuse}>
                            <i className="pi pi-hammer" /> Obviniť!
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const remaining = suspect.questions.filter((q) => !asked.includes(q.id));
    const keyFound = clues.filter((id) => CLUES[id].key).length;

    return (
        <div className="dt dt--office">
            <div className="dt-rain dt-rain--soft" aria-hidden="true" />

            <header className="dt-hud">
                <div className="dt-hud__case">
                    <span className="dt-badge"><i className="pi pi-shield" /></span>
                    <div>
                        <small>Spis č. {CASE.number}</small>
                        <strong>{CASE.title}</strong>
                    </div>
                </div>
                <div className="dt-hud__stats">
                    <span><i className="pi pi-clock" /> {fmt(seconds)}</span>
                    <span><i className="pi pi-comments" /> {questionsCount} otázok</span>
                    <span><i className="pi pi-paperclip" /> {clues.length} stôp</span>
                    <span className="dt-hud__key" title="Kľúčové stopy"><i className="pi pi-key" /> {keyFound}/{data.keyTotal}</span>
                </div>
                <div className="dt-hud__actions">
                    <div className="dt-toggle" role="tablist">
                        <button type="button" className={view === 'room' ? 'is-active' : ''} onClick={() => setView('room')}><i className="pi pi-comments" /> Výsluch</button>
                        <button type="button" className={view === 'board' ? 'is-active' : ''} onClick={() => setView('board')}><i className="pi pi-th-large" /> Nástenka</button>
                    </div>
                    <button type="button" className="dt-btn dt-btn--red" onClick={() => setPhase('accuse')}><i className="pi pi-hammer" /> Obviniť</button>
                </div>
            </header>

            {view === 'board' ? (
                <Board clues={clues} data={data} />
            ) : (
                <div className="dt-office">
                    <aside className="dt-suspects">
                        <h3 className="dt-label">Podozriví</h3>
                        {SUSPECTS.map((s) => {
                            const done = s.questions.every((q) => asked.includes(q.id));
                            return (
                                <button key={s.id} type="button" style={{ '--c': s.color }}
                                        className={`dt-suspect ${selected === s.id ? 'is-active' : ''}`} onClick={() => setSelected(s.id)}>
                                    <span className="dt-suspect__face">{s.emoji}</span>
                                    <span className="dt-suspect__info">
                    <code>{s.fn}</code>
                    <small>{s.nick}</small>
                  </span>
                                    <span className={`dt-suspect__state ${done ? 'is-done' : ''}`}>{done ? <i className="pi pi-check" /> : s.questions.filter((q) => !asked.includes(q.id)).length}</span>
                                </button>
                            );
                        })}
                    </aside>

                    <section className="dt-room" style={{ '--c': suspect.color }}>
                        <div className="dt-room__scene">
                            <div className="dt-room__lamp" aria-hidden="true" />
                            <div className="dt-room__portrait">
                                <span>{suspect.emoji}</span>
                            </div>
                            <div className="dt-room__nameplate">
                                <code>{suspect.fn}</code>
                                <span>{suspect.nick} · {suspect.trait}</span>
                            </div>
                        </div>

                        <div className="dt-chat">
                            {chats[selected].map((m, i) => (
                                <div key={i} className={`dt-msg dt-msg--${m.from}`}>
                                    {m.from === 'them' && <span className="dt-msg__face">{suspect.emoji}</span>}
                                    <p>{m.text}</p>
                                </div>
                            ))}
                            {typing && (
                                <div className="dt-msg dt-msg--them">
                                    <span className="dt-msg__face">{suspect.emoji}</span>
                                    <p className="dt-typing"><span /><span /><span /></p>
                                </div>
                            )}
                            <div ref={chatEnd} />
                        </div>

                        <div className="dt-ask">
                            {remaining.length > 0 && (
                                <div className="dt-ask__chips">
                                    {remaining.map((q) => (
                                        <button key={q.id} type="button" className="dt-chip" disabled={typing} onClick={() => ask(q)}>
                                            <i className="pi pi-question-circle" /> {q.q}
                                        </button>
                                    ))}
                                </div>
                            )}
                            <form className="dt-ask__form" onSubmit={(e) => { e.preventDefault(); askFree(); }}>
                                <input value={question} onChange={(e) => setQuestion(e.target.value)} disabled={typing}
                                       placeholder={`Opýtaj sa ${suspect.fn} vlastnými slovami…`} aria-label="Vlastná otázka" />
                                <button type="submit" className="dt-btn" disabled={typing || !question.trim()}><i className="pi pi-send" /></button>
                            </form>
                        </div>
                    </section>

                    <aside className="dt-side">
                        <div className="dt-tabs" role="tablist">
                            <button type="button" className={tab === 'code' ? 'is-active' : ''} onClick={() => setTab('code')}><i className="pi pi-code" /> Kód</button>
                            <button type="button" className={tab === 'notes' ? 'is-active' : ''} onClick={() => setTab('notes')}><i className="pi pi-book" /> Zápisník <b>{clues.length}</b></button>
                            <button type="button" className={tab === 'archive' ? 'is-active' : ''} onClick={() => setTab('archive')}><i className="pi pi-folder-open" /> Archív</button>
                        </div>

                        {tab === 'code' && (
                            <div className="dt-side__code">
                                <CodeView code={CODE} title={CASE.file} lang={CASE.lang} highlightLines={suspect.lines} scrollTo={suspect.lines[0]} maxHeight={470} />
                                <p className="dt-hint"><i className="pi pi-info-circle" /> Zvýraznené riadky patria podozrivému {suspect.fn}.</p>
                            </div>
                        )}

                        {tab === 'notes' && (
                            <div className="dt-notebook">
                                {clues.map((id) => {
                                    const c = CLUES[id];
                                    return (
                                        <div key={id} className={`dt-note dt-note--${c.type} ${newClue === id ? 'is-new' : ''}`}>
                                            <i className={c.icon} />
                                            <div>
                                                <strong>{c.title} {c.key && <span className="dt-note__key" title="Kľúčová stopa"><i className="pi pi-key" /></span>}</strong>
                                                {c.mono ? <code>{c.text}</code> : <p>{c.text}</p>}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {tab === 'archive' && (
                            <div className="dt-archive">
                                <p className="dt-hint"><i className="pi pi-info-circle" /> Materiály predmetu. Klikni a pripni si poznámku ako stopu.</p>
                                {ARCHIVE.map((n) => (
                                    <button key={n.id} type="button" className={`dt-file ${readNotes.includes(n.id) ? 'is-read' : ''}`} onClick={() => readNote(n)}>
                                        <span className="dt-file__tab">{n.title}</span>
                                        <span className="dt-file__body">{readNotes.includes(n.id) ? n.excerpt : 'Klikni na otvorenie…'}</span>
                                        {readNotes.includes(n.id) && <span className="dt-file__pinned"><i className="pi pi-paperclip" /> v zápisníku</span>}
                                    </button>
                                ))}
                            </div>
                        )}
                    </aside>
                </div>
            )}

            {newClue && (
                <div className="dt-clue-pop" role="status">
                    <span className="dt-clue-pop__label"><i className="pi pi-paperclip" /> Nová stopa</span>
                    <strong>{CLUES[newClue].title}</strong>
                    <p>{CLUES[newClue].text}</p>
                </div>
            )}
        </div>
    );
}

function Board({ clues, data }) {
    const { SUSPECTS, CLUES, BOARD_POS } = data;
    const sp = BOARD_POS.suspects;
    const cp = BOARD_POS.clues;
    return (
        <div className="dt-board">
            <svg className="dt-board__strings" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                {clues.map((id) => {
                    const c = CLUES[id];
                    if (!cp[id]) return null;
                    const target = c.suspect ? sp[c.suspect] : c.type === 'lecture' && c.key ? sp[data.guiltyId] : null;
                    if (!target) return null;
                    return <line key={id} x1={cp[id][0]} y1={cp[id][1]} x2={target[0]} y2={target[1]} className={c.key ? 'is-key' : ''} />;
                })}
            </svg>

            {SUSPECTS.map((s) => (
                <div key={s.id} className="dt-pin dt-pin--suspect" style={{ left: `${sp[s.id][0]}%`, top: `${sp[s.id][1]}%`, '--c': s.color }}>
                    <span className="dt-pin__tack" />
                    <span className="dt-pin__photo">{s.emoji}</span>
                    <code>{s.fn}</code>
                </div>
            ))}

            {Object.keys(cp).map((id, i) => {
                const found = clues.includes(id);
                const c = CLUES[id];
                return (
                    <div key={id} className={`dt-pin dt-pin--clue dt-pin--${c.type} ${found ? '' : 'is-missing'}`}
                         style={{ left: `${cp[id][0]}%`, top: `${cp[id][1]}%`, '--r': `${(i % 2 ? 1 : -1) * (1.5 + (i % 3))}deg` }}>
                        <span className="dt-pin__tack" />
                        {found ? (<><strong>{c.title}</strong><span>{c.text}</span></>) : (<><strong>?</strong><span>Zatiaľ nenájdená stopa</span></>)}
                    </div>
                );
            })}
        </div>
    );
}