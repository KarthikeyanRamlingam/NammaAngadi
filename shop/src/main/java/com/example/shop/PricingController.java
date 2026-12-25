package com.example.shop;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/pricing")
@RequiredArgsConstructor
public class PricingController {
    private final ProductRepository products;

    public record QuoteLine(@NotNull Long productId, @NotNull @Min(1) @Max(20) Integer quantity) {}

    public record QuoteRequest(@Size(max = 30) List<@Valid QuoteLine> lines, @Size(max = 32) String promoCode) {}

    public record PricedLine(Long productId, String name, int quantity, BigDecimal price, int stock,
                             String imageUrl, String slug, String unit) {}

    public record QuoteResponse(
            BigDecimal subtotal,
            BigDecimal discount,
            BigDecimal shipping,
            BigDecimal total,
            BigDecimal freeShippingAt,
            BigDecimal amountToFreeShipping,
            String promoCode,
            List<PricedLine> lines) {}

    @PostMapping("/quote")
    public QuoteResponse quote(@Valid @RequestBody QuoteRequest body) {
        Map<Long, Integer> qty = new LinkedHashMap<>();
        if (body.lines() != null) {
            for (QuoteLine line : body.lines()) {
                qty.merge(line.productId(), line.quantity(), Integer::sum);
            }
        }
        List<PricedLine> priced = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        for (var entry : qty.entrySet()) {
            Product product = products.findById(entry.getKey())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + entry.getKey()));
            int quantity = entry.getValue();
            int stock = product.getStock() == null ? 0 : product.getStock();
            if (quantity > 20) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity is too high for " + product.getName());
            }
            if (quantity > stock) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Only " + stock + " left of " + product.getName());
            }
            subtotal = subtotal.add(product.getPrice().multiply(BigDecimal.valueOf(quantity)));
            priced.add(new PricedLine(product.getId(), product.getName(), quantity, product.getPrice(),
                    stock, product.getImageUrl(), product.getSlug(), product.getUnit()));
        }
        Promos.Result pricing = Promos.apply(subtotal, body.promoCode());
        BigDecimal merchandise = subtotal.subtract(pricing.discount());
        BigDecimal total = merchandise.add(pricing.shipping());
        return new QuoteResponse(
                subtotal,
                pricing.discount(),
                pricing.shipping(),
                total,
                Promos.FREE_SHIPPING_AT,
                Promos.amountToFreeShipping(merchandise),
                pricing.code(),
                priced);
    }
}
