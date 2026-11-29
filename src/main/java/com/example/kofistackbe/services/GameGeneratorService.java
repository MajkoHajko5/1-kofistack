package com.example.kofistackbe.services;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Map;

/**
 * Z textu študijného materiálu pripraví obsah pre konkrétnu hru / formu učenia.
 * Každá hra má vlastné zadanie (prompt) a presne daný tvar JSON-u, ktorý očakáva frontend.
 */
@Service
public class GameGeneratorService {

    private static final String SYSTEM_PROMPT = """
            Si asistent, ktorý z učebných materiálov vytvára vzdelávacie hry pre vysokoškolských študentov informatiky.
            Pravidlá:
            - Odpovedaj VÝHRADNE jedným platným JSON objektom. Žiadny markdown, žiadny text okolo.
            - Píš po slovensky, s diakritikou, stručne a vecne.
            - Vychádzaj LEN z poskytnutého materiálu. Nevymýšľaj fakty, ktoré v ňom nie sú.
            - Vyber najdôležitejšie pojmy a myšlienky, nie okrajové detaily.
            """;

    /** id hry → zadanie + presný tvar JSON-u */
    private static final Map<String, String> TASKS = Map.of(
            "unikovka", """
                    Vytvor 5 otázok do únikovej hry. Každá má presne 4 možnosti, práve jedna je správna.
                    Nesprávne možnosti musia byť uveriteľné. Otázky zoraď od ľahšej po ťažšiu.
                    Tvar: {"questions":[{"q":"otázka","options":["A","B","C","D"],"correct":0}]}
                    "correct" je index správnej možnosti (0 – 3). Správnu odpoveď nedávaj stále na rovnaké miesto.
                    """,
            "pexeso", """
                    Vytvor 10 dvojíc pojem – definícia na pexeso.
                    Pojem má 1 – 3 slová, definícia najviac 8 slov a nesmie obsahovať samotný pojem.
                    Tvar: {"pairs":[{"term":"pojem","def":"krátka definícia"}]}
                    """,
            "spoj-dvojice", """
                    Vytvor 6 dvojíc pojem – definícia.
                    Pojem má 1 – 3 slová, definícia najviac 8 slov a nesmie obsahovať samotný pojem.
                    Tvar: {"pairs":[{"term":"pojem","def":"krátka definícia"}]}
                    """,
            "hadaj-pojem", """
                    Vyber 4 dôležité pojmy. Ku každému napíš presne 5 nápovedí zoradených od najťažšej (veľmi všeobecná)
                    po najľahšiu (takmer prezradí pojem). Žiadna nápoveda nesmie obsahovať samotný pojem.
                    Tvar: {"terms":[{"term":"pojem","hints":["1","2","3","4","5"]}]}
                    """,
            "dopln-slajd", """
                    Vytvor jeden slajd zhrňujúci najdôležitejšiu tému materiálu: nadpis a 4 – 5 odrážok.
                    V každej odrážke zakry 1 – 2 kľúčové slová tak, že ich obalíš do {{ a }}, napr. "Zásobník pracuje na princípe {{LIFO}}."
                    Zakryté musí byť vždy jedno slovo alebo skratka (bez medzier), ktoré sa dá z materiálu jednoznačne doplniť.
                    Tvar: {"title":"nadpis slajdu","lecture":"názov prednášky alebo témy","bullets":["odrážka so {{slovom}}"]}
                    """,
            "debata", """
                    Vytvor 3 sporné tvrdenia z látky, ktoré môže študent obhajovať. Ku každému napíš 3 silné protiargumenty,
                    ktorými ho bude AI oponent vyvracať. Protiargument je 1 – 2 vety a končí otázkou na študenta.
                    Tvar: {"theses":[{"text":"tvrdenie","counters":["protiargument 1","protiargument 2","protiargument 3"]}]}
                    """,
            "prirovnanie", """
                    Vyber 5 dôležitých pojmov, ktoré sa dajú dobre vysvetliť prirovnaním zo života.
                    Ku každému napíš krátku definíciu (1 – 2 vety) a 3 kľúčové vlastnosti, ktoré by dobré prirovnanie
                    malo zachytiť (každá najviac 8 slov).
                    Tvar: {"concepts":[{"name":"pojem","definition":"krátka definícia","keys":["vlastnosť 1","vlastnosť 2","vlastnosť 3"]}]}
                    """,
            "casova-os", """
                    Vytvor 4 zadania na ústny výklad – témy, ktoré má študent vysvetliť nahlas asi za 1 – 2 minúty.
                    Zadanie začni slovesom „Vysvetli“ alebo „Opíš“. Ku každému napíš 4 – 5 kľúčových bodov,
                    ktoré by mal dobrý výklad obsahovať (každý najviac 10 slov).
                    Tvar: {"topics":[{"topic":"Vysvetli, ...","points":["bod 1","bod 2","bod 3","bod 4"]}]}
                    """
    );

    /** kľúč v JSON-e, ktorý musí odpoveď obsahovať, aby sme ju považovali za platnú */
    private static final Map<String, String> REQUIRED_KEY = Map.of(
            "unikovka", "questions",
            "pexeso", "pairs",
            "spoj-dvojice", "pairs",
            "hadaj-pojem", "terms",
            "dopln-slajd", "bullets",
            "debata", "theses",
            "prirovnanie", "concepts",
            "casova-os", "topics"
    );

    private final AiService aiService;
    private final int maxChars;

    public GameGeneratorService(AiService aiService, @Value("${ai.max-chars:60000}") int maxChars) {
        this.aiService = aiService;
        this.maxChars = maxChars;
    }

    public static boolean isSupported(String mode) {
        return TASKS.containsKey(mode);
    }

    public JsonNode generate(String mode, String materialText) {
        String task = TASKS.get(mode);
        if (task == null) {
            throw new IllegalArgumentException("Neznáma hra: " + mode + ". Podporované: " + TASKS.keySet());
        }
        if (materialText == null || materialText.isBlank()) {
            throw new IllegalArgumentException("Z nahraných súborov sa nepodarilo prečítať žiadny text.");
        }

        String material = materialText.length() > maxChars
                ? materialText.substring(0, maxChars) + "\n[… materiál skrátený …]"
                : materialText;

        String userPrompt = task + "\n\nMATERIÁL:\n\"\"\"\n" + material + "\n\"\"\"";
        JsonNode result = aiService.askForJson(SYSTEM_PROMPT, userPrompt);

        String key = REQUIRED_KEY.get(mode);
        JsonNode list = result.path(key);
        if (!list.isArray() || list.isEmpty()) {
            throw new IllegalStateException("AI nevrátila očakávané dáta (chýba \"" + key + "\").");
        }
        return result;
    }

    /**
     * Ohodnotí študentovo prirovnanie k pojmu.
     * Vráti {"score":0-100,"fits":["čo sedí"],"misses":["kde to pokrivká"],"verdict":"zhrnutie"}.
     */
    public JsonNode evaluateAnalogy(String concept, String definition, java.util.List<String> keys, String analogy) {
        if (analogy == null || analogy.isBlank()) {
            throw new IllegalArgumentException("Prirovnanie je prázdne.");
        }
        String system = """
                Si láskavý, ale presný vyučujúci informatiky. Hodnotíš, ako dobre študent vysvetlil pojem prirovnaním zo života.
                Odpovedaj VÝHRADNE jedným platným JSON objektom, po slovensky, bez markdownu.
                """;
        String user = "Pojem: " + concept + "\n"
                + "Definícia: " + (definition == null ? "" : definition) + "\n"
                + "Kľúčové vlastnosti, ktoré má dobré prirovnanie zachytiť: " + String.join("; ", keys == null ? java.util.List.of() : keys) + "\n\n"
                + "Prirovnanie študenta:\n\"\"\"\n" + analogy.strip() + "\n\"\"\"\n\n"
                + """
                Ohodnoť presnosť prirovnania na škále 0 – 100 (100 = presné a výstižné, 0 = nesúvisí alebo je nesprávne).
                Do "fits" daj 1 – 3 veci, ktoré prirovnanie vystihuje správne (krátko, najviac 12 slov každá).
                Do "misses" daj 1 – 3 miesta, kde prirovnanie pokrivká alebo čo chýba (krátko, najviac 12 slov každá).
                Do "verdict" daj jednu povzbudivú vetu so zhrnutím.
                Tvar: {"score":75,"fits":["..."],"misses":["..."],"verdict":"..."}
                """;
        JsonNode result = aiService.askForJson(system, user);
        if (!result.path("score").isNumber()) {
            throw new IllegalStateException("AI nevrátila skóre prirovnania.");
        }
        return result;
    }

    /**
     * Ohodnotí ústny výklad študenta (prepis reči rozdelený na vety s časom).
     * Vráti {"score":0-100,"segments":[{"i":0,"level":"good|warn|bad","note":"..."}],
     *        "covered":["..."],"missing":["..."],"summary":"..."}.
     */
    public JsonNode evaluateExplanation(String topic, java.util.List<String> points, String segmentsText, String materialText) {
        if (segmentsText == null || segmentsText.isBlank()) {
            throw new IllegalArgumentException("Výklad je prázdny – najprv niečo povedz.");
        }
        String material = materialText == null ? "" : (materialText.length() > maxChars
                ? materialText.substring(0, maxChars) + "\n[… materiál skrátený …]" : materialText);

        String system = """
                Si vyučujúci na ústnej skúške z informatiky. Hodnotíš ústny výklad študenta prepísaný z reči na text.
                Prepis môže obsahovať chyby rozpoznávania reči – posudzuj zmysel, nie pravopis.
                Odpovedaj VÝHRADNE jedným platným JSON objektom, po slovensky, bez markdownu.
                """;
        String user = "Zadanie: " + topic + "\n"
                + "Kľúčové body, ktoré má výklad obsahovať: " + String.join("; ", points == null ? java.util.List.of() : points) + "\n\n"
                + (material.isBlank() ? "" : "Učebný materiál (zdroj pravdy):\n\"\"\"\n" + material + "\n\"\"\"\n\n")
                + "Výklad študenta po vetách (index, čas v sekundách, text):\n" + segmentsText + "\n\n"
                + """
                Pre KAŽDÚ vetu urči "level":
                - "good" = vecne správne a k téme,
                - "warn" = nepresné, vágne, váhavé alebo mimo témy (napr. organizačné poznámky),
                - "bad"  = vecne nesprávne alebo študent priznáva, že nevie.
                Pri "warn" a "bad" napíš do "note" krátko (najviac 15 slov), čo je zle a ako to povedať správne. Pri "good" môže byť "note" prázdne.
                Do "covered" daj kľúčové body, ktoré študent vysvetlil. Do "missing" tie, ktoré vynechal alebo vysvetlil zle.
                "score" je 0 – 100 podľa správnosti a úplnosti výkladu. "summary" je 1 – 2 vety spätnej väzby.
                Tvar: {"score":70,"segments":[{"i":0,"level":"good","note":""}],"covered":["..."],"missing":["..."],"summary":"..."}
                """;
        JsonNode result = aiService.askForJson(system, user);
        if (!result.path("segments").isArray()) {
            throw new IllegalStateException("AI nevrátila hodnotenie viet.");
        }
        return result;
    }
}
