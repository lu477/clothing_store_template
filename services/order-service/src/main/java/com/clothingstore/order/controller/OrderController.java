package com.clothingstore.order.controller;

import com.clothingstore.order.dto.CreateOrderRequest;
import com.clothingstore.order.dto.OrderResponse;
import com.clothingstore.order.dto.PageResponse;
import com.clothingstore.order.dto.UpdateStatusRequest;
import com.clothingstore.order.service.OrderService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    // POST /api/v1/orders
    @PostMapping
    public ResponseEntity<OrderResponse> createOrder(@Valid @RequestBody CreateOrderRequest request) {
        OrderResponse order = orderService.createOrder(request);
        return ResponseEntity
                .created(URI.create("/api/v1/orders/" + order.id()))
                .body(order);
    }

    // GET /api/v1/orders/{id}
    @GetMapping("/{id}")
    public ResponseEntity<OrderResponse> getOrder(@PathVariable UUID id) {
        return ResponseEntity.ok(orderService.getOrder(id));
    }

    // GET /api/v1/orders?email=customer@example.com
    @GetMapping
    public ResponseEntity<List<OrderResponse>> getOrdersByEmail(
            @RequestParam @Email String email) {
        return ResponseEntity.ok(orderService.getOrdersByEmail(email));
    }

    // PATCH /api/v1/orders/{id}/cancel
    @PatchMapping("/{id}/cancel")
    public ResponseEntity<OrderResponse> cancelOrder(@PathVariable UUID id) {
        return ResponseEntity.ok(orderService.cancelOrder(id));
    }

    // ── Admin endpoints ───────────────────────────────────────────────────────

    // GET /api/v1/orders/admin?status=PENDING&page=0&size=20
    @GetMapping("/admin")
    public ResponseEntity<PageResponse<OrderResponse>> getAllOrders(
            @RequestHeader(value = "X-User-Role", defaultValue = "") String role,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        if (!"ADMIN".equals(role)) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok(orderService.getAllOrders(status, page, size));
    }

    // PATCH /api/v1/orders/{id}/status
    @PatchMapping("/{id}/status")
    public ResponseEntity<OrderResponse> updateStatus(
            @RequestHeader(value = "X-User-Role", defaultValue = "") String role,
            @PathVariable UUID id,
            @Valid @RequestBody UpdateStatusRequest request
    ) {
        if (!"ADMIN".equals(role)) return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
        return ResponseEntity.ok(orderService.updateStatus(id, request.status()));
    }
}
