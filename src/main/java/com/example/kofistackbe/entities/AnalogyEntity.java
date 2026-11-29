package com.example.kofistackbe.entities;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;

import java.time.LocalDateTime;

/** Prirovnanie, ktoré študent napísal k pojmu (forma učenia „Vymysli prirovnanie“). */
@Entity
@Table(name = "analogy")
public class AnalogyEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_analogy", nullable = false)
    private Long id;

    @Column(name = "concept", nullable = false)
    private String concept;

    @Column(name = "text", nullable = false, columnDefinition = "text")
    private String text;

    @Column(name = "score", nullable = false)
    private Integer score;

    @Column(name = "author", nullable = false)
    private String author;

    @Column(name = "date_created", nullable = false, updatable = false)
    private LocalDateTime dateCreated;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_user")
    private UserEntity owner;

    @PrePersist
    void onCreate() {
        if (dateCreated == null) {
            dateCreated = LocalDateTime.now();
        }
    }

    public Long getId() { return id; }

    public String getConcept() { return concept; }
    public void setConcept(String concept) { this.concept = concept; }

    public String getText() { return text; }
    public void setText(String text) { this.text = text; }

    public Integer getScore() { return score; }
    public void setScore(Integer score) { this.score = score; }

    public String getAuthor() { return author; }
    public void setAuthor(String author) { this.author = author; }

    public LocalDateTime getDateCreated() { return dateCreated; }

    public UserEntity getOwner() { return owner; }
    public void setOwner(UserEntity owner) { this.owner = owner; }
}
