package com.clothingstore.user.service;

import com.clothingstore.user.domain.UserRole;
import com.clothingstore.user.dto.AuthResponse;
import com.clothingstore.user.dto.LoginRequest;
import com.clothingstore.user.dto.RegisterRequest;
import com.clothingstore.user.dto.UserResponse;
import com.clothingstore.user.exception.EmailAlreadyExistsException;
import com.clothingstore.user.exception.NotFoundException;
import com.clothingstore.user.repository.UserRepository;
import com.clothingstore.user.security.JwtService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthResponse register(RegisterRequest req) {
        if (userRepository.existsByEmail(req.email())) {
            throw new EmailAlreadyExistsException(req.email());
        }

        String hash = passwordEncoder.encode(req.password());
        UUID userId = userRepository.create(
                req.email(), hash, req.firstName(), req.lastName(),
                UserRole.CUSTOMER.name()
        );

        UserResponse user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalStateException("User not found after insert: " + userId));

        String token = jwtService.generateToken(userId, user.email(), user.role());
        log.debug("Registered new user: {}", user.email());
        return new AuthResponse(token, user);
    }

    public AuthResponse login(LoginRequest req) {
        String storedHash = userRepository.findPasswordHashByEmail(req.email())
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

        if (!passwordEncoder.matches(req.password(), storedHash)) {
            throw new BadCredentialsException("Invalid email or password");
        }

        UserResponse user = userRepository.findByEmail(req.email())
                .orElseThrow(() -> new NotFoundException("User not found: " + req.email()));

        String token = jwtService.generateToken(
                user.id(), user.email(), user.role()
        );
        log.debug("User logged in: {}", user.email());
        return new AuthResponse(token, user);
    }
}
