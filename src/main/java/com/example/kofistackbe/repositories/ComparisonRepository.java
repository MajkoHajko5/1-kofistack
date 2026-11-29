package com.example.kofistackbe.repositories;

import com.example.kofistackbe.entities.ComparisonEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ComparisonRepository extends JpaRepository<ComparisonEntity, Long> {
    java.util.Optional<ComparisonEntity> findByText(String text);
}
