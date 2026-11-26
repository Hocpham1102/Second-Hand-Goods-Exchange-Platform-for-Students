package com.student.exchange.dto;

import java.time.LocalDateTime;

public class ChatDtos {
    public record StartConversationRequest(Long otherUserId, Long productId, String otherStudentCode) {}

    /** clientId: mã tạm do client sinh ra để ghép tin nhắn "đang gửi" với tin thật từ server. */
    public record SendMessageRequest(Long conversationId, String content, String clientId) {}

    public record MessageResponse(Long id, Long conversationId, Long senderId, String senderName,
                                  String content, boolean read, LocalDateTime createdAt, String clientId) {}

    public record ConversationResponse(Long id, Long otherUserId, String otherUserName, String otherAvatarUrl,
                                       Long productId, String productTitle, String lastMessage,
                                       LocalDateTime updatedAt, long unreadCount) {}

    public record NotificationResponse(Long id, String type, String content, Long senderId,
                                        String senderName, Long referenceId, boolean read,
                                        LocalDateTime createdAt) {}

    /** Gửi qua /user/queue/errors khi một thao tác WebSocket thất bại. */
    public record ChatError(String clientId, Long conversationId, String message) {}

    /** Gửi qua /user/queue/notification-count để đồng bộ số thông báo chưa đọc giữa các tab/trang. */
    public record UnreadCount(long count) {}

    /** Gửi qua /user/queue/chat-unread: tổng số tin nhắn chưa đọc (hiện dấu đỏ ở mục "Tin nhắn"). */
    public record ChatUnreadCount(long count) {}

    /** Gửi cho người gửi khi người nhận đã đọc tin trong cuộc trò chuyện. */
    public record ReadReceipt(Long conversationId, Long readerId) {}
}
