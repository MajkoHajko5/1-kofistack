package com.example.kofistackbe.entities;

import com.example.kofistackbe.enums.SummaryState;
import jakarta.persistence.*;

@Table(name = "summary")
@Entity
public class SummaryEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name="id_summary", nullable = false)
    private Integer id;

    @Column(name="description")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "id_request_status", nullable = false)
    private SummaryState state;

    @ManyToOne
    @JoinColumn(name = "id_user", nullable = false)
    private UserEntity owner;

}
