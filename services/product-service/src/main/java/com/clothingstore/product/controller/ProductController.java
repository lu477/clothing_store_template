package com.clothingstore.product.controller;

import com.clothingstore.product.dto.*;
import com.clothingstore.product.service.ProductService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;

import com.clothingstore.product.dto.RelatedProductResponse;
import com.clothingstore.product.dto.SetRelatedProductsRequest;

@RestController
@RequestMapping("/api/v1/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;

    @Value("${storage.upload-dir:/app/uploads}")
    private String uploadDir;

    // GET /api/v1/products?category=t-shirts&search=classic&page=0&size=20
    @GetMapping
    public ResponseEntity<PageResponse<ProductResponse>> getProducts(
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(productService.getProducts(category, search, page, size));
    }

    // GET /api/v1/products/{id}
    @GetMapping("/{id}")
    public ResponseEntity<ProductResponse> getProduct(@PathVariable UUID id) {
        return ResponseEntity.ok(productService.getProduct(id));
    }

    // POST /api/v1/products
    @PostMapping
    public ResponseEntity<ProductResponse> createProduct(@Valid @RequestBody CreateProductRequest request) {
        ProductResponse product = productService.createProduct(request);
        return ResponseEntity
                .created(URI.create("/api/v1/products/" + product.id()))
                .body(product);
    }

    // PUT /api/v1/products/{id}  — partial update (only non-null fields are applied)
    @PutMapping("/{id}")
    public ResponseEntity<ProductResponse> updateProduct(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateProductRequest request
    ) {
        return ResponseEntity.ok(productService.updateProduct(id, request));
    }

    // DELETE /api/v1/products/{id}
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable UUID id) {
        productService.deleteProduct(id);
        return ResponseEntity.noContent().build();
    }

    // ── Variants ─────────────────────────────────────────────────────────────

    // GET /api/v1/products/{id}/variants
    @GetMapping("/{id}/variants")
    public ResponseEntity<List<ProductVariantResponse>> getVariants(@PathVariable UUID id) {
        return ResponseEntity.ok(productService.getVariants(id));
    }

    // POST /api/v1/products/{id}/variants
    @PostMapping("/{id}/variants")
    public ResponseEntity<ProductVariantResponse> createVariant(
            @PathVariable UUID id,
            @Valid @RequestBody CreateVariantRequest request
    ) {
        return ResponseEntity.status(201).body(productService.createVariant(id, request));
    }

    // PATCH /api/v1/products/variants/{variantId}/stock
    @PatchMapping("/variants/{variantId}/stock")
    public ResponseEntity<ProductVariantResponse> updateStock(
            @PathVariable UUID variantId,
            @Valid @RequestBody UpdateStockRequest request
    ) {
        return ResponseEntity.ok(productService.updateStock(variantId, request));
    }

    // ── Related products ──────────────────────────────────────────────────────

    // GET /api/v1/products/{id}/related
    @GetMapping("/{id}/related")
    public ResponseEntity<List<RelatedProductResponse>> getRelated(@PathVariable UUID id) {
        return ResponseEntity.ok(productService.getRelatedProducts(id));
    }

    // PUT /api/v1/products/{id}/related  — replaces the full related list
    @PutMapping("/{id}/related")
    public ResponseEntity<List<RelatedProductResponse>> setRelated(
            @PathVariable UUID id,
            @RequestBody SetRelatedProductsRequest request
    ) {
        return ResponseEntity.ok(productService.setRelatedProducts(id, request.relatedProductIds()));
    }

    // GET /api/v1/products/{id}/related/ids  — returns just the UUIDs (for admin pre-selection)
    @GetMapping("/{id}/related/ids")
    public ResponseEntity<List<UUID>> getRelatedIds(@PathVariable UUID id) {
        return ResponseEntity.ok(productService.getRelatedProductIds(id));
    }

    // ── Images ────────────────────────────────────────────────────────────────

    // POST /api/v1/products/{id}/images  (multipart/form-data, field "files")
    @PostMapping(value = "/{id}/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<List<ProductImageResponse>> uploadImages(
            @PathVariable UUID id,
            @RequestParam("files") List<MultipartFile> files
    ) {
        return ResponseEntity.ok(productService.uploadImages(id, files));
    }

    // DELETE /api/v1/products/images/{imageId}
    @DeleteMapping("/images/{imageId}")
    public ResponseEntity<Void> deleteImage(@PathVariable UUID imageId) {
        productService.deleteImage(imageId);
        return ResponseEntity.noContent().build();
    }

    // PATCH /api/v1/products/images/{imageId}/primary
    @PatchMapping("/images/{imageId}/primary")
    public ResponseEntity<List<ProductImageResponse>> setImagePrimary(@PathVariable UUID imageId) {
        return ResponseEntity.ok(productService.setImagePrimary(imageId));
    }

    // GET /api/v1/products/image-files/{filename}  — serves uploaded image files (public)
    @GetMapping("/image-files/{filename:.+}")
    public ResponseEntity<Resource> serveImage(@PathVariable String filename) throws IOException {
        Path file = Paths.get(uploadDir).resolve(filename).normalize();
        // Security: ensure the resolved path is still inside uploadDir
        if (!file.startsWith(Paths.get(uploadDir))) {
            return ResponseEntity.badRequest().build();
        }
        Resource resource = new UrlResource(file.toUri());
        if (!resource.exists() || !resource.isReadable()) {
            return ResponseEntity.notFound().build();
        }
        String contentType = Files.probeContentType(file);
        if (contentType == null) contentType = "application/octet-stream";
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CACHE_CONTROL, "public, max-age=31536000")
                .body(resource);
    }
}
