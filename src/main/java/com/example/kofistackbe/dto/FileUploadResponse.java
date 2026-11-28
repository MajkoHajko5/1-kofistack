package com.example.kofistackbe.dto;

public record FileUploadResponse(
        String id,
        String originalFilename,
        String filename,
        String contentType,
        long size
) {
}
