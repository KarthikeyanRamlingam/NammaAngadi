package com.example.shop;

import java.security.Principal;
import java.util.List;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {
    private final OrderService service;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderService.OrderView checkout(Principal principal) {
        return service.checkout(principal.getName());
    }

    @PostMapping("/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderService.OrderView place(Principal principal, @Valid @RequestBody CheckoutRequest body) {
        return service.place(principal.getName(), body);
    }

    @GetMapping
    public List<OrderService.OrderView> history(Principal principal) {
        return service.history(principal.getName());
    }

    @GetMapping("/{id}")
    public OrderService.OrderView one(@PathVariable Long id, Principal principal) {
        return service.one(id, principal.getName());
    }

    @PostMapping("/{id}/cancel")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable Long id, Principal principal) {
        service.cancel(id, principal.getName());
    }
}