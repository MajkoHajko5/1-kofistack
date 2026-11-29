
import { useEffect, useRef, useState } from 'react';


const TOKEN_RE =
  /(\/\/.*$|#.*$|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b\d+(?:\.\d+)?\b|\b(?:public|private|protected|class|static|void|int|String|boolean|new|return|if|else|for|while|def|import|from|in|True|False|None|null|true|false|this|self|final|char|double|float|long|elif|and|or|not|const|let|var|function|try|catch|except|raise|throw|List|Set|Map)\b)/g;

function highlight(line) {
  const parts = [];
  let last = 0;
  line.replace(TOKEN_RE, (match, _g, offset) => {
    if (offset > last) parts.push(line.slice(last, offset));
    let cls = 'tok-kw';
    if (match.startsWith('//') || match.startsWith('#')) cls = 'tok-comment';
    else if (match.startsWith('"') || match.startsWith("'")) cls = 'tok-str';
    else if (/^\d/.test(match)) cls = 'tok-num';
    parts.push(<span key={offset} className={cls}>{match}</span>);
    last = offset + match.length;
    return match;
  });
  if (last < line.length) parts.push(line.slice(last));
  return parts.length ? parts : ' ';
}

// Kód s číslami riadkov a zvýraznením vybraných riadkov
export function CodeView({ code, title, lang, highlightLines = [], startLine = 1, maxHeight, scrollTo }) {
  const activeRef = useRef(null);
  useEffect(() => {
    if (scrollTo && activeRef.current) activeRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [scrollTo]);

  const lines = code.replace(/\t/g, '    ').split('\n');
  return (
    <div className="codeview">
      {(title || lang) && (
        <div className="codeview__bar">
          <span className="dot dot--r" /><span className="dot dot--y" /><span className="dot dot--g" />
          {title && <span className="codeview__title">{title}</span>}
          {lang && <span className="codeview__lang">{lang}</span>}
        </div>
      )}
      <pre className="codeview__body" style={maxHeight ? { maxHeight } : undefined}>
        {lines.map((l, i) => {
          const n = i + startLine;
          const active = highlightLines.includes(n);
          return (
            <div
              key={n}
              ref={active && n === scrollTo ? activeRef : undefined}
              className={`codeview__line ${active ? 'is-active' : ''}`}
            >
              <span className="codeview__num">{n}</span>
              <code>{highlight(l)}</code>
            </div>
          );
        })}
      </pre>
    </div>
  );
}

// Chatová bublina
export function Bubble({ from = 'ai', name, children, tone }) {
  const icon = from === 'ai' ? 'pi pi-sparkles' : from === 'client' ? 'pi pi-briefcase' : null;
  return (
    <div className={`bubble bubble--${from} ${tone ? `bubble--${tone}` : ''}`}>
      {icon && <span className="bubble__avatar"><i className={icon} /></span>}
      <div className="bubble__body">
        {name && <span className="bubble__name">{name}</span>}
        <div className="bubble__text">{children}</div>
      </div>
    </div>
  );
}

// Kruhové skóre
export function ScoreRing({ value, max = 100, label, size = 120, color = 'var(--sf-primary)' }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div
      className="score-ring"
      style={{ width: size, height: size, background: `conic-gradient(${color} ${pct * 3.6}deg, #e9ecf5 0deg)` }}
    >
      <div className="score-ring__inner">
        <strong>{max === 100 ? `${Math.round(value)} %` : `${value}/${max}`}</strong>
        {label && <span>{label}</span>}
      </div>
    </div>
  );
}

// Kroky / priebeh (1 / 5)
export function Steps({ total, current, labels }) {
  return (
    <div className="steps-bar" aria-label={`Krok ${current + 1} z ${total}`}>
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className={`steps-bar__item ${i < current ? 'is-done' : ''} ${i === current ? 'is-current' : ''}`}>
          <span className="steps-bar__dot">{i < current ? <i className="pi pi-check" /> : i + 1}</span>
          {labels?.[i] && <span className="steps-bar__label">{labels[i]}</span>}
        </div>
      ))}
    </div>
  );
}

// Karta s nadpisom
export function Panel({ title, icon, actions, children, className = '', dark = false }) {
  return (
    <section className={`m-panel ${dark ? 'm-panel--dark' : ''} ${className}`}>
      {(title || actions) && (
        <div className="m-panel__head">
          {title && <h3>{icon && <i className={icon} />} {title}</h3>}
          {actions && <div className="m-panel__actions">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

// Štatistika (číslo + popis)
export function Stat({ icon, value, label, color = 'indigo' }) {
  return (
    <div className="m-stat">
      <span className={`feature__icon feature__icon--${color}`}><i className={icon} /></span>
      <div>
        <strong>{value}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

// Poznámka „ukážkový obsah“
export function DemoNote({ children }) {
  return (
    <div className="demo-note">
      <i className="pi pi-info-circle" />
      <span>{children || 'Ukážkový obsah. Po napojení AI sa vygeneruje z tvojich súborov.'}</span>
    </div>
  );
}

// Odstránenie diakritiky pri porovnávaní odpovedí
export const normalize = (s) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

export const formatTime = (sec) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

// ---------- AI: načítavanie a informácia o zdroji obsahu ----------
const AI_TIPS = [
  'Čítam tvoje materiály…',
  'Vyberám najdôležitejšie pojmy…',
  'Vymýšľam otázky a nesprávne možnosti…',
  'Kontrolujem, či sa všetko dá z látky odvodiť…',
];

export function AiLoading({ files = [], title = 'AI pripravuje hru z tvojich materiálov' }) {
  const [tip] = useStateTip();
  return (
    <div className="ai-loading" role="status" aria-live="polite">
      <div className="ai-loading__orb" aria-hidden="true">
        <span /><span /><span />
        <i className="pi pi-sparkles" />
      </div>
      <h3>{title}</h3>
      <p className="ai-loading__tip" key={tip}>{AI_TIPS[tip % AI_TIPS.length]}</p>
      {files.length > 0 && (
        <div className="ai-loading__files">
          {files.slice(0, 4).map((f) => <span key={f.id}><i className="pi pi-file" /> {f.name}</span>)}
          {files.length > 4 && <span>+{files.length - 4}</span>}
        </div>
      )}
      <small>Zvyčajne to trvá 10 – 40 sekúnd.</small>
    </div>
  );
}

function useStateTip() {
  const [tip, setTip] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTip((x) => x + 1), 2600);
    return () => clearInterval(t);
  }, []);
  return [tip];
}

/** Malý pruh nad hrou: odkiaľ je obsah (AI / ukážka) + tlačidlo na nové vygenerovanie. */
export function AiSourceBar({ ai, files = [], dark = false, task = false }) {
  const isAi = ai.status === 'ai';
  const failed = ai.status === 'demo' && ai.error;
  return (
    <div className={`ai-bar ${isAi ? 'is-ai' : failed ? 'is-error' : 'is-demo'} ${dark ? 'ai-bar--dark' : ''}`}>
      <i className={isAi ? 'pi pi-sparkles' : failed ? 'pi pi-exclamation-triangle' : 'pi pi-info-circle'} />
      <span>
        {isAi && task && <>Novú úlohu práve vygenerovala AI{files.length ? ' (inšpirovaná tvojím kódom)' : ''}.</>}
        {isAi && !task && <>Vygenerované AI z {files.length === 1 ? `„${files[0].name}“` : `${files.length} materiálov`}</>}
        {failed && <>AI teraz nie je dostupná ({ai.error}). {task ? 'Skúšaš ukážkovú úlohu.' : 'Hráš ukážkovú verziu.'}</>}
        {!isAi && !failed && <>Ukážkový obsah. Nahraj k predmetu materiály a AI vytvorí hru z nich.</>}
      </span>
      {(files.length > 0 || task) && (
        <button type="button" onClick={ai.reload}>
          <i className={isAi && task ? 'pi pi-sparkles' : 'pi pi-refresh'} /> {isAi ? (task ? 'Nová úloha' : 'Vygenerovať nanovo') : 'Skúsiť znova'}
        </button>
      )}
    </div>
  );
}
