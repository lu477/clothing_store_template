package com.clothingstore.user.repository;

import com.clothingstore.user.dto.UserResponse;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.Optional;
import java.util.UUID;

import static com.clothingstore.user.jooq.tables.Users.USERS;

@Repository
@RequiredArgsConstructor
public class UserRepository {

    private final DSLContext dsl;

    public boolean existsByEmail(String email) {
        return dsl.fetchExists(USERS, USERS.EMAIL.eq(email));
    }

    public UUID create(String email, String passwordHash, String firstName, String lastName, String role) {
        OffsetDateTime now = OffsetDateTime.now();
        return dsl.insertInto(USERS)
                .set(USERS.ID, UUID.randomUUID())
                .set(USERS.EMAIL, email)
                .set(USERS.PASSWORD_HASH, passwordHash)
                .set(USERS.FIRST_NAME, firstName)
                .set(USERS.LAST_NAME, lastName)
                .set(USERS.ROLE, role)
                .set(USERS.CREATED_AT, now)
                .set(USERS.UPDATED_AT, now)
                .returning(USERS.ID)
                .fetchOne(USERS.ID);
    }

    public Optional<UserResponse> findByEmail(String email) {
        return dsl.selectFrom(USERS)
                .where(USERS.EMAIL.eq(email))
                .fetchOptional(r -> new UserResponse(
                        r.getId(),
                        r.getEmail(),
                        r.getFirstName(),
                        r.getLastName(),
                        r.getRole(),
                        r.getCreatedAt()
                ));
    }

    /** Returns the raw password_hash for login verification — never expose this outside this class. */
    public Optional<String> findPasswordHashByEmail(String email) {
        return dsl.select(USERS.PASSWORD_HASH)
                .from(USERS)
                .where(USERS.EMAIL.eq(email))
                .fetchOptional(USERS.PASSWORD_HASH);
    }

    public Optional<UserResponse> findById(UUID id) {
        return dsl.selectFrom(USERS)
                .where(USERS.ID.eq(id))
                .fetchOptional(r -> new UserResponse(
                        r.getId(),
                        r.getEmail(),
                        r.getFirstName(),
                        r.getLastName(),
                        r.getRole(),
                        r.getCreatedAt()
                ));
    }
}
