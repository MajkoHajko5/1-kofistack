package com.example.kofistackbe.dto;

import jakarta.validation.constraints.NotNull;

public record LikeRequest(
        @NotNull Long idComparisonAnswer
) {
}
