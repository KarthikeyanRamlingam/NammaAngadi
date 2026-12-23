package com.example.shop;

import java.math.BigDecimal;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
@RequiredArgsConstructor
public class OrderService {
    private final OrderRepository orders;
    private final CartItemRepository cartItems;
    private final ProductRepository products;
    private final UserRepository users;

    public record Line(Long productId, String name, int quantity, BigDecimal price) {}
    public record OrderView(Long id, OrderStatus status, BigDecimal total, List<Line> items) {}

    public OrderView checkout(String email) {
        User user = user(email);
        List<CartItem> cart = cartItems.findByUser(user);
        if (cart.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cart is empty");
        }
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
            item.setQuantity(c.getQuantity());
            item.setPrice(p.getPrice());
            order.getItems().add(item);
            order.setTotal(order.getTotal().add(p.getPrice().multiply(BigDecimal.valueOf(c.getQuantity()))));
        }
        orders.save(order);
        cartItems.deleteAll(cart);
        return view(order);
    }

    public List<OrderView> history(String email) {
        return orders.findByUserOrderByCreatedAtDesc(user(email)).stream().map(this::view).toList();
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
        return new OrderView(o.getId(), o.getStatus(), o.getTotal(), o.getItems().stream()
                .map(i -> new Line(i.getProduct().getId(), i.getProduct().getName(),
                        i.getQuantity(), i.getPrice()))
                .toList());
    }
}