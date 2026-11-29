package com.example.kofistackbe.dto;

public record AiTestResponse(
        String text,
        int choices,
        String sdkResponse
) {
}
