package com.example.kofistackbe.dto;

import com.example.kofistackbe.entities.ComparisonAnswerEntity;

public record TopAnswerDto(
        Long answerId,
        Integer userId,
        String userName,
        String userSurname,
        String answerText,
        Integer score,
        long likesCount
) {
}
