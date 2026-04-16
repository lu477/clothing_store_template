package com.clothingstore.notification.consumer;

import com.clothingstore.notification.event.*;
import com.clothingstore.notification.service.EmailService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class NotificationConsumer {

    private final EmailService emailService;

    @KafkaListener(topics = "order.created", groupId = "notification-service",
                   containerFactory = "orderCreatedFactory")
    public void onOrderCreated(OrderCreatedEvent event) {
        log.debug("Received order.created for orderId={}", event.orderId());
        emailService.sendOrderConfirmation(event);
    }

    @KafkaListener(topics = "order.cancelled", groupId = "notification-service",
                   containerFactory = "orderCancelledFactory")
    public void onOrderCancelled(OrderCancelledEvent event) {
        log.debug("Received order.cancelled for orderId={}", event.orderId());
        emailService.sendOrderCancelled(event);
    }

    @KafkaListener(topics = "payment.completed", groupId = "notification-service",
                   containerFactory = "paymentCompletedFactory")
    public void onPaymentCompleted(PaymentCompletedEvent event) {
        log.debug("Received payment.completed for orderId={}", event.orderId());
        emailService.sendPaymentConfirmed(event);
    }

    @KafkaListener(topics = "payment.failed", groupId = "notification-service",
                   containerFactory = "paymentFailedFactory")
    public void onPaymentFailed(PaymentFailedEvent event) {
        log.debug("Received payment.failed for orderId={}", event.orderId());
        emailService.sendPaymentFailed(event);
    }
}
