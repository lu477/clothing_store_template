package com.clothingstore.product.repository;

import com.clothingstore.product.dto.CategoryResponse;
import com.clothingstore.product.dto.CreateCategoryRequest;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static com.clothingstore.product.jooq.tables.Categories.CATEGORIES;

@Repository
@RequiredArgsConstructor
public class CategoryRepository {

    private final DSLContext dsl;

    public List<CategoryResponse> findAll() {
        return dsl.selectFrom(CATEGORIES)
                .orderBy(CATEGORIES.NAME.asc())
                .fetch(r -> new CategoryResponse(
                        r.getId(),
                        r.getName(),
                        r.getSlug(),
                        r.getParentId()
                ));
    }

    public Optional<CategoryResponse> findById(UUID id) {
        return dsl.selectFrom(CATEGORIES)
                .where(CATEGORIES.ID.eq(id))
                .fetchOptional(r -> new CategoryResponse(
                        r.getId(),
                        r.getName(),
                        r.getSlug(),
                        r.getParentId()
                ));
    }

    public boolean delete(UUID id) {
        return dsl.deleteFrom(CATEGORIES)
                .where(CATEGORIES.ID.eq(id))
                .execute() > 0;
    }

    public UUID create(CreateCategoryRequest req) {
        return dsl.insertInto(CATEGORIES)
                .set(CATEGORIES.ID, UUID.randomUUID())
                .set(CATEGORIES.NAME, req.name())
                .set(CATEGORIES.SLUG, req.slug())
                .set(CATEGORIES.PARENT_ID, req.parentId())
                .set(CATEGORIES.CREATED_AT, OffsetDateTime.now())
                .set(CATEGORIES.UPDATED_AT, OffsetDateTime.now())
                .returning(CATEGORIES.ID)
                .fetchOne(CATEGORIES.ID);
    }
}
