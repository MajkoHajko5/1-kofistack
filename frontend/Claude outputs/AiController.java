package com.example.kofistackbe.controllers;

import com.example.kofistackbe.services.AiService;
import com.example.kofistackbe.services.CodingTaskService;
import com.example.kofistackbe.services.GameGeneratorService;
import com.example.kofistackbe.services.TextExtractionService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

/**
 * AI pre hry a formy učenia.
 *
 * POST /ai/generate  (multipart/form-data)
 *   files – jeden alebo viac súborov (PDF, DOCX, PPTX, TXT, …)
 *   mode  – id hry: unikovka | pexeso | spoj-dvojice | hadaj-pojem | dopln-slajd | debata
 *
 * GET /ai/status – či je nastavený AI kľúč (na rýchlu kontrolu)
 */
@RestController
@RequestMapping("/ai")
public class AiController {

    private final TextExtractionService textExtractionService;
    private final GameGeneratorService gameGeneratorService;
    private final AiService aiService;
    private final CodingTaskService codingTaskService;
    private final ObjectMapper mapper = new ObjectMapper();

    public AiController(TextExtractionService textExtractionService,
                        GameGeneratorService gameGeneratorService,
                        AiService aiService,
                        CodingTaskService codingTaskService) {
        this.textExtractionService = textExtractionService;
        this.gameGeneratorService = gameGeneratorService;
        this.aiService = aiService;
        this.codingTaskService = codingTaskService;
    }

    @GetMapping(value = "/status", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> status() {
        return json(HttpStatus.OK, "{\"configured\":" + aiService.isConfigured() + "}");
    }

    // Odpoveď vraciame ako hotový JSON text – nezávisle od verzie Jacksonu v Spring Boot.
    @PostMapping(value = "/generate", consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> generate(@RequestPart("files") List<MultipartFile> files,
                                           @RequestParam("mode") String mode) {
        String cleanMode = mode == null ? "" : mode.trim();
        if (!GameGeneratorService.isSupported(cleanMode)) {
            return error(HttpStatus.BAD_REQUEST, "Hra \"" + cleanMode + "\" zatiaľ nemá AI obsah.");
        }
        if (files == null || files.isEmpty()) {
            return error(HttpStatus.BAD_REQUEST, "Pošli aspoň jeden súbor s materiálom.");
        }
        try {
            String text = textExtractionService.extractAll(files);
            JsonNode result = gameGeneratorService.generate(cleanMode, text);
            return json(HttpStatus.OK, mapper.writeValueAsString(result));
        } catch (IllegalArgumentException e) {
            return error(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (IllegalStateException e) {
            return error(HttpStatus.BAD_GATEWAY, e.getMessage());
        } catch (Throwable e) {
            // Aby frontend ukázal skutočnú príčinu namiesto „Internal Server Error“
            e.printStackTrace();
            return error(HttpStatus.INTERNAL_SERVER_ERROR, e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    /**
     * POST /ai/evaluate-analogy  (application/json)
     * { "concept": "...", "definition": "...", "keys": ["..."], "analogy": "... je ako ..." }
     * → { "score": 0-100, "fits": [...], "misses": [...], "verdict": "..." }
     */
    @PostMapping(value = "/evaluate-analogy", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> evaluateAnalogy(@RequestBody String body) {
        try {
            JsonNode req = mapper.readTree(body);
            List<String> keys = new java.util.ArrayList<>();
            req.path("keys").forEach(k -> keys.add(k.asText()));
            JsonNode result = gameGeneratorService.evaluateAnalogy(
                    req.path("concept").asText(""), req.path("definition").asText(""), keys, req.path("analogy").asText(""));
            return json(HttpStatus.OK, mapper.writeValueAsString(result));
        } catch (IllegalArgumentException e) {
            return error(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (IllegalStateException e) {
            return error(HttpStatus.BAD_GATEWAY, e.getMessage());
        } catch (Throwable e) {
            e.printStackTrace();
            return error(HttpStatus.INTERNAL_SERVER_ERROR, e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    /**
     * POST /ai/evaluate-explanation  (multipart/form-data)
     *   files   – materiály (nepovinné, slúžia ako zdroj pravdy)
     *   payload – JSON: { "topic": "...", "points": ["..."], "segments": [{ "t": 0, "text": "..." }] }
     */
    @PostMapping(value = "/evaluate-explanation", consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> evaluateExplanation(@RequestPart(value = "files", required = false) List<MultipartFile> files,
                                                      @RequestParam("payload") String payload) {
        try {
            JsonNode req = mapper.readTree(payload);
            List<String> points = new java.util.ArrayList<>();
            req.path("points").forEach(p -> points.add(p.asText()));
            StringBuilder segments = new StringBuilder();
            int i = 0;
            for (JsonNode seg : req.path("segments")) {
                String text = seg.path("text").asText("").trim();
                if (!text.isEmpty()) {
                    segments.append(i).append(" | ").append(seg.path("t").asInt(0)).append(" s | ").append(text).append('\n');
                }
                i++;
            }
            String material = (files == null || files.isEmpty()) ? "" : textExtractionService.extractAll(files);
            JsonNode result = gameGeneratorService.evaluateExplanation(req.path("topic").asText(""), points, segments.toString(), material);
            return json(HttpStatus.OK, mapper.writeValueAsString(result));
        } catch (IllegalArgumentException e) {
            return error(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (IllegalStateException e) {
            return error(HttpStatus.BAD_GATEWAY, e.getMessage());
        } catch (Throwable e) {
            e.printStackTrace();
            return error(HttpStatus.INTERNAL_SERVER_ERROR, e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    /**
     * POST /ai/task  (multipart/form-data) – nová programátorská úloha od AI
     *   mode  – predpovedz-vystup | mutanti | zakaznik | preklad | detektivka
     *   files – (nepovinné) kód študenta, AI sa ním môže inšpirovať
     */
    @PostMapping(value = "/task", consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> task(@RequestPart(value = "files", required = false) List<MultipartFile> files,
                                       @RequestParam("mode") String mode) {
        String cleanMode = mode == null ? "" : mode.trim();
        if (!CodingTaskService.isSupported(cleanMode)) {
            return error(HttpStatus.BAD_REQUEST, "Úloha \"" + cleanMode + "\" zatiaľ nemá AI verziu.");
        }
        try {
            String code = (files == null || files.isEmpty()) ? "" : textExtractionService.extractAll(files);
            return json(HttpStatus.OK, mapper.writeValueAsString(codingTaskService.generate(cleanMode, code)));
        } catch (IllegalArgumentException e) {
            return error(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (IllegalStateException e) {
            return error(HttpStatus.BAD_GATEWAY, e.getMessage());
        } catch (Throwable e) {
            e.printStackTrace();
            return error(HttpStatus.INTERNAL_SERVER_ERROR, e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    /**
     * POST /ai/review-translation  (application/json)
     * { "from": "Python", "to": "Java", "source": "...", "translation": "..." }
     */
    @PostMapping(value = "/review-translation", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> reviewTranslation(@RequestBody String body) {
        try {
            JsonNode req = mapper.readTree(body);
            JsonNode result = codingTaskService.reviewTranslation(req.path("from").asText(""), req.path("to").asText(""),
                    req.path("source").asText(""), req.path("translation").asText(""));
            return json(HttpStatus.OK, mapper.writeValueAsString(result));
        } catch (IllegalArgumentException e) {
            return error(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (IllegalStateException e) {
            return error(HttpStatus.BAD_GATEWAY, e.getMessage());
        } catch (Throwable e) {
            e.printStackTrace();
            return error(HttpStatus.INTERNAL_SERVER_ERROR, e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    /**
     * POST /ai/review-requirements  (application/json)
     * { "title": "...", "steps": [{ "label": "...", "message": "...", "code": "..." }] }
     */
    @PostMapping(value = "/review-requirements", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> reviewRequirements(@RequestBody String body) {
        try {
            JsonNode req = mapper.readTree(body);
            JsonNode result = codingTaskService.reviewRequirements(req.path("title").asText(""), req.path("steps"));
            return json(HttpStatus.OK, mapper.writeValueAsString(result));
        } catch (IllegalArgumentException e) {
            return error(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (IllegalStateException e) {
            return error(HttpStatus.BAD_GATEWAY, e.getMessage());
        } catch (Throwable e) {
            e.printStackTrace();
            return error(HttpStatus.INTERNAL_SERVER_ERROR, e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    /**
     * POST /ai/detective-ask  (application/json)
     * { "code": "...", "fn": "sum()", "nick": "...", "trait": "...", "guilty": false, "question": "..." }
     */
    @PostMapping(value = "/detective-ask", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> detectiveAsk(@RequestBody String body) {
        try {
            JsonNode req = mapper.readTree(body);
            JsonNode result = codingTaskService.detectiveAsk(req.path("code").asText(""), req.path("fn").asText(""),
                    req.path("nick").asText(""), req.path("trait").asText(""), req.path("guilty").asBoolean(false),
                    req.path("question").asText(""));
            return json(HttpStatus.OK, mapper.writeValueAsString(result));
        } catch (IllegalArgumentException e) {
            return error(HttpStatus.BAD_REQUEST, e.getMessage());
        } catch (IllegalStateException e) {
            return error(HttpStatus.BAD_GATEWAY, e.getMessage());
        } catch (Throwable e) {
            e.printStackTrace();
            return error(HttpStatus.INTERNAL_SERVER_ERROR, e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    /** POST /ai/test – rýchly test spojenia s Perun AI (OpenAI klient). */
    @PostMapping("/test")
    public ResponseEntity<?> test() {
        try {
            return ResponseEntity.ok(aiService.testRequest());
        } catch (Exception exception) {
            return ResponseEntity.status(502).body(Map.of(
                    "error", "Perun request failed",
                    "message", exception.getMessage() == null ? exception.getClass().getSimpleName() : exception.getMessage()
            ));
        }
    }

    /** POST /ai/summarize (multipart/form-data, file) – AI zhrnutie poznámok. */
    @PostMapping(value = "/summarize", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<?> summarize(@RequestPart("file") MultipartFile file) {
        try {
            return ResponseEntity.ok(aiService.summarize(file));
        } catch (Exception exception) {
            return ResponseEntity.status(502).body(Map.of(
                    "error", "Document summarization failed",
                    "message", exception.getMessage() == null ? exception.getClass().getSimpleName() : exception.getMessage()
            ));
        }
    }

    private ResponseEntity<String> error(HttpStatus status, String message) {
        String text = message == null ? "Neznáma chyba" : message;
        try {
            return json(status, mapper.writeValueAsString(java.util.Map.of("error", text)));
        } catch (Exception e) {
            return json(status, "{\"error\":\"Neznáma chyba\"}");
        }
    }

    private static ResponseEntity<String> json(HttpStatus status, String body) {
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_JSON).body(body);
    }
}
