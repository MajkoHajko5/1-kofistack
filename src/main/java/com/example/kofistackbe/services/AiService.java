package com.example.kofistackbe.services;

import com.example.kofistackbe.config.AiProperties;
import com.example.kofistackbe.dto.AiSummaryResponse;
import com.example.kofistackbe.dto.AiTestResponse;
import com.example.kofistackbe.dto.ScoreResult;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

/**
 * Jediné miesto, kde backend volá jazykový model (PERUN, OpenAI-kompatibilné API).
 * Používajú ho hry, programátorské úlohy, prirovnania aj zhrnutia poznámok.
 * Nastavenie je v AiProperties (ai.*), kľúč len v .env – nikdy nie je v kóde.
 */
@Service
public class AiService {

    private static final Logger log = LoggerFactory.getLogger(AiService.class);

    private final AiProperties properties;
    private final TextExtractionService textExtractionService;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(20)).build();
    private final ObjectMapper mapper = new ObjectMapper();

    public AiService(AiProperties properties, TextExtractionService textExtractionService) {
        this.properties = properties;
        this.textExtractionService = textExtractionService;
    }

    public boolean isConfigured() {
        return properties.isConfigured();
    }

    // =====================================================================
    // Základné volanie modelu
    // =====================================================================

    /** Jedna otázka na model, vráti text odpovede. */
    public String chat(String systemPrompt, String userPrompt) {
        return chat(systemPrompt, userPrompt, 0.4);
    }

    public String chat(String systemPrompt, String userPrompt, double temperature) {
        String apiKey = properties.requireApiKey();
        ObjectNode body = mapper.createObjectNode();
        body.put("model", properties.requireModel());
        body.put("temperature", temperature);
        String effort = properties.getReasoningEffort();
        if (effort != null && !effort.isBlank()) {
            body.put("reasoning_effort", effort); // "low" = rýchlejšie odpovede
        }
        ArrayNode messages = body.putArray("messages");
        if (systemPrompt != null && !systemPrompt.isBlank()) {
            messages.addObject().put("role", "system").put("content", systemPrompt);
        }
        messages.addObject().put("role", "user").put("content", userPrompt);

        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(properties.requireBaseUrl() + "/chat/completions"))
                    .timeout(Duration.ofSeconds(180))
                    .header("Authorization", "Bearer " + apiKey)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body), StandardCharsets.UTF_8))
                    .build();

            HttpResponse<String> response = send(request);
            if (response.statusCode() / 100 != 2) {
                throw new IllegalStateException("AI API vrátilo " + response.statusCode() + ": " + shorten(response.body()));
            }
            JsonNode json = mapper.readTree(response.body());
            JsonNode content = json.path("choices").path(0).path("message").path("content");
            if (content.isMissingNode() || content.asText().isBlank()) {
                throw new IllegalStateException("AI vrátila prázdnu odpoveď.");
            }
            return content.asText();
        } catch (IOException e) {
            throw new IllegalStateException("Nepodarilo sa spojiť s AI: " + e.getMessage(), e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Volanie AI bolo prerušené.", e);
        }
    }

    /**
     * Pošle systémový a používateľský prompt a vráti odpoveď modelu ako JSON objekt.
     * Pri neplatnom JSON to skúsi ešte raz.
     */
    public JsonNode askForJson(String systemPrompt, String userPrompt) {
        return askForJson(systemPrompt, userPrompt, 0.4);
    }

    /** To isté s vlastnou „kreativitou“ (temperature) – vyššia = rozmanitejšie úlohy. */
    public JsonNode askForJson(String systemPrompt, String userPrompt, double temperature) {
        IllegalStateException last = null;
        for (int attempt = 1; attempt <= 2; attempt++) {
            String content = chat(systemPrompt, userPrompt, temperature);
            try {
                return mapper.readTree(extractJson(content));
            } catch (IOException | RuntimeException e) {
                last = new IllegalStateException("AI vrátila neplatný JSON: " + e.getMessage(), e);
            }
        }
        throw last;
    }

    /** Pri 429 (limit) alebo 503 (model sa prebúdza) chvíľu počká a skúsi znova. */
    private HttpResponse<String> send(HttpRequest request) throws IOException, InterruptedException {
        HttpResponse<String> response = null;
        for (int attempt = 0; attempt < 4; attempt++) {
            response = http.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            int status = response.statusCode();
            if (status != 429 && status != 503) {
                return response;
            }
            long waitSeconds = response.headers().firstValue("Retry-After")
                    .map(v -> { try { return Long.parseLong(v.trim()); } catch (NumberFormatException e) { return 5L; } })
                    .orElse(5L);
            Thread.sleep(Math.min(Math.max(waitSeconds, 2L), 30L) * 1000L);
        }
        return response;
    }

    /** Model niekedy obalí JSON do ```json ... ``` alebo pridá text okolo – vyberieme len objekt. */
    static String extractJson(String content) {
        String text = content.strip();
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        if (start < 0 || end <= start) {
            throw new IllegalArgumentException("v odpovedi nie je JSON objekt");
        }
        return text.substring(start, end + 1);
    }

    private static String shorten(String s) {
        if (s == null) return "";
        return s.length() > 300 ? s.substring(0, 300) + "…" : s;
    }

    // =====================================================================
    // Test spojenia a zhrnutie poznámok
    // =====================================================================

    public AiTestResponse testRequest() {
        String text = chat(null, "Say hello in five words.");
        AiTestResponse result = new AiTestResponse(text, 1, "model=" + properties.requireModel());
        log.info("Perun test response: {}", result);
        return result;
    }

    public AiSummaryResponse summarize(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File must not be empty");
        }

        String sourceText = textExtractionService.extract(file);
        sourceText = sourceText == null ? "" : sourceText.trim();
        if (sourceText.isBlank()) {
            throw new IllegalArgumentException("The document does not contain readable text");
        }

        String prompt = "Summarize the following study document in Slovak. "
                + "Use a clear title and concise bullet points. Preserve important definitions, "
                + "facts and relationships. Do not invent information.\n\nDOCUMENT:\n"
                + sourceText.substring(0, Math.min(sourceText.length(), properties.getMaxChars()));

        String summary = chat(null, prompt, 0.3);

        log.info("Generated summary for {} ({} source characters)", file.getOriginalFilename(), sourceText.length());
        return new AiSummaryResponse(file.getOriginalFilename(), summary, sourceText.length());
    }

    // =====================================================================
    // Prirovnania (Comparison) – zatiaľ zástupné hodnoty
    // =====================================================================

    public List<String> generateComparisons(String sourceText, int count) {
        // Build a prompt that asks the model to produce a JSON array of comparison statements.
        String systemPrompt = "You are an AI that generates concise comparison statements for educational material.";
        String truncated = sourceText.length() > properties.getMaxChars() ? sourceText.substring(0, properties.getMaxChars()) : sourceText;
        String userPrompt = "Based on the following text, generate " + count + " short comparison beginnings. Each should end exactly with the phrase \"je ako\" and must NOT contain any word after it (e.g., \"X je ako\"). Return the result as a JSON array of strings.\n\nText:\n" + truncated;
        // Call the model and get raw response
        String rawResponse = chat(systemPrompt, userPrompt, 0.6);
        // Extract JSON array from possibly wrapped response (code fences, surrounding text)
        String cleaned = rawResponse.strip();
        int startBracket = cleaned.indexOf('[');
        int endBracket = cleaned.lastIndexOf(']');
        if (startBracket == -1 || endBracket == -1 || endBracket <= startBracket) {
            // Fallback to object extraction if array not found
            int startObj = cleaned.indexOf('{');
            int endObj = cleaned.lastIndexOf('}');
            if (startObj == -1 || endObj == -1 || endObj <= startObj) {
                throw new IllegalStateException("AI did not return a JSON array for comparisons.");
            }
            cleaned = cleaned.substring(startObj, endObj + 1);
        } else {
            cleaned = cleaned.substring(startBracket, endBracket + 1);
        }
        JsonNode json;
        try {
            json = mapper.readTree(cleaned);
        } catch (IOException e) {
            throw new IllegalStateException("Failed to parse AI response as JSON array.", e);
        }
        if (!json.isArray()) {
            throw new IllegalStateException("AI did not return a JSON array for comparisons.");
        }
        List<String> rawResults = new ArrayList<>();
        for (JsonNode node : json) {
            rawResults.add(node.asText());
        }
        // Filter out AI error placeholders like "Unable to generate comparison..."
        List<String> filtered = rawResults.stream()
                .filter(txt -> !txt.toLowerCase().startsWith("unable to generate"))
                .collect(java.util.stream.Collectors.toList());
        if (filtered.isEmpty()) {
            throw new IllegalStateException("AI could not generate any valid comparisons from the provided text.");
        }
        return filtered;
    }


    public ScoreResult scoreAnswer(String comparisonText, String answerText) {
        // Prompt the model to evaluate the answer and return structured feedback.
        String systemPrompt = "You are an AI evaluator that assesses answers to comparison questions.";
        String userPrompt = "Comparison: \"" + comparisonText + "\"\nAnswer: \"" + answerText + "\"\n\nEvaluate the answer and provide a JSON object with the following fields:\n- percentScore (integer 0‑100)\n- shortText (brief summary of the evaluation)\n- goodThings (array of positive feedback strings)\n- badThings (array of constructive criticism strings).";
        JsonNode json = askForJson(systemPrompt, userPrompt, 0.5);
        int percent = json.path("percentScore").asInt(0);
        String shortText = json.path("shortText").asText("");
        List<String> good = new ArrayList<>();
        JsonNode goodNode = json.path("goodThings");
        if (goodNode.isArray()) {
            for (JsonNode node : goodNode) {
                good.add(node.asText());
            }
        }
        List<String> bad = new ArrayList<>();
        JsonNode badNode = json.path("badThings");
        if (badNode.isArray()) {
            for (JsonNode node : badNode) {
                bad.add(node.asText());
            }
        }
        return new ScoreResult(percent, shortText, good, bad);
    }
}
