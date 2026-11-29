package com.example.kofistackbe.controllers;

import com.example.kofistackbe.dto.StudyMaterialDto;
import com.example.kofistackbe.entities.StudyMaterialEntity;
import com.example.kofistackbe.repositories.StudyMaterialRepository;
import com.example.kofistackbe.config.FileStorageProperties;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@RestController
@RequestMapping("/studymaterial")
@Validated
public class StudyMaterialController {

    private final StudyMaterialRepository studyMaterialRepository;
    private final FileStorageProperties fileStorageProperties;

    public StudyMaterialController(StudyMaterialRepository studyMaterialRepository,
                                   FileStorageProperties fileStorageProperties) {
        this.studyMaterialRepository = studyMaterialRepository;
        this.fileStorageProperties = fileStorageProperties;
    }

    @PostMapping("/create")
    public ResponseEntity<StudyMaterialEntity> create(@RequestBody @Validated StudyMaterialDto dto) {
        // Validate that the referenced file exists on disk
        Path path = Paths.get(fileStorageProperties.getUploadDir()).resolve(dto.filePath()).normalize();
        if (!Files.exists(path) || !Files.isRegularFile(path)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
        StudyMaterialEntity material = new StudyMaterialEntity();
        material.setFilename(dto.filename());
        material.setFilePath(dto.filePath());
        StudyMaterialEntity saved = studyMaterialRepository.save(material);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/update/{id}")
    public ResponseEntity<StudyMaterialEntity> update(@PathVariable Long id,
                                                      @RequestBody @Validated StudyMaterialDto dto) {
        Path path = Paths.get(fileStorageProperties.getUploadDir()).resolve(dto.filePath()).normalize();
        if (!Files.exists(path) || !Files.isRegularFile(path)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).build();
        }
        StudyMaterialEntity existing = studyMaterialRepository.findById(id).orElseThrow();
        existing.setFilename(dto.filename());
        existing.setFilePath(dto.filePath());
        StudyMaterialEntity saved = studyMaterialRepository.save(existing);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        StudyMaterialEntity existing = studyMaterialRepository.findById(id).orElseThrow();
        studyMaterialRepository.delete(existing);
        return ResponseEntity.ok().build();
    }
}
