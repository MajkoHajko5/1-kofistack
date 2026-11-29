package com.example.kofistackbe.services;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.springframework.beans.factory.annotation.Value;
import com.example.kofistackbe.config.AiProperties;
import com.example.kofistackbe.dto.AiTestResponse;
import com.example.kofistackbe.dto.AiSummaryResponse;
import com.openai.client.OpenAIClient;
import com.openai.client.okhttp.OpenAIOkHttpClient;
import com.openai.models.chat.completions.ChatCompletion;
import com.openai.models.chat.completions.ChatCompletionCreateParams;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.apache.tika.metadata.Metadata;
import org.apache.tika.parser.AutoDetectParser;
import org.apache.tika.parser.ParseContext;
import org.apache.tika.sax.BodyContentHandler;
import org.xml.sax.ContentHandler;
import jakarta.annotation.PreDestroy;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.io.InputStream;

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
    private static final Logger log = LoggerFactory.getLogger(AiService.class);

    /**
     * Pošle systémový a používateľský prompt a vráti odpoveď modelu ako JSON objekt.
     * Pri neplatnom JSON to skúsi ešte raz.
     */
    public JsonNode askForJson(String systemPrompt, String userPrompt) {
        return askForJson(systemPrompt, userPrompt, 0.4);
    }
    private final AiProperties properties;
    private volatile OpenAIClient client;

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
    public AiService(AiProperties properties) {
        this.properties = properties;
    }

    public AiTestResponse testRequest() {

        ChatCompletionCreateParams params = ChatCompletionCreateParams.builder()
                .model(properties.requireModel())
                .addUserMessage("Say hello in five words.")
                .maxCompletionTokens(5000)
                .build();

        ChatCompletion completion = getClient().chat().completions().create(params);
        String response = completion.choices().stream()
                .findFirst()
                .flatMap(choice -> choice.message().content())
                .orElse("");

        AiTestResponse result = new AiTestResponse(response, completion.choices().size(), completion.toString());
        log.info("Perun test response: {}", result);
        return result;
    }

    /** Jedna otázka na model, vráti text odpovede. */
    public String chat(String systemPrompt, String userPrompt) {
        return chat(systemPrompt, userPrompt, 0.4);
    }
    public AiSummaryResponse summarize(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File must not be empty");
        }

    public String chat(String systemPrompt, String userPrompt, double temperature) {
        ObjectNode body = mapper.createObjectNode();
        body.put("model", model);
        body.put("temperature", temperature);
        if (reasoningEffort != null && !reasoningEffort.isBlank()) {
            body.put("reasoning_effort", reasoningEffort); // "low" = rýchlejšie odpovede
        String sourceText = extractText(file);
        if (sourceText.isBlank()) {
            throw new IllegalArgumentException("The document does not contain readable text");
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
        String prompt = "Summarize the following study document in Slovak. "
                + "Use a clear title and concise bullet points. Preserve important definitions, "
                + "facts and relationships. Do not invent information.\n\nDOCUMENT:\n"
                + sourceText.substring(0, Math.min(sourceText.length(), 60000));

        ChatCompletionCreateParams params = ChatCompletionCreateParams.builder()
                .model(properties.requireModel())
                .addUserMessage(prompt)
                .maxCompletionTokens(2500)
                .build();

            HttpResponse<String> response = send(request);
            if (response.statusCode() / 100 != 2) {
                throw new IllegalStateException("AI API vrátilo " + response.statusCode() + ": " + shorten(response.body()));
            }
            JsonNode json = mapper.readTree(response.body());
            JsonNode content = json.path("choices").path(0).path("message").path("content");
            if (content.isMissingNode() || content.asText().isBlank()) {
                throw new IllegalStateException("AI vrátila prázdnu odpoveď.");
        ChatCompletion completion = getClient().chat().completions().create(params);
        String summary = completion.choices().stream()
                .findFirst()
                .flatMap(choice -> choice.message().content())
                .orElse("");

        log.info("Generated summary for {} ({} source characters)", file.getOriginalFilename(), sourceText.length());
        return new AiSummaryResponse(file.getOriginalFilename(), summary, sourceText.length());
    }

    private String extractText(MultipartFile file) {
        try (InputStream inputStream = file.getInputStream()) {
            ContentHandler handler = new BodyContentHandler(-1);
            new AutoDetectParser().parse(inputStream, handler, new Metadata(), new ParseContext());
            return handler.toString().trim();
        } catch (Exception exception) {
            throw new IllegalArgumentException("Could not read document", exception);
        }
    }

    private OpenAIClient getClient() {
        OpenAIClient current = client;
        if (current == null) {
            synchronized (this) {
                current = client;
                if (current == null) {
                    client = current = OpenAIOkHttpClient.builder()
                            .baseUrl(normalizeBaseUrl(properties.getBaseUrl()))
                            .apiKey(properties.requireApiKey())
                            .build();
                }
            }
            return content.asText();
        } catch (IOException e) {
            throw new IllegalStateException("Nepodarilo sa spojiť s AI: " + e.getMessage(), e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Volanie AI bolo prerušené.", e);
        }
        return current;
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
    private String normalizeBaseUrl(String baseUrl) {
        if (baseUrl == null || baseUrl.isBlank()) {
            throw new IllegalStateException("PERUN_BASE_URL is not configured");
        }
        String normalized = baseUrl.trim();
        String completionsPath = "/chat/completions";
        if (normalized.endsWith(completionsPath)) {
            normalized = normalized.substring(0, normalized.length() - completionsPath.length());
        }
        return response;
        return normalized.endsWith("/") ? normalized.substring(0, normalized.length() - 1) : normalized;
    }

    @PreDestroy
    void closeClient() {
        if (client != null) {
            client.close();
        }
    }

    /** Model niekedy obalí JSON do ```json ... ``` alebo pridá text okolo – vyberieme len objekt. */
    static String extractJson(String content) {
        String text = content.strip();
        int start = text.indexOf('{');
        int end = text.lastIndexOf('}');
        if (start < 0 || end <= start) {
            throw new IllegalArgumentException("v odpovedi nie je JSON objekt");
    // ---------- New placeholder AI methods for Comparison functionality ----------
    public java.util.List<String> generateComparisons(String sourceText, int count) {
        // Placeholder: generate dummy comparison strings
        java.util.List<String> list = new java.util.ArrayList<>();
        for (int i = 1; i <= count; i++) {
            list.add("Generated comparison " + i);
        }
        return text.substring(start, end + 1);
        return list;
    }

    private static String shorten(String s) {
        if (s == null) return "";
        return s.length() > 300 ? s.substring(0, 300) + "…" : s;
    public com.example.kofistackbe.dto.ScoreResult scoreAnswer(String comparisonText, String answerText) {
        // Placeholder scoring logic
        int percent = 80; // fixed for demo
        String shortText = "Answer evaluated";
        java.util.List<String> good = java.util.List.of("Clear reasoning", "Relevant examples");
        java.util.List<String> bad = java.util.List.of("Missing details");
        return new com.example.kofistackbe.dto.ScoreResult(percent, shortText, good, bad);
    }
}
