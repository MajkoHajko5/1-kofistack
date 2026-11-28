package com.example.kofistackbe.controllers;

import com.example.kofistackbe.services.AiService;
import com.example.kofistackbe.dto.AiTestResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import java.util.Map;

@RestController
@RequestMapping("/ai")
public class AiController {

    private final AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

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
}
