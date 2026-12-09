package com.student.exchange.service;

import com.student.exchange.dto.ChatDtos.NotificationResponse;
import com.student.exchange.dto.ChatDtos.UnreadCount;
import com.student.exchange.entity.Notification;
import com.student.exchange.entity.User;
import com.student.exchange.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {
    public static final String TYPE_NEW_MESSAGE = "NEW_MESSAGE";
    public static final String TYPE_DEAL_PROPOSED = "DEAL_PROPOSED";
    public static final String TYPE_DEAL_ACCEPTED = "DEAL_ACCEPTED";
    public static final String TYPE_DEAL_REJECTED = "DEAL_REJECTED";
    public static final String TYPE_DEAL_CANCELLED = "DEAL_CANCELLED";
    public static final String TYPE_DEAL_MEETING = "DEAL_MEETING";
    public static final String TYPE_DEAL_CONFIRMED = "DEAL_CONFIRMED";
    public static final String TYPE_DEAL_COMPLETED = "DEAL_COMPLETED";
    public static final String TYPE_REPORT_RESOLVED = "REPORT_RESOLVED";

    private final NotificationRepository notifications;
    private final RealtimePublisher realtime;

    @Transactional(readOnly = true)
    public List<NotificationResponse> list(Long userId) {
        return notifications.findTop50ByRecipientIdOrderByCreatedAtDesc(userId).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public long unreadCount(Long userId) {
        return notifications.countByRecipientIdAndReadFalse(userId);
    }

    @Transactional
    public NotificationResponse markRead(Long id, User user) {
        Notification n = notifications.findByIdAndRecipientId(id, user.getId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy thông báo."));
        if (!Boolean.TRUE.equals(n.getRead())) {
            n.setRead(true);
            notifications.flush();
            pushUnreadCount(user);
        }
        return toResponse(n);
    }

    @Transactional
    public void markAllRead(User user) {
        if (notifications.markAllRead(user.getId()) > 0) pushUnreadCount(user);
    }

    /**
     * Tạo thông báo "tin nhắn mới". Nếu người nhận vẫn còn một thông báo CHƯA ĐỌC cho cùng cuộc trò chuyện
     * thì không tạo thêm (tránh 20 tin nhắn = 20 thông báo).
     */
    @Transactional
    public void notifyNewMessage(User recipient, User sender, Long conversationId) {
        boolean alreadyNotified = notifications
                .findFirstByRecipientIdAndTypeAndReferenceIdAndReadFalseOrderByIdDesc(
                        recipient.getId(), TYPE_NEW_MESSAGE, conversationId)
                .isPresent();
        if (alreadyNotified) return;

        Notification saved = notifications.save(Notification.builder()
                .recipient(recipient).sender(sender).type(TYPE_NEW_MESSAGE)
                .content(truncate(sender.getFullName() + " đã gửi cho bạn tin nhắn mới.", 300))
                .referenceId(conversationId).read(false).build());
        realtime.toUser(recipient.getStudentCode(), RealtimePublisher.QUEUE_NOTIFICATIONS, toResponse(saved));
    }

    @Transactional
    public void notifyDeal(User recipient, User sender, String type, String content, Long dealId) {
        if (recipient == null) return;
        Notification saved = notifications.saveAndFlush(Notification.builder()
                .recipient(recipient)
                .sender(sender)
                .type(type)
                .content(truncate(content, 300))
                .referenceId(dealId)
                .read(false)
                .build());
        realtime.toUser(recipient.getStudentCode(), RealtimePublisher.QUEUE_NOTIFICATIONS, toResponse(saved));
    }

    @Transactional
    public void notifyReportResolved(User recipient, User admin, Long reportId, String content) {
        if (recipient == null) return;
        Notification saved = notifications.saveAndFlush(Notification.builder()
                .recipient(recipient)
                .sender(admin)
                .type(TYPE_REPORT_RESOLVED)
                .content(truncate(content, 300))
                .referenceId(reportId)
                .read(false)
                .build());
        realtime.toUser(recipient.getStudentCode(), RealtimePublisher.QUEUE_NOTIFICATIONS, toResponse(saved));
    }

    /** Khi người dùng đã đọc tin trong một cuộc trò chuyện thì thông báo tương ứng cũng được coi là đã đọc. */
    @Transactional
    public void markConversationNotificationsRead(User user, Long conversationId) {
        if (notifications.markReadByReference(user.getId(), TYPE_NEW_MESSAGE, conversationId) > 0)
            pushUnreadCount(user);
    }

    public NotificationResponse toResponse(Notification n) {
        return new NotificationResponse(n.getId(), n.getType(), n.getContent(),
                n.getSender() == null ? null : n.getSender().getId(),
                n.getSender() == null ? null : n.getSender().getFullName(),
                n.getReferenceId(), Boolean.TRUE.equals(n.getRead()), n.getCreatedAt());
    }

    private void pushUnreadCount(User user) {
        realtime.toUser(user.getStudentCode(), RealtimePublisher.QUEUE_NOTIFICATION_COUNT,
                new UnreadCount(notifications.countByRecipientIdAndReadFalse(user.getId())));
    }

    private static String truncate(String value, int max) {
        if (value == null) return "";
        return value.length() <= max ? value : value.substring(0, max - 1) + "…";
    }
}
