package com.example.shop;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/catalog")
@RequiredArgsConstructor
public class CatalogController {
    private final CatalogService catalog;

    @GetMapping
    public List<CatalogService.Card> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) BigDecimal min,
            @RequestParam(required = false) BigDecimal max,
            @RequestParam(required = false) Integer rating,
            @RequestParam(defaultValue = "false") boolean inStock,
            @RequestParam(defaultValue = "false") boolean featured,
            @RequestParam(defaultValue = "featured") String sort,
            @RequestParam(defaultValue = "true") boolean grouped) {
        return catalog.list(q, category, min, max, rating, inStock, featured, sort, grouped);
    }

    @GetMapping("/{slug}")
    public CatalogService.Detail detail(@PathVariable String slug) {
        return catalog.get(slug);
    }
}
