package com.example.kofistackbe.controllers;

import com.example.kofistackbe.entities.AnalogyEntity;
import com.example.kofistackbe.entities.UserEntity;
import com.example.kofistackbe.repositories.AnalogyRepository;
import com.example.kofistackbe.repositories.UserRepository;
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
import org.springframework.security.core.Authentication;

/**
 * Galéria prirovnaní („Prirovnania spolužiakov“).
 *
 * GET  /analogies?concept=Fronta  → najlepších 20 prirovnaní k pojmu
 * POST /analogies                 → uloží prirovnanie { concept, text, score, author }
 */
@RestController
@RequestMapping("/analogies")
public class AnalogyController {

    private static final int MAX_TEXT = 1000;

    private final AnalogyRepository analogyRepository;
    private final UserRepository userRepository;
    private final ObjectMapper mapper = new ObjectMapper();

    public AnalogyController(AnalogyRepository analogyRepository, UserRepository userRepository) {
        this.analogyRepository = analogyRepository;
        this.userRepository = userRepository;
    }

    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> list(@RequestParam("concept") String concept) {
        try {
            ArrayNode out = mapper.createArrayNode();
            for (AnalogyEntity a : analogyRepository.findTop20ByConceptIgnoreCaseOrderByScoreDescIdDesc(concept.trim())) {
                out.add(toJson(a));
            }
            return json(HttpStatus.OK, mapper.writeValueAsString(out));
        } catch (Exception e) {
            return json(HttpStatus.INTERNAL_SERVER_ERROR, "{\"error\":\"Nepodarilo sa načítať prirovnania.\"}");
        }
    }

    @PostMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<String> save(@RequestBody String body, Authentication authentication) {
        try {
            JsonNode req = mapper.readTree(body);
            String concept = req.path("concept").asText("").trim();
            String text = req.path("text").asText("").trim();
            String author = req.path("author").asText("").trim();
            int score = Math.max(0, Math.min(100, req.path("score").asInt(0)));
            if (concept.isEmpty() || text.isEmpty()) {
                return json(HttpStatus.BAD_REQUEST, "{\"error\":\"Chýba pojem alebo text prirovnania.\"}");
            }

            if (authentication == null || !authentication.isAuthenticated()) {
                return json(HttpStatus.UNAUTHORIZED, "{\"error\":\"Pri ulo\u017een\u00ed prirovnania sa vy\u017eaduje prihl\u00e1senie.\"}");
            }

            UserEntity owner = userRepository.findByEmail(authentication.getName());
            if (owner == null) {
                return json(HttpStatus.UNAUTHORIZED, "{\"error\":\"Používateľ neexistuje.\"}");
            }

            String normalizedConcept = concept.length() > 255 ? concept.substring(0, 255) : concept;
            String normalizedText = text.length() > MAX_TEXT ? text.substring(0, MAX_TEXT) : text;
            AnalogyEntity existing = analogyRepository
                    .findByConceptIgnoreCaseAndOwner(normalizedConcept, owner)
                    .orElse(null);

            if (existing != null) {
                if (score <= existing.getScore()) {
                    return json(HttpStatus.OK, mapper.writeValueAsString(toJson(existing)));
                }
                existing.setText(normalizedText);
                existing.setScore(score);
                existing.setAuthor(displayName(owner));
                AnalogyEntity updated = analogyRepository.save(existing);
                return json(HttpStatus.OK, mapper.writeValueAsString(toJson(updated)));
            }

            AnalogyEntity a = new AnalogyEntity();
            a.setConcept(normalizedConcept);
            a.setText(normalizedText);
            a.setScore(score);
            a.setAuthor(displayName(owner));
            a.setOwner(owner);
            AnalogyEntity saved = analogyRepository.save(a);
            return json(HttpStatus.OK, mapper.writeValueAsString(toJson(saved)));
        } catch (Exception e) {
            e.printStackTrace();
            return json(HttpStatus.INTERNAL_SERVER_ERROR, "{\"error\":\"Nepodarilo sa uložiť prirovnanie.\"}");
        }
    }

    private String displayName(UserEntity user) {
        String name = user.getName() == null ? "" : user.getName().trim();
        String surname = user.getSurname() == null ? "" : user.getSurname().trim();
        String displayName = (name + " " + surname).trim();
        return displayName.isEmpty() ? user.getEmail() : displayName;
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
