import Logo from './Logo.jsx';

export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth">
      <aside className="auth__side">
        <Logo light />
        <div className="auth__side-content">
          <h2>Vedomosti sa nekopírujú. Kujú sa.</h2>
          <p>Precvičuj z vlastných materiálov, trénuj obhajobu a sleduj svoj pokrok.</p>
          <ul>
            <li><i className="pi pi-file-pdf" /> Cvičenia z tvojich prednášok</li>
            <li><i className="pi pi-code" /> Nápovede namiesto hotového kódu</li>
            <li><i className="pi pi-comments" /> Tréning obhajoby projektu</li>
          </ul>
        </div>
        <span className="auth__side-foot">FEI TUKE · Telekom Hackathon 2026</span>
      </aside>

      <main className="auth__main">
        <div className="auth__card">
          <div className="auth__mobile-logo"><Logo /></div>
          <h1>{title}</h1>
          <p className="auth__subtitle">{subtitle}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
