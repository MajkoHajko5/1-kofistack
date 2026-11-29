package com.example.kofistackbe.entities;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "comparison")
public class ComparisonEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_comparison", nullable = false)
    private Long id;

    @Column(name = "is_comparison")
    private Boolean isComparison;

    @Column(name = "text", columnDefinition = "text", unique = true)
    private String text;

    @Column(name = "created_at", nullable = false, updatable = false, columnDefinition = "timestamp default CURRENT_TIMESTAMP")
    private LocalDateTime createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }
    }

    public Long getId() {
        return id;
    }

    public Boolean getIsComparison() {
        return isComparison;
    }

    public void setIsComparison(Boolean isComparison) {
        this.isComparison = isComparison;
    }

    public String getText() {
        return text;
    }

    public void setText(String text) {
        this.text = text;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
