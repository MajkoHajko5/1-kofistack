import { Link } from 'react-router-dom';


function BookIcon() {
    return (
        <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true">
            <defs>
                <linearGradient id="sfBook" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#6366F1" />
                    <stop offset="1" stopColor="#8B5CF6" />
                </linearGradient>
            </defs>

            <path
                d="M16 9.5C13.5 7.6 9.8 7 5.5 7.4c-.8.1-1.5.8-1.5 1.6v13.6c0 .9.8 1.6 1.7 1.5 4-.3 7.4.3 10.3 2.4V9.5z"
                fill="url(#sfBook)"
            />

            <path
                d="M16 9.5c2.5-1.9 6.2-2.5 10.5-2.1.8.1 1.5.8 1.5 1.6v13.6c0 .9-.8 1.6-1.7 1.5-4-.3-7.4.3-10.3 2.4V9.5z"
                fill="url(#sfBook)"
                opacity="0.75"
            />

            <path
                d="M7.5 12.5c2-.1 3.9.2 5.5 1M7.5 16.5c2-.1 3.9.2 5.5 1M19 13.5c1.6-.8 3.5-1.1 5.5-1M19 17.5c1.6-.8 3.5-1.1 5.5-1"
                stroke="#fff"
                strokeWidth="1.4"
                strokeLinecap="round"
                fill="none"
                opacity="0.9"
            />

            <path d="M27 1l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z" fill="#F59E0B" />
        </svg>
    );
}

export default function Logo({ light = false }) {
    return (
        <Link to="/" className={`sf-logo ${light ? 'sf-logo--light' : ''}`} aria-label="StudyForge AI – domov">
      <span className="sf-logo__mark">
        <BookIcon />
      </span>
            <span className="sf-logo__text">
        StudyForge <span className="sf-logo__ai">AI</span>
      </span>
        </Link>
    );
}