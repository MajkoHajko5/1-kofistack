package com.example.kofistackbe.controllers;

import com.example.kofistackbe.dto.AnswerRequest;
import com.example.kofistackbe.dto.AnswerResponse;
import com.example.kofistackbe.dto.GenerateComparisonRequest;
import com.example.kofistackbe.dto.ScoreResult;
import com.example.kofistackbe.entities.ComparisonEntity;
import com.example.kofistackbe.entities.ComparisonAnswerEntity;
import com.example.kofistackbe.entities.UserEntity;
import com.example.kofistackbe.entities.StudyMaterialEntity;
import com.example.kofistackbe.repositories.ComparisonRepository;
import com.example.kofistackbe.repositories.ComparisonAnswerRepository;
import com.example.kofistackbe.repositories.UserRepository;
import com.example.kofistackbe.repositories.StudyMaterialRepository;
import com.example.kofistackbe.repositories.ComparisonLikeRepository;
import com.example.kofistackbe.entities.ComparisonLikeEntity;
import com.example.kofistackbe.services.AiService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.dao.DataIntegrityViolationException;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import com.example.kofistackbe.dto.LikeRequest;
import com.example.kofistackbe.dto.TopAnswerDto;


@RestController
@RequestMapping("/comparison")
public class ComparisonController {

    private final ComparisonRepository comparisonRepository;
    private final ComparisonAnswerRepository answerRepository;
    private final ComparisonLikeRepository likeRepository;
    private final UserRepository userRepository;
    private final StudyMaterialRepository studyMaterialRepository;
    private final com.example.kofistackbe.config.FileStorageProperties fileStorageProperties;
    private final AiService aiService;

    public ComparisonController(ComparisonRepository comparisonRepository,
                               ComparisonAnswerRepository answerRepository,
                               ComparisonLikeRepository likeRepository,
                               UserRepository userRepository,
                               StudyMaterialRepository studyMaterialRepository,
                               com.example.kofistackbe.config.FileStorageProperties fileStorageProperties,
                               AiService aiService) {
        this.comparisonRepository = comparisonRepository;
        this.answerRepository = answerRepository;
        this.likeRepository = likeRepository;
        this.userRepository = userRepository;
        this.studyMaterialRepository = studyMaterialRepository;
        this.fileStorageProperties = fileStorageProperties;
        this.aiService = aiService;
    }

    @PostMapping("/generate")
    public ResponseEntity<?> generate(@RequestBody GenerateComparisonRequest req) {
        try {
            // Validate user and study material existence
            UserEntity user = userRepository.findById(req.idUser().intValue())
                    .orElseThrow(() -> new IllegalArgumentException("User not found"));
            StudyMaterialEntity material = studyMaterialRepository.findById(req.idStudyMaterial())
                    .orElseThrow(() -> new IllegalArgumentException("Study material not found"));

            // Load the actual study material file content
            java.nio.file.Path filePath = java.nio.file.Paths.get(fileStorageProperties.getUploadDir())
                    .resolve(material.getFilePath())
                    .normalize();
            String placeholderText = java.nio.file.Files.readString(filePath);

            List<String> generated = aiService.generateComparisons(placeholderText, req.numberOfComparisons());

            List<ComparisonEntity> saved = new java.util.ArrayList<>();
            java.util.Set<String> seen = new java.util.HashSet<>();
            for (String text : generated) {
                // Try to find existing comparison in DB
                ComparisonEntity existing = comparisonRepository.findByText(text).orElse(null);
                if (existing != null) {
                    saved.add(existing);
                    continue;
                }
                // Avoid duplicates within this request
                if (seen.contains(text)) {
                    continue;
                }
                seen.add(text);
                ComparisonEntity comp = new ComparisonEntity();
                comp.setIsComparison(true);
                comp.setText(text);
                saved.add(comparisonRepository.save(comp));
            }

            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.status(502).body(Map.of(
                    "error", "Comparison generation failed",
                    "message", e.getMessage()
            ));
        }
    }

    @PostMapping("/answer")
    public ResponseEntity<?> answer(@RequestBody AnswerRequest req) {
        try {
            UserEntity user = userRepository.findById(req.idUser().intValue())
                    .orElseThrow(() -> new IllegalArgumentException("User not found"));
            ComparisonEntity comparison = comparisonRepository.findById(req.idComparison())
                    .orElseThrow(() -> new IllegalArgumentException("Comparison not found"));

            // Score via AI (placeholder implementation)
            ScoreResult scoreResult = aiService.scoreAnswer(comparison.getText(), req.answerText());

            // Save answer entity only if score > 0
            if (scoreResult.percentScore() > 0) {
                ComparisonAnswerEntity answer = new ComparisonAnswerEntity();
                answer.setUser(user);
                answer.setComparison(comparison);
                answer.setText(req.answerText());
                answer.setScore(scoreResult.percentScore());
                answerRepository.save(answer);
            }

            AnswerResponse response = new AnswerResponse(
                    comparison,
                    scoreResult.shortText(),
                    scoreResult.goodThings(),
                    scoreResult.badThings()
            );
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.status(502).body(Map.of(
                    "error", "Answer processing failed",
                    "message", e.getMessage()
            ));
        }
    }

    @PostMapping("/like")
    public ResponseEntity<?> like(@RequestBody LikeRequest req,
                                  Authentication authentication) {
        try {
            UserEntity user = userRepository.findByEmail(authentication.getName());
            ComparisonAnswerEntity answer = answerRepository.findById(req.idComparisonAnswer())
                    .orElseThrow(() -> new IllegalArgumentException("Answer not found"));
            ComparisonLikeEntity like = new ComparisonLikeEntity();
            like.setUser(user);
            like.setComparisonAnswer(answer);
            likeRepository.save(like);
            return ResponseEntity.ok(Map.of("idUser", user.getId(), "idComparisonAnswer", answer.getId()));
        } catch (DataIntegrityViolationException e) {
            return ResponseEntity.status(409).body(Map.of("error", "Already liked"));
        } catch (Exception e) {
            return ResponseEntity.status(502).body(Map.of("error", "Like failed", "message", e.getMessage()));
        }
    }

    @GetMapping("/top")
    public ResponseEntity<?> top(@RequestParam Long idComparison,
                                 @RequestParam(required = false) Integer topCount,
                                 @RequestParam(required = false) Integer topPercent) {
        try {
            List<ComparisonAnswerEntity> answers = answerRepository.findAllByComparison_Id(idComparison);
            if (topPercent != null) {
                answers = answers.stream()
                        .filter(a -> a.getScore() != null && a.getScore() >= topPercent)
                        .collect(Collectors.toList());
            }
            answers.sort((a, b) -> {
                int cmp = Integer.compare(b.getScore() != null ? b.getScore() : 0,
                        a.getScore() != null ? a.getScore() : 0);
                if (cmp != 0) return cmp;
                long likesB = likeRepository.countByComparisonAnswer_Id(b.getId());
                long likesA = likeRepository.countByComparisonAnswer_Id(a.getId());
                return Long.compare(likesB, likesA);
            });
            if (topCount != null && topCount < answers.size()) {
                answers = answers.subList(0, topCount);
            }
            List<TopAnswerDto> result = answers.stream()
                    .map(a -> new TopAnswerDto(
                            a.getId(),
                            a.getUser() != null ? a.getUser().getId() : null,
                            a.getUser() != null ? a.getUser().getName() : null,
                            a.getUser() != null ? a.getUser().getSurname() : null,
                            a.getText(),
                            a.getScore(),
                            likeRepository.countByComparisonAnswer_Id(a.getId())
                    ))
                    .collect(Collectors.toList());
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.status(502).body(Map.of("error", "Top retrieval failed", "message", e.getMessage()));
        }
    }
}

