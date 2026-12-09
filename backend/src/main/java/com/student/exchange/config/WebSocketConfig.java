package com.student.exchange.config;

import com.student.exchange.security.JwtUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationContext;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.util.StringUtils;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

import java.util.Arrays;

@Configuration
@EnableWebSocketMessageBroker
@RequiredArgsConstructor
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {
    private final JwtUtils jwtUtils;
    private final UserDetailsService userDetailsService;
    private final ApplicationContext applicationContext;

    /** Danh sách origin, phân tách bằng dấu phẩy. Cấu hình qua app.websocket.allowed-origins. */
    @Value("${app.websocket.allowed-origins}")
    private String allowedOrigins;

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        ThreadPoolTaskScheduler scheduler = new ThreadPoolTaskScheduler();
        scheduler.setPoolSize(1);
        scheduler.setThreadNamePrefix("ws-heartbeat-");
        scheduler.initialize();

        registry.enableSimpleBroker("/topic", "/queue")
                .setHeartbeatValue(new long[]{10000, 10000})
                .setTaskScheduler(scheduler);
        registry.setApplicationDestinationPrefixes("/app");
        registry.setUserDestinationPrefix("/user");
        // Giữ đúng thứ tự tin server đẩy xuống cho từng phiên.
        registry.setPreservePublishOrder(true);
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        String[] origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .map(origin -> origin.replaceAll("/+$", ""))
                .filter(StringUtils::hasText)
                .toArray(String[]::new);
        // /ws: STOMP qua SockJS (tự chuyển sang xhr-streaming/long-polling nếu mạng chặn WebSocket).
        registry.addEndpoint("/ws").setAllowedOriginPatterns(origins).withSockJS();
        // /ws-native: STOMP qua WebSocket thuần (dùng cho công cụ test, Postman...).
        registry.addEndpoint("/ws-native").setAllowedOriginPatterns(origins);
        // Xử lý tin client gửi lên theo đúng thứ tự trong cùng một phiên; nếu không, các tin gửi liên tiếp
        // chạy song song trên nhiều thread và có thể bị lưu sai thứ tự.
        registry.setPreserveReceiveOrder(true);
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(new ChannelInterceptor() {
            @Override
            public Message<?> preSend(Message<?> message, MessageChannel channel) {
                StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
                if (accessor == null || accessor.getCommand() == null) return message;

                switch (accessor.getCommand()) {
                    case CONNECT -> {
                        String error = authenticate(accessor);
                        if (error != null) return reject(accessor, "UNAUTHORIZED: " + error);
                    }
                    case SEND -> {
                        if (accessor.getUser() == null) return reject(accessor, "UNAUTHORIZED: WebSocket chưa được xác thực.");
                        // Client chỉ được gửi tới controller (/app/**). Không cho gửi thẳng vào broker
                        // (/topic, /queue) hay /user/{người khác}/... để tránh giả mạo tin nhắn/thông báo.
                        String destination = accessor.getDestination();
                        if (destination == null || !destination.startsWith("/app/"))
                            return reject(accessor, "FORBIDDEN: Không được phép gửi tới " + destination);
                    }
                    case SUBSCRIBE -> {
                        if (accessor.getUser() == null) return reject(accessor, "UNAUTHORIZED: WebSocket chưa được xác thực.");
                        // Chỉ cho đăng ký các hàng đợi riêng của chính mình.
                        String destination = accessor.getDestination();
                        if (destination == null || !destination.startsWith("/user/queue/"))
                            return reject(accessor, "FORBIDDEN: Không được phép đăng ký " + destination);
                    }
                    default -> { }
                }
                return message;
            }
        });
    }

    /** Trả về null nếu hợp lệ, ngược lại trả về lý do lỗi. */
    private String authenticate(StompHeaderAccessor accessor) {
        String authorization = accessor.getFirstNativeHeader("Authorization");
        if (!StringUtils.hasText(authorization) || !authorization.startsWith("Bearer "))
            return "Thiếu JWT khi kết nối WebSocket.";
        String token = authorization.substring(7);
        if (!jwtUtils.validateToken(token))
            return "JWT WebSocket không hợp lệ hoặc đã hết hạn.";
        try {
            UserDetails user = userDetailsService.loadUserByUsername(jwtUtils.getUsernameFromToken(token));
            if (!user.isAccountNonLocked() || !user.isEnabled()) {
                return "Tài khoản đã bị khóa.";
            }
            accessor.setUser(new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
            return null;
        } catch (RuntimeException e) {
            return "Tài khoản không tồn tại.";
        }
    }

    /**
     * Gửi frame ERROR cho client (Spring sẽ đóng phiên sau đó) và bỏ qua message.
     * Không dùng "throw" vì khi bật preserveReceiveOrder, Spring 6.1 chỉ ghi log exception
     * mà không trả ERROR về client -> client bị treo.
     */
    private Message<?> reject(StompHeaderAccessor source, String reason) {
        StompHeaderAccessor error = StompHeaderAccessor.create(StompCommand.ERROR);
        error.setMessage(reason);
        error.setSessionId(source.getSessionId());
        error.setLeaveMutable(true);
        MessageChannel outbound = applicationContext.getBean("clientOutboundChannel", MessageChannel.class);
        outbound.send(MessageBuilder.createMessage(new byte[0], error.getMessageHeaders()));
        return null;
    }
}
