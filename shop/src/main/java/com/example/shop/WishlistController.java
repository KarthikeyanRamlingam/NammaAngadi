package com.example.shop;

import java.security.Principal;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/wishlist")
@RequiredArgsConstructor
public class WishlistController {
    private final WishlistRepository wishlist;
    private final ProductRepository products;
    private final UserRepository users;
    private final CatalogService catalog;

    public record WishRequest(@NotNull Long productId) {}

    @GetMapping
    public List<CatalogService.Card> list(Principal principal) {
        return wishlist.findByUserOrderByIdDesc(user(principal)).stream()
                .map(item -> catalog.cardFor(item.getProduct()))
                .toList();
    }

    @PostMapping
    public CatalogService.Card add(@Valid @RequestBody WishRequest body, Principal principal) {
        User owner = user(principal);
        Product product = products.findById(body.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + body.productId()));
        if (wishlist.findByUserAndProduct(owner, product).isEmpty()) {
            WishlistItem item = new WishlistItem();
            item.setUser(owner);
            item.setProduct(product);
            wishlist.save(item);
        }
        return catalog.cardFor(product);
    }

    @DeleteMapping("/{productId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable Long productId, Principal principal) {
        User owner = user(principal);
        Product product = products.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + productId));
        wishlist.deleteByUserAndProduct(owner, product);
    }

    private User user(Principal principal) {
        return users.findByEmail(principal.getName())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }
}
