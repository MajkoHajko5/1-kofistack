import { cloneElement, useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { getCurrentUser } from '../lib/api.js';
import { hasValidToken, logoutUser } from '../lib/storage.js';

export default function ProtectedRoute({ children }) {
    const [user, setUser] = useState(null);
    const [status, setStatus] = useState('checking');

    useEffect(() => {
        let cancelled = false;

        if (!hasValidToken()) {
            logoutUser();
            setStatus('unauthenticated');
            return () => { cancelled = true; };
        }

        getCurrentUser()
            .then((profile) => {
                if (!cancelled) {
                    setUser(profile);
                    setStatus('authenticated');
                }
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

    return cloneElement(children, { user });
}
