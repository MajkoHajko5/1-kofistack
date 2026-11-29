package com.example.kofistackbe.controllers;

import com.example.kofistackbe.services.AiService;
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
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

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
    private final ObjectMapper mapper = new ObjectMapper();

    public AiController(TextExtractionService textExtractionService,
                        GameGeneratorService gameGeneratorService,
                        AiService aiService) {
        this.textExtractionService = textExtractionService;
        this.gameGeneratorService = gameGeneratorService;
        this.aiService = aiService;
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
