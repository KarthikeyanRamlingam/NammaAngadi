package com.example.shop;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryRepository categoryRepository;

    @GetMapping
    public List<Category> getAll() {
        return categoryRepository.findAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Category create(@Valid @RequestBody Category category) {
        category.setId(null);
        String base = Slugs.of(category.getSlug() != null && !category.getSlug().isBlank()
                ? category.getSlug() : category.getName());
        String slug = base;
        int n = 2;
        while (categoryRepository.existsBySlug(slug)) {
            slug = base + "-" + n++;
        }
        category.setSlug(slug);
        return categoryRepository.save(category);
    }
}