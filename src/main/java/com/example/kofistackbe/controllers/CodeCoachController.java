package com.example.kofistackbe.controllers;

import com.example.kofistackbe.services.CodeCoachService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Obhajoba kódu a Zrkadlo myslenia (application/json). Každá požiadavka nesie kód JEDNÉHO súboru:
 *
 * POST /ai/defense-questions { name, code }
 * POST /ai/defense-answer    { name, code, question, line, expected, answer }
 * POST /ai/mirror-blocks     { name, code }
 * POST /ai/mirror-compare    { name, code, blocks: [{ start, end, note }] }
 */
@RestController
@RequestMapping("/ai")
public class CodeCoachController {

    private final CodeCoachService service;
    private final ObjectMapper mapper = new ObjectMapper();

    public CodeCoachController(CodeCoachService service) {
        this.service = service;
    }

    private interface Action {
        JsonNode run(JsonNode req) throws Exception;
    }

    private ResponseEntity<String> handle(String body, Action action) {
        try {
            JsonNode result = action.run(mapper.readTree(body));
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

    @PostMapping(value = "/defense-questions", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> defenseQuestions(@RequestBody String body) {
        return handle(body, r -> service.defenseQuestions(r.path("name").asText("kód"), r.path("code").asText("")));
    }

    @PostMapping(value = "/defense-answer", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> defenseAnswer(@RequestBody String body) {
        return handle(body, r -> service.defenseAnswer(r.path("name").asText("kód"), r.path("code").asText(""),
                r.path("question").asText(""), r.path("line").asInt(0), r.path("expected").asText(""), r.path("answer").asText("")));
    }

    @PostMapping(value = "/mirror-blocks", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> mirrorBlocks(@RequestBody String body) {
        return handle(body, r -> service.mirrorBlocks(r.path("name").asText("kód"), r.path("code").asText("")));
    }

    @PostMapping(value = "/mirror-compare", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> mirrorCompare(@RequestBody String body) {
        return handle(body, r -> service.mirrorCompare(r.path("name").asText("kód"), r.path("code").asText(""), r.path("blocks")));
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
