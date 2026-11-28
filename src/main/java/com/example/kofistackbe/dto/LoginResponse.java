package com.example.kofistackbe.dto;

public record LoginResponse(String token, long expiresIn) {
}
