package com.example.shop;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderRepository extends JpaRepository<CustomerOrder, Long> {
    List<CustomerOrder> findByUserOrderByCreatedAtDesc(User user);

    @Modifying
    @Query("update CustomerOrder o set o.status = :next where o.id = :id and o.user = :user and o.status = :current")
    int changeStatus(@Param("id") Long id, @Param("user") User user,
                     @Param("current") OrderStatus current, @Param("next") OrderStatus next);

    Optional<CustomerOrder> findByRazorpayOrderId(String razorpayOrderId);

    Optional<CustomerOrder> findByIdempotencyKey(String idempotencyKey);

    @Modifying
    @Query("update CustomerOrder o set o.status = :paid, o.razorpayPaymentId = :pid where o.razorpayOrderId = :rid and o.status = :pending")
    int markPaid(@Param("rid") String rid, @Param("pid") String pid,
                 @Param("pending") OrderStatus pending, @Param("paid") OrderStatus paid);

    @Modifying
    @Query("update CustomerOrder o set o.razorpayPaymentId = :pid where o.razorpayOrderId = :rid")
    void savePaymentId(@Param("rid") String rid, @Param("pid") String pid);

    @Modifying
    @Query("update CustomerOrder o set o.status = :next where o.id = :id and o.status = :current")
    int advanceStatus(@Param("id") Long id,
                      @Param("current") OrderStatus current, @Param("next") OrderStatus next);
}