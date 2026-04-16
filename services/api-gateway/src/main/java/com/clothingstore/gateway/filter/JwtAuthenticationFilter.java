package com.clothingstore.gateway.filter;

import com.clothingstore.gateway.security.JwtService;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.util.List;

/**
 * Runs on every request before it is forwarded to a downstream service.
 *
 * Responsibilities:
 *   1. Skip public routes (no JWT needed).
 *   2. Reject requests without a valid JWT on protected routes.
 *   3. Enforce ADMIN role on write operations for products/categories.
 *   4. Forward user claims (id, email, role) as request headers so downstream
 *      services don't need to re-parse the token.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class JwtAuthenticationFilter implements GlobalFilter, Ordered {

    private final JwtService jwtService;

    // ── Public path prefixes (GET only unless listed separately) ─────────────

    private static final List<String> ALWAYS_PUBLIC = List.of(
            "/api/v1/auth/",       // register & login
            "/actuator/"           // health checks
    );

    private static final List<String> PUBLIC_GET_PREFIXES = List.of(
            "/api/v1/products",    // product browsing
            "/api/v1/categories"   // category listing
    );

    // ── Write paths that require ADMIN role ───────────────────────────────────

    private static final List<String> ADMIN_WRITE_PREFIXES = List.of(
            "/api/v1/products",
            "/api/v1/categories"
    );

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        ServerHttpRequest request = exchange.getRequest();
        String path   = request.getURI().getPath();
        HttpMethod method = request.getMethod();

        // Always allow OPTIONS (CORS preflight)
        if (HttpMethod.OPTIONS.equals(method)) {
            return chain.filter(exchange);
        }

        // Always-public paths need no token
        if (isAlwaysPublic(path)) {
            return chain.filter(exchange);
        }

        // Public GET paths need no token
        if (HttpMethod.GET.equals(method) && isPublicGetPath(path)) {
            return chain.filter(exchange);
        }

        // All other requests require a valid JWT
        String token = extractToken(request);
        if (token == null || !jwtService.isTokenValid(token)) {
            log.debug("Rejected unauthenticated request: {} {}", method, path);
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            return exchange.getResponse().setComplete();
        }

        Claims claims = jwtService.extractClaims(token);
        String role   = claims.get("role", String.class);

        // Admin-only write operations
        if (!HttpMethod.GET.equals(method) && isAdminWritePath(path)) {
            if (!"ADMIN".equals(role)) {
                log.debug("Rejected non-admin write on {}", path);
                exchange.getResponse().setStatusCode(HttpStatus.FORBIDDEN);
                return exchange.getResponse().setComplete();
            }
        }

        // Forward user context to downstream services as headers
        ServerHttpRequest mutated = request.mutate()
                .header("X-User-Id",    claims.getSubject())
                .header("X-User-Email", claims.get("email", String.class))
                .header("X-User-Role",  role)
                .build();

        log.debug("Forwarding {} {} as userId={} role={}", method, path, claims.getSubject(), role);
        return chain.filter(exchange.mutate().request(mutated).build());
    }

    @Override
    public int getOrder() {
        // Run before Spring Cloud Gateway's routing filter
        return -1;
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private String extractToken(ServerHttpRequest request) {
        String header = request.getHeaders().getFirst("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            return header.substring(7);
        }
        return null;
    }

    private boolean isAlwaysPublic(String path) {
        return ALWAYS_PUBLIC.stream().anyMatch(path::startsWith);
    }

    private boolean isPublicGetPath(String path) {
        return PUBLIC_GET_PREFIXES.stream().anyMatch(path::startsWith);
    }

    private boolean isAdminWritePath(String path) {
        return ADMIN_WRITE_PREFIXES.stream().anyMatch(path::startsWith);
    }
}
