package com.clothingstore.product.repository;

import com.clothingstore.product.dto.*;
import java.math.BigDecimal;
import lombok.RequiredArgsConstructor;
import org.jooq.Condition;
import org.jooq.DSLContext;
import org.jooq.Field;
import org.jooq.impl.DSL;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.jooq.Table;
import org.jooq.impl.DSL;

import static com.clothingstore.product.jooq.tables.Categories.CATEGORIES;
import static com.clothingstore.product.jooq.tables.ProductImages.PRODUCT_IMAGES;
import static com.clothingstore.product.jooq.tables.ProductVariants.PRODUCT_VARIANTS;
import static com.clothingstore.product.jooq.tables.Products.PRODUCTS;

// Raw table/field references for the product_related join table (added after initial JOOQ codegen)


/**
 * All DB access for products goes through here.
 * JOOQ gives us compile-time type-safe SQL — if a column is renamed or removed
 * the generated code changes and this class fails to compile, not at runtime.
 */
@Repository
@RequiredArgsConstructor
public class ProductRepository {

    private final DSLContext dsl;

    // ── Queries ───────────────────────────────────────────────────────────────

    public int countAll(String categorySlug, String search) {
        List<Condition> conditions = buildConditions(categorySlug, search);
        Integer count = dsl.selectCount()
                .from(PRODUCTS)
                .leftJoin(CATEGORIES).on(PRODUCTS.CATEGORY_ID.eq(CATEGORIES.ID))
                .where(conditions)
                .fetchSingle(0, Integer.class);
        return count != null ? count : 0;
    }

    public List<ProductResponse> findAll(String categorySlug, String search, int offset, int limit) {
        List<Condition> conditions = buildConditions(categorySlug, search);

        // Alias for the primary image join so column names don't clash
        var img = PRODUCT_IMAGES.as("pi");

        return dsl.select(
                        PRODUCTS.ID, PRODUCTS.NAME, PRODUCTS.DESCRIPTION,
                        PRODUCTS.BASE_PRICE, PRODUCTS.CATEGORY_ID, PRODUCTS.IS_ACTIVE,
                        PRODUCTS.CREATED_AT, PRODUCTS.UPDATED_AT,
                        CATEGORIES.NAME.as("category_name"),
                        img.field(PRODUCT_IMAGES.ID).as("img_id"),
                        img.field(PRODUCT_IMAGES.URL).as("img_url"),
                        img.field(PRODUCT_IMAGES.ALT_TEXT).as("img_alt"),
                        img.field(PRODUCT_IMAGES.SORT_ORDER).as("img_sort")
                )
                .from(PRODUCTS)
                .leftJoin(CATEGORIES).on(PRODUCTS.CATEGORY_ID.eq(CATEGORIES.ID))
                .leftJoin(img).on(
                        img.field(PRODUCT_IMAGES.PRODUCT_ID).eq(PRODUCTS.ID)
                                .and(img.field(PRODUCT_IMAGES.IS_PRIMARY).isTrue())
                )
                .where(conditions)
                .orderBy(PRODUCTS.CREATED_AT.desc())
                .limit(limit).offset(offset)
                .fetch(r -> {
                    UUID imgId = r.get("img_id", UUID.class);
                    List<ProductImageResponse> images = imgId != null
                            ? List.of(new ProductImageResponse(
                                    imgId,
                                    r.get("img_url", String.class),
                                    r.get("img_alt", String.class),
                                    true,
                                    r.get("img_sort", Integer.class)
                              ))
                            : List.of();
                    return new ProductResponse(
                            r.get(PRODUCTS.ID),
                            r.get(PRODUCTS.NAME),
                            r.get(PRODUCTS.DESCRIPTION),
                            r.get(PRODUCTS.BASE_PRICE),
                            r.get(PRODUCTS.CATEGORY_ID),
                            r.get("category_name", String.class),
                            r.get(PRODUCTS.IS_ACTIVE),
                            List.of(),   // variants loaded separately to avoid N+1
                            images,
                            List.of(),   // related products not loaded in list view
                            r.get(PRODUCTS.CREATED_AT),
                            r.get(PRODUCTS.UPDATED_AT)
                    );
                });
    }

    public Optional<ProductResponse> findById(UUID id) {
        return dsl.select(
                        PRODUCTS.ID, PRODUCTS.NAME, PRODUCTS.DESCRIPTION,
                        PRODUCTS.BASE_PRICE, PRODUCTS.CATEGORY_ID, PRODUCTS.IS_ACTIVE,
                        PRODUCTS.CREATED_AT, PRODUCTS.UPDATED_AT,
                        CATEGORIES.NAME.as("category_name")
                )
                .from(PRODUCTS)
                .leftJoin(CATEGORIES).on(PRODUCTS.CATEGORY_ID.eq(CATEGORIES.ID))
                .where(PRODUCTS.ID.eq(id))
                .fetchOptional(r -> new ProductResponse(
                        r.get(PRODUCTS.ID),
                        r.get(PRODUCTS.NAME),
                        r.get(PRODUCTS.DESCRIPTION),
                        r.get(PRODUCTS.BASE_PRICE),
                        r.get(PRODUCTS.CATEGORY_ID),
                        r.get("category_name", String.class),
                        r.get(PRODUCTS.IS_ACTIVE),
                        findVariantsByProductId(id),
                        findImagesByProductId(id),
                        findRelatedProducts(id),
                        r.get(PRODUCTS.CREATED_AT),
                        r.get(PRODUCTS.UPDATED_AT)
                ));
    }

    // ── Commands ──────────────────────────────────────────────────────────────

    public UUID create(CreateProductRequest req) {
        return dsl.insertInto(PRODUCTS)
                .set(PRODUCTS.ID, UUID.randomUUID())
                .set(PRODUCTS.NAME, req.name())
                .set(PRODUCTS.DESCRIPTION, req.description())
                .set(PRODUCTS.BASE_PRICE, req.basePrice())
                .set(PRODUCTS.CATEGORY_ID, req.categoryId())
                .set(PRODUCTS.IS_ACTIVE, true)
                .set(PRODUCTS.CREATED_AT, OffsetDateTime.now())
                .set(PRODUCTS.UPDATED_AT, OffsetDateTime.now())
                .returning(PRODUCTS.ID)
                .fetchOne(PRODUCTS.ID);
    }

    public boolean update(UUID id, UpdateProductRequest req) {
        Map<Field<?>, Object> fields = new LinkedHashMap<>();
        fields.put(PRODUCTS.UPDATED_AT, OffsetDateTime.now());
        if (req.name() != null)        fields.put(PRODUCTS.NAME, req.name());
        if (req.description() != null) fields.put(PRODUCTS.DESCRIPTION, req.description());
        if (req.basePrice() != null)   fields.put(PRODUCTS.BASE_PRICE, req.basePrice());
        if (req.categoryId() != null)  fields.put(PRODUCTS.CATEGORY_ID, req.categoryId());
        if (req.isActive() != null)    fields.put(PRODUCTS.IS_ACTIVE, req.isActive());

        return dsl.update(PRODUCTS)
                .set(fields)
                .where(PRODUCTS.ID.eq(id))
                .execute() > 0;
    }

    public boolean delete(UUID id) {
        return dsl.deleteFrom(PRODUCTS)
                .where(PRODUCTS.ID.eq(id))
                .execute() > 0;
    }

    // ── Variants ──────────────────────────────────────────────────────────────

    public UUID createVariant(UUID productId, CreateVariantRequest req) {
        return dsl.insertInto(PRODUCT_VARIANTS)
                .set(PRODUCT_VARIANTS.ID, UUID.randomUUID())
                .set(PRODUCT_VARIANTS.PRODUCT_ID, productId)
                .set(PRODUCT_VARIANTS.SKU, req.sku())
                .set(PRODUCT_VARIANTS.SIZE, req.size())
                .set(PRODUCT_VARIANTS.COLOR, req.color())
                .set(PRODUCT_VARIANTS.STOCK_QUANTITY, req.stockQuantity())
                .set(PRODUCT_VARIANTS.PRICE_OVERRIDE, req.priceOverride())
                .set(PRODUCT_VARIANTS.CREATED_AT, OffsetDateTime.now())
                .set(PRODUCT_VARIANTS.UPDATED_AT, OffsetDateTime.now())
                .returning(PRODUCT_VARIANTS.ID)
                .fetchOne(PRODUCT_VARIANTS.ID);
    }

    public boolean updateStock(UUID variantId, int quantity) {
        return dsl.update(PRODUCT_VARIANTS)
                .set(PRODUCT_VARIANTS.STOCK_QUANTITY, quantity)
                .set(PRODUCT_VARIANTS.UPDATED_AT, OffsetDateTime.now())
                .where(PRODUCT_VARIANTS.ID.eq(variantId))
                .execute() > 0;
    }

    public List<ProductVariantResponse> findVariantsByProductId(UUID productId) {
        return dsl.selectFrom(PRODUCT_VARIANTS)
                .where(PRODUCT_VARIANTS.PRODUCT_ID.eq(productId))
                .fetch(r -> new ProductVariantResponse(
                        r.getId(),
                        r.getSku(),
                        r.getSize(),
                        r.getColor(),
                        r.getStockQuantity(),
                        r.getPriceOverride()
                ));
    }

    public Optional<ProductVariantResponse> findVariantById(UUID id) {
        return dsl.selectFrom(PRODUCT_VARIANTS)
                .where(PRODUCT_VARIANTS.ID.eq(id))
                .fetchOptional(r -> new ProductVariantResponse(
                        r.getId(),
                        r.getSku(),
                        r.getSize(),
                        r.getColor(),
                        r.getStockQuantity(),
                        r.getPriceOverride()
                ));
    }

    public List<ProductImageResponse> findImagesByProductId(UUID productId) {
        return dsl.selectFrom(PRODUCT_IMAGES)
                .where(PRODUCT_IMAGES.PRODUCT_ID.eq(productId))
                .orderBy(PRODUCT_IMAGES.SORT_ORDER.asc())
                .fetch(r -> new ProductImageResponse(
                        r.getId(),
                        r.getUrl(),
                        r.getAltText(),
                        r.getIsPrimary(),
                        r.getSortOrder()
                ));
    }

    // ── Images ────────────────────────────────────────────────────────────────

    public UUID createImage(UUID productId, String url, String altText, boolean isPrimary, int sortOrder) {
        return dsl.insertInto(PRODUCT_IMAGES)
                .set(PRODUCT_IMAGES.ID, UUID.randomUUID())
                .set(PRODUCT_IMAGES.PRODUCT_ID, productId)
                .set(PRODUCT_IMAGES.URL, url)
                .set(PRODUCT_IMAGES.ALT_TEXT, altText)
                .set(PRODUCT_IMAGES.IS_PRIMARY, isPrimary)
                .set(PRODUCT_IMAGES.SORT_ORDER, sortOrder)
                .returning(PRODUCT_IMAGES.ID)
                .fetchOne(PRODUCT_IMAGES.ID);
    }

    public Optional<ProductImageResponse> findImageById(UUID imageId) {
        return dsl.selectFrom(PRODUCT_IMAGES)
                .where(PRODUCT_IMAGES.ID.eq(imageId))
                .fetchOptional(r -> new ProductImageResponse(
                        r.getId(), r.getUrl(), r.getAltText(), r.getIsPrimary(), r.getSortOrder()
                ));
    }

    public Optional<UUID> findProductIdByImageId(UUID imageId) {
        return dsl.select(PRODUCT_IMAGES.PRODUCT_ID)
                .from(PRODUCT_IMAGES)
                .where(PRODUCT_IMAGES.ID.eq(imageId))
                .fetchOptional(PRODUCT_IMAGES.PRODUCT_ID);
    }

    public boolean deleteImage(UUID imageId) {
        return dsl.deleteFrom(PRODUCT_IMAGES)
                .where(PRODUCT_IMAGES.ID.eq(imageId))
                .execute() > 0;
    }

    @Transactional
    public void setImagePrimary(UUID imageId, UUID productId) {
        dsl.update(PRODUCT_IMAGES)
                .set(PRODUCT_IMAGES.IS_PRIMARY, false)
                .where(PRODUCT_IMAGES.PRODUCT_ID.eq(productId))
                .execute();
        dsl.update(PRODUCT_IMAGES)
                .set(PRODUCT_IMAGES.IS_PRIMARY, true)
                .where(PRODUCT_IMAGES.ID.eq(imageId))
                .execute();
    }

    public int countImagesByProductId(UUID productId) {
        return dsl.fetchCount(PRODUCT_IMAGES, PRODUCT_IMAGES.PRODUCT_ID.eq(productId));
    }

    // ── Related products ──────────────────────────────────────────────────────

    public List<RelatedProductResponse> findRelatedProducts(UUID productId) {
        // Fetch products linked in EITHER direction (source or target) in product_related
        var pi = PRODUCT_IMAGES.as("rpi");
        return dsl.select(
                        PRODUCTS.ID, PRODUCTS.NAME, PRODUCTS.BASE_PRICE,
                        pi.field(PRODUCT_IMAGES.URL).as("primary_image_url")
                )
                .from(PRODUCTS)
                .leftJoin(pi).on(
                        pi.field(PRODUCT_IMAGES.PRODUCT_ID).eq(PRODUCTS.ID)
                                .and(pi.field(PRODUCT_IMAGES.IS_PRIMARY).isTrue())
                )
                .where(
                        PRODUCTS.IS_ACTIVE.isTrue().and(
                                PRODUCTS.ID.in(
                                        dsl.select(DSL.field("related_product_id", UUID.class))
                                                .from(DSL.table("product_related"))
                                                .where(DSL.field("product_id", UUID.class).eq(productId))
                                ).or(
                                        PRODUCTS.ID.in(
                                                dsl.select(DSL.field("product_id", UUID.class))
                                                        .from(DSL.table("product_related"))
                                                        .where(DSL.field("related_product_id", UUID.class).eq(productId))
                                        )
                                )
                        )
                )
                .fetch(r -> new RelatedProductResponse(
                        r.get(PRODUCTS.ID),
                        r.get(PRODUCTS.NAME),
                        r.get(PRODUCTS.BASE_PRICE),
                        r.get("primary_image_url", String.class)
                ));
    }

    @Transactional
    public void setRelatedProducts(UUID productId, List<UUID> relatedIds) {
        // Remove all existing directed links FROM this product
        dsl.execute("DELETE FROM product_related WHERE product_id = ?", productId);
        if (relatedIds == null || relatedIds.isEmpty()) return;
        for (UUID relatedId : relatedIds) {
            if (relatedId.equals(productId)) continue;
            dsl.execute(
                    "INSERT INTO product_related (product_id, related_product_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
                    productId, relatedId
            );
        }
    }

    public List<UUID> findRelatedProductIds(UUID productId) {
        return dsl.select(DSL.field("related_product_id", UUID.class))
                .from(DSL.table("product_related"))
                .where(DSL.field("product_id", UUID.class).eq(productId))
                .fetch(r -> r.get(DSL.field("related_product_id", UUID.class)));
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private List<Condition> buildConditions(String categorySlug, String search) {
        List<Condition> conditions = new ArrayList<>();
        conditions.add(PRODUCTS.IS_ACTIVE.isTrue());
        if (categorySlug != null && !categorySlug.isBlank()) {
            conditions.add(CATEGORIES.SLUG.eq(categorySlug));
        }
        if (search != null && !search.isBlank()) {
            conditions.add(PRODUCTS.NAME.containsIgnoreCase(search));
        }
        return conditions;
    }
}
