export const DEMO_RAW = {
    title: 'Prípad stratenej desatinnej čiarky',
    place: 'Košice, Letná 9',
    time: '23:00',
    story:
        'Program StudentGrades mal vypočítať priemer známok študentky Júlie. Namiesto 1.80 však vypísal 1.00. ' +
        'Desatinná časť priemeru zmizla bez stopy. Štyri funkcie boli v tú noc v pamäti. Jedna z nich klame.',
    expected: 'Priemer: 1.80',
    actual: 'Priemer: 1.00',
    file: 'StudentGrades.java',
    lang: 'Java',
    code: `public class StudentGrades {

    static int[] loadGrades() {
        return new int[] { 1, 2, 2, 3, 1 };
    }

    static int sum(int[] grades) {
        int total = 0;
        for (int g : grades) {
            total += g;
        }
        return total;
    }

    static double calculateAverage(int[] grades) {
        int total = sum(grades);
        int count = grades.length;
        double average = total / count;
        return average;
    }

    static void printResult(double avg) {
        System.out.printf("Priemer: %.2f%n", avg);
    }

    public static void main(String[] args) {
        printResult(calculateAverage(loadGrades()));
    }
}`,
    suspects: [
        {
            fn: 'loadGrades()', nick: 'Nervózny Laco', emoji: '🧔', trait: 'Nervózny, rýchlo rozpráva', start: 3, end: 5,
            intro: 'Ja… ja som len načítal známky! S výpočtami nemám nič spoločné, prisahám na svoj return.',
            fallback: 'Neviem, o čom hovoríte, detektív. Ja som iba načítal známky a odovzdal ich ďalej.',
            questions: [
                { q: 'Aké známky si načítal?', keys: ['znam', 'nacit', 'ake', 'hodnot'], a: 'Päť známok: 1, 2, 2, 3 a 1. Všetko som poctivo odovzdal ďalej. Skontrolujte si to!', clue: 'c5' },
                { q: 'Komu si známky odovzdal?', keys: ['komu', 'odovzd', 'dalej', 'posla'], a: 'Funkcii calculateAverage(). Zobrala si ich bez slova… vždy bola taká tajomná.', clue: null },
            ],
        },
        {
            fn: 'sum()', nick: 'Presná Zuzana', emoji: '👩‍💼', trait: 'Účtovníčka, nemá rada chyby', start: 7, end: 13,
            intro: 'Som účtovníčka tohto programu. Sčítavam. Nič viac a nič menej.',
            fallback: 'Moja práca je sčítať. Na iné otázky nech vám odpovedá niekto iný.',
            questions: [
                { q: 'Koľko ti vyšiel súčet?', keys: ['sucet', 'kolko', 'vysl', 'spolu'], a: 'Deväť. 1 + 2 + 2 + 3 + 1 = 9. Presne a bez chyby, môžete si to prepočítať.', clue: 'c4' },
                { q: 'Akého typu je tvoj výsledok?', keys: ['typ', 'int', 'double', 'vysledok'], a: 'Vraciam int. Súčet celých čísel je predsa celé číslo. Čo by som s tým mala robiť inak?', clue: null },
            ],
        },
        {
            fn: 'calculateAverage()', nick: 'Elegán Edo', emoji: '🤵', trait: 'Uhladený, vyhýba sa otázkam', start: 15, end: 20, guilty: true,
            intro: 'Ach, detektív. Posaďte sa. Ja som len… vydelil, čo mi dali. Nič viac.',
            fallback: '(upraví si kravatu) To je zaujímavá otázka, detektív. Ale nevidím, ako súvisí s mojou prácou.',
            questions: [
                { q: 'Čo presne si robil s číslami?', keys: ['robil', 'cisl', 'deli', 'vypocit', 'ako'], a: 'Zobral som súčet od Zuzany a počet známok a vydelil som ich. Výsledok som uložil do double, aby bol pekne presný.', clue: 'c3' },
                { q: 'Akého typu boli total a count?', keys: ['typ', 'total', 'count', 'int'], a: '(nervózne si upraví kravatu) No… obe boli int. Ale výsledok predsa ukladám do double, takže je to v poriadku… nie?', clue: 'c2' },
                { q: 'Koľko ti vyšlo 9 / 5?', keys: ['9', '5', 'vyslo', 'kolko', 'vysledok'], a: 'Jedna. Teda… 1.0, keď to dám do double. Je na tom niečo zvláštne?', clue: 'c8' },
            ],
        },
        {
            fn: 'printResult()', nick: 'Starý Ondrej', emoji: '👴', trait: 'Pamätník, vypisuje 30 rokov', start: 22, end: 24,
            intro: 'Ja už som starý, synku. Vypisujem, čo mi príde. Už tridsať rokov.',
            fallback: 'Hm? Ja len vypisujem. Opýtaj sa tých mladých, čo počítajú.',
            questions: [
                { q: 'Akú hodnotu si dostal?', keys: ['hodnot', 'dostal', 'prislo', 'kolko'], a: 'Dostal som 1.0. Vypísal som ju s dvoma desatinnými miestami, teda 1.00. Nič som nezmenil.', clue: 'c6' },
                { q: 'Nemohol si číslo zaokrúhliť ty?', keys: ['zaokruh', 'orez', 'printf', 'format'], a: '%.2f iba ukáže dve desatinné miesta. Nič neorezáva. Keby som dostal 1.8, vypíšem 1.80.', clue: null },
            ],
        },
    ],
    clues: [
        { id: 'c2', title: 'Typy premenných', text: 'V calculateAverage() sú total aj count typu int (riadky 16 – 17).', type: 'code', suspect: 2, key: true },
        { id: 'c3', title: 'Riadok 18', text: 'double average = total / count;', type: 'code', suspect: 2, key: true, mono: true },
        { id: 'c4', title: 'Alibi: sum()', text: 'Súčet 9 je správny (1 + 2 + 2 + 3 + 1).', type: 'alibi', suspect: 1 },
        { id: 'c5', title: 'Alibi: loadGrades()', text: 'Načítaných 5 známok: 1, 2, 2, 3, 1. Všetko v poriadku.', type: 'alibi', suspect: 0 },
        { id: 'c6', title: 'Svedectvo: printResult()', text: 'Dostal už hodnotu 1.0. Chyba vznikla skôr, ako sa číslo vypísalo.', type: 'testimony', suspect: 3 },
        { id: 'c7', title: 'Prednáška 3 · slajd 12', text: 'Delenie dvoch int v Jave je celočíselné. Desatinná časť sa zahodí ešte pred priradením.', type: 'lecture', key: true },
        { id: 'c8', title: 'Priznanie', text: 'calculateAverage() priznal: 9 / 5 mu vyšlo 1.', type: 'testimony', suspect: 2, key: true },
        { id: 'c10', title: 'Prednáška 5 · printf', text: '%.2f len formátuje výstup na 2 desatinné miesta, hodnotu nemení.', type: 'lecture' },
        { id: 'c11', title: 'Prednáška 2 · polia', text: 'array.length vracia počet prvkov ako int.', type: 'lecture' },
    ],
    archive: [
        { title: 'Prednáška 2 · Polia', excerpt: 'Dĺžku poľa zistíme cez atribút length. Vracia celé číslo (int).', clue: 'c11' },
        { title: 'Prednáška 3 · Dátové typy a operátory', excerpt: 'Ak sú oba operandy delenia typu int, výsledok je tiež int. Napríklad 9 / 5 = 1. Aby sme dostali 1.8, aspoň jeden operand musí byť double.', clue: 'c7' },
        { title: 'Prednáška 5 · Formátovaný výstup', excerpt: 'printf("%.2f", x) vypíše x s dvoma desatinnými miestami. Hodnotu premennej nemení.', clue: 'c10' },
    ],
    fixLine: 18,
    fixes: [
        { code: 'double average = (double) total / count;', ok: true, why: 'Pretypovanie total na double spraví z delenia desatinné delenie: 9.0 / 5 = 1.8.' },
        { code: 'int average = total / count;', ok: false, why: 'Toto chybu len skryje. Priemer bude stále 1, len ako int.' },
        { code: 'double average = Math.round(total / count);', ok: false, why: 'total / count je stále celočíselné delenie (1). Zaokrúhliť 1 nepomôže.' },
        { code: 'double average = total / (double) count;', ok: true, why: 'Stačí, aby bol double aspoň jeden operand. Aj toto je správne riešenie.' },
    ],
    verdict: 'calculateAverage() delil dve celé čísla. Výsledok sa orezal na 1 skôr, než sa uložil do double. Dôkazy sedia.',
    headline: 'DETEKTÍV ODHALIL ZMIZNUTIE DESATINNEJ ČIARKY!',
    report: 'Funkcia calculateAverage() delila dve celé čísla, a tak z priemeru 1,80 zostala len jednotka. Detektív to dokázal pravidlom z prednášky a výsluchom svedkov.',
    accuseQuestion: 'Kto ukradol desatinnú čiarku?',
};

const COLORS = ['#60a5fa', '#34d399', '#fbbf24', '#c084fc'];
const FACES = ['🧔', '👩‍💼', '🤵', '👴', '👩‍🔬', '🕵️', '👨‍🍳', '👩‍🎤'];
const TYPES = ['code', 'alibi', 'testimony', 'lecture', 'evidence'];
const ICONS = { code: 'pi pi-code', alibi: 'pi pi-check-circle', testimony: 'pi pi-comment', lecture: 'pi pi-book', evidence: 'pi pi-desktop' };

const txt = (v) => (typeof v === 'string' && v.trim() ? v.trim() : '');
const plain = (v) => txt(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function normalizeCase(raw) {
    const code = txt(raw?.code);
    if (!code || !Array.isArray(raw?.suspects) || raw.suspects.length < 3) return null;
    const nLines = code.split('\n').length;

    const CLUES = {
        c1: { title: 'Výpis programu', text: `Program vypísal „${txt(raw.actual) || '?'}“. Správne má byť „${txt(raw.expected) || '?'}“.`, type: 'evidence', icon: ICONS.evidence },
    };
    const suspectsRaw = raw.suspects.slice(0, 4);
    (Array.isArray(raw.clues) ? raw.clues : []).forEach((c, i) => {
        const id = txt(c?.id) || `c${i + 2}`;
        if (id === 'c1' || !txt(c?.text)) return;
        const type = TYPES.includes(c.type) ? c.type : 'testimony';
        const si = Number.isInteger(c.suspect) && c.suspect >= 0 && c.suspect < suspectsRaw.length ? c.suspect : null;
        CLUES[id] = { title: txt(c.title) || 'Stopa', text: txt(c.text), type, icon: ICONS[type], suspect: si === null ? null : `s${si}`, key: !!c.key, mono: !!c.mono };
    });

    const SUSPECTS = suspectsRaw.map((s, i) => {
        let start = Math.max(1, Math.min(nLines, Number(s.start) || 1));
        let end = Math.max(start, Math.min(nLines, Number(s.end) || start));
        if (end - start > 40) end = start + 40;
        const questions = (Array.isArray(s.questions) ? s.questions : [])
            .filter((q) => txt(q?.q) && txt(q?.a))
            .slice(0, 3)
            .map((q, k) => ({
                id: `s${i}q${k}`,
                q: txt(q.q),
                a: txt(q.a),
                keys: (Array.isArray(q.keys) ? q.keys : []).map(plain).filter(Boolean),
                clue: CLUES[txt(q.clue)] ? txt(q.clue) : null,
            }));
        return {
            id: `s${i}`,
            fn: txt(s.fn) || `funkcia${i + 1}()`,
            nick: txt(s.nick) || 'Neznámy',
            emoji: txt(s.emoji) || FACES[i % FACES.length],
            color: COLORS[i % COLORS.length],
            trait: txt(s.trait) || 'Mlčanlivý',
            lines: Array.from({ length: end - start + 1 }, (_, k) => start + k),
            intro: txt(s.intro) || 'Čo odo mňa chcete, detektív?',
            fallback: txt(s.fallback) || 'Na to vám nepoviem nič, detektív.',
            guilty: s.guilty === true,
            questions,
        };
    });

    const guilty = SUSPECTS.filter((s) => s.guilty);
    if (guilty.length !== 1 || SUSPECTS.some((s) => !s.questions.length)) return null;
    const guiltyId = guilty[0].id;

    const ARCHIVE = (Array.isArray(raw.archive) ? raw.archive : [])
        .filter((n) => txt(n?.title) && txt(n?.excerpt))
        .slice(0, 4)
        .map((n, i) => ({ id: `n${i}`, title: txt(n.title), excerpt: txt(n.excerpt), clue: CLUES[txt(n.clue)] ? txt(n.clue) : null }));

    const reachable = new Set(['c1', ...SUSPECTS.flatMap((s) => s.questions.map((q) => q.clue)), ...ARCHIVE.map((n) => n.clue)].filter(Boolean));
    let rule = Object.keys(CLUES).find((id) => CLUES[id].type === 'lecture' && CLUES[id].key && reachable.has(id));
    if (!rule) {
        rule = ARCHIVE.map((n) => n.clue).find((id) => id && CLUES[id].type === 'lecture');
        if (!rule) return null;
        CLUES[rule].key = true;
    }
    const proofs = Object.keys(CLUES).filter((id) => CLUES[id].key && CLUES[id].type !== 'lecture' && CLUES[id].suspect === guiltyId && reachable.has(id));
    if (!proofs.length) return null;

    const FIXES = (Array.isArray(raw.fixes) ? raw.fixes : [])
        .filter((f) => txt(f?.code))
        .slice(0, 4)
        .map((f, i) => ({ id: `f${i}`, code: txt(f.code), ok: f.ok === true, why: txt(f.why) }));
    if (!FIXES.some((f) => f.ok) || FIXES.length < 2) return null;

    const sp = {};
    SUSPECTS.forEach((s, i) => { sp[s.id] = [100 / (SUSPECTS.length * 2) * (2 * i + 1), 16]; });
    const ids = Object.keys(CLUES);
    const rows = Math.ceil(ids.length / 5);
    const cp = {};
    ids.forEach((id, k) => {
        const row = Math.floor(k / 5);
        const inRow = Math.min(5, ids.length - row * 5);
        const col = k % 5;
        cp[id] = [100 / (inRow * 2) * (2 * col + 1), rows === 1 ? 55 : 42 + (row * 36) / Math.max(1, rows - 1)];
    });

    const g = guilty[0];
    return {
        CASE: {
            number: String(Math.floor(Math.random() * 900) + 100).padStart(3, '0'),
            title: txt(raw.title) || 'Záhadný prípad',
            place: txt(raw.place) || 'Košice, Hlavná 1',
            time: txt(raw.time) || '23:00',
            story: txt(raw.story) || 'Program sa správa inak, ako by mal. Jedna z funkcií klame.',
            expected: txt(raw.expected) || '?',
            actual: txt(raw.actual) || '?',
            file: txt(raw.file) || 'Program',
            lang: txt(raw.lang) || 'Java',
        },
        CODE: code,
        SUSPECTS,
        CLUES,
        ARCHIVE,
        FIXES,
        BOARD_POS: { suspects: sp, clues: cp },
        guiltyId,
        keyTotal: Object.values(CLUES).filter((c) => c.key).length,
        fixLine: Number(raw.fixLine) || g.lines[0],
        verdict: txt(raw.verdict) || `${g.fn} je vinník. Dôkazy sedia.`,
        headline: txt(raw.headline) || 'DETEKTÍV ODHALIL CHYBU V KÓDE!',
        report: txt(raw.report) || `Funkcia ${g.fn} bola usvedčená. Kód je opravený.`,
        accuseQuestion: txt(raw.accuseQuestion) || 'Kto spôsobil chybu?',
    };
}

export const DEMO_CASE = normalizeCase(DEMO_RAW);