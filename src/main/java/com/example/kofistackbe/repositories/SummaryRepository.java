package com.example.kofistackbe.repositories;

import com.example.kofistackbe.entities.SummaryEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface SummaryRepository extends JpaRepository<SummaryEntity, Integer> {
    // Additional query methods can be defined here if needed
}
