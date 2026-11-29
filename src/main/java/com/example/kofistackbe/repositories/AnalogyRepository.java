package com.example.kofistackbe.repositories;

import com.example.kofistackbe.entities.AnalogyEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AnalogyRepository extends JpaRepository<AnalogyEntity, Long> {

    /** Najlepšie prirovnania k pojmu (podľa skóre, potom najnovšie). */
    List<AnalogyEntity> findTop10ByConceptIgnoreCaseOrderByScoreDescIdDesc(String concept);
}
