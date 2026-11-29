

const WORKER_SOURCE = `
self.onmessage = (e) => {
  const { orig, mutants, inputs, probe } = e.data;
  const make = (src) => {
    const body = src + '\\n;return (typeof f === "function") ? f : null;';
    // eslint-disable-next-line no-new-func
    const fn = new Function(body)();
    if (typeof fn !== 'function') throw new Error('Kód neobsahuje funkciu f(x).');
    return fn;
  };
  const show = (v) => (typeof v === 'string' ? v : JSON.stringify(v));
  const safe = (fn, x) => { try { return show(fn(x)); } catch (err) { return 'CHYBA: ' + err.message; } };
  try {
    const o = make(orig);
    const ms = mutants.map((m) => { try { return make(m); } catch { return null; } });
    const origOut = inputs.map((x) => safe(o, x));
    const mutOut = ms.map((m) => (m ? inputs.map((x) => safe(m, x)) : null));
    // ekvivalentný mutant = na žiadnom skúšobnom vstupe sa nelíši od originálu
    const equivalent = ms.map((m) => !m || probe.every((x) => safe(m, x) === safe(o, x)));
    self.postMessage({ ok: true, origOut, mutOut, equivalent });
  } catch (err) {
    self.postMessage({ ok: false, error: err.message });
  }
};
`;

// Skúšobné vstupy na odhalenie ekvivalentných mutantov: -50 … 300 a potom po 5 až do 3000 (napr. roky)
const PROBE = [
  ...Array.from({ length: 351 }, (_, i) => i - 50),
  ...Array.from({ length: 351 }, (_, i) => i - 50 + 0.5),
  ...Array.from({ length: 541 }, (_, i) => 305 + i * 5),
];

/**
 * Spustí pôvodnú funkciu aj mutantov na vstupoch.
 * Vráti { ok, origOut[], mutOut[][], equivalent[] } alebo { ok:false, error }.
 */
export function runMutants(origJs, mutantJs, inputs, timeoutMs = 2000) {
  return new Promise((resolve) => {
    let worker;
    try {
      const url = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: 'text/javascript' }));
      worker = new Worker(url);
      URL.revokeObjectURL(url);
    } catch (e) {
      resolve({ ok: false, error: 'Prehliadač nepovolil spustenie testov.' });
      return;
    }
    const timer = setTimeout(() => {
      worker.terminate();
      resolve({ ok: false, error: 'Kód bežal príliš dlho (možno nekonečný cyklus).' });
    }, timeoutMs);
    worker.onmessage = (e) => { clearTimeout(timer); worker.terminate(); resolve(e.data); };
    worker.onerror = (e) => { clearTimeout(timer); worker.terminate(); resolve({ ok: false, error: e.message || 'Chyba pri spúšťaní.' }); };
    worker.postMessage({ orig: origJs, mutants: mutantJs, inputs, probe: [...PROBE, ...inputs] });
  });
}

/** Porovnanie výsledku s očakávaním študenta (True/true, "A"/A, 3.0/3). */
export function sameValue(actual, expected) {
  const norm = (v) => String(v).trim().replace(/^["']|["']$/g, '').toLowerCase();
  const num = (v) => Number(/^-?\d+,\d+$/.test(v) ? v.replace(',', '.') : v);
  const a = norm(actual);
  const b = norm(expected);
  if (a === b) return true;
  const na = num(a);
  const nb = num(b);
  return a !== '' && b !== '' && !Number.isNaN(na) && !Number.isNaN(nb) && na === nb;
}
