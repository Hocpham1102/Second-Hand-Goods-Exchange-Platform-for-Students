package com.student.exchange.repository;

import com.student.exchange.entity.ChatMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findByConversationIdOrderByCreatedAtAsc(Long conversationId);

    /** Lấy N tin mới nhất (giảm dần theo id – id tăng dần theo thứ tự lưu) – dùng cho phân trang lịch sử. */
    @Query("select m from ChatMessage m join fetch m.sender where m.conversation.id = :conversationId order by m.id desc")
    List<ChatMessage> findLatest(@Param("conversationId") Long conversationId, Pageable pageable);

    @Query("select m from ChatMessage m join fetch m.sender where m.conversation.id = :conversationId and m.id < :beforeId order by m.id desc")
    List<ChatMessage> findBefore(@Param("conversationId") Long conversationId, @Param("beforeId") Long beforeId, Pageable pageable);

    Optional<ChatMessage> findFirstByConversationIdOrderByIdDesc(Long conversationId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update ChatMessage m set m.read = true where m.conversation.id = :conversationId and m.sender.id <> :userId and m.read = false")
    int markIncomingAsRead(@Param("conversationId") Long conversationId, @Param("userId") Long userId);

    /** Tổng số tin chưa đọc của người dùng trên tất cả cuộc trò chuyện (dấu đỏ ở mục "Tin nhắn"). */
    @Query("""
        select count(m) from ChatMessage m
        where (m.conversation.buyer.id = :userId or m.conversation.seller.id = :userId)
          and m.sender.id <> :userId and m.read = false
        """)
    long countAllUnread(@Param("userId") Long userId);

    @Query("select count(m) from ChatMessage m where m.conversation.id = :conversationId and m.sender.id <> :userId and m.read = false")
    long countUnread(@Param("conversationId") Long conversationId, @Param("userId") Long userId);
}
