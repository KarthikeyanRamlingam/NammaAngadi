package com.example.shop;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import static org.mockito.ArgumentMatchers.any;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class OrderServiceTest {
    @Mock OrderRepository orders;
    @Mock CartItemRepository cartItems;
    @Mock ProductRepository products;
    @Mock UserRepository users;
    @InjectMocks OrderService service;

    private final User user = new User(1L, "a@b.com", "x", Role.CUSTOMER);

    private CartItem cartWithTwoMice() {
        Product p = new Product();
        p.setId(5L);
        p.setName("Mouse");
        p.setPrice(new BigDecimal("999.00"));
        return new CartItem(1L, user, p, 2);
    }

    private void givenCart(List<CartItem> cart) {
        when(users.findByEmail("a@b.com")).thenReturn(Optional.of(user));
        when(cartItems.findByUser(user)).thenReturn(cart);
    }

    @Test
    void checkoutCalculatesTotalAndClearsCart() {
        List<CartItem> cart = List.of(cartWithTwoMice());
        givenCart(cart);
        when(products.reduceStock(5L, 2)).thenReturn(1);

        var result = service.checkout("a@b.com");

        assertEquals(0, new BigDecimal("1998.00").compareTo(result.total()));
        verify(cartItems).deleteAll(cart);
    }

    @Test
    void checkoutFailsWhenCartIsEmpty() {
        givenCart(List.of());

        assertThrows(ResponseStatusException.class, () -> service.checkout("a@b.com"));
    }

    @Test
    void checkoutFailsWhenStockIsLow() {
        givenCart(List.of(cartWithTwoMice()));
        when(products.reduceStock(5L, 2)).thenReturn(0);

        assertThrows(ResponseStatusException.class, () -> service.checkout("a@b.com"));
        verify(orders, never()).save(any());
    }

    @Test
    void unpaidOrderCannotBeShipped() {
        when(orders.advanceStatus(1L, OrderStatus.PAID, OrderStatus.SHIPPED)).thenReturn(0);

        assertThrows(ResponseStatusException.class,
                () -> service.updateStatus(1L, OrderStatus.SHIPPED));
    }

    @Test
    void adminCannotMarkOrderAsPaid() {
        assertThrows(ResponseStatusException.class,
                () -> service.updateStatus(1L, OrderStatus.PAID));
        verifyNoInteractions(orders);
    }
}