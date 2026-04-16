package com.clothingstore.user.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

/** Safe user representation — never includes the password hash. */
public record UserResponse(
        UUID id,
        String email,
        String firstName,
        String lastName,
        String role,
        OffsetDateTime createdAt
) {}
