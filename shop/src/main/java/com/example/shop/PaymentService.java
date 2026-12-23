package com.example.shop;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Map;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.json.JsonParserFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class PaymentService {
    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final OrderRepository orders;
    private final String keyId, keySecret, webhookSecret;

    public PaymentService(OrderRepository orders,
                          @Value("${app.razorpay.key-id}") String keyId,
                          @Value("${app.razorpay.key-secret}") String keySecret,
                          @Value("${app.razorpay.webhook-secret}") String webhookSecret) {
        this.orders = orders;
        this.keyId = keyId;
        this.keySecret = keySecret;
        this.webhookSecret = webhookSecret;
    }

    public Map<String, Object> create(Long orderId, String email) {
        CustomerOrder order = orders.findById(orderId)
                .filter(o -> o.getUser().getEmail().equals(email))
                .orElseThrow(() -> new ResourceNotFoundException("Order not found: " + orderId));
        if (order.getStatus() != OrderStatus.PENDING_PAYMENT) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Order is not awaiting payment");
        }
        long paise = order.getTotal().movePointRight(2).longValueExact();
        if (order.getRazorpayOrderId() == null) {
            Map<?, ?> response = RestClient.builder()
                    .baseUrl("https://api.razorpay.com/v1")
                    .defaultHeaders(h -> h.setBasicAuth(keyId, keySecret))
                    .build()
                    .post().uri("/orders")
                    .body(Map.of("amount", paise, "currency", "INR", "receipt", "order_" + orderId))
                    .retrieve()
                    .body(Map.class);
            order.setRazorpayOrderId((String) response.get("id"));
        }
        return Map.of("keyId", keyId, "razorpayOrderId", order.getRazorpayOrderId(),
                "amount", paise, "currency", "INR");
    }

    public void verify(String razorpayOrderId, String paymentId, String signature, String email) {
        orders.findByRazorpayOrderId(razorpayOrderId)
                .filter(o -> o.getUser().getEmail().equals(email))
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        check(razorpayOrderId + "|" + paymentId, signature, keySecret);
        markPaid(razorpayOrderId, paymentId);
    }

    public void webhook(String body, String signature) {
        check(body, signature, webhookSecret);
        Map<String, Object> event = JsonParserFactory.getJsonParser().parseMap(body);
        if ("order.paid".equals(event.get("event"))) {
            Map<?, ?> payload = (Map<?, ?>) event.get("payload");
            markPaid(entityId(payload, "order"), entityId(payload, "payment"));
        }
    }

    private String entityId(Map<?, ?> payload, String name) {
        Map<?, ?> wrapper = (Map<?, ?>) payload.get(name);
        return (String) ((Map<?, ?>) wrapper.get("entity")).get("id");
    }

    // Safe to call twice: only a pending order changes to PAID
    private void markPaid(String rid, String paymentId) {
        int changed = orders.markPaid(rid, paymentId, OrderStatus.PENDING_PAYMENT, OrderStatus.PAID);
        if (changed == 0) {
            orders.savePaymentId(rid, paymentId);
            log.warn("Order {} was not pending. If it is CANCELLED, refund payment {}", rid, paymentId);
        }
    }

    private void check(String data, String signature, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String expected = HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
            if (!MessageDigest.isEqual(expected.getBytes(), signature.getBytes())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid signature");
            }
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}