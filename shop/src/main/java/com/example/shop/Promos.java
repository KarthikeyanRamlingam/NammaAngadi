package com.example.shop;

import java.math.BigDecimal;
import java.math.RoundingMode;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public final class Promos {
    public static final BigDecimal FREE_SHIPPING_AT = new BigDecimal("999.00");
    public static final BigDecimal SHIPPING_FEE = new BigDecimal("79.00");

    public record Result(BigDecimal discount, BigDecimal shipping, String code) {}

    private Promos() {}

    public static Result apply(BigDecimal subtotal, String raw) {
        if (raw == null || raw.isBlank()) {
            return new Result(money(BigDecimal.ZERO), shipping(subtotal), null);
        }
        String code = raw.trim().toUpperCase();
        BigDecimal discount = switch (code) {
            case "NAMMA10" -> subtotal.multiply(new BigDecimal("0.10"))
                    .setScale(2, RoundingMode.HALF_UP)
                    .min(new BigDecimal("300.00"));
            case "FILTER50" -> {
                if (subtotal.compareTo(new BigDecimal("399.00")) < 0) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                            "FILTER50 applies on orders of ₹399 or more");
                }
                yield new BigDecimal("50.00");
            }
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "That promo code is not recognised");
        };
        if (discount.compareTo(subtotal) > 0) discount = subtotal;
        return new Result(discount, shipping(subtotal.subtract(discount)), code);
    }

    public static BigDecimal shipping(BigDecimal merchandise) {
        if (merchandise.compareTo(BigDecimal.ZERO) <= 0) return money(BigDecimal.ZERO);
        if (merchandise.compareTo(FREE_SHIPPING_AT) >= 0) return money(BigDecimal.ZERO);
        return SHIPPING_FEE;
    }

    public static BigDecimal amountToFreeShipping(BigDecimal merchandise) {
        BigDecimal gap = FREE_SHIPPING_AT.subtract(merchandise.max(BigDecimal.ZERO));
        return gap.signum() > 0 ? gap.setScale(2, RoundingMode.HALF_UP) : money(BigDecimal.ZERO);
    }

    private static BigDecimal money(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }
}
