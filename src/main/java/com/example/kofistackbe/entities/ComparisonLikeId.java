package com.example.kofistackbe.entities;

import java.io.Serializable;
import java.util.Objects;
import com.example.kofistackbe.entities.UserEntity;
import com.example.kofistackbe.entities.ComparisonAnswerEntity;

public class ComparisonLikeId implements Serializable {
    private UserEntity user;
    private ComparisonAnswerEntity comparisonAnswer;

    public ComparisonLikeId() {}

    public ComparisonLikeId(UserEntity user, ComparisonAnswerEntity comparisonAnswer) {
        this.user = user;
        this.comparisonAnswer = comparisonAnswer;
    }

    public UserEntity getUser() {
        return user;
    }

    public void setUser(UserEntity user) {
        this.user = user;
    }

    public ComparisonAnswerEntity getComparisonAnswer() {
        return comparisonAnswer;
    }

    public void setComparisonAnswer(ComparisonAnswerEntity comparisonAnswer) {
        this.comparisonAnswer = comparisonAnswer;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        ComparisonLikeId that = (ComparisonLikeId) o;
        return Objects.equals(user, that.user) && Objects.equals(comparisonAnswer, that.comparisonAnswer);
    }

    @Override
    public int hashCode() {
        return Objects.hash(user, comparisonAnswer);
    }
}
