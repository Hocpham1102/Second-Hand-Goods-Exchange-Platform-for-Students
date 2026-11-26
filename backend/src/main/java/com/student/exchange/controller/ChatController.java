package com.student.exchange.controller;

import com.student.exchange.dto.ApiResponse;
import com.student.exchange.dto.ChatDtos.*;
import com.student.exchange.entity.User;
import com.student.exchange.repository.UserRepository;
import com.student.exchange.service.ChatService;
import com.student.exchange.service.RealtimePublisher;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/v1/chat")
@RequiredArgsConstructor
public class ChatController {
    private final ChatService chatService;
    private final UserRepository users;
    private final RealtimePublisher realtime;

    @PostMapping("/conversations")
    public ResponseEntity<ApiResponse<ConversationResponse>> start(
            @AuthenticationPrincipal UserDetails principal,
            @RequestBody StartConversationRequest request) {
        User current = current(principal);
        return ResponseEntity.ok(ApiResponse.ok("Đã mở cuộc trò chuyện", chatService.start(current.getId(), request)));
    }

    @GetMapping("/conversations")
    public ResponseEntity<ApiResponse<List<ConversationResponse>>> conversations(
            @AuthenticationPrincipal UserDetails principal) {
        return ResponseEntity.ok(ApiResponse.ok(chatService.list(current(principal).getId())));
    }

    /** Tổng số tin nhắn chưa đọc – dùng cho dấu đỏ ở mục "Tin nhắn" trên Navbar. */
    @GetMapping("/unread-count")
    public ResponseEntity<ApiResponse<Long>> unreadCount(@AuthenticationPrincipal UserDetails principal) {
        return ResponseEntity.ok(ApiResponse.ok(chatService.unreadTotal(current(principal).getId())));
    }

    @GetMapping("/conversations/{id}/messages")
    public ResponseEntity<ApiResponse<List<MessageResponse>>> history(
            @PathVariable Long id,
            @RequestParam(required = false) Long before,
            @RequestParam(required = false) Integer size,
            @AuthenticationPrincipal UserDetails principal) {
        return ResponseEntity.ok(ApiResponse.ok(chatService.history(id, current(principal).getId(), before, size)));
    }

    @PutMapping("/conversations/{id}/read")
    public ResponseEntity<ApiResponse<Void>> markRead(
            @PathVariable Long id, @AuthenticationPrincipal UserDetails principal) {
        chatService.markRead(id, current(principal));
        return ResponseEntity.ok(ApiResponse.ok("Đã đánh dấu tin nhắn đã đọc", null));
    }

    /** Client gửi tin qua STOMP: SEND /app/chat.send. Lỗi được trả về /user/queue/errors kèm clientId. */
    @MessageMapping("/chat.send")
    public void send(@Payload SendMessageRequest request, Principal principal) {
        if (principal == null) return; // đã bị chặn ở interceptor, phòng hờ
        try {
            chatService.send(request.conversationId(), principal.getName(), request.content(), request.clientId());
        } catch (IllegalArgumentException e) {
            sendError(principal, request, e.getMessage());
        } catch (RuntimeException e) {
            log.error("Gửi tin nhắn thất bại", e);
            sendError(principal, request, "Không thể gửi tin nhắn, vui lòng thử lại.");
        }
    }

    private void sendError(Principal principal, SendMessageRequest request, String message) {
        realtime.toUser(principal.getName(), RealtimePublisher.QUEUE_ERRORS,
                new ChatError(request.clientId(), request.conversationId(), message));
    }

    private User current(UserDetails principal) {
        if (principal == null) throw new IllegalArgumentException("Vui lòng đăng nhập.");
        return users.findByStudentCode(principal.getUsername())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản."));
    }
}
