package com.example.kofistackbe.repositories;

import com.example.kofistackbe.entities.ComparisonLikeEntity;
import com.example.kofistackbe.entities.ComparisonLikeId;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ComparisonLikeRepository extends JpaRepository<ComparisonLikeEntity, ComparisonLikeId> {
    long countByComparisonAnswer_Id(Long comparisonAnswerId);

}
