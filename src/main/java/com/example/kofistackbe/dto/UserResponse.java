package com.example.kofistackbe.dto;

import java.time.LocalDate;

public record UserResponse(Integer id, String name, String surname, String email, LocalDate dateRegistered) {
}
