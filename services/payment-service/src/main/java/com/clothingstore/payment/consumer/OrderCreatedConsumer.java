package com.clothingstore.payment.consumer;

import com.clothingstore.payment.event.OrderCreatedEvent;
import com.clothingstore.payment.service.PaymentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class OrderCreatedConsumer {

    private final PaymentService paymentService;

    @KafkaListener(
            topics = "order.created",
            groupId = "payment-service",
            containerFactory = "orderCreatedListenerFactory"
    )
    public void onOrderCreated(OrderCreatedEvent event) {
        log.debug("Received order.created event for orderId={}", event.orderId());
        paymentService.handleOrderCreated(event);
    }
}
