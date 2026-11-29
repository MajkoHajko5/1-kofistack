package com.example.kofistackbe.services;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Programátorské úlohy generované AI – zakaždým nová úloha (náhodná téma + vyššia kreativita).
 * Voliteľne sa inšpiruje kódom, ktorý študent nahral k predmetu.
 */
@Service
public class CodingTaskService {

    private static final String SYSTEM_PROMPT = """
            Si skúsený cvičiaci programovania na vysokej škole. Vymýšľaš krátke cvičné úlohy pre študentov 1. – 3. ročníka informatiky.
            Pravidlá:
            - Odpovedaj VÝHRADNE jedným platným JSON objektom. Žiadny markdown, žiadne ``` okolo kódu.
            - Texty píš po slovensky. Kód píš štandardne (anglické názvy premenných sú v poriadku).
            - Kód v JSON reťazcoch musí mať správne odsadenie a zalomenia riadkov cez \\n.
            - Všetko si dôkladne over – výstupy, logiku aj to, že úloha je riešiteľná.
            """;

    private static final List<String> TOPICS = List.of(
            "cykly a rozsahy", "podmienky a hraničné hodnoty", "reťazce", "polia a zoznamy", "slovníky / mapy",
            "rekurzia", "celočíselné delenie a zvyšok", "referencie a mutovateľnosť", "funkcie a návratové hodnoty",
            "triedy a objekty", "výnimky", "zoraďovanie a vyhľadávanie", "boolovská logika", "práca s dátumami a časom",
            "jednoduchá simulácia obchodu", "spracovanie známok študentov", "hry a skóre", "teplotné a senzorové dáta"
    );

    private static final Map<String, String> TASKS = Map.of(
            "predpovedz-vystup", """
                    Vymysli 4 krátke programy (3 – 8 riadkov) na tému „%s“, pri ktorých má študent predpovedať PRESNÝ výstup.
                    Striedaj Python a Java (pri Jave len úryvok kódu z metódy main, bez deklarácie triedy).
                    Programy musia byť deterministické, bez vstupu od používateľa, výstup najviac 1 riadok.
                    Každý program nech obsahuje jednu záludnosť (celočíselné delenie, referencie, rozsah cyklu, nemenné reťazce, priorita operátorov…).
                    Výstup si krok po kroku over – musí byť presne taký, aký program vypíše.
                    Tvar: {"tasks":[{"lang":"Python","code":"...","answer":"presný výstup","explain":"prečo, 1 – 2 vety"}]}
                    """,
            "mutanti", """
                    Vymysli krátku čistú funkciu (5 – 10 riadkov) na tému „%s“, ktorá berie JEDNO celé číslo x a vracia číslo, reťazec alebo boolean.
                    Daj ju v Pythone (na zobrazenie) a presne rovnakú logiku v JavaScripte ako `function f(x) { ... }` (na spúšťanie testov).
                    JavaScript nesmie používať nič okrem čistej logiky (žiadne fetch, document, window, cykly bez konca).
                    Potom vytvor 6 mutantov – každý zmení presne jednu drobnosť (porovnanie, konštanta o 1, vrátená hodnota, and/or)
                    a musí existovať vstup x, pri ktorom vráti iný výsledok ako pôvodná funkcia.
                    Pre mutanta uveď číslo riadku v Python kóde, krátky popis zmeny a celý JS kód mutanta.
                    Tvar: {"title":"krátky názov","description":"čo funkcia robí, 1 veta","inputHint":"napr. celé číslo 0 – 100",
                    "python":"def f(x):\\n    ...","js":"function f(x) { ... }",
                    "mutants":[{"line":2,"change":"x >= 90 → x > 90","js":"function f(x) { ... }"}]}
                    """,
            "zakaznik", """
                    Vymysli malú programátorskú úlohu v Pythone na tému „%s“, ktorú zadáva zákazník v 4 krokoch.
                    Každá ďalšia požiadavka nech rozbije jednoduché riešenie z predchádzajúceho kroku (nová kategória, výnimka, zľava, iný formát…).
                    Správy píš priateľsky ako zákazník (1 – 2 vety, môžeš použiť emoji).
                    Tvar: {"title":"názov úlohy","starter":"def nazov(parametre):\\n    pass\\n",
                    "steps":[{"label":"názov kroku, max 2 slová","message":"správa zákazníka"}]}
                    """,
            "preklad", """
                    Vymysli krátky algoritmus (5 – 10 riadkov) na tému „%s“. Daj ho v Pythone aj v Jave (v Jave ako statickú metódu).
                    Ku každému jazyku pridaj idiomatické riešenie (ako by ho napísal skúsený programátor v danom jazyku)
                    a hlavičku funkcie, od ktorej študent začne písať.
                    Tvar: {"title":"čo algoritmus robí",
                    "python":{"code":"...","idiomatic":"...","starter":"def nazov(...):\\n    "},
                    "java":{"code":"public static ...","idiomatic":"...","starter":"public static ... {\\n    \\n}"}}
                    """
    );

    /** Detektívka – prípad podľa pevných pravidiel hry, obsah zakaždým iný. */
    private static final String DETECTIVE = """
            Vymysli detektívny prípad pre hru „Detektívka v kóde“ na tému „%s“. Chyba v kóde je „zločin“, funkcie sú podozriví.
            PRAVIDLÁ (musia platiť všetky):
            1. "code": krátky program (18 – 40 riadkov) v jazyku zadanom nižšie, ktorý sa dá spustiť (main / volanie na konci).
               Obsahuje PRESNE 4 funkcie/metódy = 4 podozriví a PRESNE 1 nenápadnú chybu daného typu v jednej z nich.
            2. "expected" a "actual": jeden riadok výstupu, ktorý program mal vypísať a ktorý naozaj vypíše (over si to krok po kroku).
            3. "suspects": 4 položky v poradí, v akom sú v kóde. "fn" = názov s () (napr. "sum()"), "start"/"end" = riadky funkcie v kóde,
               presne jeden má "guilty": true. Každý má prezývku (2 slová, slovenské meno, napr. "Nervózny Laco"), jedno emoji človeka,
               povahu ("trait", max 5 slov), úvodnú vetu "intro" a "fallback" (odpoveď, keď otázke nerozumie) – v štýle noir detektívky, v 1. osobe.
               Každý má 2 – 3 otázky "questions": {"q": otázka detektíva, "keys": 3 – 5 kľúčových slov bez diakritiky, podľa ktorých sa
               spozná vlastná otázka hráča, "a": odpoveď postavy (1 – 2 vety, fakticky pravdivá podľa kódu; vinník sa vyhýba, ale neklame
               o faktoch), "clue": id stopy, ktorú odpoveď odhalí, alebo null}.
            4. "clues": 8 – 11 stôp s id "c2", "c3", … Typy: "code" (fakt z kódu, pri úryvku kódu "mono": true), "alibi" (dôkaz, že
               nevinný je v poriadku), "testimony" (výpoveď), "lecture" (pravidlo z prednášky). "suspect" = index podozrivého 0 – 3
               (ku komu stopa vedie) alebo null. "key": true len pre stopy, ktoré usvedčujú vinníka.
               - Každý NEVINNÝ má aspoň jednu stopu typu "alibi" alebo "testimony" so svojím indexom, ktorú získa niektorá jeho otázka.
               - Vinník má aspoň 2 kľúčové stopy ("code" alebo "testimony", suspect = jeho index), ktoré získajú jeho otázky.
               - Presne 1 stopa typu "lecture" s "key": true vysvetľuje všeobecné pravidlo, ktoré chyba porušuje.
            5. "archive": 3 poznámky z prednášok {"title":"Prednáška N · téma","excerpt":"2 vety","clue": id stopy typu lecture}.
               Jedna vedie ku kľúčovému pravidlu, dve sú užitočné, ale nie kľúčové (návnady).
            6. "fixLine": riadok s chybou. "fixes": 4 možnosti opravy toho riadku {"code","ok","why"}, 1 – 2 správne, ostatné sú
               typické chybné pokusy; "why" vysvetlí prečo (1 veta).
            7. "verdict": 1 – 2 vety, čo vinník spravil (pri správnom obvinení). "headline": titulok do novín VEĽKÝMI PÍSMENAMI.
               "report": 2 vety do novín o vyriešení. "accuseQuestion": otázka nad obvinením (napr. "Kto ukradol desatinnú čiarku?").
            Tvar: {"title":"Prípad …","story":"2 – 3 vety o tom, čo sa stalo","place":"Košice, ulica","time":"23:00",
            "file":"Nazov.java","lang":"Java","expected":"…","actual":"…","code":"…",
            "suspects":[{"fn":"…","nick":"…","emoji":"🧔","trait":"…","start":3,"end":5,"guilty":false,"intro":"…","fallback":"…",
            "questions":[{"q":"…","keys":["…"],"a":"…","clue":"c2"}]}],
            "clues":[{"id":"c2","title":"…","text":"…","type":"code","suspect":2,"key":true,"mono":false}],
            "archive":[{"title":"…","excerpt":"…","clue":"c7"}],
            "fixLine":18,"fixes":[{"code":"…","ok":true,"why":"…"}],
            "verdict":"…","headline":"…","report":"…","accuseQuestion":"…"}
            """;

    private static final List<String> BUGS = List.of(
            "celočíselné delenie", "chyba o jedna v rozsahu cyklu (off-by-one)", "porovnanie reťazcov cez == namiesto equals",
            "zlé poradie podmienok if / elif", "zabudnutý return alebo vrátená zlá premenná", "zdieľaná referencia na zoznam namiesto kópie",
            "zlý počiatočný stav akumulátora (napr. max = 0 pri záporných číslach)", "priorita operátorov bez zátvoriek",
            "pretečenie / zlý dátový typ", "zmena kolekcie počas prechádzania", "zlé porovnanie hranice (< namiesto <=)",
            "premenná prepísaná v cykle namiesto pripočítania"
    );

    private static final Map<String, String> REQUIRED_KEY = Map.of(
            "predpovedz-vystup", "tasks",
            "mutanti", "mutants",
            "zakaznik", "steps",
            "preklad", "python",
            "detektivka", "suspects"
    );

    private final AiService aiService;

    public CodingTaskService(AiService aiService) {
        this.aiService = aiService;
    }

    public static boolean isSupported(String mode) {
        return TASKS.containsKey(mode) || "detektivka".equals(mode);
    }

    public JsonNode generate(String mode, String studentCode) {
        String template = "detektivka".equals(mode) ? DETECTIVE : TASKS.get(mode);
        if (template == null) {
            throw new IllegalArgumentException("Neznáma programátorská úloha: " + mode);
        }
        String topic = TOPICS.get(ThreadLocalRandom.current().nextInt(TOPICS.size()));
        StringBuilder prompt = new StringBuilder(String.format(template, topic));
        if ("detektivka".equals(mode)) {
            ThreadLocalRandom r = ThreadLocalRandom.current();
            prompt.append("\nTyp chyby: ").append(BUGS.get(r.nextInt(BUGS.size())))
                  .append(".\nJazyk: ").append(r.nextBoolean() ? "Java (jedna trieda so statickými metódami)" : "Python").append('.');
        }
        prompt.append("\nVymysli NOVÚ, originálnu úlohu (variant č. ").append(ThreadLocalRandom.current().nextInt(1000, 9999)).append(").");
        if (studentCode != null && !studentCode.isBlank()) {
            String code = studentCode.length() > 4000 ? studentCode.substring(0, 4000) : studentCode;
            prompt.append("\n\nAk sa to hodí, inšpiruj sa témou a jazykom kódu, ktorý študent nahral k predmetu:\n\"\"\"\n")
                    .append(code).append("\n\"\"\"");
        }

        JsonNode result = aiService.askForJson(SYSTEM_PROMPT, prompt.toString(), 0.9);
        JsonNode required = result.path(REQUIRED_KEY.get(mode));
        if (required.isMissingNode() || (required.isArray() && required.isEmpty())) {
            throw new IllegalStateException("AI nevrátila celú úlohu. Skús „Nová úloha“.");
        }
        return result;
    }

    /** Ohodnotí študentov preklad kódu z jedného jazyka do druhého. */
    public JsonNode reviewTranslation(String from, String to, String source, String translation) {
        if (translation == null || translation.isBlank()) {
            throw new IllegalArgumentException("Preklad je prázdny.");
        }
        String prompt = "Študent prekladal kód z jazyka " + from + " do jazyka " + to + ".\n\n"
                + "Pôvodný kód (" + from + "):\n\"\"\"\n" + source + "\n\"\"\"\n\n"
                + "Preklad študenta (" + to + "):\n\"\"\"\n" + translation + "\n\"\"\"\n\n"
                + """
                Posúď: či preklad robí to isté (funkčná správnosť), či by sa skompiloval / spustil, a či je napísaný
                idiomaticky pre cieľový jazyk (konvencie pomenovania, typické konštrukcie).
                Do "checks" daj 4 – 5 kontrol s výsledkom true/false (krátky popis, najviac 8 slov).
                Do "tips" daj 1 – 3 konkrétne rady, ako preklad zlepšiť. "score" je 0 – 100.
                Do "idiomatic" daj vzorové idiomatické riešenie v cieľovom jazyku. "verdict" je 1 veta.
                Tvar: {"score":80,"checks":[{"label":"...","ok":true}],"tips":["..."],"idiomatic":"...","verdict":"..."}
                """;
        JsonNode result = aiService.askForJson(SYSTEM_PROMPT, prompt, 0.3);
        if (!result.path("score").isNumber()) {
            throw new IllegalStateException("AI nevrátila hodnotenie prekladu.");
        }
        return result;
    }

    /**
     * Zákazník mení zadanie – AI posúdi kód po každom kroku.
     * steps: [{label, message, code}]
     */
    public JsonNode reviewRequirements(String title, JsonNode steps) {
        if (steps == null || !steps.isArray() || steps.isEmpty()) {
            throw new IllegalArgumentException("Chýbajú kroky s kódom.");
        }
        StringBuilder sb = new StringBuilder("Úloha: " + title + "\n\n");
        int n = 1;
        for (JsonNode st : steps) {
            sb.append("Krok ").append(n++).append(" – ").append(st.path("label").asText("")).append("\n")
              .append("Požiadavka zákazníka: ").append(st.path("message").asText("")).append("\n")
              .append("Kód študenta po tomto kroku:\n\"\"\"\n").append(st.path("code").asText("")).append("\n\"\"\"\n\n");
        }
        sb.append("""
                Študent dostával požiadavky postupne a po každej upravil kód (Python). Posúď:
                1. Pre KAŽDÝ krok: či kód po tom kroku naozaj spĺňa túto požiadavku AJ všetky predchádzajúce
                   (true/false) a krátky komentár (najviac 15 slov, konkrétne, napr. čo chýba alebo čo sa pokazilo).
                2. "design": 0 – 100, ako dobre je finálny kód pripravený na ďalšie zmeny
                   (konštanty namiesto čísel natvrdo, pravidlá v dátach/slovníku, malé funkcie, žiadna duplicita).
                3. "good": 1 – 3 veci, ktoré študent spravil dobre (konkrétne, odkaz na jeho kód).
                4. "improve": 1 – 3 konkrétne rady, čo zlepšiť a prečo.
                5. "solution": vzorové riešenie v Pythone, ktoré spĺňa všetky požiadavky a ľahko by zvládlo ďalšiu zmenu.
                6. "verdict": 1 veta zhrnutia.
                Buď spravodlivý: prázdny kód, "pass" alebo kód, ktorý požiadavku ignoruje, je false.
                Tvar: {"steps":[{"ok":true,"comment":"..."}],"design":70,"good":["..."],"improve":["..."],"solution":"...","verdict":"..."}
                """);
        JsonNode result = aiService.askForJson(SYSTEM_PROMPT, sb.toString(), 0.2);
        if (!result.path("steps").isArray()) {
            throw new IllegalStateException("AI nevrátila hodnotenie krokov.");
        }
        return result;
    }

    /** Detektívka – voľná otázka hráča; AI odpovie v úlohe podozrivej funkcie. */
    public JsonNode detectiveAsk(String code, String fn, String nick, String trait, boolean guilty, String question) {
        if (question == null || question.isBlank()) {
            throw new IllegalArgumentException("Otázka je prázdna.");
        }
        String c = code.length() > 8000 ? code.substring(0, 8000) : code;
        String prompt = "Hráme detektívku, v ktorej je chyba v kóde zločin a funkcie sú podozriví.\n"
                + "Kód:\n\"\"\"\n" + c + "\n\"\"\"\n\n"
                + "Si funkcia " + fn + " (prezývka " + nick + ", povaha: " + trait + "). "
                + (guilty ? "Si VINNÍK – chyba je v tebe. Vyhýbaš sa, ale o faktoch z kódu neklameš; priamo sa nepriznáš.\n"
                          : "Si nevinný. Odpovedáš ochotne a pravdivo podľa kódu.\n")
                + "Detektív sa pýta: \"" + question + "\"\n\n"
                + """
                Odpovedz v 1. osobe ako postava v štýle noir detektívky, 1 – 3 vety, po slovensky.
                Fakty (hodnoty, typy, čo robíš) musia sedieť s kódom. Neprezrádzaj priamo riešenie ani číslo riadku s chybou.
                Ak otázka nesúvisí s prípadom, odbi detektíva v štýle postavy.
                Tvar: {"answer":"..."}
                """;
        JsonNode result = aiService.askForJson(SYSTEM_PROMPT, prompt, 0.7);
        if (result.path("answer").asText("").isBlank()) {
            throw new IllegalStateException("AI neodpovedala.");
        }
        return result;
    }
}
