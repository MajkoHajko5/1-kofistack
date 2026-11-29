package com.example.kofistackbe.services;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Service;

/**
 * Obhajoba kódu a Zrkadlo myslenia – AI pracuje s JEDNÝM súborom kódu, ktorý si študent vybral.
 */
@Service
public class CodeCoachService {

    private static final int MAX_CODE = 15_000;

    private static final String SYSTEM_PROMPT = """
            Si skúsený vyučujúci programovania na vysokej škole (informatika). Skúšaš študenta z jeho vlastného kódu.
            Pravidlá:
            - Odpovedaj VÝHRADNE jedným platným JSON objektom. Žiadny markdown, žiadne ``` okolo.
            - Texty píš po slovensky, vecne a priateľsky, tykaj študentovi.
            - Opieraj sa iba o kód, ktorý dostaneš. Čísla riadkov ber z očíslovaného kódu.
            """;

    private final AiService aiService;

    public CodeCoachService(AiService aiService) {
        this.aiService = aiService;
    }

    /** Kód s číslami riadkov, aby AI vedela odkazovať na konkrétne miesto. */
    private static String numbered(String code) {
        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("Súbor s kódom je prázdny.");
        }
        String c = code.length() > MAX_CODE ? code.substring(0, MAX_CODE) : code;
        String[] lines = c.replace("\t", "    ").split("\n", -1);
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < lines.length; i++) {
            sb.append(String.format("%4d | ", i + 1)).append(lines[i]).append('\n');
        }
        return sb.toString();
    }

    private static String header(String name, String code) {
        return "Súbor: " + name + "\n\"\"\"\n" + numbered(code) + "\"\"\"\n\n";
    }

    /** Obhajoba – 5 otázok ku konkrétnym miestam v kóde. */
    public JsonNode defenseQuestions(String name, String code) {
        String prompt = header(name, code) + """
                Priprav 5 otázok na obhajobu tohto kódu, ako by sa pýtal vyučujúci.
                - Každá otázka sa týka KONKRÉTNEHO miesta v kóde (uveď číslo riadku "line").
                - Pýtaj sa PREČO je to tak napísané, čo by sa stalo pri inom vstupe / zmene, okrajové prípady,
                  zložitosť, návrh, alternatívy. Nie len "čo robí riadok X".
                - Otázky zoraď od ľahšej po ťažšiu, pokry rôzne časti súboru.
                - "area" je oblasť (2 – 3 slová, napr. "Dátové štruktúry", "Okrajové prípady").
                - "expected" je stručne, čo by mala obsahovať dobrá odpoveď (1 – 2 vety) – študent ju uvidí až po odpovedi.
                Tvar: {"questions":[{"line":12,"area":"...","text":"...","expected":"..."}]}
                """;
        JsonNode result = aiService.askForJson(SYSTEM_PROMPT, prompt, 0.5);
        if (!result.path("questions").isArray() || result.path("questions").isEmpty()) {
            throw new IllegalStateException("AI nevrátila otázky na obhajobu.");
        }
        return result;
    }

    /** Obhajoba – vyhodnotenie jednej odpovede. */
    public JsonNode defenseAnswer(String name, String code, String question, int line, String expected, String answer) {
        String prompt = header(name, code)
                + "Otázka vyučujúceho" + (line > 0 ? " (riadok " + line + ")" : "") + ": " + question + "\n"
                + (expected.isBlank() ? "" : "Čo by mala obsahovať dobrá odpoveď: " + expected + "\n")
                + "Odpoveď študenta: \"" + (answer.isBlank() ? "(študent nevie odpovedať)" : answer) + "\"\n\n"
                + """
                Ohodnoť odpoveď voči skutočnému kódu.
                - "level": "good" (správne a s dôvodom), "ok" (smer je dobrý, ale chýba dôvod alebo je nepresná), "weak" (nesprávne, veľmi vágne alebo bez odpovede).
                - "feedback": 1 – 2 vety priamo študentovi – čo bolo dobre a čo chýbalo alebo je zle.
                - "answer": stručná vzorová odpoveď (1 – 3 vety).
                Tvar: {"level":"good","feedback":"...","answer":"..."}
                """;
        JsonNode result = aiService.askForJson(SYSTEM_PROMPT, prompt, 0.2);
        if (result.path("level").asText("").isBlank()) {
            throw new IllegalStateException("AI nevrátila hodnotenie odpovede.");
        }
        return result;
    }

    /** Zrkadlo – AI vyberie 3 zaujímavé bloky kódu (funkcie / časti logiky). */
    public JsonNode mirrorBlocks(String name, String code) {
        String prompt = header(name, code) + """
                Vyber 3 najzaujímavejšie súvislé bloky kódu (napr. celá metóda alebo cyklus s podmienkou), na ktorých
                si študent overí, či rozumie, čo kód robí. Každý blok má 3 – 14 riadkov, bloky sa neprekrývajú,
                vynechaj importy a triviálne gettery/settery. "start" a "end" sú čísla riadkov (vrátane).
                "title" je krátky názov bloku (napr. "metóda guess()").
                Tvar: {"blocks":[{"start":10,"end":20,"title":"..."}]}
                """;
        JsonNode result = aiService.askForJson(SYSTEM_PROMPT, prompt, 0.2);
        if (!result.path("blocks").isArray() || result.path("blocks").isEmpty()) {
            throw new IllegalStateException("AI nevrátila bloky kódu.");
        }
        return result;
    }

    /** Zrkadlo – porovnanie predstavy študenta so skutočnosťou. */
    public JsonNode mirrorCompare(String name, String code, JsonNode blocks) {
        if (blocks == null || !blocks.isArray() || blocks.isEmpty()) {
            throw new IllegalArgumentException("Chýbajú bloky na porovnanie.");
        }
        StringBuilder sb = new StringBuilder(header(name, code));
        int i = 1;
        for (JsonNode b : blocks) {
            sb.append("Blok ").append(i++).append(" (riadky ").append(b.path("start").asInt(0)).append(" – ")
              .append(b.path("end").asInt(0)).append(")\n")
              .append("Predstava študenta: \"").append(b.path("note").asText("").isBlank() ? "(nenapísal nič)" : b.path("note").asText("")).append("\"\n\n");
        }
        sb.append("""
                Pre každý blok porovnaj predstavu študenta s tým, čo kód naozaj robí.
                - "actual": čo blok naozaj robí (2 – 3 vety, zrozumiteľne, vrátane dôležitých detailov a okrajových prípadov).
                - "match": 0 – 100, nakoľko sa predstava zhoduje so skutočnosťou (prázdna = 0).
                - "right": 0 – 3 veci, ktoré študent pochopil správne (krátko).
                - "wrong": 0 – 3 veci, ktoré si myslí nesprávne alebo prehliadol (krátko, konkrétne).
                Nakoniec "summary": 1 – 2 vety, kde má študent najväčšiu medzeru v pochopení.
                Tvar: {"blocks":[{"actual":"...","match":70,"right":["..."],"wrong":["..."]}],"summary":"..."}
                """);
        JsonNode result = aiService.askForJson(SYSTEM_PROMPT, sb.toString(), 0.2);
        if (!result.path("blocks").isArray()) {
            throw new IllegalStateException("AI nevrátila porovnanie.");
        }
        return result;
    }
}
