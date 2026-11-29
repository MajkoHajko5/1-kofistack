package com.example.kofistackbe.entities;

import java.io.Serializable;
import java.util.Objects;

public class ComparisonLikeId implements Serializable {
    private Long user;
    private Long comparisonAnswer;

    public ComparisonLikeId() {}

    public ComparisonLikeId(Long user, Long comparisonAnswer) {
        this.user = user;
        this.comparisonAnswer = comparisonAnswer;
    }

    public Long getUser() {
        return user;
    }

    public void setUser(Long user) {
        this.user = user;
    }

    public Long getComparisonAnswer() {
        return comparisonAnswer;
    }

    public void setComparisonAnswer(Long comparisonAnswer) {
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
