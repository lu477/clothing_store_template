package com.clothingstore.product.service;

import com.clothingstore.product.dto.*;
import com.clothingstore.product.exception.NotFoundException;
import com.clothingstore.product.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.clothingstore.product.dto.RelatedProductResponse;

/**
 * Business logic layer.
 * Controllers call this; this calls the repository.
 * Keeping them separate means we can unit-test business rules without HTTP.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ProductService {

    private final ProductRepository productRepository;

    @Value("${storage.upload-dir:/app/uploads}")
    private String uploadDir;

    @Value("${storage.base-url:http://localhost:8080}")
    private String baseUrl;

    public PageResponse<ProductResponse> getProducts(String category, String search, int page, int size) {
        int offset = page * size;
        long total = productRepository.countAll(category, search);
        List<ProductResponse> products = productRepository.findAll(category, search, offset, size);
        int totalPages = (int) Math.ceil((double) total / size);
        return new PageResponse<>(products, page, size, total, totalPages);
    }

    public ProductResponse getProduct(UUID id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Product not found: " + id));
    }

    @Transactional
    public ProductResponse createProduct(CreateProductRequest request) {
        UUID id = productRepository.create(request);
        return getProduct(id);
    }

    @Transactional
    public ProductResponse updateProduct(UUID id, UpdateProductRequest request) {
        boolean updated = productRepository.update(id, request);
        if (!updated) throw new NotFoundException("Product not found: " + id);
        return getProduct(id);
    }

    @Transactional
    public void deleteProduct(UUID id) {
        boolean deleted = productRepository.delete(id);
        if (!deleted) throw new NotFoundException("Product not found: " + id);
    }

    public List<ProductVariantResponse> getVariants(UUID productId) {
        getProduct(productId); // validates the product exists first
        return productRepository.findVariantsByProductId(productId);
    }

    @Transactional
    public ProductVariantResponse createVariant(UUID productId, CreateVariantRequest request) {
        getProduct(productId); // validates the product exists first
        UUID variantId = productRepository.createVariant(productId, request);
        return productRepository.findVariantById(variantId)
                .orElseThrow(() -> new NotFoundException("Variant not found after creation: " + variantId));
    }

    @Transactional
    public ProductVariantResponse updateStock(UUID variantId, UpdateStockRequest request) {
        boolean updated = productRepository.updateStock(variantId, request.quantity());
        if (!updated) throw new NotFoundException("Variant not found: " + variantId);
        return productRepository.findVariantById(variantId)
                .orElseThrow(() -> new NotFoundException("Variant not found: " + variantId));
    }

    // ── Related products ──────────────────────────────────────────────────────

    public List<RelatedProductResponse> getRelatedProducts(UUID productId) {
        getProduct(productId); // validates exists
        return productRepository.findRelatedProducts(productId);
    }

    @Transactional
    public List<RelatedProductResponse> setRelatedProducts(UUID productId, List<UUID> relatedIds) {
        getProduct(productId); // validates exists
        productRepository.setRelatedProducts(productId, relatedIds);
        return productRepository.findRelatedProducts(productId);
    }

    public List<UUID> getRelatedProductIds(UUID productId) {
        getProduct(productId);
        return productRepository.findRelatedProductIds(productId);
    }

    // ── Images ────────────────────────────────────────────────────────────────

    @Transactional
    public List<ProductImageResponse> uploadImages(UUID productId, List<MultipartFile> files) {
        getProduct(productId); // validate exists

        Path uploadPath = Paths.get(uploadDir);
        try {
            Files.createDirectories(uploadPath);
        } catch (IOException e) {
            throw new RuntimeException("Could not create upload directory", e);
        }

        int currentCount = productRepository.countImagesByProductId(productId);
        boolean isFirstBatch = currentCount == 0;
        List<ProductImageResponse> created = new ArrayList<>();

        for (int i = 0; i < files.size(); i++) {
            MultipartFile file = files.get(i);
            String original = file.getOriginalFilename();
            String ext = (original != null && original.contains("."))
                    ? original.substring(original.lastIndexOf('.')).toLowerCase()
                    : ".jpg";

            String baseFilename = UUID.randomUUID().toString();
            Path tempPath = uploadPath.resolve(baseFilename + ext);

            try {
                Files.copy(file.getInputStream(), tempPath, StandardCopyOption.REPLACE_EXISTING);
            } catch (IOException e) {
                throw new RuntimeException("Failed to save file: " + original, e);
            }

            // Convert HEIC/HEIF to JPEG for browser compatibility
            Path finalPath = tempPath;
            String finalFilename = baseFilename + ext;
            if (ext.equals(".heic") || ext.equals(".heif")) {
                String jpegFilename = baseFilename + ".jpg";
                Path jpegPath = uploadPath.resolve(jpegFilename);
                try {
                    Process proc = new ProcessBuilder("heif-convert", tempPath.toString(), jpegPath.toString())
                            .redirectErrorStream(true)
                            .start();
                    try (InputStream out = proc.getInputStream()) { out.transferTo(OutputStream.nullOutputStream()); }
                    int exitCode = proc.waitFor();
                    if (exitCode == 0 && Files.exists(jpegPath)) {
                        Files.deleteIfExists(tempPath);
                        finalPath = jpegPath;
                        finalFilename = jpegFilename;
                    }
                    // If conversion fails, keep the original HEIC — browser may still handle it
                } catch (Exception e) {
                    log.warn("HEIC conversion failed for {}: {}", original, e.getMessage());
                }
            }

            boolean isPrimary = isFirstBatch && i == 0;
            String url = baseUrl + "/api/v1/products/image-files/" + finalFilename;
            UUID imageId = productRepository.createImage(productId, url, original, isPrimary, currentCount + i);
            productRepository.findImageById(imageId).ifPresent(created::add);
        }

        return created;
    }

    @Transactional
    public void deleteImage(UUID imageId) {
        ProductImageResponse img = productRepository.findImageById(imageId)
                .orElseThrow(() -> new NotFoundException("Image not found: " + imageId));

        String url = img.url();
        String filename = url.substring(url.lastIndexOf('/') + 1);
        try {
            Files.deleteIfExists(Paths.get(uploadDir, filename));
        } catch (IOException e) {
            log.warn("Could not delete image file from disk: {}", filename);
        }

        productRepository.deleteImage(imageId);
    }

    @Transactional
    public List<ProductImageResponse> setImagePrimary(UUID imageId) {
        UUID productId = productRepository.findProductIdByImageId(imageId)
                .orElseThrow(() -> new NotFoundException("Image not found: " + imageId));
        productRepository.setImagePrimary(imageId, productId);
        return productRepository.findImagesByProductId(productId);
    }
}
