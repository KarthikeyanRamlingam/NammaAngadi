package com.example.shop;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    @GetMapping
    public List<Product> getAll() {
        return productRepository.findAll();
    }

    @GetMapping("/{id}")
    public Product getOne(@PathVariable Long id) {
        return productRepository.findById(id)
                                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
    }

        @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Product create(@Valid @RequestBody Product product) {
        product.setId(null);
        product.setSlug(uniqueSlug(product.getSlug(), product.getName()));
        if (product.getCreatedAt() == null) {
            product.setCreatedAt(java.time.Instant.now());
        }
        if (product.getCategory() != null) {
            Long categoryId = product.getCategory().getId();
            Category category = categoryRepository.findById(categoryId)
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + categoryId));
            product.setCategory(category);
        }
        return productRepository.save(product);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        productRepository.deleteById(id);
    }
    @PutMapping("/{id}")
    public Product update(@PathVariable Long id, @Valid @RequestBody Product body) {
        Product product = getOne(id);
        product.setName(body.getName());
        product.setDescription(body.getDescription());
        product.setPrice(body.getPrice());
        product.setStock(body.getStock());
        product.setDescription(body.getDescription());
        product.setStory(body.getStory());
        product.setCompareAtPrice(body.getCompareAtPrice());
        product.setSku(body.getSku());
        product.setUnit(body.getUnit());
        product.setOrigin(body.getOrigin());
        product.setImageUrl(body.getImageUrl());
        product.setImages(body.getImages());
        product.setImageAlt(body.getImageAlt());
        product.setVariantGroup(body.getVariantGroup());
        product.setVariantLabel(body.getVariantLabel());
        product.setFeatured(body.getFeatured());
        product.setRating(body.getRating());
        product.setReviewCount(body.getReviewCount());
        if (product.getSlug() == null || product.getSlug().isBlank()) {
            product.setSlug(uniqueSlug(null, product.getName()));
        }
        if (body.getCategory() != null) {
            Long categoryId = body.getCategory().getId();
            product.setCategory(categoryRepository.findById(categoryId)
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + categoryId)));
        }
        return productRepository.save(product);
    }

    private String uniqueSlug(String requested, String name) {
        String base = Slugs.of(requested != null && !requested.isBlank() ? requested : name);
        String slug = base;
        int n = 2;
        while (productRepository.existsBySlug(slug)) {
            slug = base + "-" + n++;
        }
        return slug;
    }
}