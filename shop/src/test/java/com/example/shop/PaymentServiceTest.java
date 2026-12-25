package com.example.shop;

import java.nio.charset.StandardCharsets;
import java.util.HexFormat;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import static org.junit.jupiter.api.Assertions.assertThrows;
import org.junit.jupiter.api.Test;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import org.springframework.web.server.ResponseStatusException;

class PaymentServiceTest {
    private final OrderRepository orders = mock(OrderRepository.class);
    private final PaymentService service = new PaymentService(orders, "id", "secret", "hook-secret");

    private static final String BODY = """
            {"event":"order.paid","payload":{
              "order":{"entity":{"id":"order_1"}},
              "payment":{"entity":{"id":"pay_1"}}}}
            """;

    private String sign(String data) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec("hook-secret".getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
    }

    @Test
    void fakeSignatureIsRejected() {
        assertThrows(ResponseStatusException.class, () -> service.webhook(BODY, "fake"));
        verifyNoInteractions(orders);
    }

    @Test
    void validWebhookMarksOrderPaid() throws Exception {
        when(orders.markPaid("order_1", "pay_1", OrderStatus.PENDING_PAYMENT, OrderStatus.PAID))
                .thenReturn(1);

        service.webhook(BODY, sign(BODY));

        verify(orders).markPaid("order_1", "pay_1", OrderStatus.PENDING_PAYMENT, OrderStatus.PAID);
    }
}