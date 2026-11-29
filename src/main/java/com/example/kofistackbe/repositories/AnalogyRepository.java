package com.example.kofistackbe.repositories;

import com.example.kofistackbe.entities.AnalogyEntity;
import com.example.kofistackbe.entities.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface AnalogyRepository extends JpaRepository<AnalogyEntity, Long> {

    /** Najlepších 20 prirovnaní k pojmu (podľa skóre, potom najnovšie). */
    List<AnalogyEntity> findTop20ByConceptIgnoreCaseOrderByScoreDescIdDesc(String concept);

    Optional<AnalogyEntity> findByConceptIgnoreCaseAndOwner(String concept, UserEntity owner);
}
