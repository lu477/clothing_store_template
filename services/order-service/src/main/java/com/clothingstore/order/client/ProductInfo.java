package com.clothingstore.order.client;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

/**
 * Minimal view of a product as returned by product-service.
 * We only map the fields order-service actually needs.
 */
public record ProductInfo(
        UUID id,
        String name,
        BigDecimal basePrice,
        List<VariantInfo> variants
) {

    /**
     * Finds a variant by ID and returns it, or throws if not found.
     */
    public VariantInfo requireVariant(UUID variantId) {
        return variants.stream()
                .filter(v -> v.id().equals(variantId))
                .findFirst()
                .orElseThrow(() -> new com.clothingstore.order.exception.NotFoundException(
                        "Variant " + variantId + " not found for product " + id));
    }

    public record VariantInfo(
            UUID id,
            String sku,
            String size,
            String color,
            int stockQuantity,
            BigDecimal priceOverride   // null → use product's basePrice
    ) {
        /** Effective selling price — override if set, otherwise product base price. */
        public BigDecimal effectivePrice(BigDecimal basePrice) {
            return priceOverride != null ? priceOverride : basePrice;
        }
    }
}
