package com.clothingstore.order.service;

import com.clothingstore.order.client.ProductInfo;
import com.clothingstore.order.client.ProductServiceClient;
import com.clothingstore.order.domain.OrderStatus;
import com.clothingstore.order.dto.CreateOrderRequest;
import com.clothingstore.order.dto.OrderItemRequest;
import com.clothingstore.order.dto.OrderResponse;
import com.clothingstore.order.dto.PageResponse;
import com.clothingstore.order.event.OrderCancelledEvent;
import com.clothingstore.order.event.OrderCreatedEvent;
import com.clothingstore.order.event.OrderItemEvent;
import com.clothingstore.order.exception.InvalidOrderStateException;
import com.clothingstore.order.exception.NotFoundException;
import com.clothingstore.order.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderService {

    private final OrderRepository orderRepository;
    private final ProductServiceClient productServiceClient;
    private final OrderEventPublisher eventPublisher;

    @Transactional
    public OrderResponse createOrder(CreateOrderRequest request) {
        // 1. Validate every item against product-service and resolve prices
        List<ResolvedItem> resolvedItems = request.items().stream()
                .map(this::resolveItem)
                .toList();

        BigDecimal totalAmount = resolvedItems.stream()
                .map(ri -> ri.unitPrice().multiply(BigDecimal.valueOf(ri.quantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // 2. Persist the order
        UUID orderId = orderRepository.createOrder(
                request.customerEmail(),
                OrderStatus.PENDING.name(),
                totalAmount,
                request.shippingAddress(),
                request.notes()
        );

        // 3. Persist each line item
        for (ResolvedItem item : resolvedItems) {
            orderRepository.createOrderItem(
                    orderId, item.productId(), item.variantId(),
                    item.productName(), item.variant(), item.quantity(), item.unitPrice()
            );
        }

        OrderResponse order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found after creation: " + orderId));

        // 4. Publish event AFTER the transaction commits (event carries full snapshot)
        eventPublisher.publishOrderCreated(toCreatedEvent(order, resolvedItems));

        log.info("Order created — orderId={} customer={} total={}",
                orderId, request.customerEmail(), totalAmount);

        return order;
    }

    public OrderResponse getOrder(UUID id) {
        return orderRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Order not found: " + id));
    }

    public List<OrderResponse> getOrdersByEmail(String email) {
        return orderRepository.findByCustomerEmail(email);
    }

    public PageResponse<OrderResponse> getAllOrders(String status, int page, int size) {
        int offset = page * size;
        int total = orderRepository.countAll(status);
        List<OrderResponse> orders = orderRepository.findAll(status, offset, size);
        int totalPages = (int) Math.ceil((double) total / size);
        return new PageResponse<>(orders, page, size, total, totalPages);
    }

    @Transactional
    public OrderResponse updateStatus(UUID id, String newStatus) {
        // Validate the status value
        try {
            OrderStatus.valueOf(newStatus);
        } catch (IllegalArgumentException e) {
            throw new InvalidOrderStateException("Invalid status: " + newStatus);
        }
        boolean updated = orderRepository.updateStatus(id, newStatus);
        if (!updated) throw new NotFoundException("Order not found: " + id);
        return getOrder(id);
    }

    @Transactional
    public OrderResponse cancelOrder(UUID id) {
        OrderResponse order = getOrder(id);

        if (order.status().equals(OrderStatus.SHIPPED.name()) ||
                order.status().equals(OrderStatus.DELIVERED.name())) {
            throw new InvalidOrderStateException(
                    "Cannot cancel an order that is already " + order.status());
        }
        if (order.status().equals(OrderStatus.CANCELLED.name())) {
            throw new InvalidOrderStateException("Order is already cancelled");
        }

        orderRepository.updateStatus(id, OrderStatus.CANCELLED.name());

        eventPublisher.publishOrderCancelled(new OrderCancelledEvent(
                id, order.customerEmail(), OffsetDateTime.now()
        ));

        return getOrder(id);
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    /**
     * Calls product-service to validate the item and compute its price.
     */
    private ResolvedItem resolveItem(OrderItemRequest req) {
        ProductInfo product = productServiceClient.getProduct(req.productId());
        ProductInfo.VariantInfo variant = product.requireVariant(req.variantId());
        BigDecimal unitPrice = variant.effectivePrice(product.basePrice());
        return new ResolvedItem(req.productId(), req.variantId(), product.name(),
                variant, req.quantity(), unitPrice);
    }

    private OrderCreatedEvent toCreatedEvent(OrderResponse order, List<ResolvedItem> items) {
        List<OrderItemEvent> itemEvents = items.stream()
                .map(ri -> new OrderItemEvent(
                        ri.variantId(), ri.productName(),
                        ri.variant().sku(), ri.variant().size(), ri.variant().color(),
                        ri.quantity(), ri.unitPrice()
                ))
                .toList();
        return new OrderCreatedEvent(
                order.id(), order.customerEmail(), order.totalAmount(),
                order.shippingAddress(), itemEvents, order.createdAt()
        );
    }

    /** Internal value object — not exposed outside the service layer. */
    private record ResolvedItem(
            UUID productId,
            UUID variantId,
            String productName,
            ProductInfo.VariantInfo variant,
            int quantity,
            BigDecimal unitPrice
    ) {}
}
