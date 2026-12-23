package com.example.shop;

import java.security.Principal;
import java.util.List;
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

    @GetMapping
    public List<OrderService.OrderView> history(Principal principal) {
        return service.history(principal.getName());
    }

    @PostMapping("/{id}/cancel")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable Long id, Principal principal) {
        service.cancel(id, principal.getName());
    }
}