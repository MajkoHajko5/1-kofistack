package com.example.kofistackbe.controllers;

import com.example.kofistackbe.entities.SummaryEntity;
import com.example.kofistackbe.entities.StudyMaterialEntity;
import com.example.kofistackbe.entities.UserEntity;
import com.example.kofistackbe.enums.SummaryState;
import com.example.kofistackbe.repositories.SummaryRepository;
import com.example.kofistackbe.repositories.StudyMaterialRepository;
import com.example.kofistackbe.repositories.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;



@RestController
@RequestMapping("/summary")
public class SummaryController {

    private final SummaryRepository summaryRepository;
    private final StudyMaterialRepository studyMaterialRepository;
    private final UserRepository userRepository;

    public SummaryController(SummaryRepository summaryRepository, StudyMaterialRepository studyMaterialRepository, UserRepository userRepository) {
        this.summaryRepository = summaryRepository;
        this.studyMaterialRepository = studyMaterialRepository;
        this.userRepository = userRepository;
    }

    @PostMapping("/create")
    public ResponseEntity<SummaryEntity> create(@RequestParam(value = "studyMaterialId", required = false) Long studyMaterialId,
                                                org.springframework.security.core.Authentication authentication) {
        // Find user entity by email (username)
        UserEntity user = userRepository.findByEmail(authentication.getName());
        SummaryEntity summary = new SummaryEntity();
        summary.setDescription("");
        summary.setState(SummaryState.REQUESTED);
summary.setOwner(user);
         if (studyMaterialId != null) {
             StudyMaterialEntity material = studyMaterialRepository.findById(studyMaterialId).orElse(null);
             if (material != null) {
                 summary.setStudyMaterial(material);
             }
         }
         System.out.println(summary);
        SummaryEntity saved = summaryRepository.save(summary);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/update/{id}")
    public ResponseEntity<SummaryEntity> update(@PathVariable Integer id, @RequestBody SummaryEntity updated,
                                                org.springframework.security.core.Authentication authentication) {
        UserEntity user = userRepository.findByEmail(authentication.getName());
        SummaryEntity existing = summaryRepository.findById(id).orElseThrow();
        if (existing.getOwner() == null || !existing.getOwner().getId().equals(user.getId())) {
            return ResponseEntity.status(403).build();
        }
existing.setDescription(updated.getDescription());
         if (updated.getStudyMaterial() != null) {
             existing.setStudyMaterial(updated.getStudyMaterial());
         }
         // State updates are intentionally ignored to keep the request status immutable via this endpoint
        SummaryEntity saved = summaryRepository.save(existing);
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id,
                                       org.springframework.security.core.Authentication authentication) {
        UserEntity user = userRepository.findByEmail(authentication.getName());
        SummaryEntity existing = summaryRepository.findById(id).orElseThrow();
        if (existing.getOwner() == null || !existing.getOwner().getId().equals(user.getId())) {
            return ResponseEntity.status(403).build();
        }
        summaryRepository.delete(existing);
        return ResponseEntity.ok().build();
    }


    @PostMapping("/make/{id}")
    public ResponseEntity<Void> makeSummary(@PathVariable Integer id,
                                            org.springframework.security.core.Authentication authentication) {
        UserEntity user = userRepository.findByEmail(authentication.getName());
        SummaryEntity existing = summaryRepository.findById(id).orElseThrow();
        if (existing.getOwner() == null || !existing.getOwner().getId().equals(user.getId())) {
            return ResponseEntity.status(403).build();
        }
        // Future implementation will generate the summary based on the request.
        return ResponseEntity.ok().build();
    }
}
