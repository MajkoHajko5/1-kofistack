package com.example.kofistackbe.dto;

import jakarta.validation.constraints.NotNull;

public record GenerateComparisonRequest(
        @NotNull Long idUser,
        @NotNull Long idStudyMaterial,
        @NotNull Integer numberOfComparisons
) {
}
