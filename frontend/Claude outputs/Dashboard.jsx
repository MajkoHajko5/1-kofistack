import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';
import { Dialog } from 'primereact/dialog';
import { InputText } from 'primereact/inputtext';
import { Checkbox } from 'primereact/checkbox';
import { Toast } from 'primereact/toast';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import Logo from '../components/Logo.jsx';
import {
  getUser, logoutUser, getSubjects, saveSubjects, newId,
  addFiles, getFiles, deleteFile, deleteFilesOfSubject,
} from '../lib/storage.js';

// Farby, z ktorých si študent vyberá farbu predmetu
const SUBJECT_COLORS = ['#6366F1', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981', '#0EA5E9'];

// Formy učenia – dlaždice v strede obrazovky
const LEARNING_MODES = [
  {
    id: 'quiz', icon: 'pi pi-question-circle', color: 'indigo', badge: 'Populárne',
    title: 'Kvíz', text: 'AI vytvorí otázky z tvojich materiálov a hneď vysvetlí každú chybu.',
  },
  {
    id: 'defense', icon: 'pi pi-comments', color: 'violet', badge: 'Nové',
    title: 'Tréning obhajoby', text: 'AI sa ťa pýta ako vyučujúci a overí, či svojej práci naozaj rozumieš.',
  },
  {
    id: 'flashcards', icon: 'pi pi-clone', color: 'amber',
    title: 'Kartičky', text: 'Pojmy a definície na rýchle opakovanie. Čo nevieš, uvidíš častejšie.',
  },
  {
    id: 'find-error', icon: 'pi pi-search', color: 'rose',
    title: 'Nájdi chybu', text: 'AI vysvetlí látku so skrytými chybami. Odhalíš ich všetky?',
  },
  {
    id: 'explain', icon: 'pi pi-lightbulb', color: 'green',
    title: 'Vysvetli jednoducho', text: 'Ťažkú časť látky ti AI vysvetlí krok za krokom a na príkladoch.',
  },
  {
    id: 'plan', icon: 'pi pi-calendar', color: 'sky',
    title: 'Študijný plán', text: 'Zadáš dátum skúšky a dostaneš plán, čo sa kedy učiť.',
  },
];

const ACCEPTED = '.pdf,.pptx,.ppt,.docx,.doc,.txt,.md';

const formatSize = (bytes) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} kB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const formatDate = (ts) =>
  new Date(ts).toLocaleDateString('sk-SK', { day: 'numeric', month: 'numeric', year: 'numeric' });

const fileIcon = (name) => {
  const ext = name.split('.').pop().toLowerCase();
  if (ext === 'pdf') return { icon: 'pi pi-file-pdf', cls: 'pdf' };
  if (['ppt', 'pptx'].includes(ext)) return { icon: 'pi pi-file', cls: 'ppt' };
  if (['doc', 'docx'].includes(ext)) return { icon: 'pi pi-file-word', cls: 'doc' };
  return { icon: 'pi pi-file', cls: 'txt' };
};

const initials = (name) =>
  name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');

const emptySubjectForm = { name: '', short: '', color: SUBJECT_COLORS[0] };

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useRef(null);
  const fileInput = useRef(null);

  const [user] = useState(() => getUser());
  const [subjects, setSubjects] = useState(() => (user ? getSubjects(user.email) : []));
  const [selectedId, setSelectedId] = useState(() => subjects[0]?.id ?? null);
  const [files, setFiles] = useState([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  // Dialóg predmetu (pridanie / úprava)
  const [subjectDialog, setSubjectDialog] = useState({ open: false, editId: null });
  const [subjectForm, setSubjectForm] = useState(emptySubjectForm);
  const [subjectError, setSubjectError] = useState('');

  // Dialóg formy učenia
  const [activeMode, setActiveMode] = useState(null);
  const [chosenFiles, setChosenFiles] = useState([]);

  const selected = useMemo(() => subjects.find((s) => s.id === selectedId) || null, [subjects, selectedId]);
  const firstName = user?.name.split(' ')[0] ?? '';

  // Neprihlásený používateľ → na prihlásenie
  useEffect(() => {
    if (!user) navigate('/prihlasenie', { replace: true });
  }, [user, navigate]);

  // Privítanie po prihlásení / registrácii
  useEffect(() => {
    if (!user || !location.state?.welcome) return;
    const t = setTimeout(() => {
      toast.current?.show({
        severity: 'success',
        summary: location.state.newUser ? 'Účet bol vytvorený' : 'Úspešne prihlásený',
        detail: `Vitaj, ${firstName}! Môžeš sa pustiť do učenia.`,
        life: 3500,
      });
    }, 150);
    // aby sa hláška neukázala znova po obnovení stránky
    navigate(location.pathname, { replace: true, state: null });
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Načítanie súborov vybraného predmetu
  useEffect(() => {
    if (!selectedId) { setFiles([]); return; }
    let cancelled = false;
    setFilesLoading(true);
    getFiles(selectedId)
      .then((list) => !cancelled && setFiles(list))
      .catch(() => toast.current?.show({ severity: 'error', summary: 'Chyba', detail: 'Súbory sa nepodarilo načítať.' }))
      .finally(() => !cancelled && setFilesLoading(false));
    return () => { cancelled = true; };
  }, [selectedId]);

  if (!user) return null;

  // ---------- Predmety ----------
  const persistSubjects = (list) => {
    setSubjects(list);
    saveSubjects(user.email, list);
  };

  const openAddSubject = () => {
    setSubjectForm({ ...emptySubjectForm, color: SUBJECT_COLORS[subjects.length % SUBJECT_COLORS.length] });
    setSubjectError('');
    setSubjectDialog({ open: true, editId: null });
  };

  const openEditSubject = () => {
    setSubjectForm({ name: selected.name, short: selected.short, color: selected.color });
    setSubjectError('');
    setSubjectDialog({ open: true, editId: selected.id });
  };

  const saveSubject = () => {
    const name = subjectForm.name.trim();
    const short = subjectForm.short.trim().toUpperCase();
    if (!name && !short) {
      setSubjectError('Zadaj názov alebo skratku predmetu.');
      return;
    }
    const data = { name: name || short, short: short || name.slice(0, 4).toUpperCase(), color: subjectForm.color };

    if (subjectDialog.editId) {
      persistSubjects(subjects.map((s) => (s.id === subjectDialog.editId ? { ...s, ...data } : s)));
      toast.current?.show({ severity: 'success', summary: 'Uložené', detail: `Predmet ${data.short} bol upravený.`, life: 2000 });
    } else {
      const subject = { id: newId(), createdAt: Date.now(), ...data };
      persistSubjects([...subjects, subject]);
      setSelectedId(subject.id);
      toast.current?.show({ severity: 'success', summary: 'Predmet pridaný', detail: `${data.short} je pripravený. Pridaj k nemu materiály.`, life: 2500 });
    }
    setSubjectDialog({ open: false, editId: null });
  };

  const removeSubject = () => {
    confirmDialog({
      header: 'Zmazať predmet?',
      message: `Predmet „${selected.name}“ a všetky jeho súbory (${files.length}) sa natrvalo odstránia.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Zmazať',
      rejectLabel: 'Zrušiť',
      acceptClassName: 'p-button-danger',
      defaultFocus: 'reject',
      accept: async () => {
        await deleteFilesOfSubject(selected.id);
        const rest = subjects.filter((s) => s.id !== selected.id);
        persistSubjects(rest);
        setSelectedId(rest[0]?.id ?? null);
        toast.current?.show({ severity: 'info', summary: 'Predmet zmazaný', life: 2000 });
      },
    });
  };

  // ---------- Súbory ----------
  const handleFiles = async (fileList) => {
    if (!fileList?.length || !selected) return;
    const allowed = ACCEPTED.split(',');
    const valid = Array.from(fileList).filter((f) => allowed.some((ext) => f.name.toLowerCase().endsWith(ext)));
    const skipped = fileList.length - valid.length;
    if (skipped) {
      toast.current?.show({ severity: 'warn', summary: 'Niektoré súbory sme preskočili', detail: 'Podporované sú PDF, PowerPoint, Word a text.', life: 3500 });
    }
    if (!valid.length) return;
    try {
      const added = await addFiles(selected.id, valid);
      setFiles((prev) => [...added, ...prev]);
      toast.current?.show({
        severity: 'success',
        summary: added.length === 1 ? 'Súbor pridaný' : `Pridaných ${added.length} súborov`,
        detail: selected.short,
        life: 2000,
      });
    } catch {
      toast.current?.show({ severity: 'error', summary: 'Chyba', detail: 'Súbor sa nepodarilo uložiť.' });
    }
  };

  const openFile = (file) => {
    const url = URL.createObjectURL(file.blob);
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  const removeFile = (file) => {
    confirmDialog({
      header: 'Odstrániť súbor?',
      message: `„${file.name}“ sa odstráni z predmetu ${selected.short}.`,
      icon: 'pi pi-trash',
      acceptLabel: 'Odstrániť',
      rejectLabel: 'Zrušiť',
      acceptClassName: 'p-button-danger',
      defaultFocus: 'reject',
      accept: async () => {
        await deleteFile(file.id);
        setFiles((prev) => prev.filter((f) => f.id !== file.id));
      },
    });
  };

  // ---------- Formy učenia ----------
  const openMode = (mode) => {
    setActiveMode(mode);
    setChosenFiles(files.map((f) => f.id));
  };

  const toggleChosen = (id) =>
    setChosenFiles((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const startMode = () => {
    toast.current?.show({
      severity: 'info',
      summary: `${activeMode.title} – ${selected.short}`,
      detail: `Pripravujeme z ${chosenFiles.length} ${chosenFiles.length === 1 ? 'súboru' : 'súborov'}. Sem napojíme AI.`,
      life: 3500,
    });
    setActiveMode(null);
  };

  const logout = () => {
    logoutUser();
    navigate('/');
  };

  // ---------- Vykreslenie ----------
  return (
    <div className="dash">
      <Toast ref={toast} position="top-center" />
      <ConfirmDialog />

      {/* HORNÁ LIŠTA */}
      <header className="nav">
        <div className="container nav__inner">
          <Logo />
          <div className="dash-user">
            <span className="dash-user__avatar">{initials(user.name)}</span>
            <span className="dash-user__name">{user.name}</span>
            <Button label="Odhlásiť sa" icon="pi pi-sign-out" text size="small" onClick={logout} />
          </div>
        </div>
      </header>

      <main className="container dash__main">
        {/* PRIVÍTANIE */}
        <section className="dash-welcome">
          <div>
            <h1>Vitaj, {firstName} <span aria-hidden="true">👋</span></h1>
            <p>
              {subjects.length
                ? 'Vyber si predmet a spôsob, akým sa chceš dnes učiť.'
                : 'Začni tým, že si pridáš svoj prvý predmet.'}
            </p>
          </div>
        </section>

        {/* PREDMETY */}
        <section className="subjects" aria-label="Moje predmety">
          <div className="subjects__head">
            <h2>Moje predmety</h2>
            {subjects.length > 0 && (
              <Button label="Pridať predmet" icon="pi pi-plus" className="btn-primary" size="small" onClick={openAddSubject} />
            )}
          </div>

          {subjects.length === 0 ? (
            <div className="empty-card">
              <span className="feature__icon feature__icon--indigo big"><i className="pi pi-book" /></span>
              <h3>Zatiaľ nemáš žiadny predmet</h3>
              <p>Pridaj si predmet, napríklad „MSP“ alebo „Internet vecí“, a nahraj k nemu prednášky.</p>
              <Button label="Pridať prvý predmet" icon="pi pi-plus" className="btn-primary" onClick={openAddSubject} />
            </div>
          ) : (
            <div className="subject-tabs" role="tablist">
              {subjects.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={s.id === selectedId}
                  className={`subject-tab ${s.id === selectedId ? 'is-active' : ''}`}
                  style={{ '--subject-color': s.color }}
                  onClick={() => setSelectedId(s.id)}
                  title={s.name}
                >
                  <span className="subject-tab__badge">{s.short.slice(0, 4)}</span>
                  <span className="subject-tab__text">
                    <strong>{s.short}</strong>
                    <small>{s.name}</small>
                  </span>
                </button>
              ))}
              <button type="button" className="subject-tab subject-tab--add" onClick={openAddSubject}>
                <i className="pi pi-plus" /> Nový predmet
              </button>
            </div>
          )}
        </section>

        {/* OBSAH VYBRANÉHO PREDMETU */}
        {selected && (
          <>
            <section className="subject-head" style={{ '--subject-color': selected.color }}>
              <div className="subject-head__info">
                <span className="subject-head__badge">{selected.short.slice(0, 4)}</span>
                <div>
                  <h2>{selected.name}</h2>
                  <p>{selected.short} · {files.length} {files.length === 1 ? 'materiál' : files.length >= 2 && files.length <= 4 ? 'materiály' : 'materiálov'}</p>
                </div>
              </div>
              <div className="subject-head__actions">
                <Button icon="pi pi-pencil" rounded text aria-label="Upraviť predmet" tooltip="Upraviť" tooltipOptions={{ position: 'top' }} onClick={openEditSubject} />
                <Button icon="pi pi-trash" rounded text severity="danger" aria-label="Zmazať predmet" tooltip="Zmazať" tooltipOptions={{ position: 'top' }} onClick={removeSubject} />
              </div>
            </section>

            <div className="dash-grid">
              {/* FORMY UČENIA */}
              <section aria-label="Formy učenia">
                <h3 className="dash-section-title">Ako sa chceš učiť?</h3>
                <div className="modes">
                  {LEARNING_MODES.map((m) => (
                    <button key={m.id} type="button" className="mode-card" onClick={() => openMode(m)}>
                      {m.badge && <span className={`mode-card__badge mode-card__badge--${m.color}`}>{m.badge}</span>}
                      <span className={`feature__icon feature__icon--${m.color}`}><i className={m.icon} /></span>
                      <h4>{m.title}</h4>
                      <p>{m.text}</p>
                      <span className="mode-card__go">Spustiť <i className="pi pi-arrow-right" /></span>
                    </button>
                  ))}
                </div>
              </section>

              {/* MATERIÁLY */}
              <aside className="materials" aria-label="Materiály predmetu">
                <div className="materials__head">
                  <h3 className="dash-section-title">Materiály</h3>
                  <span className="materials__count">{files.length}</span>
                </div>

                <div
                  className={`dropzone ${dragOver ? 'is-over' : ''}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInput.current?.click()}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && fileInput.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); }}
                >
                  <i className="pi pi-cloud-upload" />
                  <strong>Pretiahni súbory sem</strong>
                  <span>alebo klikni a vyber · PDF, PPTX, DOCX, TXT</span>
                  <input
                    ref={fileInput}
                    type="file"
                    multiple
                    accept={ACCEPTED}
                    hidden
                    onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
                  />
                </div>

                {filesLoading ? (
                  <p className="materials__empty"><i className="pi pi-spin pi-spinner" /> Načítavam…</p>
                ) : files.length === 0 ? (
                  <p className="materials__empty">Zatiaľ žiadne materiály. Nahraj prednášky, skriptá alebo zadania.</p>
                ) : (
                  <ul className="file-list">
                    {files.map((f) => {
                      const fi = fileIcon(f.name);
                      return (
                        <li key={f.id} className="file-item">
                          <span className={`file-item__icon file-item__icon--${fi.cls}`}><i className={fi.icon} /></span>
                          <button type="button" className="file-item__info" onClick={() => openFile(f)} title="Otvoriť">
                            <span className="file-item__name">{f.name}</span>
                            <span className="file-item__meta">{formatSize(f.size)} · {formatDate(f.addedAt)}</span>
                          </button>
                          <Button icon="pi pi-external-link" rounded text size="small" aria-label="Otvoriť" onClick={() => openFile(f)} />
                          <Button icon="pi pi-trash" rounded text size="small" severity="danger" aria-label="Odstrániť" onClick={() => removeFile(f)} />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </aside>
            </div>
          </>
        )}
      </main>

      {/* DIALÓG: PRIDAŤ / UPRAVIŤ PREDMET */}
      <Dialog
        header={subjectDialog.editId ? 'Upraviť predmet' : 'Nový predmet'}
        visible={subjectDialog.open}
        onHide={() => setSubjectDialog({ open: false, editId: null })}
        style={{ width: 'min(460px, 94vw)' }}
        draggable={false}
        className="sf-dialog"
        footer={
          <div className="dialog-actions">
            <Button label="Zrušiť" text onClick={() => setSubjectDialog({ open: false, editId: null })} />
            <Button label={subjectDialog.editId ? 'Uložiť' : 'Pridať predmet'} icon="pi pi-check" className="btn-primary" onClick={saveSubject} />
          </div>
        }
      >
        <form className="form" onSubmit={(e) => { e.preventDefault(); saveSubject(); }}>
          <div className="field">
            <label htmlFor="subj-name">Názov predmetu</label>
            <InputText
              id="subj-name"
              autoFocus
              placeholder="napr. Manažment softvérových projektov"
              value={subjectForm.name}
              onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
            />
          </div>
          <div className="field">
            <label htmlFor="subj-short">Skratka</label>
            <InputText
              id="subj-short"
              placeholder="napr. MSP"
              maxLength={8}
              value={subjectForm.short}
              onChange={(e) => setSubjectForm({ ...subjectForm, short: e.target.value.toUpperCase() })}
            />
          </div>
          <div className="field">
            <label>Farba</label>
            <div className="color-picker">
              {SUBJECT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`color-dot ${subjectForm.color === c ? 'is-active' : ''}`}
                  style={{ background: c }}
                  onClick={() => setSubjectForm({ ...subjectForm, color: c })}
                  aria-label={`Farba ${c}`}
                >
                  {subjectForm.color === c && <i className="pi pi-check" />}
                </button>
              ))}
            </div>
          </div>
          {subjectError && <small className="field__error"><i className="pi pi-exclamation-circle" /> {subjectError}</small>}
          <button type="submit" hidden />
        </form>
      </Dialog>

      {/* DIALÓG: SPUSTIŤ FORMU UČENIA */}
      <Dialog
        header={activeMode && (
          <span className="mode-dialog__title">
            <span className={`feature__icon feature__icon--${activeMode.color}`}><i className={activeMode.icon} /></span>
            {activeMode.title}
          </span>
        )}
        visible={!!activeMode}
        onHide={() => setActiveMode(null)}
        style={{ width: 'min(520px, 94vw)' }}
        draggable={false}
        className="sf-dialog"
        footer={activeMode && (
          <div className="dialog-actions">
            <Button label="Zrušiť" text onClick={() => setActiveMode(null)} />
            <Button
              label="Spustiť"
              icon="pi pi-play"
              className="btn-primary"
              disabled={chosenFiles.length === 0}
              onClick={startMode}
            />
          </div>
        )}
      >
        {activeMode && (
          <>
            <p className="mode-dialog__text">{activeMode.text}</p>
            <h4 className="mode-dialog__subtitle">Z ktorých materiálov ({selected?.short})?</h4>
            {files.length === 0 ? (
              <div className="mode-dialog__empty">
                <i className="pi pi-info-circle" />
                <span>Najprv k predmetu nahraj aspoň jeden materiál v paneli Materiály.</span>
              </div>
            ) : (
              <ul className="choose-list">
                {files.map((f) => (
                  <li key={f.id}>
                    <Checkbox inputId={`ch-${f.id}`} checked={chosenFiles.includes(f.id)} onChange={() => toggleChosen(f.id)} />
                    <label htmlFor={`ch-${f.id}`}>
                      <i className={`${fileIcon(f.name).icon} file-item__icon--${fileIcon(f.name).cls}`} /> {f.name}
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Dialog>
    </div>
  );
}
