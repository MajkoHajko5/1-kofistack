package com.example.kofistackbe.controllers;



import com.example.kofistackbe.dto.ExistsResponse;
import com.example.kofistackbe.dto.LoginResponse;
import com.example.kofistackbe.dto.UserLogin;
import com.example.kofistackbe.dto.UserRegistration;
import com.example.kofistackbe.dto.UserResponse;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.example.kofistackbe.services.AuthService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.HttpHeaders;

@RequestMapping("/auth")
@RestController
public class AuthController {

    private final AuthService authenticationService;
    private final ObjectMapper objectMapper;

    public AuthController(AuthService authenticationService, ObjectMapper objectMapper) {
        this.authenticationService = authenticationService;
        this.objectMapper = objectMapper;
    }

    @PostMapping(value = "/signup", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<UserResponse> register(
            @RequestPart("request") String requestJson,
            @RequestPart(value = "image", required = false) MultipartFile image) throws JsonProcessingException {

        UserRegistration registerUserDto = objectMapper.readValue(requestJson, UserRegistration.class);
        return ResponseEntity.ok(authenticationService.signup(registerUserDto));
    }

    @PostMapping(value = "/signup", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<UserResponse> registerJson(@RequestBody UserRegistration registerUserDto) {
        return ResponseEntity.ok(authenticationService.signup(registerUserDto));
    }

    @PostMapping("/emailExists")
    public ResponseEntity<ExistsResponse> checkEmail(@RequestBody UserRegistration registerUserDto) {
        return ResponseEntity.ok(authenticationService.checkEmail(registerUserDto));
    }

    /*@GetMapping("/verifyVerificationCode/{email}/{code}")
    public ResponseEntity<Boolean> verifyVerificationCode(@PathVariable(value = "email") String email,
                                                          @PathVariable(value = "code") String code) {
        return ResponseEntity.ok(authenticationService.verifyCode(email, code, VerificationType.EMAIL_VERIFICATION));
    }

    @GetMapping("/verifyPasswordResetCode/{email}/{code}")
    public ResponseEntity<Boolean> verifyPasswordResetCode(@PathVariable(value = "email") String email,
                                                          @PathVariable(value = "code") String code) {
        return ResponseEntity.ok(authenticationService.verifyCode(email, code, VerificationType.PASSWORD_RESET));
    }

    @GetMapping("/requestPasswordReset/{email}")
    public ResponseEntity<Void> requestPasswordReset(@PathVariable(value = "email") String email) {
        authenticationService.requestPasswordReset(email);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/sendVerificationCode/{email}")
    public ResponseEntity<Void> sendVerificationCode(@PathVariable(value = "email") String email) {
        authenticationService.sendVerificationCode(email);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/resetPassword")
    public ResponseEntity<Void> resetPassword(@RequestBody PasswordResetRequest resetDto) {
        authenticationService.resetPassword(resetDto);
        return ResponseEntity.ok().build();
    }*/


    @PostMapping("/login")
    public ResponseEntity<LoginResponse> authenticate(@RequestBody UserLogin loginUserDto) {
        return ResponseEntity.ok(authenticationService.authenticate(loginUserDto));
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> currentUser(org.springframework.security.core.Authentication authentication) {
        return ResponseEntity.ok(authenticationService.currentUser(authentication));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        if (authorization != null && authorization.startsWith("Bearer ")) {
            authenticationService.logout(authorization.substring(7));
        }
        return ResponseEntity.noContent().build();
    }
}
