package com.example.kofistackbe.entities;

import com.example.kofistackbe.enums.SummaryState;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import com.example.kofistackbe.entities.UserEntity;
import com.example.kofistackbe.entities.StudyMaterialEntity;

@Table(name = "summary")
@Entity
public class SummaryEntity {

    @ManyToOne
    @JoinColumn(name = "id_study_material")
    private StudyMaterialEntity studyMaterial;
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name="id_summary", nullable = false)
    private Integer id;

    @Column(name="description")
    private String description;

    @Enumerated(EnumType.ORDINAL)
    @JdbcTypeCode(SqlTypes.INTEGER)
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

    public StudyMaterialEntity getStudyMaterial() { return studyMaterial; }
    public void setStudyMaterial(StudyMaterialEntity studyMaterial) { this.studyMaterial = studyMaterial; }
    public void setOwner(UserEntity owner) { this.owner = owner; }

}
