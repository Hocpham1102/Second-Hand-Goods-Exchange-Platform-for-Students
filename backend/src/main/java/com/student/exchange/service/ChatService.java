package com.student.exchange.service;

import com.student.exchange.dto.ChatDtos.*;
import com.student.exchange.entity.*;
import com.student.exchange.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.StringUtils;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ChatService {
    public static final int MAX_CONTENT_LENGTH = 5000;
    public static final int DEFAULT_PAGE_SIZE = 50;
    public static final int MAX_PAGE_SIZE = 100;

    private final UserRepository users;
    private final ProductRepository products;
    private final ConversationRepository conversations;
    private final ChatMessageRepository messages;
    private final NotificationService notificationService;
    private final RealtimePublisher realtime;
    private final PlatformTransactionManager transactionManager;

    @Transactional
    public ConversationResponse start(Long currentId, StartConversationRequest request) {
        if (request.otherUserId() == null && request.productId() == null
                && !StringUtils.hasText(request.otherStudentCode()))
            throw new IllegalArgumentException("Vui lòng chọn người cần trò chuyện hoặc sản phẩm.");
        User current = users.findById(currentId).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản."));
        User other;
        Product product = null;
        if (request.productId() != null) {
            product = products.findById(request.productId()).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy sản phẩm."));
            other = product.getSeller();
            if (other.getId().equals(currentId))
                throw new IllegalArgumentException("Bạn không thể tự nhắn tin cho mình về sản phẩm này.");
            if (request.otherUserId() != null && !request.otherUserId().equals(other.getId()))
                throw new IllegalArgumentException("Người nhận không khớp với người bán sản phẩm.");
        } else {
            other = request.otherUserId() != null
                    ? users.findById(request.otherUserId()).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy người dùng."))
                    : users.findByStudentCode(request.otherStudentCode().trim())
                        .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy sinh viên có MSSV này."));
            if (other.getId().equals(currentId)) throw new IllegalArgumentException("Không thể tạo cuộc trò chuyện với chính mình.");
        }

        Long productId = product == null ? null : product.getId();
        Long conversationId = findOrCreate(current, other, product, productId);
        Conversation conversation = conversations.findById(conversationId).orElseThrow();
        return toConversation(conversation, currentId);
    }

    /**
     * Khóa theo cặp người dùng để 2 request đồng thời (bấm "Nhắn tin" 2 lần) không tạo 2 cuộc trò chuyện.
     * Việc tìm/tạo chạy trong transaction riêng (REQUIRES_NEW) và COMMIT trước khi nhả khóa,
     * nhờ vậy request thứ 2 chắc chắn nhìn thấy bản ghi vừa tạo.
     * Lưu ý: khóa này chỉ có tác dụng trong 1 instance; nếu chạy nhiều instance nên thêm unique index ở DB.
     */
    private Long findOrCreate(User current, User other, Product product, Long productId) {
        long a = Math.min(current.getId(), other.getId());
        long b = Math.max(current.getId(), other.getId());
        String lockKey = ("chat-start:" + a + ":" + b + ":" + productId).intern();
        TransactionTemplate tx = new TransactionTemplate(transactionManager);
        tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        synchronized (lockKey) {
            return tx.execute(status -> {
                List<Conversation> existing = conversations.findExisting(current.getId(), other.getId(), productId);
                if (!existing.isEmpty()) return existing.get(0).getId();
                return conversations.save(Conversation.builder()
                        .buyer(current).seller(other).product(product).build()).getId();
            });
        }
    }

    @Transactional(readOnly = true)
    public List<ConversationResponse> list(Long userId) {
        return conversations.findAllForUser(userId).stream().map(c -> toConversation(c, userId)).toList();
    }

    /**
     * Lịch sử tin nhắn có phân trang. Trả về theo thứ tự cũ → mới.
     * @param beforeId nếu có, chỉ lấy các tin cũ hơn tin này (dùng cho "Tải tin cũ hơn").
     */
    @Transactional(readOnly = true)
    public List<MessageResponse> history(Long conversationId, Long userId, Long beforeId, Integer size) {
        Conversation c = accessible(conversationId, userId);
        int pageSize = size == null ? DEFAULT_PAGE_SIZE : Math.max(1, Math.min(size, MAX_PAGE_SIZE));
        List<ChatMessage> page = beforeId == null
                ? messages.findLatest(c.getId(), PageRequest.of(0, pageSize))
                : messages.findBefore(c.getId(), beforeId, PageRequest.of(0, pageSize));
        List<ChatMessage> ordered = new ArrayList<>(page);
        Collections.reverse(ordered);
        return ordered.stream().map(m -> toMessage(m, null)).toList();
    }

    @Transactional(readOnly = true)
    public long unreadTotal(Long userId) {
        return messages.countAllUnread(userId);
    }

    @Transactional
    public void markRead(Long conversationId, User reader) {
        Conversation c = accessible(conversationId, reader.getId());
        // Lấy thông tin người còn lại TRƯỚC khi chạy câu update (update dùng clearAutomatically
        // nên sau đó các entity/proxy lazy sẽ bị detach).
        String otherCode = otherParticipant(c, reader.getId()).getStudentCode();
        int updated = messages.markIncomingAsRead(c.getId(), reader.getId());
        notificationService.markConversationNotificationsRead(reader, c.getId());
        if (updated > 0) {
            realtime.toUser(otherCode, RealtimePublisher.QUEUE_READ_RECEIPTS,
                    new ReadReceipt(c.getId(), reader.getId()));
            // Đồng bộ dấu đỏ "Tin nhắn" ở mọi tab của người đọc.
            realtime.toUser(reader.getStudentCode(), RealtimePublisher.QUEUE_CHAT_UNREAD,
                    new ChatUnreadCount(messages.countAllUnread(reader.getId())));
        }
    }

    @Transactional
    public MessageResponse send(Long conversationId, String senderCode, String content, String clientId) {
        if (conversationId == null) throw new IllegalArgumentException("Thiếu mã cuộc trò chuyện.");
        if (!StringUtils.hasText(content)) throw new IllegalArgumentException("Nội dung tin nhắn không được để trống.");
        String trimmed = content.trim();
        if (trimmed.length() > MAX_CONTENT_LENGTH)
            throw new IllegalArgumentException("Tin nhắn không được vượt quá " + MAX_CONTENT_LENGTH + " ký tự.");

        User sender = users.findByStudentCode(senderCode).orElseThrow(() -> new IllegalArgumentException("Không tìm thấy người gửi."));
        Conversation c = accessible(conversationId, sender.getId());
        ChatMessage saved = messages.save(ChatMessage.builder()
                .conversation(c).sender(sender).content(trimmed).read(false).build());
        c.setUpdatedAt(LocalDateTime.now());
        User recipient = otherParticipant(c, sender.getId());

        // Gửi cho cả 2 phía (sau khi commit): người nhận hiển thị tin mới, người gửi thay tin "đang gửi"
        // bằng tin thật nhờ clientId, và các tab khác của người gửi cũng đồng bộ.
        realtime.toUser(recipient.getStudentCode(), RealtimePublisher.QUEUE_MESSAGES, toMessage(saved, null));
        MessageResponse own = toMessage(saved, clientId);
        realtime.toUser(sender.getStudentCode(), RealtimePublisher.QUEUE_MESSAGES, own);

        // Cập nhật dấu đỏ "Tin nhắn" của người nhận (đếm sau khi đã lưu tin mới trong cùng transaction).
        realtime.toUser(recipient.getStudentCode(), RealtimePublisher.QUEUE_CHAT_UNREAD,
                new ChatUnreadCount(messages.countAllUnread(recipient.getId())));

        notificationService.notifyNewMessage(recipient, sender, c.getId());
        return own;
    }

    private Conversation accessible(Long id, Long userId) {
        return conversations.findAccessible(id, userId)
                .orElseThrow(() -> new IllegalArgumentException("Cuộc trò chuyện không tồn tại hoặc bạn không có quyền truy cập."));
    }

    private static User otherParticipant(Conversation c, Long userId) {
        return c.getBuyer().getId().equals(userId) ? c.getSeller() : c.getBuyer();
    }

    private ConversationResponse toConversation(Conversation c, Long userId) {
        User other = otherParticipant(c, userId);
        String lastMessage = messages.findFirstByConversationIdOrderByIdDesc(c.getId())
                .map(ChatMessage::getContent).orElse(null);
        long unread = messages.countUnread(c.getId(), userId);
        return new ConversationResponse(c.getId(), other.getId(), other.getFullName(), other.getAvatarUrl(),
                c.getProduct() == null ? null : c.getProduct().getId(),
                c.getProduct() == null ? null : c.getProduct().getTitle(),
                lastMessage, c.getUpdatedAt(), unread);
    }

    private MessageResponse toMessage(ChatMessage m, String clientId) {
        return new MessageResponse(m.getId(), m.getConversation().getId(), m.getSender().getId(),
                m.getSender().getFullName(), m.getContent(), Boolean.TRUE.equals(m.getRead()),
                m.getCreatedAt(), clientId);
    }
}
