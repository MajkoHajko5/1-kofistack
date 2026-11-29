package com.example.kofistackbe.dto;

import com.example.kofistackbe.entities.ComparisonEntity;
import java.util.List;

public record AnswerResponse(
        ComparisonEntity comparison,
        String shortText,
        List<String> goodThings,
        List<String> badThings
) {
}
