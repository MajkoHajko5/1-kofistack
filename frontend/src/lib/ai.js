
import { useEffect, useState } from 'react';
import { getAccessToken } from './storage.js';


export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8090';


export async function generateGame(mode, files) {
  const form = new FormData();
  files.forEach((f) => form.append('files', f.blob, f.name));
  form.append('mode', mode);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 200_000);
  try {
    const res = await fetch(`${API_URL}/ai/generate`, { method: 'POST', body: form, signal: controller.signal });
    let data = null;
    try { data = await res.json(); } catch { /* prázdna alebo ne-JSON odpoveď */ }
    if (!res.ok) throw new Error(data?.error || `Server vrátil chybu ${res.status}`);
    return data;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('AI odpovedala príliš dlho.');
    if (e instanceof TypeError) throw new Error('Backend nebeží alebo je nedostupný (port 8090).');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}


export async function generateTask(mode, files) {
  const form = new FormData();
  files.forEach((f) => form.append('files', f.blob, f.name));
  form.append('mode', mode);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 200_000);
  try {
    const res = await fetch(`${API_URL}/ai/task`, { method: 'POST', body: form, signal: controller.signal });
    let data = null;
    try { data = await res.json(); } catch { /* ignore */ }
    if (!res.ok) throw new Error(data?.error || `Server vrátil chybu ${res.status}`);
    return data;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('AI odpovedala príliš dlho.');
    if (e instanceof TypeError) throw new Error('Backend nebeží alebo je nedostupný (port 8090).');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

const inflight = new Map();
function generateOnce(cacheKey, mode, files, task) {
  if (!inflight.has(cacheKey)) {
    const promise = task ? generateTask(mode, files) : generateGame(mode, files);
    inflight.set(cacheKey, promise);
    promise.then(() => {}, () => {}).finally(() => setTimeout(() => inflight.delete(cacheKey), 1500));
  }
  return inflight.get(cacheKey);
}


export function useAiContent(mode, files, demo, normalize, { task = false } = {}) {
  const key = files.map((f) => f.id).join(',');
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState(() => ({
    status: files.length || task ? 'loading' : 'demo',
    data: demo,
    error: null,
  }));

  useEffect(() => {
    if (!files.length && !task) {
      setState({ status: 'demo', data: demo, error: null });
      return undefined;
    }
    let cancelled = false;
    setState((s) => ({ ...s, status: 'loading', error: null }));
    generateOnce(`${mode}|${key}|${nonce}`, mode, files, task)
      .then((raw) => {
        const data = normalize(raw);
        if (!data) throw new Error('AI vrátila neúplné dáta.');
        if (!cancelled) setState({ status: 'ai', data, error: null });
      })
      .catch((e) => {
        if (!cancelled) setState({ status: 'demo', data: demo, error: e.message || 'Neznáma chyba' });
      });
    return () => { cancelled = true; };
  }, [mode, key, nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  return { ...state, reload: () => setNonce((n) => n + 1) };
}

export const isText = (v) => typeof v === 'string' && v.trim().length > 0;
export const clean = (v) => String(v).trim();


async function postJson(path, body, timeoutMs = 120_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const token = getAccessToken();
    const res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    let data = null;
    try { data = await res.json(); } catch { /* ignore */ }
    if (!res.ok) throw new Error(data?.error || `Server vrátil chybu ${res.status}`);
    return data;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('Server odpovedal príliš dlho.');
    if (e instanceof TypeError) throw new Error('Backend nebeží alebo je nedostupný (port 8090).');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}


export const evaluateAnalogy = ({ concept, definition, keys, analogy }) =>
  postJson('/ai/evaluate-analogy', { concept, definition, keys, analogy });


export const saveAnalogy = ({ concept, text, score, author }) =>
  postJson('/analogies', { concept, text, score, author }, 15_000);


export async function fetchAnalogies(concept) {
  const res = await fetch(`${API_URL}/analogies?concept=${encodeURIComponent(concept)}`);
  if (!res.ok) throw new Error(`Server vrátil chybu ${res.status}`);
  return res.json();
}


export async function evaluateExplanation(files, payload) {
  const form = new FormData();
  files.forEach((f) => form.append('files', f.blob, f.name));
  form.append('payload', JSON.stringify(payload));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 200_000);
  try {
    const res = await fetch(`${API_URL}/ai/evaluate-explanation`, { method: 'POST', body: form, signal: controller.signal });
    let data = null;
    try { data = await res.json(); } catch { /* ignore */ }
    if (!res.ok) throw new Error(data?.error || `Server vrátil chybu ${res.status}`);
    return data;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('AI odpovedala príliš dlho.');
    if (e instanceof TypeError) throw new Error('Backend nebeží alebo je nedostupný (port 8090).');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}


export const detectiveAsk = (body) => postJson('/ai/detective-ask', body, 60_000);


export const defenseQuestions = ({ name, code }) => postJson('/ai/defense-questions', { name, code });
export const defenseAnswer = (body) => postJson('/ai/defense-answer', body);
export const mirrorBlocks = ({ name, code }) => postJson('/ai/mirror-blocks', { name, code });
export const mirrorCompare = (body) => postJson('/ai/mirror-compare', body);


export const reviewRequirements = ({ title, steps }) =>
  postJson('/ai/review-requirements', { title, steps });

export const reviewTranslation = ({ from, to, source, translation }) =>
  postJson('/ai/review-translation', { from, to, source, translation });
