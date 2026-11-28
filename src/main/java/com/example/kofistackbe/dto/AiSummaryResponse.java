package com.example.kofistackbe.dto;

public record AiSummaryResponse(
        String filename,
        String summary,
        int sourceCharacters
) {
}
