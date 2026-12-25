package com.example.shop;

import java.math.BigDecimal;
import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "products", indexes = @Index(name = "idx_product_group", columnList = "variant_group"))
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Name is required")
    @Column(nullable = false)
    private String name;

    @Column(length = 1000)
    private String description;

    @Column(length = 4000)
    private String story;

    @NotNull(message = "Price is required")
    @DecimalMin(value = "0.01", message = "Price must be greater than zero")
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Column(precision = 12, scale = 2)
    private BigDecimal compareAtPrice;

    @NotNull(message = "Stock is required")
    @Min(value = 0, message = "Stock cannot be negative")
    @Column(nullable = false)
    private Integer stock;

    @Column(unique = true, length = 160)
    private String slug;

    @Column(unique = true, length = 40)
    private String sku;

    @Column(length = 80)
    private String variantGroup;

    @Column(length = 40)
    private String variantLabel;

    @Column(length = 40)
    private String unit;

    @Column(length = 80)
    private String origin;

    @Column(length = 500)
    private String imageUrl;

    @Column(length = 2000)
    private String images;

    @Column(length = 180)
    private String imageAlt;

    @Column(precision = 2, scale = 1)
    private BigDecimal rating;

    private Integer reviewCount;

    private Boolean featured;

    private Instant createdAt;

    @ManyToOne
    @JoinColumn(name = "category_id")
    private Category category;
}
