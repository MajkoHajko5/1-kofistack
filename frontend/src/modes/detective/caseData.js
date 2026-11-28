// =========================================================
// Prípad pre Detektívku: „Prípad stratenej desatinnej čiarky“
// AI: neskôr sa prípad (kód, podozriví, odpovede, stopy) vygeneruje z nahraného kódu.
// =========================================================

export const CASE = {
  number: '047',
  title: 'Prípad stratenej desatinnej čiarky',
  place: 'Košice, Letná 9',
  time: '23:00',
  story:
    'Program StudentGrades mal vypočítať priemer známok študentky Júlie. Namiesto 1.80 však vypísal 1.00. ' +
    'Desatinná časť priemeru zmizla bez stopy. Štyri funkcie boli v tú noc v pamäti. Jedna z nich klame.',
  expected: 'Priemer: 1.80',
  actual: 'Priemer: 1.00',
  file: 'StudentGrades.java',
};

export const CODE = `public class StudentGrades {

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
}`;

// Podozriví – každý je funkcia z kódu
export const SUSPECTS = [
  {
    id: 'load',
    fn: 'loadGrades()',
    nick: 'Nervózny Laco',
    emoji: '🧔',
    color: '#60a5fa',
    lines: [3, 4, 5],
    trait: 'Nervózny, rýchlo rozpráva',
    intro: 'Ja… ja som len načítal známky! S výpočtami nemám nič spoločné, prisahám na svoj return.',
    fallback: 'Neviem, o čom hovoríte, detektív. Ja som iba načítal známky a odovzdal ich ďalej.',
    questions: [
      { id: 'load1', q: 'Aké známky si načítal?', keys: ['znam', 'nacit', 'aké', 'hodnot'], a: 'Päť známok: 1, 2, 2, 3 a 1. Všetko som poctivo odovzdal ďalej. Skontrolujte si to!', clue: 'c5' },
      { id: 'load2', q: 'Komu si známky odovzdal?', keys: ['komu', 'odovzd', 'dalej', 'posla'], a: 'Funkcii calculateAverage(). Zobrala si ich bez slova… vždy bola taká tajomná.' },
    ],
  },
  {
    id: 'sum',
    fn: 'sum()',
    nick: 'Presná Zuzana',
    emoji: '👩‍💼',
    color: '#34d399',
    lines: [7, 8, 9, 10, 11, 12, 13],
    trait: 'Účtovníčka, nemá rada chyby',
    intro: 'Som účtovníčka tohto programu. Sčítavam. Nič viac a nič menej.',
    fallback: 'Moja práca je sčítať. Na iné otázky nech vám odpovedá niekto iný.',
    questions: [
      { id: 'sum1', q: 'Koľko ti vyšiel súčet?', keys: ['sucet', 'kolko', 'vysl', 'spolu'], a: 'Deväť. 1 + 2 + 2 + 3 + 1 = 9. Presne a bez chyby, môžete si to prepočítať.', clue: 'c4' },
      { id: 'sum2', q: 'Akého typu je tvoj výsledok?', keys: ['typ', 'int', 'double', 'vysledok'], a: 'Vraciam int. Súčet celých čísel je predsa celé číslo. Čo by som s tým mala robiť inak?' },
    ],
  },
  {
    id: 'avg',
    fn: 'calculateAverage()',
    nick: 'Elegán Edo',
    emoji: '🤵',
    color: '#fbbf24',
    lines: [15, 16, 17, 18, 19, 20],
    trait: 'Uhladený, vyhýba sa otázkam',
    intro: 'Ach, detektív. Posaďte sa. Ja som len… vydelil, čo mi dali. Nič viac.',
    fallback: '(upraví si kravatu) To je zaujímavá otázka, detektív. Ale nevidím, ako súvisí s mojou prácou.',
    guilty: true,
    questions: [
      { id: 'avg1', q: 'Čo presne si robil s číslami?', keys: ['robil', 'cisl', 'deli', 'vypocit', 'ako'], a: 'Zobral som súčet od Zuzany a počet známok a vydelil som ich. Výsledok som uložil do double, aby bol pekne presný.', clue: 'c3' },
      { id: 'avg2', q: 'Akého typu boli total a count?', keys: ['typ', 'total', 'count', 'int'], a: '(nervózne si upraví kravatu) No… obe boli int. Ale výsledok predsa ukladám do double, takže je to v poriadku… nie?', clue: 'c2' },
      { id: 'avg3', q: 'Koľko ti vyšlo 9 / 5?', keys: ['9', '5', 'vyslo', 'kolko', 'vysledok'], a: 'Jedna. Teda… 1.0, keď to dám do double. Je na tom niečo zvláštne?', clue: 'c8' },
    ],
  },
  {
    id: 'print',
    fn: 'printResult()',
    nick: 'Starý Ondrej',
    emoji: '👴',
    color: '#c084fc',
    lines: [22, 23, 24],
    trait: 'Pamätník, vypisuje 30 rokov',
    intro: 'Ja už som starý, synku. Vypisujem, čo mi príde. Už tridsať rokov.',
    fallback: 'Hm? Ja len vypisujem. Opýtaj sa tých mladých, čo počítajú.',
    questions: [
      { id: 'pr1', q: 'Akú hodnotu si dostal?', keys: ['hodnot', 'dostal', 'prislo', 'kolko'], a: 'Dostal som 1.0. Vypísal som ju s dvoma desatinnými miestami, teda 1.00. Nič som nezmenil.', clue: 'c6' },
      { id: 'pr2', q: 'Nemohol si číslo zaokrúhliť ty?', keys: ['zaokruh', 'orez', 'printf', 'format'], a: '%.2f iba ukáže dve desatinné miesta. Nič neorezáva. Keby som dostal 1.8, vypíšem 1.80.' },
    ],
  },
];

// Stopy (dôkazy). suspect = ku komu vedie nitka na nástenke
export const CLUES = {
  c1: { title: 'Výpis programu', text: 'Program vypísal „Priemer: 1.00“. Správne má byť 1.80.', type: 'evidence', icon: 'pi pi-desktop' },
  c2: { title: 'Typy premenných', text: 'V calculateAverage() sú total aj count typu int (riadky 16 – 17).', type: 'code', icon: 'pi pi-code', suspect: 'avg', key: true },
  c3: { title: 'Riadok 18', text: 'double average = total / count;', type: 'code', icon: 'pi pi-code', suspect: 'avg', key: true, mono: true },
  c4: { title: 'Alibi: sum()', text: 'Súčet 9 je správny (1 + 2 + 2 + 3 + 1).', type: 'alibi', icon: 'pi pi-check-circle', suspect: 'sum' },
  c5: { title: 'Alibi: loadGrades()', text: 'Načítaných 5 známok: 1, 2, 2, 3, 1. Všetko v poriadku.', type: 'alibi', icon: 'pi pi-check-circle', suspect: 'load' },
  c6: { title: 'Svedectvo: printResult()', text: 'Dostal už hodnotu 1.0. Chyba vznikla skôr, ako sa číslo vypísalo.', type: 'testimony', icon: 'pi pi-comment', suspect: 'print' },
  c7: { title: 'Prednáška 3 · slajd 12', text: 'Delenie dvoch int v Jave je celočíselné. Desatinná časť sa zahodí ešte pred priradením.', type: 'lecture', icon: 'pi pi-book', key: true },
  c8: { title: 'Priznanie', text: 'calculateAverage() priznal: 9 / 5 mu vyšlo 1.', type: 'testimony', icon: 'pi pi-comment', suspect: 'avg', key: true },
  c10: { title: 'Prednáška 5 · printf', text: '%.2f len formátuje výstup na 2 desatinné miesta, hodnotu nemení.', type: 'lecture', icon: 'pi pi-book' },
  c11: { title: 'Prednáška 2 · polia', text: 'array.length vracia počet prvkov ako int.', type: 'lecture', icon: 'pi pi-book' },
};


export const ARCHIVE = [
  { id: 'n1', title: 'Prednáška 2 · Polia', excerpt: 'Dĺžku poľa zistíme cez atribút length. Vracia celé číslo (int).', clue: 'c11' },
  { id: 'n2', title: 'Prednáška 3 · Dátové typy a operátory', excerpt: 'Ak sú oba operandy delenia typu int, výsledok je tiež int. Napríklad 9 / 5 = 1. Aby sme dostali 1.8, aspoň jeden operand musí byť double.', clue: 'c7' },
  { id: 'n3', title: 'Prednáška 5 · Formátovaný výstup', excerpt: 'printf("%.2f", x) vypíše x s dvoma desatinnými miestami. Hodnotu premennej nemení.', clue: 'c10' },
];


export const FIXES = [
  { id: 'f1', code: 'double average = (double) total / count;', ok: true, why: 'Pretypovanie total na double spraví z delenia desatinné delenie: 9.0 / 5 = 1.8.' },
  { id: 'f2', code: 'int average = total / count;', ok: false, why: 'Toto chybu len skryje. Priemer bude stále 1, len ako int.' },
  { id: 'f3', code: 'double average = Math.round(total / count);', ok: false, why: 'total / count je stále celočíselné delenie (1). Zaokrúhliť 1 nepomôže.' },
  { id: 'f4', code: 'double average = total / (double) count;', ok: true, why: 'Stačí, aby bol double aspoň jeden operand. Aj toto je správne riešenie.' },
];

// Pozície kariet na nástenke (v %)
export const BOARD_POS = {
  suspects: { load: [12, 16], sum: [37, 16], avg: [62, 16], print: [87, 16] },
  clues: {
    c5: [10, 45], c1: [50, 45], c6: [90, 45],
    c4: [30, 66], c3: [70, 66],
    c10: [10, 87], c7: [30, 87], c2: [50, 87], c8: [70, 87], c11: [90, 87],
  },
};
