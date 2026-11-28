package com.example.kofistackbe.repositories;

import com.example.kofistackbe.entities.StudyMaterialEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface StudyMaterialRepository extends JpaRepository<StudyMaterialEntity, Long> {
}
