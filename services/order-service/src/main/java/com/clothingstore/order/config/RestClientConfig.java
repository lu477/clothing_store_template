package com.clothingstore.order.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class RestClientConfig {

    /**
     * RestClient is Spring Boot 3.2's modern synchronous HTTP client.
     * It replaces RestTemplate with a cleaner, fluent API.
     */
    @Bean
    public RestClient productServiceRestClient(
            @Value("${product.service.url}") String productServiceUrl) {
        return RestClient.builder()
                .baseUrl(productServiceUrl)
                .build();
    }
}
