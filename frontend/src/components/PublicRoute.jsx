import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { getCurrentUser } from '../lib/api.js';
import { hasValidToken, logoutUser } from '../lib/storage.js';

export default function PublicRoute({ children }) {
    const [status, setStatus] = useState(() => hasValidToken() ? 'checking' : 'public');

    useEffect(() => {
        if (status !== 'checking') return undefined;

        let cancelled = false;
        getCurrentUser()
            .then(() => {
                if (!cancelled) setStatus('authenticated');
            })
            .catch(() => {
                logoutUser();
                if (!cancelled) setStatus('public');
            });

        return () => { cancelled = true; };
    }, [status]);

    if (status === 'checking') return null;
    if (status === 'authenticated') return <Navigate to="/app" replace />;
    return children;
}
