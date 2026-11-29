package com.example.kofistackbe.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record AnswerRequest(
        @NotNull Long idUser,
        @NotNull Long idComparison,
        @NotBlank String answerText
) {
}
