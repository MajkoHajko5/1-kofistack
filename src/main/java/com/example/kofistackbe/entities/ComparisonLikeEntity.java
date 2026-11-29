package com.example.kofistackbe.entities;

import jakarta.persistence.*;

@Entity
@Table(name = "comparisonlike")
@IdClass(ComparisonLikeId.class)
public class ComparisonLikeEntity {

    @Id
    @ManyToOne
    @JoinColumn(name = "id_user", nullable = false)
    private UserEntity user;

    @Id
    @ManyToOne
    @JoinColumn(name = "id_comparison_answer", nullable = false)
    private ComparisonAnswerEntity comparisonAnswer;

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
}
