import { useEffect, useState } from 'react';
import { Button } from 'primereact/button';
import { useAiContent, isText, clean } from '../lib/ai.js';
import { AiLoading, AiSourceBar } from './ui.jsx';
import './escape.css';

const TIME_LIMIT = 5 * 60; // 5 minút
const LIVES = 3;
const HINTS = 2;
const HINT_COST = 30; // sekúnd

const DEMO_ROOMS = [
    { name: 'Knižnica', icon: 'pi pi-book', q: 'Ktorá štruktúra pracuje na princípe FIFO?', options: ['Zásobník', 'Fronta', 'Strom', 'Graf'], correct: 1, digit: 4 },
    { name: 'Serverovňa', icon: 'pi pi-server', q: 'Aká je zložitosť binárneho vyhľadávania?', options: ['O(n)', 'O(n²)', 'O(log n)', 'O(1)'], correct: 2, digit: 7 },
    { name: 'Laboratórium', icon: 'pi pi-sync', q: 'Čo musí mať každá rekurzívna funkcia?', options: ['Cyklus', 'Ukončovaciu podmienku', 'Globálnu premennú', 'Výnimku'], correct: 1, digit: 1 },
    { name: 'Archív', icon: 'pi pi-box', q: 'Ktorý pilier OOP skrýva vnútorný stav objektu?', options: ['Dedičnosť', 'Polymorfizmus', 'Abstrakcia', 'Zapuzdrenie'], correct: 3, digit: 9 },
    { name: 'Riadiaca miestnosť', icon: 'pi pi-sliders-h', q: 'Čo vráti výraz 7 % 3?', options: ['1', '2', '2.33', '0'], correct: 0, digit: 3 },
];

const ROOM_STYLES = [
    { name: 'Knižnica', icon: 'pi pi-book' },
    { name: 'Serverovňa', icon: 'pi pi-server' },
    { name: 'Laboratórium', icon: 'pi pi-sync' },
    { name: 'Archív', icon: 'pi pi-box' },
    { name: 'Riadiaca miestnosť', icon: 'pi pi-sliders-h' },
];


function normalizeRooms(raw) {
    const list = Array.isArray(raw?.questions) ? raw.questions : [];
    const rooms = list
        .filter((x) => isText(x?.q) && Array.isArray(x.options) && x.options.length >= 2 && x.options.every(isText)
            && Number.isInteger(x.correct) && x.correct >= 0 && x.correct < x.options.length)
        .slice(0, 5)
        .map((x, i) => ({
            ...ROOM_STYLES[i % ROOM_STYLES.length],
            q: clean(x.q),
            options: x.options.slice(0, 4).map(clean),
            correct: Math.min(x.correct, 3),
            digit: 1 + Math.floor(Math.random() * 9),
        }));
    return rooms.length >= 3 ? rooms : null;
}

const fmt = (s) => `${String(Math.floor(Math.max(0, s) / 60)).padStart(2, '0')}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

export default function EscapeRoom({ files = [] }) {
    const ai = useAiContent('unikovka', files, DEMO_ROOMS, normalizeRooms);
    const ROOMS = ai.data;
    const [phase, setPhase] = useState('intro'); // intro | play | vault | win | lose
    const [room, setRoom] = useState(0);
    const [timeLeft, setTimeLeft] = useState(TIME_LIMIT);
    const [lives, setLives] = useState(LIVES);
    const [hints, setHints] = useState(HINTS);
    const [hidden, setHidden] = useState([]); // možnosti skryté nápovedou
    const [wrong, setWrong] = useState(null);
    const [flash, setFlash] = useState(''); // '' | 'bad' | 'good'
    const [opening, setOpening] = useState(false);
    const [code, setCode] = useState('');
    const [lcd, setLcd] = useState('');
    const [mistakes, setMistakes] = useState(0);

    const secret = ROOMS.map((r) => r.digit).join('');

    useEffect(() => {
        if (phase !== 'play' && phase !== 'vault') return;
        const t = setInterval(() => setTimeLeft((s) => s - 1), 1000);
        return () => clearInterval(t);
    }, [phase]);

    useEffect(() => {
        if (timeLeft <= 0 && (phase === 'play' || phase === 'vault')) setPhase('lose');
    }, [timeLeft, phase]);

    const blink = (type) => { setFlash(type); setTimeout(() => setFlash(''), 450); };

    const start = () => {
        setPhase('play'); setRoom(0); setTimeLeft(TIME_LIMIT); setLives(LIVES); setHints(HINTS);
        setHidden([]); setCode(''); setLcd(''); setMistakes(0); setOpening(false);
    };

    const answer = (k) => {
        if (opening) return;
        if (k === ROOMS[room].correct) {
            blink('good');
            setOpening(true);
            setTimeout(() => {
                setOpening(false);
                setHidden([]);
                if (room + 1 >= ROOMS.length) { setRoom(ROOMS.length); setPhase('vault'); }
                else setRoom(room + 1);
            }, 1100);
        } else {
            blink('bad');
            setWrong(k);
            setMistakes((m) => m + 1);
            setTimeout(() => setWrong(null), 500);
            if (lives - 1 <= 0) setTimeout(() => setPhase('lose'), 500);
            setLives(lives - 1);
        }
    };

    const takeHint = () => {
        if (!hints || phase !== 'play') return;
        const r = ROOMS[room];
        const wrongOnes = r.options.map((_, i) => i).filter((i) => i !== r.correct && !hidden.includes(i));
        setHidden([...hidden, ...wrongOnes.slice(0, 2)]);
        setHints(hints - 1);
        setTimeLeft((s) => s - HINT_COST);
    };

    const press = (key) => {
        setLcd('');
        if (key === 'del') return setCode(code.slice(0, -1));
        if (key === 'ok') {
            if (code === secret) {
                setLcd('OK');
                blink('good');
                setTimeout(() => setPhase('win'), 1300);
            } else {
                setLcd('CHYBA');
                blink('bad');
                setMistakes((m) => m + 1);
                setTimeout(() => { setCode(''); setLcd(''); }, 900);
            }
            return;
        }
        if (code.length < ROOMS.length) setCode(code + key);
    };

    const stars = mistakes === 0 && timeLeft > TIME_LIMIT / 2 ? 3 : mistakes <= 2 ? 2 : 1;
    const used = TIME_LIMIT - timeLeft;
    const lowTime = timeLeft <= 60;

    if (ai.status === 'loading') {
        return <AiLoading files={files} title="AI stavia únikovku z tvojich materiálov" />;
    }

    if (phase === 'intro') {
        return (
            <div className="er er--intro">
                <div className="er-intro">
                    <span className="er-intro__badge"><i className="pi pi-lock" /> Únikovka</span>
                    <h2>Zamkli ťa v budove fakulty</h2>
                    <p>
                        Je 23:47 a všetky dvere sú zamknuté. Prejdi <strong>{ROOMS.length} miestností</strong>. Za každými dverami
                        je otázka z tvojej látky a správna odpoveď prezradí jednu číslicu kódu od východu.
                    </p>
                    <div className="er-intro__rules">
                        <div><i className="pi pi-stopwatch" /><strong>5:00</strong><span>časový limit</span></div>
                        <div><i className="pi pi-heart-fill" /><strong>3 životy</strong><span>za zlú odpoveď</span></div>
                        <div><i className="pi pi-lightbulb" /><strong>2 nápovedy</strong><span>stoja 30 sekúnd</span></div>
                    </div>
                    <AiSourceBar ai={ai} files={files} dark />
                    <Button label="Vstúpiť do budovy" icon="pi pi-sign-in" size="large" className="er-btn" onClick={start} />
                </div>
            </div>
        );
    }

    if (phase === 'win' || phase === 'lose') {
        const win = phase === 'win';
        return (
            <div className={`er er--end ${win ? 'is-win' : 'is-lose'}`}>
                <div className="er-end">
                    {win && <div className="er-burst" aria-hidden="true" />}
                    <span className="er-end__icon"><i className={win ? 'pi pi-sun' : 'pi pi-lock'} /></span>
                    <h2>{win ? 'Unikol si!' : 'Zostal si zamknutý…'}</h2>
                    <p>{win ? 'Trezorové dvere sa otvorili a vonku svitá. Látku máš v malíčku.' : timeLeft <= 0 ? 'Čas vypršal. Vrátnik ťa nájde až ráno.' : 'Došli ti životy. Skús to znova, tentoraz opatrnejšie.'}</p>
                    {win && (
                        <div className="er-stars">
                            {[1, 2, 3].map((s) => <i key={s} className={`pi pi-star-fill ${s <= stars ? 'is-on' : ''}`} style={{ animationDelay: `${s * 0.2}s` }} />)}
                        </div>
                    )}
                    <div className="er-end__stats">
                        <div><span>Čas</span><strong>{fmt(used)}</strong></div>
                        <div><span>Miestnosti</span><strong>{Math.min(room, ROOMS.length)} / {ROOMS.length}</strong></div>
                        <div><span>Chyby</span><strong>{mistakes}</strong></div>
                    </div>
                    <Button label={win ? 'Hrať znova' : 'Skúsiť znova'} icon="pi pi-refresh" size="large" className="er-btn" onClick={start} />
                </div>
            </div>
        );
    }


    return (
        <div className={`er ${flash ? `er--flash-${flash}` : ''}`}>
            {/* HUD */}
            <div className="er-hud">
                <div className={`er-hud__timer ${lowTime ? 'is-low' : ''}`}><i className="pi pi-stopwatch" /> {fmt(timeLeft)}</div>
                <div className="er-hud__code" aria-label="Nájdený kód">
                    {ROOMS.map((r, i) => (
                        <span key={i} className={i < room ? 'is-found' : ''}>{i < room ? r.digit : '•'}</span>
                    ))}
                </div>
                <div className="er-hud__right">
                    <div className="er-hud__lives" aria-label={`Životy: ${lives}`}>
                        {Array.from({ length: LIVES }).map((_, i) => <i key={i} className={`pi pi-heart-fill ${i < lives ? '' : 'is-lost'}`} />)}
                    </div>
                    <button type="button" className="er-hint" onClick={takeHint} disabled={!hints || phase !== 'play'}>
                        <i className="pi pi-lightbulb" /> Nápoveda <span>{hints}</span>
                    </button>
                </div>
            </div>

            <div className="er-scene">
                <div className="er-lamp" aria-hidden="true" />
                <div className="er-doors">
                    {ROOMS.map((r, i) => {
                        const open = i < room || (opening && i === room);
                        return (
                            <div key={i} className={`er-door ${open ? 'is-open' : ''} ${i === room && phase === 'play' ? 'is-current' : ''}`}>
                                <span className="er-door__plate">{String(i + 1).padStart(2, '0')}</span>
                                <div className="er-door__frame">
                                    <div className="er-door__light"><i className={r.icon} /></div>
                                    <div className="er-door__leaf">
                                        <span className="er-door__panel" /><span className="er-door__panel" />
                                        <span className="er-door__panel" /><span className="er-door__panel" />
                                        <span className="er-door__knob" />
                                        <span className={`er-door__led ${open ? 'is-green' : ''}`} />
                                    </div>
                                </div>
                                <span className="er-door__name">{r.name}</span>
                            </div>
                        );
                    })}
                </div>
                <div className="er-floor" aria-hidden="true" />
            </div>


            {phase === 'play' ? (
                <div className="er-terminal">
                    <div className="er-terminal__bar">
                        <span><i className={ROOMS[room].icon} /> Miestnosť {room + 1} · {ROOMS[room].name}</span>
                        <span className="er-terminal__lock"><i className="pi pi-lock" /> ZAMKNUTÉ</span>
                    </div>
                    <p className="er-terminal__q"><span className="er-caret">&gt;</span> {ROOMS[room].q}</p>
                    <div className="er-options">
                        {ROOMS[room].options.map((o, k) => (
                            <button key={k} type="button" disabled={hidden.includes(k) || opening}
                                    className={`er-option ${wrong === k ? 'is-wrong' : ''} ${opening && k === ROOMS[room].correct ? 'is-right' : ''} ${hidden.includes(k) ? 'is-hidden' : ''}`}
                                    onClick={() => answer(k)}>
                                <span className="er-option__key">{String.fromCharCode(65 + k)}</span>{o}
                            </button>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="er-vault">
                    <div className="er-vault__door">
                        <div className="er-vault__wheel"><span /><span /><span /></div>
                        <span className="er-vault__label">VÝCHOD</span>
                    </div>
                    <div className="er-keypad">
                        <div className={`er-keypad__lcd ${lcd === 'CHYBA' ? 'is-bad' : lcd === 'OK' ? 'is-ok' : ''}`}>
                            {lcd || code.padEnd(ROOMS.length, '_').split('').join(' ')}
                        </div>
                        <p className="er-keypad__hint">Zadaj kód z nájdených číslic</p>
                        <div className="er-keypad__keys">
                            {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].map((k) => (
                                <button key={k} type="button" className={`er-key ${k === 'ok' ? 'er-key--ok' : k === 'del' ? 'er-key--del' : ''}`} onClick={() => press(k)}>
                                    {k === 'del' ? <i className="pi pi-delete-left" /> : k === 'ok' ? <i className="pi pi-check" /> : k}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
