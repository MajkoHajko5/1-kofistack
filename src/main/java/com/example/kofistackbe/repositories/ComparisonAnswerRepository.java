package com.example.kofistackbe.repositories;

import com.example.kofistackbe.entities.ComparisonAnswerEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComparisonAnswerRepository extends JpaRepository<ComparisonAnswerEntity, Long> {
    List<ComparisonAnswerEntity> findAllByComparison_Id(Long comparisonId);

}
