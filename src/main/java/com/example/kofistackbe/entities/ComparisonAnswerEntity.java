package com.example.kofistackbe.entities;

import jakarta.persistence.*;

@Entity
@Table(name = "comparisonanswer")
public class ComparisonAnswerEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_comparison_answer", nullable = false)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "id_user", nullable = false)
    private UserEntity user;

    @Column(name = "text", nullable = false, columnDefinition = "text")
    private String text;

    @ManyToOne
    @JoinColumn(name = "id_comparison", nullable = false)
    private ComparisonEntity comparison;

    @Column(name = "score", nullable = false)
    private Integer score;

    public Long getId() {
        return id;
    }

    public UserEntity getUser() {
        return user;
    }

    public void setUser(UserEntity user) {
        this.user = user;
    }

    public String getText() {
        return text;
    }

    public void setText(String text) {
        this.text = text;
    }

    public ComparisonEntity getComparison() {
        return comparison;
    }

    public void setComparison(ComparisonEntity comparison) {
        this.comparison = comparison;
    }

    public Integer getScore() {
        return score;
    }

    public void setScore(Integer score) {
        this.score = score;
    }
}
