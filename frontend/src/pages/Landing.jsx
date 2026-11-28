import { useNavigate } from 'react-router-dom';
import { Button } from 'primereact/button';
import { Tag } from 'primereact/tag';
import { ProgressBar } from 'primereact/progressbar';
import Logo from '../components/Logo.jsx';

const features = [
  {
    icon: 'pi pi-file-pdf',
    color: 'indigo',
    title: 'Uč sa z vlastných materiálov',
    text: 'Nahraj prednášky, skriptá alebo slajdy. StudyForge z nich pripraví cvičenia presne k tvojmu predmetu.',
  },
  {
    icon: 'pi pi-code',
    color: 'violet',
    title: 'Programovanie krok za krokom',
    text: 'Nápovede v troch úrovniach namiesto hotového kódu. Na riešenie prídeš sám a pochopíš ho.',
  },
  {
    icon: 'pi pi-comments',
    color: 'amber',
    title: 'Tréning obhajoby',
    text: 'AI sa ťa opýta na tvoj vlastný kód tak, ako by sa pýtal vyučujúci. Na obhajobu prídeš pripravený.',
  },
  {
    icon: 'pi pi-chart-line',
    color: 'green',
    title: 'Vidíš svoj pokrok',
    text: 'Prehľad toho, čo už ovládaš a kde máš medzery, aby si sa učil to, čo naozaj potrebuješ.',
  },
];

const steps = [
  { icon: 'pi pi-upload', title: 'Nahraj materiál', text: 'PDF, slajdy alebo vlastný kód.' },
  { icon: 'pi pi-sparkles', title: 'AI ho spracuje', text: 'Vytvorí úlohy, otázky a nápovede.' },
  { icon: 'pi pi-trophy', title: 'Precvičuj a rasti', text: 'Sleduj, ako sa zlepšuješ.' },
];

export default function Landing() {
  const navigate = useNavigate();

  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  return (
    <div className="landing">
      {/* NAVIGÁCIA */}
      <header className="nav">
        <div className="container nav__inner">
          <Logo />
          <nav className="nav__links" aria-label="Hlavná navigácia">
            <button type="button" onClick={() => scrollTo('funkcie')}>Funkcie</button>
            <button type="button" onClick={() => scrollTo('ako-to-funguje')}>Ako to funguje</button>
          </nav>
          <div className="nav__actions">
            <Button
              label="Prihlásiť sa"
              icon="pi pi-sign-in"
              text
              onClick={() => navigate('/prihlasenie')}
            />
            <Button
              label="Začať zadarmo"
              icon="pi pi-arrow-right"
              iconPos="right"
              className="btn-primary"
              onClick={() => navigate('/registracia')}
            />
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__text">
            <Tag value="Vytvorené študentmi FEI TUKE" icon="pi pi-star-fill" className="hero__tag" />
            <h1>
              Učenie, ktoré <span className="gradient-text">ťa posunie</span>,
              <br /> nie odpíše za teba.
            </h1>
            <p className="hero__lead">
              StudyForge AI premení tvoje materiály na cvičenia, nápovede a tréning obhajoby.
              Rozumieš látke, nielen ju odovzdáš.
            </p>
            <div className="hero__cta">
              <Button
                label="Vytvoriť účet"
                icon="pi pi-user-plus"
                size="large"
                className="btn-primary"
                onClick={() => navigate('/registracia')}
              />
              <Button
                label="Už mám účet"
                icon="pi pi-sign-in"
                size="large"
                outlined
                onClick={() => navigate('/prihlasenie')}
              />
            </div>
            <ul className="hero__checks">
              <li><i className="pi pi-check-circle" /> Bez inštalácie</li>
              <li><i className="pi pi-check-circle" /> Pre študentov aj učiteľov</li>
              <li><i className="pi pi-check-circle" /> Po slovensky</li>
            </ul>
          </div>

          {/* Ukážka aplikácie */}
          <div className="hero__preview" aria-hidden="true">
            <div className="preview-card">
              <div className="preview-card__head">
                <span className="dot dot--r" /><span className="dot dot--y" /><span className="dot dot--g" />
                <span className="preview-card__title">Obhajoba: Hangman.java</span>
              </div>
              <div className="chat">
                <div className="chat__msg chat__msg--ai">
                  <i className="pi pi-sparkles" />
                  <p>Prečo si v metóde <code>guess()</code> použil <code>HashSet</code> namiesto <code>ArrayList</code>?</p>
                </div>
                <div className="chat__msg chat__msg--me">
                  <p>Lebo kontrola, či písmeno už bolo, je rýchlejšia, O(1).</p>
                </div>
                <div className="chat__msg chat__msg--ai chat__msg--ok">
                  <i className="pi pi-check" />
                  <p>Presne tak! Pochopenie: <strong>výborné</strong></p>
                </div>
              </div>
              <div className="preview-card__progress">
                <div className="row-between"><span>Pripravenosť na obhajobu</span><strong>78 %</strong></div>
                <ProgressBar value={78} showValue={false} style={{ height: 8 }} />
              </div>
            </div>
            <div className="floating-badge floating-badge--top">
              <i className="pi pi-bolt" /> +40 XP
            </div>
            <div className="floating-badge floating-badge--bottom">
              <i className="pi pi-lightbulb" /> Nápoveda 1 z 3
            </div>
          </div>
        </div>
      </section>

      {/* FUNKCIE */}
      <section id="funkcie" className="section">
        <div className="container">
          <div className="section__head">
            <span className="eyebrow">Funkcie</span>
            <h2>Všetko, čo potrebuješ na učenie s rozumom</h2>
          </div>
          <div className="features">
            {features.map((f) => (
              <article key={f.title} className="feature">
                <span className={`feature__icon feature__icon--${f.color}`}>
                  <i className={f.icon} />
                </span>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* AKO TO FUNGUJE */}
      <section id="ako-to-funguje" className="section section--soft">
        <div className="container">
          <div className="section__head">
            <span className="eyebrow">Ako to funguje</span>
            <h2>Tri kroky a ideš na to</h2>
          </div>
          <div className="steps">
            {steps.map((s, i) => (
              <div key={s.title} className="step">
                <span className="step__num">{i + 1}</span>
                <i className={`${s.icon} step__icon`} />
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section">
        <div className="container">
          <div className="cta-band">
            <div>
              <h2>Pripravený vykovať si vedomosti?</h2>
              <p>Registrácia trvá menej ako minútu.</p>
            </div>
            <Button
              label="Začať teraz"
              icon="pi pi-arrow-right"
              iconPos="right"
              size="large"
              className="btn-amber"
              onClick={() => navigate('/registracia')}
            />
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container footer__inner">
          <Logo />
          <span>© 2026 StudyForge AI · Telekom Hackathon Košice</span>
        </div>
      </footer>
    </div>
  );
}
