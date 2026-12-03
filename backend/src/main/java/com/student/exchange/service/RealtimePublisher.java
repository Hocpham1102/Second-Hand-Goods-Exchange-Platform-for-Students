package com.student.exchange.service;

import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Đẩy dữ liệu realtime tới người dùng. Nếu đang trong transaction thì chỉ gửi SAU KHI COMMIT,
 * để client không nhận được dữ liệu chưa có trong DB (hoặc dữ liệu bị rollback).
 */
@Component
@RequiredArgsConstructor
public class RealtimePublisher {
    public static final String QUEUE_MESSAGES = "/queue/messages";
    public static final String QUEUE_NOTIFICATIONS = "/queue/notifications";
    public static final String QUEUE_NOTIFICATION_COUNT = "/queue/notification-count";
    public static final String QUEUE_CHAT_UNREAD = "/queue/chat-unread";
    public static final String QUEUE_READ_RECEIPTS = "/queue/read-receipts";
    public static final String QUEUE_ERRORS = "/queue/errors";

    private final SimpMessagingTemplate messaging;

    public void toUser(String username, String destination, Object payload) {
        Runnable send = () -> messaging.convertAndSendToUser(username, destination, payload);
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    send.run();
                }
            });
        } else {
            send.run();
        }
    }
}
