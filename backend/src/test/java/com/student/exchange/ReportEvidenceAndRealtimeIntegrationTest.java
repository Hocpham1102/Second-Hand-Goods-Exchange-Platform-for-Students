package com.student.exchange;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.student.exchange.entity.Role;
import com.student.exchange.entity.User;
import com.student.exchange.entity.UserStatus;
import com.student.exchange.repository.*;
import com.student.exchange.security.JwtUtils;
import com.student.exchange.service.StorageService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.messaging.converter.MappingJackson2MessageConverter;
import org.springframework.messaging.simp.stomp.StompFrameHandler;
import org.springframework.messaging.simp.stomp.StompHeaders;
import org.springframework.messaging.simp.stomp.StompSession;
import org.springframework.messaging.simp.stomp.StompSessionHandlerAdapter;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.socket.WebSocketHttpHeaders;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;

import java.lang.reflect.Type;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

// Uses a dedicated real PostgreSQL database: never point this suite at development data.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.datasource.url=jdbc:postgresql://${TEST_DB_HOST:localhost}:${TEST_DB_PORT:5433}/student_exchange_test",
        "spring.datasource.username=${TEST_DB_USER:postgres}",
        "spring.datasource.password=${TEST_DB_PASSWORD:postgrespassword}",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.open-in-view=false",
        "app.cors.allowed-origins=http://localhost:3000,https://*.vercel.app,https://custom-app.example.com/",
        "app.websocket.allowed-origins=http://localhost:3000,https://*.vercel.app,https://custom-app.example.com/"
})
@EnabledIfEnvironmentVariable(named = "DEAL_INTEGRATION_TESTS", matches = "true")
class ReportEvidenceAndRealtimeIntegrationTest {

    private static final byte[] MINIMAL_PNG = new byte[]{
            (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
            0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
            0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
            0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, (byte) 0xC4, (byte) 0x89,
            0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41, 0x54,
            0x78, (byte) 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01,
            0x0D, 0x0A, 0x2D, (byte) 0xB4,
            0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44,
            (byte) 0xAE, 0x42, 0x60, (byte) 0x82
    };

    @LocalServerPort
    int port;

    @Autowired TestRestTemplate http;
    @Autowired ObjectMapper objectMapper;
    @Autowired NotificationRepository notifications;
    @Autowired ReportRepository reports;
    @Autowired ReviewRepository reviews;
    @Autowired TransactionRepository transactions;
    @Autowired ChatMessageRepository chatMessages;
    @Autowired ConversationRepository conversations;
    @Autowired ProductRepository products;
    @Autowired UserRepository users;
    @Autowired CategoryRepository categories;
    @Autowired JwtUtils jwt;
    @Autowired PasswordEncoder passwords;
    @Autowired StorageService storageService;

    private final List<String> uploadedUrlsToCleanup = new ArrayList<>();
    private User reporter, reported, admin;

    @BeforeEach
    void setup() {
        http.getRestTemplate().setRequestFactory(new JdkClientHttpRequestFactory());
        notifications.deleteAll();
        reports.deleteAll();
        reviews.deleteAll();
        transactions.deleteAll();
        chatMessages.deleteAll();
        conversations.deleteAll();
        products.deleteAll();
        users.deleteAll();
        categories.deleteAll();

        reporter = createUser("20217001", "Nguyễn Văn Reporter", Role.ROLE_STUDENT);
        reported = createUser("20217002", "Trần Thị Reported", Role.ROLE_STUDENT);
        admin = createUser("ADMIN70", "Admin Reviewer", Role.ROLE_ADMIN);
    }

    @AfterEach
    void cleanupUploads() {
        for (String url : uploadedUrlsToCleanup) {
            storageService.deleteFile(url);
        }
        uploadedUrlsToCleanup.clear();
    }

    private User createUser(String studentCode, String fullName, Role role) {
        return users.save(User.builder()
                .studentCode(studentCode)
                .fullName(fullName)
                .email(studentCode.toLowerCase(Locale.ROOT) + "@hcmut.edu.vn")
                .phone("0901234567")
                .universityName("Đại học Bách Khoa")
                .campus("KTX Khu A")
                .password(passwords.encode("123456"))
                .role(role)
                .status(UserStatus.ACTIVE)
                .isVerified(true)
                .build());
    }

    private ResponseEntity<JsonNode> request(HttpMethod method, String path, User user, Object body) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (user != null) {
            headers.setBearerAuth(jwt.generateToken(user.getStudentCode()));
        }
        return http.exchange("/api/v1" + path, method, new HttpEntity<>(body, headers), JsonNode.class);
    }

    private ResponseEntity<JsonNode> uploadMultipart(User user, String filename, String contentType, byte[] bytes) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);
        if (user != null) {
            headers.setBearerAuth(jwt.generateToken(user.getStudentCode()));
        }

        HttpHeaders fileHeaders = new HttpHeaders();
        if (contentType != null) {
            fileHeaders.setContentType(MediaType.parseMediaType(contentType));
        }
        ByteArrayResource resource = new ByteArrayResource(bytes) {
            @Override
            public String getFilename() {
                return filename;
            }
        };
        HttpEntity<ByteArrayResource> filePart = new HttpEntity<>(resource, fileHeaders);
        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        body.add("file", filePart);

        ResponseEntity<JsonNode> res = http.exchange(
                "/api/v1/upload",
                HttpMethod.POST,
                new HttpEntity<>(body, headers),
                JsonNode.class
        );
        if (res.getStatusCode().is2xxSuccessful() && res.getBody() != null) {
            String url = res.getBody().path("data").path("url").asText(null);
            if (url != null) {
                uploadedUrlsToCleanup.add(url);
            }
        }
        return res;
    }

    private StompSession connectStomp(User user) throws Exception {
        WebSocketStompClient stompClient = new WebSocketStompClient(new StandardWebSocketClient());
        MappingJackson2MessageConverter converter = new MappingJackson2MessageConverter();
        converter.setObjectMapper(objectMapper);
        stompClient.setMessageConverter(converter);
        StompHeaders connectHeaders = new StompHeaders();
        connectHeaders.add("Authorization", "Bearer " + jwt.generateToken(user.getStudentCode()));
        String wsUrl = "ws://localhost:" + port + "/ws-native";
        return stompClient.connectAsync(wsUrl, new WebSocketHttpHeaders(), connectHeaders,
                new StompSessionHandlerAdapter() {}).get(5, TimeUnit.SECONDS);
    }

    private BlockingQueue<JsonNode> subscribeJson(StompSession session, String destination) {
        BlockingQueue<JsonNode> queue = new LinkedBlockingQueue<>();
        session.subscribe(destination, new StompFrameHandler() {
            @Override
            public Type getPayloadType(StompHeaders headers) {
                return JsonNode.class;
            }

            @Override
            public void handleFrame(StompHeaders headers, Object payload) {
                queue.add((JsonNode) payload);
            }
        });
        return queue;
    }

    @Test
    void multiImageReportCreateFetchAndAdminResolve() {
        // 1. Upload valid image files (including uppercase extension & unsafe extension fallback)
        ResponseEntity<JsonNode> uploadPng = uploadMultipart(reporter, "proof-1.png", "image/png", MINIMAL_PNG);
        assertThat(uploadPng.getStatusCode()).isEqualTo(HttpStatus.OK);
        String uploadedUrl1 = uploadPng.getBody().path("data").path("url").asText();
        assertThat(uploadedUrl1).matches("^/uploads/[A-Za-z0-9._-]+\\.png$");

        ResponseEntity<byte[]> servedFile = http.getForEntity(uploadedUrl1, byte[].class);
        assertThat(servedFile.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(servedFile.getBody()).isEqualTo(MINIMAL_PNG);

        ResponseEntity<JsonNode> uploadUpperJpg = uploadMultipart(reporter, "PROOF-2.JPG", "image/jpeg", MINIMAL_PNG);
        assertThat(uploadUpperJpg.getStatusCode()).isEqualTo(HttpStatus.OK);
        String uploadedUrl2 = uploadUpperJpg.getBody().path("data").path("url").asText();
        assertThat(uploadedUrl2).endsWith(".jpg");

        ResponseEntity<JsonNode> uploadUnsafeExt = uploadMultipart(reporter, "sneaky.html", "image/png", MINIMAL_PNG);
        assertThat(uploadUnsafeExt.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(uploadUnsafeExt.getBody().path("data").path("url").asText()).endsWith(".png");

        // 2. Create report with multiple evidenceUrls (plus duplicate) and blank evidenceUrl
        Map<String, Object> createBody = new HashMap<>();
        createBody.put("reportedUserId", reported.getId());
        createBody.put("reason", "SCAM");
        createBody.put("description", "Báo cáo vi phạm kèm nhiều ảnh bằng chứng rõ nét.");
        createBody.put("evidenceUrl", "");
        createBody.put("evidenceUrls", List.of(uploadedUrl1, uploadedUrl1, "https://cdn.example.com/proof-3.png", uploadedUrl2));

        ResponseEntity<JsonNode> createdRes = request(HttpMethod.POST, "/reports", reporter, createBody);
        assertThat(createdRes.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        JsonNode created = createdRes.getBody().path("data");
        long reportId = created.path("id").asLong();
        assertThat(created.path("evidenceUrl").isNull()).isTrue();
        assertThat(created.path("evidenceUrls")).hasSize(3);
        assertThat(created.path("evidenceUrls").get(0).asText()).isEqualTo(uploadedUrl1);
        assertThat(created.path("evidenceUrls").get(1).asText()).isEqualTo("https://cdn.example.com/proof-3.png");
        assertThat(created.path("evidenceUrls").get(2).asText()).isEqualTo(uploadedUrl2);

        // 3. Fetch via /reports (mine) and /reports/admin with open-in-view=false
        ResponseEntity<JsonNode> mineRes = request(HttpMethod.GET, "/reports", reporter, null);
        assertThat(mineRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode mineFirst = mineRes.getBody().path("data").path("content").get(0);
        assertThat(mineFirst.path("evidenceUrls")).hasSize(3);

        ResponseEntity<JsonNode> adminListRes = request(HttpMethod.GET, "/reports/admin?status=OPEN", admin, null);
        assertThat(adminListRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode adminFirst = adminListRes.getBody().path("data").path("content").get(0);
        assertThat(adminFirst.path("evidenceUrls")).hasSize(3);

        // 4. Resolve report as admin and verify evidenceUrls & notification persist
        ResponseEntity<JsonNode> resolvedRes = request(HttpMethod.POST, "/reports/" + reportId + "/resolve",
                admin, Map.of("status", "CONFIRMED", "resolutionNote", "Đã xác minh đầy đủ 3 ảnh bằng chứng."));
        assertThat(resolvedRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode resolved = resolvedRes.getBody().path("data");
        assertThat(resolved.path("status").asText()).isEqualTo("CONFIRMED");
        assertThat(resolved.path("evidenceUrls")).hasSize(3);
        assertThat(notifications.countByRecipientIdAndReadFalse(reporter.getId())).isEqualTo(1);

        // 5. Report without evidenceUrls returns empty array (never null)
        ResponseEntity<JsonNode> noEvidenceRes = request(HttpMethod.POST, "/reports", reported, Map.of(
                "reportedUserId", reporter.getId(),
                "reason", "OTHER",
                "description", "Báo cáo không kèm ảnh bằng chứng để kiểm tra mảng rỗng."
        ));
        assertThat(noEvidenceRes.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(noEvidenceRes.getBody().path("data").path("evidenceUrls").isArray()).isTrue();
        assertThat(noEvidenceRes.getBody().path("data").path("evidenceUrls")).isEmpty();
    }

    @Test
    void rejectsInvalidReportEvidenceAndUnsafeUploads() {
        // Upload rejections
        assertThat(uploadMultipart(null, "a.png", "image/png", MINIMAL_PNG).getStatusCode())
                .isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(uploadMultipart(reporter, "empty.png", "image/png", new byte[0]).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(uploadMultipart(reporter, "xss.svg", "image/svg+xml",
                "<svg xmlns='http://www.w3.org/2000/svg'/>".getBytes(StandardCharsets.UTF_8)).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(uploadMultipart(reporter, "xss2.svg", "image/svg+xml; charset=utf-8",
                "<svg/>".getBytes(StandardCharsets.UTF_8)).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(uploadMultipart(reporter, "notes.txt", "text/plain", "hello".getBytes(StandardCharsets.UTF_8)).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);

        // Report evidence validation rejections
        assertThat(request(HttpMethod.POST, "/reports", reporter, Map.of(
                "reportedUserId", reported.getId(),
                "reason", "SCAM",
                "description", "Kiểm tra chặn javascript URL trong evidenceUrl.",
                "evidenceUrl", "javascript:alert(1)"
        )).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);

        assertThat(request(HttpMethod.POST, "/reports", reporter, Map.of(
                "reportedUserId", reported.getId(),
                "reason", "SCAM",
                "description", "Kiểm tra chặn javascript URL trong evidenceUrls.",
                "evidenceUrls", List.of("javascript:alert(1)")
        )).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);

        assertThat(request(HttpMethod.POST, "/reports", reporter, Map.of(
                "reportedUserId", reported.getId(),
                "reason", "SCAM",
                "description", "Kiểm tra chặn path traversal trong evidenceUrls.",
                "evidenceUrls", List.of("/uploads/../secret.png")
        )).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);

        assertThat(request(HttpMethod.POST, "/reports", reporter, Map.of(
                "reportedUserId", reported.getId(),
                "reason", "SCAM",
                "description", "Kiểm tra chặn vượt quá 5 ảnh bằng chứng.",
                "evidenceUrls", List.of(
                        "/uploads/1.jpg", "/uploads/2.jpg", "/uploads/3.jpg",
                        "/uploads/4.jpg", "/uploads/5.jpg", "/uploads/6.jpg"
                )
        )).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);

        assertThat(request(HttpMethod.POST, "/reports", reporter, Map.of(
                "reportedUserId", reported.getId(),
                "reason", "SCAM",
                "description", "Kiểm tra chặn phần tử rỗng trong evidenceUrls.",
                "evidenceUrls", List.of("")
        )).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void realtimeStompDeliveryAcrossTwoAuthenticatedSessions() throws Exception {
        StompSession senderSession = connectStomp(reporter);
        StompSession recipientSession = connectStomp(reported);

        try {
            BlockingQueue<JsonNode> senderMessages = subscribeJson(senderSession, "/user/queue/messages");
            BlockingQueue<JsonNode> senderNotifications = subscribeJson(senderSession, "/user/queue/notifications");
            BlockingQueue<JsonNode> senderReadReceipts = subscribeJson(senderSession, "/user/queue/read-receipts");

            BlockingQueue<JsonNode> recipientMessages = subscribeJson(recipientSession, "/user/queue/messages");
            BlockingQueue<JsonNode> recipientChatUnread = subscribeJson(recipientSession, "/user/queue/chat-unread");
            BlockingQueue<JsonNode> recipientNotifications = subscribeJson(recipientSession, "/user/queue/notifications");
            BlockingQueue<JsonNode> recipientNotifCount = subscribeJson(recipientSession, "/user/queue/notification-count");

            // Allow SimpleBroker to finish processing SUBSCRIBE frames before triggering events.
            Thread.sleep(250);

            ResponseEntity<JsonNode> convRes = request(HttpMethod.POST, "/chat/conversations",
                    reporter, Map.of("otherUserId", reported.getId()));
            assertThat(convRes.getStatusCode()).isEqualTo(HttpStatus.OK);
            long conversationId = convRes.getBody().path("data").path("id").asLong();

            senderSession.send("/app/chat.send", Map.of(
                    "conversationId", conversationId,
                    "content", "Xin chào realtime STOMP!",
                    "clientId", "cid-test-1"
            ));

            JsonNode recipientMsg = recipientMessages.poll(5, TimeUnit.SECONDS);
            assertThat(recipientMsg).isNotNull();
            assertThat(recipientMsg.path("content").asText()).isEqualTo("Xin chào realtime STOMP!");
            assertThat(recipientMsg.path("conversationId").asLong()).isEqualTo(conversationId);
            assertThat(recipientMsg.path("clientId").isNull()).isTrue();

            JsonNode senderEcho = senderMessages.poll(5, TimeUnit.SECONDS);
            assertThat(senderEcho).isNotNull();
            assertThat(senderEcho.path("clientId").asText()).isEqualTo("cid-test-1");

            JsonNode unreadFrame = recipientChatUnread.poll(5, TimeUnit.SECONDS);
            assertThat(unreadFrame).isNotNull();
            assertThat(unreadFrame.path("count").asLong()).isEqualTo(1L);

            JsonNode notifFrame = recipientNotifications.poll(5, TimeUnit.SECONDS);
            assertThat(notifFrame).isNotNull();
            assertThat(notifFrame.path("type").asText()).isEqualTo("NEW_MESSAGE");
            assertThat(notifFrame.path("referenceId").asLong()).isEqualTo(conversationId);

            // Marking conversation as read syncs chat-unread, notification-count, and read-receipts
            ResponseEntity<JsonNode> readRes = request(HttpMethod.PUT,
                    "/chat/conversations/" + conversationId + "/read", reported, null);
            assertThat(readRes.getStatusCode()).isEqualTo(HttpStatus.OK);

            JsonNode clearedChatUnread = recipientChatUnread.poll(5, TimeUnit.SECONDS);
            assertThat(clearedChatUnread).isNotNull();
            assertThat(clearedChatUnread.path("count").asLong()).isZero();

            JsonNode clearedNotifCount = recipientNotifCount.poll(5, TimeUnit.SECONDS);
            assertThat(clearedNotifCount).isNotNull();
            assertThat(clearedNotifCount.path("count").asLong()).isZero();

            JsonNode receipt = senderReadReceipts.poll(5, TimeUnit.SECONDS);
            assertThat(receipt).isNotNull();
            assertThat(receipt.path("conversationId").asLong()).isEqualTo(conversationId);
            assertThat(receipt.path("readerId").asLong()).isEqualTo(reported.getId());

            // Admin report resolution pushes REPORT_RESOLVED notification in real time to reporter
            ResponseEntity<JsonNode> reportRes = request(HttpMethod.POST, "/reports", reporter, Map.of(
                    "reportedUserId", reported.getId(),
                    "reason", "NO_SHOW",
                    "description", "Báo cáo để kiểm tra thông báo realtime khi admin xử lý."
            ));
            assertThat(reportRes.getStatusCode()).isEqualTo(HttpStatus.CREATED);
            long reportId = reportRes.getBody().path("data").path("id").asLong();

            ResponseEntity<JsonNode> resolveRes = request(HttpMethod.POST, "/reports/" + reportId + "/resolve",
                    admin, Map.of("status", "DISMISSED", "resolutionNote", "Hai bên đã trao đổi lại."));
            assertThat(resolveRes.getStatusCode()).isEqualTo(HttpStatus.OK);

            JsonNode reportNotif = senderNotifications.poll(5, TimeUnit.SECONDS);
            assertThat(reportNotif).isNotNull();
            assertThat(reportNotif.path("type").asText()).isEqualTo("REPORT_RESOLVED");
            assertThat(reportNotif.path("referenceId").asLong()).isEqualTo(reportId);
        } finally {
            if (senderSession.isConnected()) senderSession.disconnect();
            if (recipientSession.isConnected()) recipientSession.disconnect();
        }
    }

    @Test
    void corsAllowsConfiguredOriginAndRejectsDisallowedOrigin() {
        HttpHeaders allowedHeaders = new HttpHeaders();
        allowedHeaders.setOrigin("http://localhost:3000");
        allowedHeaders.setAccessControlRequestMethod(HttpMethod.GET);
        ResponseEntity<String> allowedRes = http.exchange(
                "/api/v1/products",
                HttpMethod.OPTIONS,
                new HttpEntity<>(allowedHeaders),
                String.class
        );
        assertThat(allowedRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(allowedRes.getHeaders().getAccessControlAllowOrigin()).isEqualTo("http://localhost:3000");

        // Wildcard Vercel preview origin works for REST CORS and SockJS /ws/info (single ACAO header)
        HttpHeaders vercelHeaders = new HttpHeaders();
        vercelHeaders.setOrigin("https://campus-exchange-git-main.vercel.app");
        vercelHeaders.setAccessControlRequestMethod(HttpMethod.GET);
        ResponseEntity<String> vercelPreflight = http.exchange(
                "/api/v1/products",
                HttpMethod.OPTIONS,
                new HttpEntity<>(vercelHeaders),
                String.class
        );
        assertThat(vercelPreflight.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(vercelPreflight.getHeaders().getAccessControlAllowOrigin())
                .isEqualTo("https://campus-exchange-git-main.vercel.app");

        HttpHeaders wsHeaders = new HttpHeaders();
        wsHeaders.setOrigin("https://campus-exchange-git-main.vercel.app");
        ResponseEntity<String> wsInfoRes = http.exchange(
                "/ws/info",
                HttpMethod.GET,
                new HttpEntity<>(wsHeaders),
                String.class
        );
        assertThat(wsInfoRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(wsInfoRes.getHeaders().get(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN))
                .containsExactly("https://campus-exchange-git-main.vercel.app");

        // Trailing slash in configured origin is stripped so matching succeeds
        HttpHeaders trailingSlashHeaders = new HttpHeaders();
        trailingSlashHeaders.setOrigin("https://custom-app.example.com");
        trailingSlashHeaders.setAccessControlRequestMethod(HttpMethod.GET);
        ResponseEntity<String> trailingSlashRes = http.exchange(
                "/api/v1/products",
                HttpMethod.OPTIONS,
                new HttpEntity<>(trailingSlashHeaders),
                String.class
        );
        assertThat(trailingSlashRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(trailingSlashRes.getHeaders().getAccessControlAllowOrigin())
                .isEqualTo("https://custom-app.example.com");

        HttpHeaders disallowedHeaders = new HttpHeaders();
        disallowedHeaders.setOrigin("https://evil.example.com");
        disallowedHeaders.setAccessControlRequestMethod(HttpMethod.GET);
        ResponseEntity<String> disallowedRes = http.exchange(
                "/api/v1/products",
                HttpMethod.OPTIONS,
                new HttpEntity<>(disallowedHeaders),
                String.class
        );
        assertThat(disallowedRes.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(disallowedRes.getHeaders().getAccessControlAllowOrigin()).isNull();
    }
}
