package com.example.shop;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.security.Principal;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;

@RestController
@RequestMapping("/api/cart")
@RequiredArgsConstructor
public class CartController {
    private final CartItemRepository cartItems;
    private final ProductRepository products;
    private final UserRepository users;

    record CartRequest(@NotNull Long productId, @NotNull @Min(1) Integer quantity) {}
    record CartLine(Long id, Long productId, String name, BigDecimal price, int quantity,
                    int stock, String imageUrl, String slug, String unit) {}

    @GetMapping
    public List<CartLine> view(Principal principal) {
        return cartItems.findByUser(currentUser(principal)).stream().map(this::toLine).toList();
    }

    @PostMapping
    public CartLine addOrUpdate(@Valid @RequestBody CartRequest body, Principal principal) {
        User user = currentUser(principal);
        Product product = products.findById(body.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + body.productId()));
        if (body.quantity() > product.getStock()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Not enough stock");
        }
        CartItem item = cartItems.findByUserAndProduct(user, product)
                .orElse(new CartItem(null, user, product, 0));
        item.setQuantity(body.quantity());
        return toLine(cartItems.save(item));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable Long id, Principal principal) {
        CartItem item = cartItems.findByIdAndUser(id, currentUser(principal))
                .orElseThrow(() -> new ResourceNotFoundException("Cart item not found: " + id));
        cartItems.delete(item);
    }

    private User currentUser(Principal principal) {
        return users.findByEmail(principal.getName())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private CartLine toLine(CartItem i) {
        Product p = i.getProduct();
        return new CartLine(i.getId(), p.getId(), p.getName(), p.getPrice(), i.getQuantity(),
                p.getStock() == null ? 0 : p.getStock(), p.getImageUrl(), p.getSlug(), p.getUnit());
    }
}