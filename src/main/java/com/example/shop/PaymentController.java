package com.example.shop;

import java.security.Principal;
import java.util.Map;

import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {
    private final PaymentService service;

    record VerifyRequest(@NotBlank String razorpayOrderId,
                         @NotBlank String paymentId,
                         @NotBlank String signature) {}

    @PostMapping("/{orderId}/create")
    public Map<String, Object> create(@PathVariable Long orderId, Principal principal) {
        return service.create(orderId, principal.getName());
    }

    @PostMapping("/verify")
    public Map<String, String> verify(@Valid @RequestBody VerifyRequest body, Principal principal) {
        service.verify(body.razorpayOrderId(), body.paymentId(), body.signature(), principal.getName());
        return Map.of("message", "Payment verified");
    }

    @PostMapping("/webhook")
    public void webhook(@RequestBody String body,
                        @RequestHeader("X-Razorpay-Signature") String signature) {
        service.webhook(body, signature);
    }
}