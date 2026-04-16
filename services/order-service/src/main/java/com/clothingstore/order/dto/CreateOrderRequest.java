package com.clothingstore.order.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CreateOrderRequest(
        @NotBlank(message = "Customer email is required")
        @Email(message = "Must be a valid email address")
        String customerEmail,

        @NotNull
        @Size(min = 1, message = "Order must contain at least one item")
        @Valid
        List<OrderItemRequest> items,

        String shippingAddress,
        String notes
) {}
