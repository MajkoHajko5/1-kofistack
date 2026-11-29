package com.example.kofistackbe.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.ai")
public class AiProperties {
    private String apiKey;
    private String baseUrl;
    private String model;

    public String getApiKey() {
        return apiKey;
    }

    public void setApiKey(String apiKey) {
        this.apiKey = apiKey;
    }

    public String getBaseUrl() { return baseUrl; }
    public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }
    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }

    public String requireModel() {
        if (model == null || model.isBlank()) {
            throw new IllegalStateException("PERUN_MODEL is not configured");
        }
        return model.trim();
    }

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }

    public String requireApiKey() {
        if (!isConfigured()) {
            throw new IllegalStateException("AI_API_KEY is not configured");
        }
        return apiKey;
    }
}
