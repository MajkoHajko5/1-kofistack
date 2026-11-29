package com.example.kofistackbe.services;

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

import java.io.InputStream;

@Service
public class AiService {

    // Existing imports omitted for brevity


    private static final Logger log = LoggerFactory.getLogger(AiService.class);

    private final AiProperties properties;
    private volatile OpenAIClient client;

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

    public AiSummaryResponse summarize(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File must not be empty");
        }

        String sourceText = extractText(file);
        if (sourceText.isBlank()) {
            throw new IllegalArgumentException("The document does not contain readable text");
        }

        String prompt = "Summarize the following study document in Slovak. "
                + "Use a clear title and concise bullet points. Preserve important definitions, "
                + "facts and relationships. Do not invent information.\n\nDOCUMENT:\n"
                + sourceText.substring(0, Math.min(sourceText.length(), 60000));

        ChatCompletionCreateParams params = ChatCompletionCreateParams.builder()
                .model(properties.requireModel())
                .addUserMessage(prompt)
                .maxCompletionTokens(2500)
                .build();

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
        }
        return current;
    }

    private String normalizeBaseUrl(String baseUrl) {
        if (baseUrl == null || baseUrl.isBlank()) {
            throw new IllegalStateException("PERUN_BASE_URL is not configured");
        }
        String normalized = baseUrl.trim();
        String completionsPath = "/chat/completions";
        if (normalized.endsWith(completionsPath)) {
            normalized = normalized.substring(0, normalized.length() - completionsPath.length());
        }
        return normalized.endsWith("/") ? normalized.substring(0, normalized.length() - 1) : normalized;
    }

    @PreDestroy
    void closeClient() {
        if (client != null) {
            client.close();
        }
    }

    // ---------- New placeholder AI methods for Comparison functionality ----------
    public java.util.List<String> generateComparisons(String sourceText, int count) {
        // Placeholder: generate dummy comparison strings
        java.util.List<String> list = new java.util.ArrayList<>();
        for (int i = 1; i <= count; i++) {
            list.add("Generated comparison " + i);
        }
        return list;
    }

    public com.example.kofistackbe.dto.ScoreResult scoreAnswer(String comparisonText, String answerText) {
        // Placeholder scoring logic
        int percent = 80; // fixed for demo
        String shortText = "Answer evaluated";
        java.util.List<String> good = java.util.List.of("Clear reasoning", "Relevant examples");
        java.util.List<String> bad = java.util.List.of("Missing details");
        return new com.example.kofistackbe.dto.ScoreResult(percent, shortText, good, bad);
    }
}
