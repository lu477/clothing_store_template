package com.clothingstore.payment.service;

import com.clothingstore.payment.event.PaymentCompletedEvent;
import com.clothingstore.payment.event.PaymentFailedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class PaymentEventPublisher {

    private final KafkaTemplate<String, Object> kafkaTemplate;

    public void publishCompleted(PaymentCompletedEvent event) {
        // Key = orderId ensures all events for one order land on the same partition
        kafkaTemplate.send("payment.completed", event.orderId().toString(), event);
        log.debug("Published payment.completed for orderId={}", event.orderId());
    }

    public void publishFailed(PaymentFailedEvent event) {
        kafkaTemplate.send("payment.failed", event.orderId().toString(), event);
        log.debug("Published payment.failed for orderId={}", event.orderId());
    }
}
