package com.clothingstore.order.controller;

import com.clothingstore.order.client.ProductInfo;
import com.clothingstore.order.client.ProductServiceClient;
import com.clothingstore.order.dto.CreateOrderRequest;
import com.clothingstore.order.dto.OrderItemRequest;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.kafka.test.context.EmbeddedKafka;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
@EmbeddedKafka(partitions = 1, topics = {"order.created", "order.cancelled"})
class OrderControllerTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("order_db")
            .withUsername("test")
            .withPassword("test");

    @DynamicPropertySource
    static void configure(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
        registry.add("spring.kafka.bootstrap-servers",
                () -> "localhost:${spring.embedded.kafka.brokers}");
        registry.add("product.service.url", () -> "http://localhost:9999");
    }

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;

    // Mock the HTTP call to product-service so tests don't need it running
    @MockBean ProductServiceClient productServiceClient;

    @Test
    void createOrder_validRequest_returnsCreated() throws Exception {
        UUID productId = UUID.randomUUID();
        UUID variantId = UUID.randomUUID();

        // Stub the product-service response
        var variant = new ProductInfo.VariantInfo(variantId, "TEE-W-M", "M", "White", 50, null);
        var product = new ProductInfo(productId, "Classic White Tee", new BigDecimal("29.99"), List.of(variant));
        when(productServiceClient.getProduct(any())).thenReturn(product);

        var request = new CreateOrderRequest(
                "customer@example.com",
                List.of(new OrderItemRequest(productId, variantId, 2)),
                "123 Main St",
                null
        );

        mockMvc.perform(post("/api/v1/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.customerEmail").value("customer@example.com"))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.totalAmount").value(59.98))
                .andExpect(jsonPath("$.items[0].productName").value("Classic White Tee"))
                .andExpect(jsonPath("$.items[0].quantity").value(2))
                .andExpect(jsonPath("$.items[0].lineTotal").value(59.98));
    }

    @Test
    void createOrder_invalidEmail_returns400() throws Exception {
        var body = """
                {"customerEmail":"not-an-email","items":[{"productId":"%s","variantId":"%s","quantity":1}]}
                """.formatted(UUID.randomUUID(), UUID.randomUUID());

        mockMvc.perform(post("/api/v1/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest());
    }

    @Test
    void getOrder_unknownId_returns404() throws Exception {
        mockMvc.perform(get("/api/v1/orders/00000000-0000-0000-0000-000000000000"))
                .andExpect(status().isNotFound());
    }
}
