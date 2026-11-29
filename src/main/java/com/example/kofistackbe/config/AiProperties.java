package com.example.kofistackbe.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Jediné AI nastavenie celej aplikácie (hry, úlohy, zhrnutia, prirovnania).
 * Hodnoty sú v application.properties pod "ai.*", kľúč je v súbore .env (PERUN_API_KEY).
 */
@ConfigurationProperties(prefix = "ai")
public class AiProperties {
    private String apiKey;
    private String baseUrl;
    private String model;
    private String reasoningEffort;
    private int maxChars = 60000;

    public String getApiKey() { return apiKey; }
    public void setApiKey(String apiKey) { this.apiKey = apiKey; }
    public String getBaseUrl() { return baseUrl; }
    public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }
    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }
    public String getReasoningEffort() { return reasoningEffort; }
    public void setReasoningEffort(String reasoningEffort) { this.reasoningEffort = reasoningEffort; }
    public int getMaxChars() { return maxChars; }
    public void setMaxChars(int maxChars) { this.maxChars = maxChars; }

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }

    public String requireApiKey() {
        if (!isConfigured()) {
            throw new IllegalStateException("Chýba AI kľúč. Nastav premennú prostredia PERUN_API_KEY.");
        }
        return apiKey.trim();
    }

    public String requireModel() {
        if (model == null || model.isBlank()) {
            throw new IllegalStateException("Chýba AI model. Nastav ai.model (PERUN_MODEL).");
        }
        return model.trim();
    }

    /** Adresa API bez lomky na konci a bez /chat/completions. */
    public String requireBaseUrl() {
        if (baseUrl == null || baseUrl.isBlank()) {
            throw new IllegalStateException("Chýba adresa AI. Nastav ai.base-url (PERUN_BASE_URL).");
        }
        String url = baseUrl.trim();
        if (url.endsWith("/chat/completions")) {
            url = url.substring(0, url.length() - "/chat/completions".length());
        }
        return url.endsWith("/") ? url.substring(0, url.length() - 1) : url;
    }
}
