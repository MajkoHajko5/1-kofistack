const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

import { getAccessToken, hasValidToken, logoutUser } from './storage.js';

export async function loginRequest(email, password) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
        let message = 'Prihlásenie sa nepodarilo.';
        try {
            const error = await response.json();
            message = error.message || error.error || message;
        } catch {
            // Backend nemusel vrátiť JSON error response.
        }
        throw new Error(message);
    }

    return response.json();
}

export async function registerRequest(name, surname, email, password) {
    const response = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, surname, email, password }),
    });

    if (!response.ok) {
        let message = 'Registrácia sa nepodarila.';
        try {
            const error = await response.json();
            message = error.message || error.error || message;
        } catch {
            // Backend nemusel vrátiť JSON error response.
        }
        throw new Error(message);
    }

    return response.json();
}

export async function apiFetch(path, options = {}) {
    if (!hasValidToken()) {
        logoutUser();
        redirectToLogin();
        throw new Error('Session expired');
    }

    const headers = new Headers(options.headers || {});
    headers.set('Authorization', `Bearer ${getAccessToken()}`);

    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
    });

    if (response.status === 401) {
        logoutUser();
        redirectToLogin();
        throw new Error('Session expired');
    }

    return response;
}

export async function getCurrentUser() {
    const response = await apiFetch('/auth/me');
    if (!response.ok) {
        throw new Error('Profil používateľa sa nepodarilo načítať.');
    }
    return response.json();
}

export async function logoutRequest() {
    return apiFetch('/auth/logout', { method: 'POST' });
}

export async function summarizeDocument(file) {
    const body = new FormData();
    body.append('file', file, file.name);
    return apiFetch('/ai/summarize', { method: 'POST', body });
}

function redirectToLogin() {
    if (window.location.pathname !== '/prihlasenie') {
        window.location.assign('/prihlasenie');
    }
}
