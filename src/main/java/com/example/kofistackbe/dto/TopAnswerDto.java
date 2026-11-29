package com.example.kofistackbe.dto;

import com.example.kofistackbe.entities.ComparisonAnswerEntity;

public record TopAnswerDto(
        ComparisonAnswerEntity answer,
        long likesCount
) {
}
