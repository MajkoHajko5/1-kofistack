package com.example.kofistackbe.repositories;


import com.example.kofistackbe.entities.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.ArrayList;

@Repository
public interface UserRepository extends JpaRepository<UserEntity, Integer> {

    UserEntity findByEmail(String email);

    boolean existsByEmailIgnoreCase(String email);

}
