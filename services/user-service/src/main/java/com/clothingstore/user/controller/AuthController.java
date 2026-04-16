package com.clothingstore.user.controller;

import com.clothingstore.user.dto.AuthResponse;
import com.clothingstore.user.dto.LoginRequest;
import com.clothingstore.user.dto.RegisterRequest;
import com.clothingstore.user.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;

    /**
     * Register a new customer account.
     * POST /api/v1/auth/register
     * Returns 201 with a JWT token and user details on success.
     */
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthResponse register(@Valid @RequestBody RegisterRequest request) {
        return userService.register(request);
    }

    /**
     * Authenticate an existing user.
     * POST /api/v1/auth/login
     * Returns 200 with a JWT token and user details on success.
     */
    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        return userService.login(request);
    }
}
