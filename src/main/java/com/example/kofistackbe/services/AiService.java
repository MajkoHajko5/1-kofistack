package com.example.kofistackbe.services;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

/**
 * Volanie jazykového modelu cez OpenAI-kompatibilné API (PERUN – Hackathon TelIT).
 * Kľúč sa číta z premennej prostredia PERUN_API_KEY, nikdy nie je v kóde.
 */
@Service
public class AiService {

    private final String baseUrl;
    private final String apiKey;
    private final String model;
    private final String reasoningEffort;
    private final HttpClient http;
    private final ObjectMapper mapper = new ObjectMapper();

    public AiService(@Value("${ai.base-url}") String baseUrl,
                     @Value("${ai.api-key:}") String apiKey,
                     @Value("${ai.model}") String model,
                     @Value("${ai.reasoning-effort:}") String reasoningEffort) {
        this.baseUrl = baseUrl.endsWith("/") ? baseUrl.substring(0, baseUrl.length() - 1) : baseUrl;
        this.apiKey = apiKey;
        this.model = model;
        this.reasoningEffort = reasoningEffort;
        this.http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(20)).build();
    }

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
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
        if (!isConfigured()) {
            throw new IllegalStateException("Chýba AI kľúč. Nastav premennú prostredia PERUN_API_KEY.");
        }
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

    /** Jedna otázka na model, vráti text odpovede. */
    public String chat(String systemPrompt, String userPrompt) {
        return chat(systemPrompt, userPrompt, 0.4);
    }

    public String chat(String systemPrompt, String userPrompt, double temperature) {
        ObjectNode body = mapper.createObjectNode();
        body.put("model", model);
        body.put("temperature", temperature);
        if (reasoningEffort != null && !reasoningEffort.isBlank()) {
            body.put("reasoning_effort", reasoningEffort); // "low" = rýchlejšie odpovede
        }
        ArrayNode messages = body.putArray("messages");
        messages.addObject().put("role", "system").put("content", systemPrompt);
        messages.addObject().put("role", "user").put("content", userPrompt);

        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(baseUrl + "/chat/completions"))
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
}
