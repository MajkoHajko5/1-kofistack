import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from 'primereact/button';
import { Toast } from 'primereact/toast';
import Logo from '../components/Logo.jsx';
import { getSubjects, getFiles } from '../lib/storage.js';
import { getMode } from '../modes/modes.js';
import * as CodeModes from '../modes/CodeModes.jsx';
import * as MaterialModes from '../modes/MaterialModes.jsx';
import SummaryMode from '../modes/SummaryMode.jsx';
import EscapeRoom from '../modes/EscapeRoom.jsx';
import Detective from '../modes/detective/Detective.jsx';
import Memory from '../modes/Memory.jsx';
import '../modes/modes.css';


const COMPONENTS = {
  sumarizacia: SummaryMode,
  debata: MaterialModes.Debate,
  'casova-os': MaterialModes.VoiceTimeline,
  'hadaj-pojem': MaterialModes.GuessTerm,
  'spoj-dvojice': MaterialModes.MatchPairs,
  pexeso: Memory,
  unikovka: EscapeRoom,
  detektivka: Detective,
  prirovnanie: MaterialModes.Analogy,
  'dopln-slajd': MaterialModes.FillSlide,
  obhajoba: CodeModes.CodeDefense,
  zrkadlo: CodeModes.ThinkingMirror,
  'predpovedz-vystup': CodeModes.PredictOutput,
  mutanti: CodeModes.Mutants,
  zakaznik: CodeModes.ChangingRequirements,
  preklad: CodeModes.Translate,
};

export default function ModePage({ user }) {
  const { subjectId, modeId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useRef(null);

  const [subject] = useState(() => (user ? getSubjects(user.email).find((s) => s.id === subjectId) : null));
  const mode = getMode(modeId);
  const [files, setFiles] = useState(null);

  useEffect(() => {
    if (!user) navigate('/prihlasenie', { replace: true });
  }, [user, navigate]);

  useEffect(() => {
    if (!subject || !mode) return;
    const ids = location.state?.fileIds;
    getFiles(subject.id)
      .then((all) => {
        let list = all.filter((f) => f.kind === mode.group);
        if (ids) list = list.filter((f) => ids.includes(f.id));
        setFiles(list);
      })
      .catch(() => setFiles([]));
  }, [subject, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!user) return null;

  const back = () => navigate('/app', { state: { subjectId } });

  if (!subject || !mode) {
    return (
      <div className="mode-page">
        <div className="container mode-missing">
          <span className="feature__icon feature__icon--rose big"><i className="pi pi-question" /></span>
          <h1>Túto stránku sme nenašli</h1>
          <Button label="Späť na predmety" icon="pi pi-arrow-left" className="btn-primary" onClick={() => navigate('/app')} />
        </div>
      </div>
    );
  }

  const Comp = COMPONENTS[mode.id];
  const isCode = mode.group === 'code';

  return (
    <div className={`mode-page mode-page--${mode.group}`}>
      <Toast ref={toast} position="top-center" />

      {/* Horná lišta */}
      <header className="nav">
        <div className="container nav__inner">
          <Logo />
          <Button label={`Späť na ${subject.short}`} icon="pi pi-arrow-left" text onClick={back} />
        </div>
      </header>

      {/* Hlavička formy */}
      <section className={`mode-hero ${isCode ? 'mode-hero--code' : ''}`}>
        <div className="container mode-hero__inner">
          <div className="mode-hero__main">
            <span className={`feature__icon feature__icon--${mode.color} mode-hero__icon`}><i className={mode.icon} /></span>
            <div>
              <div className="mode-hero__crumbs">
                <span className="mode-hero__subject" style={{ '--subject-color': subject.color }}>{subject.short}</span>
                <i className="pi pi-angle-right" />
                <span>{isCode ? 'Pre programátorov' : 'Učenie z materiálov'}</span>
              </div>
              <h1>{mode.title}</h1>
              <p>{mode.text}</p>
            </div>
          </div>
          <div className="mode-hero__sources">
            <span className="mode-hero__sources-label">{isCode ? 'Tvoj kód' : 'Zdroj'}</span>
            <div className="mode-hero__chips">
              {files === null ? (
                <span className="src-chip"><i className="pi pi-spin pi-spinner" /> Načítavam…</span>
              ) : files.length === 0 ? (
                <span className="src-chip src-chip--demo"><i className="pi pi-star" /> Ukážkový obsah</span>
              ) : (
                <>
                  {files.slice(0, 3).map((f) => (
                    <span key={f.id} className="src-chip" title={f.name}>
                      <i className={isCode ? 'pi pi-code' : 'pi pi-file-pdf'} /> {f.name}
                    </span>
                  ))}
                  {files.length > 3 && <span className="src-chip">+{files.length - 3}</span>}
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <main className="container mode-main">
        {files === null ? (
          <div className="mode-loading"><i className="pi pi-spin pi-spinner" /> Pripravujem…</div>
        ) : (
          <Comp subject={subject} files={files} toast={toast} user={user} />
        )}
      </main>
    </div>
  );
}
