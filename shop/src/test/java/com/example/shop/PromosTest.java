package com.example.shop;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class PromosTest {
    @Test
    void tenPercentCapsAndUnlocksFreeShipping() {
        Promos.Result result = Promos.apply(new BigDecimal("4000"), "namma10");
        assertEquals(0, new BigDecimal("300.00").compareTo(result.discount()));
        assertEquals(0, BigDecimal.ZERO.setScale(2).compareTo(result.shipping()));
    }

    @Test
    void shippingAppliesUnderTheThreshold() {
        Promos.Result result = Promos.apply(new BigDecimal("500.00"), null);
        assertEquals(0, new BigDecimal("79.00").compareTo(result.shipping()));
    }

    @Test
    void filter50RejectsASmallBasket() {
        assertThrows(ResponseStatusException.class,
                () -> Promos.apply(new BigDecimal("200"), "FILTER50"));
    }
}
