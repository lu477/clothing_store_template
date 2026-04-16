package com.clothingstore.notification.service;

import com.clothingstore.notification.event.*;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;
    private final TemplateEngine templateEngine;

    @Value("${notification.from-email}")
    private String fromEmail;

    @Value("${notification.from-name}")
    private String fromName;

    public void sendOrderConfirmation(OrderCreatedEvent event) {
        Context ctx = new Context();
        ctx.setVariable("orderId", shortId(event.orderId().toString()));
        ctx.setVariable("totalAmount", event.totalAmount());
        ctx.setVariable("shippingAddress", event.shippingAddress());
        ctx.setVariable("items", event.items());

        send(event.customerEmail(),
                "Order Confirmed #" + shortId(event.orderId().toString()),
                "order-confirmation", ctx);
    }

    public void sendOrderCancelled(OrderCancelledEvent event) {
        Context ctx = new Context();
        ctx.setVariable("orderId", shortId(event.orderId().toString()));

        send(event.customerEmail(),
                "Order Cancelled #" + shortId(event.orderId().toString()),
                "order-cancelled", ctx);
    }

    public void sendPaymentConfirmed(PaymentCompletedEvent event) {
        if (event.customerEmail() == null) {
            log.warn("No customer email for payment.completed orderId={} — skipping", event.orderId());
            return;
        }
        Context ctx = new Context();
        ctx.setVariable("orderId", shortId(event.orderId().toString()));
        ctx.setVariable("amount", event.amount());
        ctx.setVariable("currency", event.currency());

        send(event.customerEmail(),
                "Payment Confirmed #" + shortId(event.orderId().toString()),
                "payment-confirmed", ctx);
    }

    public void sendPaymentFailed(PaymentFailedEvent event) {
        if (event.customerEmail() == null) {
            log.warn("No customer email for payment.failed orderId={} — skipping", event.orderId());
            return;
        }
        Context ctx = new Context();
        ctx.setVariable("orderId", shortId(event.orderId().toString()));

        send(event.customerEmail(),
                "Payment Failed #" + shortId(event.orderId().toString()),
                "payment-failed", ctx);
    }

    // ── Internal ──────────────────────────────────────────────────────────────

    private void send(String to, String subject, String template, Context ctx) {
        try {
            String html = templateEngine.process(template, ctx);
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(fromEmail, fromName);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
            log.debug("Email '{}' sent to {}", subject, to);
        } catch (MessagingException | java.io.UnsupportedEncodingException e) {
            // Log but don't throw — a failed email must never break the Kafka consumer
            log.error("Failed to send email '{}' to {}: {}", subject, to, e.getMessage());
        }
    }

    /** First 8 chars of UUID for human-readable order references. */
    private String shortId(String uuid) {
        return uuid.substring(0, 8).toUpperCase();
    }
}
