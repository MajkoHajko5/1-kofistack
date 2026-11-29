package com.example.kofistackbe.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;

public record StudyMaterialDto(
        @NotBlank @JsonProperty("filename") String filename,
        @NotBlank @JsonProperty("filePath") String filePath
) {
}
