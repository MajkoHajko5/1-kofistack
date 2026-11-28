package com.example.kofistackbe.entities;

import com.example.kofistackbe.enums.SummaryState;
import jakarta.persistence.*;
import com.example.kofistackbe.entities.UserEntity;

@Table(name = "summary")
@Entity
public class SummaryEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name="id_summary", nullable = false)
    private Integer id;

    @Column(name="description")
    private String description;

    @Enumerated(EnumType.ORDINAL)
    @Column(name = "id_request_status", nullable = false)
    private SummaryState state;

    @ManyToOne
    @JoinColumn(name = "id_user", nullable = false)
    private UserEntity owner;

    public Integer getId() { return id; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public SummaryState getState() { return state; }
    public void setState(SummaryState state) { this.state = state; }

    public UserEntity getOwner() { return owner; }
    public void setOwner(UserEntity owner) { this.owner = owner; }

}
