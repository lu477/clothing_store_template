package com.clothingstore.order.client;

import com.clothingstore.order.exception.NotFoundException;
import com.clothingstore.order.exception.ServiceUnavailableException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;

import java.util.UUID;

/**
 * HTTP client for the product-service.
 *
 * In a production system you would add Resilience4j circuit breakers here
 * so that a slow/down product-service doesn't cascade and bring down orders.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class ProductServiceClient {

    private final RestClient productServiceRestClient;

    public ProductInfo getProduct(UUID productId) {
        log.debug("Fetching product {} from product-service", productId);
        try {
            return productServiceRestClient.get()
                    .uri("/api/v1/products/{id}", productId)
                    .retrieve()
                    .onStatus(status -> status.value() == 404,
                            (req, res) -> {
                                throw new NotFoundException("Product not found: " + productId);
                            })
                    .body(ProductInfo.class);
        } catch (NotFoundException e) {
            throw e;
        } catch (ResourceAccessException e) {
            log.error("product-service is unreachable", e);
            throw new ServiceUnavailableException("Product service is currently unavailable");
        } catch (HttpClientErrorException e) {
            log.error("product-service returned {}: {}", e.getStatusCode(), e.getMessage());
            throw new ServiceUnavailableException("Failed to fetch product information");
        }
    }
}
