package com.clothingstore.user.dto;

/** Returned by /auth/register and /auth/login. */
public record AuthResponse(
        String token,
        UserResponse user
) {}
