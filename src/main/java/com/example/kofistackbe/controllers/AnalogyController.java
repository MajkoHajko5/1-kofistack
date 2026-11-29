package com.example.kofistackbe.controllers;

import com.example.kofistackbe.entities.AnalogyEntity;
import com.example.kofistackbe.repositories.AnalogyRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Galéria prirovnaní („Prirovnania spolužiakov“).
 *
 * GET  /analogies?concept=Fronta  → najlepšie prirovnania k pojmu
 * POST /analogies                 → uloží prirovnanie { concept, text, score, author }
 */
@RestController
@RequestMapping("/analogies")
public class AnalogyController {

    private static final int MAX_TEXT = 1000;

    private final AnalogyRepository analogyRepository;
    private final ObjectMapper mapper = new ObjectMapper();

    public AnalogyController(AnalogyRepository analogyRepository) {
        this.analogyRepository = analogyRepository;
    }

    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> list(@RequestParam("concept") String concept) {
        try {
            ArrayNode out = mapper.createArrayNode();
            for (AnalogyEntity a : analogyRepository.findTop10ByConceptIgnoreCaseOrderByScoreDescIdDesc(concept.trim())) {
                out.add(toJson(a));
            }
            return json(HttpStatus.OK, mapper.writeValueAsString(out));
        } catch (Exception e) {
            return json(HttpStatus.INTERNAL_SERVER_ERROR, "{\"error\":\"Nepodarilo sa načítať prirovnania.\"}");
        }
    }

    @PostMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> save(@RequestBody String body) {
        try {
            JsonNode req = mapper.readTree(body);
            String concept = req.path("concept").asText("").trim();
            String text = req.path("text").asText("").trim();
            String author = req.path("author").asText("").trim();
            int score = Math.max(0, Math.min(100, req.path("score").asInt(0)));
            if (concept.isEmpty() || text.isEmpty()) {
                return json(HttpStatus.BAD_REQUEST, "{\"error\":\"Chýba pojem alebo text prirovnania.\"}");
            }

            AnalogyEntity a = new AnalogyEntity();
            a.setConcept(concept.length() > 255 ? concept.substring(0, 255) : concept);
            a.setText(text.length() > MAX_TEXT ? text.substring(0, MAX_TEXT) : text);
            a.setScore(score);
            a.setAuthor(author.isEmpty() ? "Anonym" : (author.length() > 100 ? author.substring(0, 100) : author));
            AnalogyEntity saved = analogyRepository.save(a);
            return json(HttpStatus.OK, mapper.writeValueAsString(toJson(saved)));
        } catch (Exception e) {
            e.printStackTrace();
            return json(HttpStatus.INTERNAL_SERVER_ERROR, "{\"error\":\"Nepodarilo sa uložiť prirovnanie.\"}");
        }
    }

    private ObjectNode toJson(AnalogyEntity a) {
        ObjectNode n = mapper.createObjectNode();
        n.put("id", a.getId() == null ? 0 : a.getId());
        n.put("concept", a.getConcept());
        n.put("text", a.getText());
        n.put("score", a.getScore() == null ? 0 : a.getScore());
        n.put("author", a.getAuthor());
        n.put("date", a.getDateCreated() == null ? "" : a.getDateCreated().toString());
        return n;
    }

    private static ResponseEntity<String> json(HttpStatus status, String body) {
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_JSON).body(body);
    }
}
