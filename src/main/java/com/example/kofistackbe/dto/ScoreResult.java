package com.example.kofistackbe.dto;

import java.util.List;

public record ScoreResult(
        int percentScore,
        String shortText,
        List<String> goodThings,
        List<String> badThings
) {
}
