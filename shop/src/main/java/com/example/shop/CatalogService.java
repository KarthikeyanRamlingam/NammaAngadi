package com.example.shop;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import lombok.RequiredArgsConstructor;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class CatalogService {
    private final ProductRepository products;

    public record Card(
            Long id,
            String slug,
            String name,
            String variantLabel,
            String variantGroup,
            String description,
            String story,
            BigDecimal price,
            BigDecimal compareAtPrice,
            int stock,
            String unit,
            String imageUrl,
            String images,
            String imageAlt,
            String category,
            String categorySlug,
            Long categoryId,
            BigDecimal rating,
            int reviewCount,
            String sku,
            String origin,
            boolean featured,
            BigDecimal fromPrice,
            int variantCount) {}

    public record Detail(Card product, List<Card> variants) {}

    public List<Card> list(String q, String category, BigDecimal min, BigDecimal max, Integer rating,
                           boolean inStock, boolean featured, String sort, boolean grouped) {
        List<Product> matched = products.findAll().stream()
                .filter(p -> matches(p, q, category, min, max, rating, inStock))
                .toList();
        if (!grouped) {
            return sortProducts(matched, sort).stream().map(p -> card(p, p.getPrice(), 1)).toList();
        }

        Map<String, List<Product>> groups = new LinkedHashMap<>();
        for (Product p : matched) {
            groups.computeIfAbsent(groupKey(p), k -> new ArrayList<>()).add(p);
        }
        List<List<Product>> families = new ArrayList<>();
        for (List<Product> members : groups.values()) {
            if (featured && members.stream().noneMatch(p -> Boolean.TRUE.equals(p.getFeatured()))) continue;
            members.sort(Comparator.comparing(this::price));
            families.add(members);
        }
        families.sort(familyComparator(sort));
        return families.stream().map(this::representative).toList();
    }

    public Detail get(String key) {
        Product product = find(key).orElseThrow(() -> new ResourceNotFoundException("Product not found"));
        List<Product> family = familyOf(product);
        int count = family.size();
        BigDecimal from = family.stream().map(this::price).min(BigDecimal::compareTo).orElse(price(product));
        List<Card> variants = family.stream().map(p -> card(p, from, count)).toList();
        Card selected = variants.stream()
                .filter(c -> c.id().equals(product.getId()))
                .findFirst()
                .orElseThrow();
        return new Detail(selected, variants);
    }

    public Card cardFor(Product product) {
        List<Product> family = familyOf(product);
        BigDecimal from = family.stream().map(this::price).min(BigDecimal::compareTo).orElse(price(product));
        return card(product, from, family.size());
    }

    private Card representative(List<Product> members) {
        Product rep = members.stream()
                .filter(p -> Boolean.TRUE.equals(p.getFeatured()) && stock(p) > 0)
                .min(Comparator.comparing(this::price))
                .orElseGet(() -> members.stream()
                        .filter(p -> stock(p) > 0)
                        .min(Comparator.comparing(this::price))
                        .orElse(members.get(0)));
        BigDecimal from = members.stream().map(this::price).min(BigDecimal::compareTo).orElse(price(rep));
        return card(rep, from, members.size());
    }

    private List<Product> familyOf(Product product) {
        String group = product.getVariantGroup();
        List<Product> family = (group == null || group.isBlank())
                ? new ArrayList<>(List.of(product))
                : new ArrayList<>(products.findByVariantGroup(group));
        if (family.isEmpty()) family.add(product);
        family.sort(Comparator.comparing(this::price));
        return family;
    }

    private Optional<Product> find(String key) {
        Optional<Product> bySlug = products.findBySlug(key);
        if (bySlug.isPresent()) return bySlug;
        if (key != null && key.chars().allMatch(Character::isDigit)) {
            return products.findById(Long.parseLong(key));
        }
        return Optional.empty();
    }

    private Card card(Product p, BigDecimal from, int count) {
        Category category = p.getCategory();
        return new Card(
                p.getId(),
                p.getSlug(),
                p.getName(),
                p.getVariantLabel(),
                p.getVariantGroup(),
                p.getDescription(),
                p.getStory(),
                price(p),
                p.getCompareAtPrice(),
                stock(p),
                p.getUnit(),
                p.getImageUrl(),
                p.getImages(),
                p.getImageAlt(),
                category == null ? null : category.getName(),
                category == null ? null : category.getSlug(),
                category == null ? null : category.getId(),
                p.getRating(),
                p.getReviewCount() == null ? 0 : p.getReviewCount(),
                p.getSku(),
                p.getOrigin(),
                Boolean.TRUE.equals(p.getFeatured()),
                from,
                count);
    }

    private boolean matches(Product p, String q, String category, BigDecimal min, BigDecimal max,
                            Integer rating, boolean inStock) {
        if (inStock && stock(p) <= 0) return false;
        if (min != null && price(p).compareTo(min) < 0) return false;
        if (max != null && price(p).compareTo(max) > 0) return false;
        if (rating != null && (p.getRating() == null || p.getRating().compareTo(BigDecimal.valueOf(rating)) < 0)) {
            return false;
        }
        if (!categoryMatch(p, category)) return false;
        return queryMatch(p, q);
    }

    private boolean categoryMatch(Product p, String filter) {
        if (filter == null || filter.isBlank()) return true;
        if (p.getCategory() == null) return false;
        if (filter.startsWith("id:")) {
            return filter.substring(3).equals(String.valueOf(p.getCategory().getId()));
        }
        String slug = p.getCategory().getSlug();
        return filter.equalsIgnoreCase(slug) || filter.equalsIgnoreCase(p.getCategory().getName());
    }

    private boolean queryMatch(Product p, String q) {
        if (q == null || q.isBlank()) return true;
        String needle = q.toLowerCase(Locale.ROOT);
        return contains(p.getName(), needle)
                || contains(p.getDescription(), needle)
                || contains(p.getOrigin(), needle)
                || contains(p.getSku(), needle)
                || contains(p.getVariantLabel(), needle)
                || (p.getCategory() != null && contains(p.getCategory().getName(), needle));
    }

    private boolean contains(String value, String needle) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(needle);
    }

    private List<Product> sortProducts(List<Product> items, String sort) {
        List<Product> copy = new ArrayList<>(items);
        copy.sort(productComparator(sort));
        return copy;
    }

    private Comparator<List<Product>> familyComparator(String sort) {
        return switch (normalize(sort)) {
            case "price-asc" -> Comparator.comparing(members -> members.stream().map(this::price).min(BigDecimal::compareTo).orElse(BigDecimal.ZERO));
            case "price-desc" -> Comparator.<List<Product>, BigDecimal>comparing(
                    members -> members.stream().map(this::price).min(BigDecimal::compareTo).orElse(BigDecimal.ZERO)).reversed();
            case "rating" -> Comparator.comparing((List<Product> members) -> ratingOf(members.get(0))).reversed();
            case "newest" -> Comparator.comparing((List<Product> members) -> created(members.get(0))).reversed();
            default -> Comparator.comparing((List<Product> members) -> members.stream().anyMatch(p -> Boolean.TRUE.equals(p.getFeatured())) ? 0 : 1)
                    .thenComparing(Comparator.comparing((List<Product> members) -> ratingOf(members.get(0))).reversed());
        };
    }

    private Comparator<Product> productComparator(String sort) {
        return switch (normalize(sort)) {
            case "price-asc" -> Comparator.comparing(this::price);
            case "price-desc" -> Comparator.comparing(this::price).reversed();
            case "rating" -> Comparator.comparing(this::ratingOfProduct).reversed();
            case "newest" -> Comparator.comparing(this::createdProduct).reversed();
            default -> Comparator.comparing((Product p) -> Boolean.TRUE.equals(p.getFeatured()) ? 0 : 1)
                    .thenComparing(Comparator.comparing(this::ratingOfProduct).reversed());
        };
    }

    private String normalize(String sort) {
        return sort == null ? "featured" : sort;
    }

    private BigDecimal ratingOf(Product p) {
        return ratingOfProduct(p);
    }

    private BigDecimal ratingOfProduct(Product p) {
        return p.getRating() == null ? BigDecimal.ZERO : p.getRating();
    }

    private java.time.Instant created(Product p) {
        return createdProduct(p);
    }

    private java.time.Instant createdProduct(Product p) {
        return p.getCreatedAt() == null ? java.time.Instant.EPOCH : p.getCreatedAt();
    }

    private String groupKey(Product p) {
        if (p.getVariantGroup() != null && !p.getVariantGroup().isBlank()) return p.getVariantGroup();
        return "id-" + p.getId();
    }

    private BigDecimal price(Product p) {
        return p.getPrice() == null ? BigDecimal.ZERO : p.getPrice();
    }

    private int stock(Product p) {
        return p.getStock() == null ? 0 : p.getStock();
    }
}
