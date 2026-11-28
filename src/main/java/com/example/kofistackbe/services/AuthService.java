package com.example.kofistackbe.services;


import com.example.kofistackbe.dto.ExistsResponse;
import com.example.kofistackbe.dto.LoginResponse;
import com.example.kofistackbe.dto.UserLogin;
import com.example.kofistackbe.dto.UserRegistration;
import com.example.kofistackbe.dto.UserResponse;
import com.example.kofistackbe.entities.UserEntity;
import com.example.kofistackbe.repositories.UserRepository;
import jakarta.transaction.Transactional;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.security.core.Authentication;

import java.time.LocalDate;

@Service
public class AuthService {

    private final PasswordEncoder passwordEncoder;
    private final UserRepository userRepository;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository,
                       AuthenticationManager authenticationManager,
                       PasswordEncoder passwordEncoder,
                       JwtService jwtService) {
        this.userRepository = userRepository;
        this.authenticationManager = authenticationManager;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }
    @Transactional
    public UserResponse signup(UserRegistration request) {
        String email = request == null ? "" : normalizeEmail(request.email());
        validateRegistration(request, email);

        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new IllegalArgumentException("Email is already registered");
        }

        UserEntity user = new UserEntity();
        user.setName(request.name().trim());
        user.setSurname(request.surname() == null ? null : request.surname().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setDateRegistered(LocalDate.now());

        return toResponse(userRepository.save(user));
    }

    public ExistsResponse checkEmail(UserRegistration request) {
        return new ExistsResponse(userRepository.existsByEmailIgnoreCase(normalizeEmail(request.email())));
    }

    public LoginResponse authenticate(UserLogin request) {
        String email = normalizeEmail(request.email());
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, request.password())
        );

        UserEntity user = userRepository.findByEmail(email);
        String token = jwtService.generateToken(
                new org.springframework.security.core.userdetails.User(
                        user.getEmail(), user.getPassword(),
                        java.util.List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_USER"))
                ),
                user.getId()
        );
        return new LoginResponse(token, jwtService.getExpirationTime());
    }

    public UserResponse currentUser(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new org.springframework.security.authentication.AuthenticationCredentialsNotFoundException("Authentication required");
        }
        UserEntity user = userRepository.findByEmail(authentication.getName());
        if (user == null) {
            throw new org.springframework.security.core.userdetails.UsernameNotFoundException("User not found");
        }
        return toResponse(user);
    }

    public void logout(String token) {
        jwtService.revokeToken(token);
    }

    private void validateRegistration(UserRegistration request, String email) {
        if (request == null || request.name() == null || request.name().isBlank()
                || email.isBlank() || request.password() == null || request.password().length() < 8) {
            throw new IllegalArgumentException("Name, valid email and password of at least 8 characters are required");
        }
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(java.util.Locale.ROOT);
    }

    private UserResponse toResponse(UserEntity user) {
        return new UserResponse(user.getId(), user.getName(), user.getSurname(), user.getEmail(), user.getDateRegistered());
    }

}
