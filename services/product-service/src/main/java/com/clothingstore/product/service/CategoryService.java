package com.clothingstore.product.service;

import com.clothingstore.product.dto.CategoryResponse;
import com.clothingstore.product.dto.CreateCategoryRequest;
import com.clothingstore.product.exception.NotFoundException;
import com.clothingstore.product.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public List<CategoryResponse> getAll() {
        return categoryRepository.findAll();
    }

    @Transactional
    public void delete(UUID id) {
        boolean deleted = categoryRepository.delete(id);
        if (!deleted) throw new NotFoundException("Category not found: " + id);
    }

    @Transactional
    public CategoryResponse create(CreateCategoryRequest request) {
        UUID id = categoryRepository.create(request);
        return categoryRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Category not found after creation"));
    }
}
