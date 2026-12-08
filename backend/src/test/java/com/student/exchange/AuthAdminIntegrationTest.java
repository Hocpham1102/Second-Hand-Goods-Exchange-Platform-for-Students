package com.student.exchange;

import com.fasterxml.jackson.databind.JsonNode;
import com.student.exchange.entity.Role;
import com.student.exchange.entity.User;
import com.student.exchange.entity.UserStatus;
import com.student.exchange.repository.CategoryRepository;
import com.student.exchange.repository.ChatMessageRepository;
import com.student.exchange.repository.ConversationRepository;
import com.student.exchange.repository.NotificationRepository;
import com.student.exchange.repository.ProductRepository;
import com.student.exchange.repository.ReportRepository;
import com.student.exchange.repository.ReviewRepository;
import com.student.exchange.repository.TransactionRepository;
import com.student.exchange.repository.UserRepository;
import com.student.exchange.security.JwtUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.messaging.converter.StringMessageConverter;
import org.springframework.messaging.simp.stomp.StompHeaders;
import org.springframework.messaging.simp.stomp.StompSession;
import org.springframework.messaging.simp.stomp.StompSessionHandlerAdapter;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.socket.WebSocketHttpHeaders;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;

import java.net.URI;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

// Uses a dedicated real PostgreSQL database: never point this suite at development data.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.datasource.url=jdbc:postgresql://${TEST_DB_HOST:localhost}:${TEST_DB_PORT:5433}/student_exchange_test",
        "spring.datasource.username=${TEST_DB_USER:postgres}",
        "spring.datasource.password=${TEST_DB_PASSWORD:postgrespassword}",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.open-in-view=false"
})
@EnabledIfEnvironmentVariable(named = "DEAL_INTEGRATION_TESTS", matches = "true")
class AuthAdminIntegrationTest {

    @LocalServerPort
    int port;

    @Autowired TestRestTemplate http;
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
    }

    private User createUser(String studentCode, String fullName, String email, String universityName,
                            Role role, UserStatus status) {
        return users.save(User.builder()
                .studentCode(studentCode)
                .fullName(fullName)
                .email(email)
                .phone("0901234567")
                .universityName(universityName)
                .campus("KTX Khu A")
                .password(passwords.encode("123456"))
                .role(role)
                .status(status)
                .isVerified(true)
                .build());
    }

    private ResponseEntity<JsonNode> request(HttpMethod method, String path, String token, Object body) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) {
            headers.setBearerAuth(token);
        }
        return http.exchange("/api/v1" + path, method, new HttpEntity<>(body, headers), JsonNode.class);
    }

    private ResponseEntity<JsonNode> requestUri(HttpMethod method, URI uri, String token, Object body) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (token != null) {
            headers.setBearerAuth(token);
        }
        return http.exchange(uri, method, new HttpEntity<>(body, headers), JsonNode.class);
    }

    private StompSession connectStomp(String token) throws Exception {
        WebSocketStompClient stompClient = new WebSocketStompClient(new StandardWebSocketClient());
        stompClient.setMessageConverter(new StringMessageConverter());
        StompHeaders connectHeaders = new StompHeaders();
        connectHeaders.add("Authorization", "Bearer " + token);
        String wsUrl = "ws://localhost:" + port + "/ws-native";
        return stompClient.connectAsync(wsUrl, new WebSocketHttpHeaders(), connectHeaders,
                new StompSessionHandlerAdapter() {}).get(5, TimeUnit.SECONDS);
    }

    @Test
    void lockedAccountIsBlockedAcrossLoginRestAndWebSocket() throws Exception {
        User student = createUser("20219001", "Sinh Viên A", "sva@hcmut.edu.vn", "Đại học Bách Khoa",
                Role.ROLE_STUDENT, UserStatus.ACTIVE);
        User admin = createUser("ADMIN90", "Admin Test", "admin90@hcmut.edu.vn", "Hệ Thống",
                Role.ROLE_ADMIN, UserStatus.ACTIVE);

        String studentToken = jwt.generateToken(student.getStudentCode());
        String adminToken = jwt.generateToken(admin.getStudentCode());

        // Active user can log in, call REST, and connect WebSocket STOMP
        ResponseEntity<JsonNode> activeLogin = request(HttpMethod.POST, "/auth/login", null,
                Map.of("studentCode", "20219001", "password", "123456"));
        assertThat(activeLogin.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(request(HttpMethod.GET, "/users/me", studentToken, null).getStatusCode()).isEqualTo(HttpStatus.OK);

        StompSession activeSession = connectStomp(studentToken);
        assertThat(activeSession.isConnected()).isTrue();
        activeSession.disconnect();

        // Admin cannot lock another admin
        ResponseEntity<JsonNode> lockAdminRes = request(HttpMethod.PUT, "/admin/users/" + admin.getId() + "/status",
                adminToken, Map.of("status", "LOCKED"));
        assertThat(lockAdminRes.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);

        // Admin locks student
        ResponseEntity<JsonNode> lockRes = request(HttpMethod.PUT, "/admin/users/" + student.getId() + "/status",
                adminToken, Map.of("status", "LOCKED"));
        assertThat(lockRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(lockRes.getBody().path("data").path("status").asText()).isEqualTo("LOCKED");

        // 1. Login blocked
        ResponseEntity<JsonNode> lockedLogin = request(HttpMethod.POST, "/auth/login", null,
                Map.of("studentCode", "20219001", "password", "123456"));
        assertThat(lockedLogin.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(lockedLogin.getBody().path("success").asBoolean()).isFalse();

        // 2. Existing JWT blocked on protected REST endpoints (401 Unauthorized)
        assertThat(request(HttpMethod.GET, "/users/me", studentToken, null).getStatusCode())
                .isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(request(HttpMethod.GET, "/auth/me", studentToken, null).getStatusCode())
                .isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(request(HttpMethod.GET, "/deals", studentToken, null).getStatusCode())
                .isEqualTo(HttpStatus.UNAUTHORIZED);

        // 3. Existing JWT rejected on WebSocket STOMP CONNECT
        assertThatThrownBy(() -> connectStomp(studentToken)).isInstanceOf(Exception.class);

        // Unlock restores access
        ResponseEntity<JsonNode> unlockRes = request(HttpMethod.PUT, "/admin/users/" + student.getId() + "/status",
                adminToken, Map.of("status", "ACTIVE"));
        assertThat(unlockRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(request(HttpMethod.GET, "/users/me", studentToken, null).getStatusCode()).isEqualTo(HttpStatus.OK);

        StompSession unlockedSession = connectStomp(studentToken);
        assertThat(unlockedSession.isConnected()).isTrue();
        unlockedSession.disconnect();
    }

    @Test
    void searchUsersWorksOnPostgresWithKeywordNullStatusAndRole() {
        User s1 = createUser("20210011", "Nguyễn Văn An", "an.nguyen@hcmut.edu.vn", "Đại học Bách Khoa",
                Role.ROLE_STUDENT, UserStatus.ACTIVE);
        User s2 = createUser("20210022", "Trần Thị Bình", "binh.tran@uit.edu.vn", "Đại học CNTT",
                Role.ROLE_STUDENT, UserStatus.LOCKED);
        User admin = createUser("ADMIN01", "Quản Trị Viên", "admin@hcmut.edu.vn", "Đại học Bách Khoa",
                Role.ROLE_ADMIN, UserStatus.ACTIVE);

        // Null keyword (previously failed on PostgreSQL without CAST(:keyword AS string))
        Page<User> all = users.searchUsers(null, null, null, PageRequest.of(0, 10));
        assertThat(all.getTotalElements()).isEqualTo(3);

        // Keyword matching universityName
        Page<User> bkUsers = users.searchUsers("bách khoa", null, null, PageRequest.of(0, 10));
        assertThat(bkUsers.getContent()).extracting(User::getId)
                .containsExactlyInAnyOrder(s1.getId(), admin.getId());

        // Keyword + status + role
        Page<User> activeBkStudents = users.searchUsers("bách khoa", UserStatus.ACTIVE, Role.ROLE_STUDENT, PageRequest.of(0, 10));
        assertThat(activeBkStudents.getContent()).extracting(User::getId).containsExactly(s1.getId());

        // Keyword matching email + LOCKED status
        Page<User> lockedByEmail = users.searchUsers("BINH.TRAN@UIT", UserStatus.LOCKED, Role.ROLE_STUDENT, PageRequest.of(0, 10));
        assertThat(lockedByEmail.getContent()).extracting(User::getId).containsExactly(s2.getId());

        // Admin endpoint normalizes blank keyword to null and enforces ROLE_ADMIN
        String studentToken = jwt.generateToken(s1.getStudentCode());
        String adminToken = jwt.generateToken(admin.getStudentCode());
        assertThat(request(HttpMethod.GET, "/admin/users", studentToken, null).getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);

        ResponseEntity<JsonNode> adminSearchBlank = requestUri(HttpMethod.GET,
                URI.create(http.getRootUri() + "/api/v1/admin/users?keyword=%20%20&status=LOCKED&role=ROLE_STUDENT"),
                adminToken, null);
        assertThat(adminSearchBlank.getStatusCode()).isEqualTo(HttpStatus.OK);
        JsonNode content = adminSearchBlank.getBody().path("data").path("content");
        assertThat(content.size()).isEqualTo(1);
        assertThat(content.get(0).path("studentCode").asText()).isEqualTo("20210022");
    }

    @Test
    void trustScoreIsNullByDefaultAcrossEndpoints() {
        User admin = createUser("ADMIN02", "Admin", "admin02@hcmut.edu.vn", "Bách Khoa",
                Role.ROLE_ADMIN, UserStatus.ACTIVE);
        assertThat(admin.getTrustScore()).isNull();

        Map<String, Object> registerBody = Map.of(
                "studentCode", "20225555",
                "password", "123456",
                "fullName", "Lê Minh Châu",
                "email", "chau@hcmut.edu.vn",
                "phone", "0988777666",
                "universityName", "Đại học Khoa học Tự nhiên",
                "campus", "Cơ sở Linh Trung"
        );
        ResponseEntity<JsonNode> regRes = request(HttpMethod.POST, "/auth/register", null, registerBody);
        assertThat(regRes.getStatusCode()).isEqualTo(HttpStatus.OK);

        JsonNode regData = regRes.getBody().path("data");
        assertThat(regData.path("trustScore").isNull()).isTrue();
        assertThat(regData.path("phone").asText()).isEqualTo("0988777666");
        assertThat(regData.path("avatarUrl").isNull()).isTrue();

        long userId = regData.path("id").asLong();
        String token = regData.path("token").asText();

        assertThat(request(HttpMethod.GET, "/auth/me", token, null).getBody().path("data").path("trustScore").isNull())
                .isTrue();
        assertThat(request(HttpMethod.GET, "/users/me", token, null).getBody().path("data").path("trustScore").isNull())
                .isTrue();
        assertThat(request(HttpMethod.GET, "/users/" + userId + "/trust", null, null)
                .getBody().path("data").path("trustScore").isNull()).isTrue();

        String adminToken = jwt.generateToken(admin.getStudentCode());
        ResponseEntity<JsonNode> adminUsers = request(HttpMethod.GET, "/admin/users?keyword=20225555", adminToken, null);
        assertThat(adminUsers.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(adminUsers.getBody().path("data").path("content").get(0).path("trustScore").isNull()).isTrue();
    }

    @Test
    void avatarUrlUpdateValidationAndClearWorkProperly() {
        User student = createUser("20218888", "Phạm Thu Hà", "ha@hcmut.edu.vn", "Bách Khoa",
                Role.ROLE_STUDENT, UserStatus.ACTIVE);
        String token = jwt.generateToken(student.getStudentCode());

        // 1. Set relative /uploads/ avatar and verify AuthResponse includes phone & avatarUrl
        Map<String, Object> update1 = new HashMap<>();
        update1.put("fullName", "Phạm Thu Hà");
        update1.put("email", "ha@hcmut.edu.vn");
        update1.put("phone", "0911222333");
        update1.put("universityName", "Bách Khoa");
        update1.put("campus", "KTX Khu B");
        update1.put("avatarUrl", "  /uploads/avatar-ha.png  ");

        ResponseEntity<JsonNode> res1 = request(HttpMethod.PUT, "/users/me", token, update1);
        assertThat(res1.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(res1.getBody().path("data").path("avatarUrl").asText()).isEqualTo("/uploads/avatar-ha.png");

        JsonNode authMe = request(HttpMethod.GET, "/auth/me", token, null).getBody().path("data");
        assertThat(authMe.path("avatarUrl").asText()).isEqualTo("/uploads/avatar-ha.png");
        assertThat(authMe.path("phone").asText()).isEqualTo("0911222333");

        // 2. Reject invalid scheme (javascript:) and preserve existing avatar
        Map<String, Object> invalidScheme = new HashMap<>(update1);
        invalidScheme.put("avatarUrl", "javascript:alert(1)");
        ResponseEntity<JsonNode> resInvalid = request(HttpMethod.PUT, "/users/me", token, invalidScheme);
        assertThat(resInvalid.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(users.findById(student.getId()).orElseThrow().getAvatarUrl()).isEqualTo("/uploads/avatar-ha.png");

        // 3. Reject URL exceeding 500 chars
        Map<String, Object> tooLong = new HashMap<>(update1);
        tooLong.put("avatarUrl", "https://example.com/" + "a".repeat(500));
        assertThat(request(HttpMethod.PUT, "/users/me", token, tooLong).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);

        // 4. Accept https:// URL (including 300-char URL matching @Column(length = 500))
        String url300 = "https://cdn.example.com/" + "a".repeat(300 - "https://cdn.example.com/".length());
        Map<String, Object> longValidUpdate = new HashMap<>(update1);
        longValidUpdate.put("avatarUrl", url300);
        ResponseEntity<JsonNode> resLongValid = request(HttpMethod.PUT, "/users/me", token, longValidUpdate);
        assertThat(resLongValid.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(resLongValid.getBody().path("data").path("avatarUrl").asText()).isEqualTo(url300);
        assertThat(users.findById(student.getId()).orElseThrow().getAvatarUrl()).isEqualTo(url300);

        Map<String, Object> httpsUpdate = new HashMap<>(update1);
        httpsUpdate.put("avatarUrl", "https://cdn.example.com/u/ha.jpg");
        ResponseEntity<JsonNode> resHttps = request(HttpMethod.PUT, "/users/me", token, httpsUpdate);
        assertThat(resHttps.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(resHttps.getBody().path("data").path("avatarUrl").asText())
                .isEqualTo("https://cdn.example.com/u/ha.jpg");

        // 5. Omitting avatarUrl (null) preserves existing avatar
        Map<String, Object> omitAvatar = new HashMap<>(update1);
        omitAvatar.remove("avatarUrl");
        ResponseEntity<JsonNode> resOmit = request(HttpMethod.PUT, "/users/me", token, omitAvatar);
        assertThat(resOmit.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(resOmit.getBody().path("data").path("avatarUrl").asText())
                .isEqualTo("https://cdn.example.com/u/ha.jpg");

        // 6. Blank/empty avatarUrl clears avatar to null
        Map<String, Object> clearAvatar = new HashMap<>(update1);
        clearAvatar.put("avatarUrl", "   ");
        ResponseEntity<JsonNode> resClear = request(HttpMethod.PUT, "/users/me", token, clearAvatar);
        assertThat(resClear.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(resClear.getBody().path("data").path("avatarUrl").isNull()).isTrue();
        assertThat(users.findById(student.getId()).orElseThrow().getAvatarUrl()).isNull();
    }
}
