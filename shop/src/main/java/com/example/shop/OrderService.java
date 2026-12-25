package com.example.shop;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import lombok.RequiredArgsConstructor;

@Service
@Transactional
@RequiredArgsConstructor
public class OrderService {
    private final OrderRepository orders;
    private final CartItemRepository cartItems;
    private final ProductRepository products;
    private final UserRepository users;

    public record Line(Long productId, String name, int quantity, BigDecimal price, String imageUrl) {}

    public record OrderView(
            Long id,
            OrderStatus status,
            BigDecimal subtotal,
            BigDecimal discount,
            BigDecimal shipping,
            BigDecimal total,
            Instant createdAt,
            String shipName,
            String shipPhone,
            String shipLine1,
            String shipCity,
            String shipState,
            String shipPincode,
            String promoCode,
            List<Line> items) {}

    public OrderView checkout(String email) {
        return place(email, null);
    }

    public OrderView place(String email, CheckoutRequest req) {
        User user = user(email);
        if (req != null) {
            var existing = orders.findByIdempotencyKey(req.idempotencyKey());
            if (existing.isPresent()) {
                CustomerOrder prior = existing.get();
                if (!prior.getUser().getId().equals(user.getId())) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Order cannot be repeated");
                }
                return view(prior);
            }
        }

        List<CartItem> cart = cartItems.findByUser(user);
        if (cart.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cart is empty");
        }

        BigDecimal subtotal = BigDecimal.ZERO;
        for (CartItem c : cart) {
            subtotal = subtotal.add(c.getProduct().getPrice().multiply(BigDecimal.valueOf(c.getQuantity())));
        }
        Promos.Result pricing = req == null
                ? new Promos.Result(BigDecimal.ZERO.setScale(2), BigDecimal.ZERO.setScale(2), null)
                : Promos.apply(subtotal, req.promoCode());

        CustomerOrder order = new CustomerOrder();
        order.setUser(user);
        for (CartItem c : cart) {
            Product p = c.getProduct();
            if (products.reduceStock(p.getId(), c.getQuantity()) == 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Not enough stock: " + p.getName());
            }
            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setProduct(p);
            item.setProductName(p.getName());
            item.setQuantity(c.getQuantity());
            item.setPrice(p.getPrice());
            order.getItems().add(item);
        }
        order.setDiscount(pricing.discount());
        order.setShippingFee(pricing.shipping());
        order.setPromoCode(pricing.code());
        order.setTotal(subtotal.subtract(pricing.discount()).add(pricing.shipping()));
        if (req != null) {
            order.setIdempotencyKey(req.idempotencyKey());
            order.setShipName(req.fullName().trim());
            order.setShipPhone(req.phone().trim());
            order.setShipLine1(req.line1().trim());
            order.setShipLine2(blankToNull(req.line2()));
            order.setShipCity(req.city().trim());
            order.setShipState(req.state().trim());
            order.setShipPincode(req.pincode().trim());
        }
        orders.save(order);
        cartItems.deleteAll(cart);
        return view(order);
    }

    public List<OrderView> history(String email) {
        return orders.findByUserOrderByCreatedAtDesc(user(email)).stream().map(this::view).toList();
    }

    public OrderView one(Long id, String email) {
        CustomerOrder order = orders.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Order not found"));
        if (!order.getUser().getEmail().equalsIgnoreCase(email)) {
            throw new ResourceNotFoundException("Order not found");
        }
        return view(order);
    }

    public void cancel(Long id, String email) {
        int changed = orders.changeStatus(id, user(email),
                OrderStatus.PENDING_PAYMENT, OrderStatus.CANCELLED);
        if (changed == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Order cannot be cancelled");
        }
        orders.findById(id).orElseThrow().getItems()
                .forEach(i -> products.restoreStock(i.getProduct().getId(), i.getQuantity()));
    }

    private User user(String email) {
        return users.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private OrderView view(CustomerOrder o) {
        BigDecimal discount = nz(o.getDiscount());
        BigDecimal shipping = nz(o.getShippingFee());
        BigDecimal total = nz(o.getTotal());
        BigDecimal subtotal = total.subtract(shipping).add(discount);
        return new OrderView(
                o.getId(),
                o.getStatus(),
                subtotal,
                discount,
                shipping,
                total,
                o.getCreatedAt(),
                o.getShipName(),
                o.getShipPhone(),
                o.getShipLine1(),
                o.getShipCity(),
                o.getShipState(),
                o.getShipPincode(),
                o.getPromoCode(),
                o.getItems().stream().map(i -> new Line(
                        i.getProduct().getId(),
                        i.getProductName() != null ? i.getProductName() : i.getProduct().getName(),
                        i.getQuantity(),
                        i.getPrice(),
                        i.getProduct().getImageUrl())).toList());
    }

    private static BigDecimal nz(BigDecimal value) {
        return value == null ? BigDecimal.ZERO.setScale(2) : value;
    }

    private static String blankToNull(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim();
    }

    public record AdminOrder(String email, OrderView order) {}

    public List<AdminOrder> all() {
        return orders.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream()
                .map(o -> new AdminOrder(o.getUser().getEmail(), view(o)))
                .toList();
    }

    public void updateStatus(Long id, OrderStatus next) {
        OrderStatus required = switch (next) {
            case SHIPPED -> OrderStatus.PAID;
            case DELIVERED -> OrderStatus.SHIPPED;
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status not allowed");
        };
        if (orders.advanceStatus(id, required, next) == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Order is not " + required);
        }
    }
}
