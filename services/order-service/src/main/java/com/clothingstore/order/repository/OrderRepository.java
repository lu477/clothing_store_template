package com.clothingstore.order.repository;

import com.clothingstore.order.client.ProductInfo.VariantInfo;
import com.clothingstore.order.dto.OrderItemResponse;
import com.clothingstore.order.dto.OrderResponse;
import lombok.RequiredArgsConstructor;
import org.jooq.DSLContext;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static com.clothingstore.order.jooq.tables.OrderItems.ORDER_ITEMS;
import static com.clothingstore.order.jooq.tables.Orders.ORDERS;

@Repository
@RequiredArgsConstructor
public class OrderRepository {

    private final DSLContext dsl;

    public Optional<OrderResponse> findById(UUID id) {
        return dsl.selectFrom(ORDERS)
                .where(ORDERS.ID.eq(id))
                .fetchOptional(o -> new OrderResponse(
                        o.getId(),
                        o.getCustomerEmail(),
                        o.getStatus(),
                        o.getTotalAmount(),
                        o.getShippingAddress(),
                        o.getNotes(),
                        findItemsByOrderId(id),
                        o.getCreatedAt(),
                        o.getUpdatedAt()
                ));
    }

    public int countAll(String status) {
        var query = dsl.selectCount().from(ORDERS);
        if (status != null && !status.isBlank()) query.where(ORDERS.STATUS.eq(status));
        Integer n = dsl.selectCount().from(ORDERS)
                .where(status != null && !status.isBlank() ? ORDERS.STATUS.eq(status) : org.jooq.impl.DSL.trueCondition())
                .fetchSingle(0, Integer.class);
        return n != null ? n : 0;
    }

    public List<OrderResponse> findAll(String status, int offset, int limit) {
        return dsl.selectFrom(ORDERS)
                .where(status != null && !status.isBlank() ? ORDERS.STATUS.eq(status) : org.jooq.impl.DSL.trueCondition())
                .orderBy(ORDERS.CREATED_AT.desc())
                .limit(limit).offset(offset)
                .fetch(o -> new OrderResponse(
                        o.getId(),
                        o.getCustomerEmail(),
                        o.getStatus(),
                        o.getTotalAmount(),
                        o.getShippingAddress(),
                        o.getNotes(),
                        findItemsByOrderId(o.getId()),
                        o.getCreatedAt(),
                        o.getUpdatedAt()
                ));
    }

    public List<OrderResponse> findByCustomerEmail(String email) {
        return dsl.selectFrom(ORDERS)
                .where(ORDERS.CUSTOMER_EMAIL.eq(email))
                .orderBy(ORDERS.CREATED_AT.desc())
                .fetch(o -> new OrderResponse(
                        o.getId(),
                        o.getCustomerEmail(),
                        o.getStatus(),
                        o.getTotalAmount(),
                        o.getShippingAddress(),
                        o.getNotes(),
                        findItemsByOrderId(o.getId()),
                        o.getCreatedAt(),
                        o.getUpdatedAt()
                ));
    }

    public UUID createOrder(String customerEmail, String status,
                            BigDecimal totalAmount, String shippingAddress, String notes) {
        return dsl.insertInto(ORDERS)
                .set(ORDERS.ID, UUID.randomUUID())
                .set(ORDERS.CUSTOMER_EMAIL, customerEmail)
                .set(ORDERS.STATUS, status)
                .set(ORDERS.TOTAL_AMOUNT, totalAmount)
                .set(ORDERS.SHIPPING_ADDRESS, shippingAddress)
                .set(ORDERS.NOTES, notes)
                .set(ORDERS.CREATED_AT, OffsetDateTime.now())
                .set(ORDERS.UPDATED_AT, OffsetDateTime.now())
                .returning(ORDERS.ID)
                .fetchOne(ORDERS.ID);
    }

    public void createOrderItem(UUID orderId, UUID productId, UUID variantId,
                                String productName, VariantInfo variant,
                                int quantity, BigDecimal unitPrice) {
        dsl.insertInto(ORDER_ITEMS)
                .set(ORDER_ITEMS.ID, UUID.randomUUID())
                .set(ORDER_ITEMS.ORDER_ID, orderId)
                .set(ORDER_ITEMS.PRODUCT_ID, productId)
                .set(ORDER_ITEMS.VARIANT_ID, variantId)
                .set(ORDER_ITEMS.PRODUCT_NAME, productName)
                .set(ORDER_ITEMS.SKU, variant.sku())
                .set(ORDER_ITEMS.SIZE, variant.size())
                .set(ORDER_ITEMS.COLOR, variant.color())
                .set(ORDER_ITEMS.QUANTITY, quantity)
                .set(ORDER_ITEMS.UNIT_PRICE, unitPrice)
                .execute();
    }

    public boolean updateStatus(UUID id, String newStatus) {
        return dsl.update(ORDERS)
                .set(ORDERS.STATUS, newStatus)
                .set(ORDERS.UPDATED_AT, OffsetDateTime.now())
                .where(ORDERS.ID.eq(id))
                .execute() > 0;
    }

    private List<OrderItemResponse> findItemsByOrderId(UUID orderId) {
        return dsl.selectFrom(ORDER_ITEMS)
                .where(ORDER_ITEMS.ORDER_ID.eq(orderId))
                .fetch(i -> new OrderItemResponse(
                        i.getId(),
                        i.getProductId(),
                        i.getVariantId(),
                        i.getProductName(),
                        i.getSku(),
                        i.getSize(),
                        i.getColor(),
                        i.getQuantity(),
                        i.getUnitPrice(),
                        i.getUnitPrice().multiply(BigDecimal.valueOf(i.getQuantity()))
                ));
    }
}
