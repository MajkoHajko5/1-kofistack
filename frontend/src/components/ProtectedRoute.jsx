import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { validateToken } from '../lib/api.js';
import { hasValidToken, logoutUser } from '../lib/storage.js';

export default function ProtectedRoute({ children }) {
    const [status, setStatus] = useState('checking');

    useEffect(() => {
        let cancelled = false;

        if (!hasValidToken()) {
            logoutUser();
            setStatus('unauthenticated');
            return () => { cancelled = true; };
        }

        validateToken()
            .then(() => {
                if (!cancelled) setStatus('authenticated');
            })
            .catch(() => {
                if (!cancelled) {
                    logoutUser();
                    setStatus('unauthenticated');
                }
            });

        return () => { cancelled = true; };
    }, []);

    if (status === 'checking') {
        return <div className="mode-loading">Overujem prihlásenie…</div>;
    }

    if (status === 'unauthenticated') {
        return <Navigate to="/prihlasenie" replace />;
    }

    return children;
}
