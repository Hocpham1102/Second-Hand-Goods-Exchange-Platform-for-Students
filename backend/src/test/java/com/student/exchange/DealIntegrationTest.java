package com.student.exchange;

import com.fasterxml.jackson.databind.JsonNode;
import com.student.exchange.entity.*;
import com.student.exchange.repository.*;
import com.student.exchange.security.JwtUtils;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.*;
import static org.assertj.core.api.Assertions.assertThat;

// Uses a dedicated real PostgreSQL database: never point this suite at development data.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.datasource.url=jdbc:postgresql://${TEST_DB_HOST:localhost}:${TEST_DB_PORT:5433}/student_exchange_test",
        "spring.datasource.username=${TEST_DB_USER:postgres}",
        "spring.datasource.password=${TEST_DB_PASSWORD:postgrespassword}",
        "spring.jpa.hibernate.ddl-auto=create-drop", "spring.jpa.open-in-view=false"})
@EnabledIfEnvironmentVariable(named = "DEAL_INTEGRATION_TESTS", matches = "true")
class DealIntegrationTest {
    @Autowired TestRestTemplate http;
    @Autowired UserRepository users;
    @Autowired CategoryRepository categories;
    @Autowired ProductRepository products;
    @Autowired TransactionRepository transactions;
    @Autowired ReviewRepository reviews;
    @Autowired ReportRepository reports;
    @Autowired NotificationRepository notifications;
    @Autowired ChatMessageRepository chatMessages;
    @Autowired ConversationRepository conversations;
    @Autowired JwtUtils jwt;
    @Autowired PasswordEncoder passwords;
    User owner, buyer, outsider, admin;
    Category category;
    Product target, offer;

    @BeforeEach
    void setup() {
        http.getRestTemplate().setRequestFactory(new org.springframework.http.client.JdkClientHttpRequestFactory());
        notifications.deleteAll(); reports.deleteAll(); reviews.deleteAll(); transactions.deleteAll();
        chatMessages.deleteAll(); conversations.deleteAll(); products.deleteAll(); users.deleteAll(); categories.deleteAll();
        owner = user("owner", Role.ROLE_STUDENT); buyer = user("buyer", Role.ROLE_STUDENT);
        outsider = user("outsider", Role.ROLE_STUDENT); admin = user("admin", Role.ROLE_ADMIN);
        category = categories.save(Category.builder().name("Giáo trình").slug("test-books").build());
        target = item(owner, "Giáo trình A"); offer = item(buyer, "Giáo trình B");
    }
    User user(String code, Role role) {
        return users.save(User.builder().studentCode(code).fullName(code).password(passwords.encode("123456"))
                .role(role).build());
    }
    Product item(User seller, String name) {
        return products.save(Product.builder().seller(seller).category(category).title(name)
                .isExchange(true).price(BigDecimal.valueOf(45000)).build());
    }
    ResponseEntity<JsonNode> request(HttpMethod method, String path, User user, Object body) {
        HttpHeaders headers = new HttpHeaders(); headers.setContentType(MediaType.APPLICATION_JSON);
        if (user != null) headers.setBearerAuth(jwt.generateToken(user.getStudentCode()));
        return http.exchange("/api/v1" + path, method, new HttpEntity<>(body, headers), JsonNode.class);
    }
    ResponseEntity<JsonNode> post(String path, User user, Object body) { return request(HttpMethod.POST, path, user, body); }
    JsonNode data(ResponseEntity<JsonNode> response) {
        assertThat(response.getStatusCode().is2xxSuccessful()).as("response: %s", response.getBody()).isTrue();
        assertThat(response.getBody()).isNotNull(); assertThat(response.getBody().path("success").asBoolean()).isTrue();
        return response.getBody().path("data");
    }
    Map<String, Object> proposal(Product product, Product offered) {
        Map<String, Object> body = new HashMap<>(); body.put("productId", product.getId());
        body.put("type", offered == null ? "PURCHASE" : "BARTER");
        if (offered != null) body.put("offeredProductId", offered.getId());
        body.put("meetingPlace", "Sảnh KTX Khu A"); body.put("meetingTime", LocalDateTime.now().plusDays(1).toString());
        body.put("message", "Hẹn giao nhận trực tiếp"); return body;
    }
    long create(User requester, Product product, Product offered) { return data(post("/deals", requester, proposal(product, offered))).path("id").asLong(); }
    JsonNode deal(long id, User user) { return data(request(HttpMethod.GET, "/deals/" + id, user, null)); }
    void complete(long id) { data(post("/deals/" + id + "/accept", owner, null)); data(post("/deals/" + id + "/confirm", buyer, null)); data(post("/deals/" + id + "/confirm", owner, null)); }
    void status(Product product, ProductStatus expected) { assertThat(products.findById(product.getId()).orElseThrow().getStatus()).isEqualTo(expected); }

    @Test void barterRequiresBothConfirmationsAndReservesBothItems() {
        long id = create(buyer, target, offer); status(target, ProductStatus.AVAILABLE); status(offer, ProductStatus.AVAILABLE);
        data(post("/deals/" + id + "/accept", owner, null)); status(target, ProductStatus.RESERVED); status(offer, ProductStatus.RESERVED);
        assertThat(data(post("/deals/" + id + "/confirm", buyer, null)).path("status").asText()).isEqualTo("RESERVED");
        data(post("/deals/" + id + "/confirm", buyer, null)); status(target, ProductStatus.RESERVED);
        assertThat(data(post("/deals/" + id + "/confirm", owner, null)).path("status").asText()).isEqualTo("COMPLETED");
        status(target, ProductStatus.COMPLETED); status(offer, ProductStatus.COMPLETED);
        assertThat(deal(id, buyer).path("completedAt").isNull()).isFalse();
        assertThat(data(post("/deals/" + id + "/confirm", buyer, null)).path("status").asText()).isEqualTo("COMPLETED");
    }
    @Test void purchaseSnapshotsPriceAndOnlyReservesTarget() {
        long id = create(buyer, target, null); assertThat(deal(id, buyer).path("agreedPrice").decimalValue()).isEqualByComparingTo("45000");
        complete(id); status(target, ProductStatus.COMPLETED); status(offer, ProductStatus.AVAILABLE);
    }
    @Test void rejectsSelfTradingForeignOffersAndInvalidTypes() {
        assertThat(post("/deals", owner, proposal(target, null)).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(post("/deals", outsider, proposal(target, offer)).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        var body = proposal(target, null); body.put("type", "BARTER");
        assertThat(post("/deals", buyer, body).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        body = proposal(target, offer); body.put("type", "PURCHASE");
        assertThat(post("/deals", buyer, body).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        target.setIsExchange(false); products.save(target);
        assertThat(post("/deals", buyer, proposal(target, offer)).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }
    @Test void authenticatesAndScopesEveryPrivateOperation() {
        assertThat(request(HttpMethod.GET, "/deals", null, null).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        long id = create(buyer, target, offer);
        assertThat(request(HttpMethod.GET, "/deals/" + id, outsider, null).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(post("/deals/" + id + "/accept", buyer, null).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(post("/deals/" + id + "/reject", buyer, Map.of("reason", "Không phù hợp")).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(post("/deals/" + id + "/confirm", outsider, null).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(data(request(HttpMethod.GET, "/deals", outsider, null)).path("totalElements").asLong()).isZero();
        JsonNode inventory = data(request(HttpMethod.GET, "/deals/inventory", buyer, null));
        assertThat(inventory.size()).isEqualTo(1); assertThat(inventory.get(0).path("sellerId").asLong()).isEqualTo(buyer.getId());
        assertThat(data(request(HttpMethod.GET, "/deals?direction=incoming&status=PENDING&type=BARTER", owner, null)).path("totalElements").asInt()).isEqualTo(1);
    }
    @Test void cancelsAndReleasesBothItemsBeforeConfirmation() {
        long id = create(buyer, target, offer); data(post("/deals/" + id + "/accept", owner, null));
        assertThat(data(post("/deals/" + id + "/cancel", owner, Map.of("reason", "Không thể đến hẹn"))).path("status").asText()).isEqualTo("CANCELLED");
        status(target, ProductStatus.AVAILABLE); status(offer, ProductStatus.AVAILABLE);
        assertThat(post("/deals/" + id + "/accept", owner, null).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        create(buyer, target, offer);
    }
    @Test void blocksCancelAndRescheduleAfterEitherConfirmation() {
        long id = create(buyer, target, offer); data(post("/deals/" + id + "/accept", owner, null)); data(post("/deals/" + id + "/confirm", buyer, null));
        assertThat(post("/deals/" + id + "/cancel", owner, Map.of("reason", "Hủy")).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        var meeting = Map.of("meetingPlace", "Thư viện", "meetingTime", LocalDateTime.now().plusDays(2).toString());
        assertThat(request(HttpMethod.PATCH, "/deals/" + id + "/meeting", owner, meeting).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        status(target, ProductStatus.RESERVED); status(offer, ProductStatus.RESERVED);
    }
    @Test void pendingRejectionAndCancellationLeaveInventoryAvailable() {
        long id = create(buyer, target, offer);
        assertThat(post("/deals", buyer, proposal(target, offer)).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(data(post("/deals/" + id + "/reject", owner, Map.of("reason", "Không phù hợp"))).path("status").asText()).isEqualTo("REJECTED");
        status(target, ProductStatus.AVAILABLE); status(offer, ProductStatus.AVAILABLE);
        id = create(buyer, target, offer); data(post("/deals/" + id + "/cancel", buyer, Map.of("reason", "Đổi ý")));
        status(target, ProductStatus.AVAILABLE);
    }
    @Test void validatesAndUpdatesMeetings() {
        var invalid = proposal(target, offer); invalid.put("meetingTime", LocalDateTime.now().minusHours(1).toString());
        assertThat(post("/deals", buyer, invalid).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        invalid = proposal(target, offer); invalid.put("meetingPlace", " ");
        assertThat(post("/deals", buyer, invalid).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        long id = create(buyer, target, offer);
        var meeting = Map.of("meetingPlace", "Thư viện trường", "meetingTime", LocalDateTime.now().plusDays(2).toString());
        assertThat(data(request(HttpMethod.PATCH, "/deals/" + id + "/meeting", buyer, meeting)).path("meetingPlace").asText()).isEqualTo("Thư viện trường");
        assertThat(request(HttpMethod.PATCH, "/deals/" + id + "/meeting", outsider, meeting).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
    }
    @Test void reviewsRequireCompletionAreUniqueAndUpdateTrustAverage() {
        long first = create(buyer, target, offer);
        assertThat(post("/deals/" + first + "/reviews", buyer, Map.of("rating", 5, "comment", "Tốt")).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        complete(first);
        assertThat(post("/deals/" + first + "/reviews", buyer, Map.of("rating", 6, "comment", "Tốt")).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(post("/deals/" + first + "/reviews", outsider, Map.of("rating", 1, "comment", "Tệ")).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        data(post("/deals/" + first + "/reviews", buyer, Map.of("rating", 5, "comment", "Đúng hẹn")));
        assertThat(post("/deals/" + first + "/reviews", buyer, Map.of("rating", 1, "comment", "Đổi đánh giá")).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        data(post("/deals/" + first + "/reviews", owner, Map.of("rating", 4, "comment", "Giao nhận tốt")));
        Product secondTarget = item(owner, "Sách C"); Product secondOffer = item(buyer, "Sách D");
        long second = create(buyer, secondTarget, secondOffer); complete(second);
        data(post("/deals/" + second + "/reviews", buyer, Map.of("rating", 3, "comment", "Có đến trễ")));
        JsonNode trust = data(request(HttpMethod.GET, "/users/" + owner.getId() + "/trust", null, null));
        assertThat(trust.path("trustScore").asDouble()).isEqualTo(4.0); assertThat(trust.path("reviewCount").asLong()).isEqualTo(2);
        assertThat(trust.path("completedDeals").asLong()).isEqualTo(2);
        assertThat(users.findById(owner.getId()).orElseThrow().getTrustScore()).isEqualTo(4.0);
        assertThat(data(request(HttpMethod.GET, "/users/" + outsider.getId() + "/trust", null, null)).path("trustScore").isNull()).isTrue();
    }
    @Test void reportPrivacyValidationAndAdminResolution() {
        long id = create(buyer, target, offer);
        var report = Map.of("reportedUserId", owner.getId(), "transactionId", id, "reason", "NO_SHOW", "description", "Đối tác không đến điểm hẹn đã thống nhất.");
        JsonNode created = data(post("/reports", buyer, report)); long reportId = created.path("id").asLong();
        assertThat(post("/reports", buyer, report).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(post("/reports", outsider, report).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(post("/reports", owner, report).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(data(request(HttpMethod.GET, "/reports", outsider, null)).path("totalElements").asLong()).isZero();
        assertThat(request(HttpMethod.GET, "/reports/admin", buyer, null).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(post("/reports/" + reportId + "/resolve", buyer, Map.of("status", "CONFIRMED", "resolutionNote", "Đã kiểm tra")).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(data(request(HttpMethod.GET, "/users/" + owner.getId() + "/trust", null, null)).path("confirmedReports").asInt()).isZero();
        data(post("/reports/" + reportId + "/resolve", admin, Map.of("status", "CONFIRMED", "resolutionNote", "Đã xác minh bằng chứng")));
        assertThat(data(request(HttpMethod.GET, "/users/" + owner.getId() + "/trust", null, null)).path("confirmedReports").asInt()).isEqualTo(1);
        assertThat(post("/reports/" + reportId + "/resolve", admin, Map.of("status", "DISMISSED", "resolutionNote", "Khác")).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(users.findById(owner.getId()).orElseThrow().getTrustScore()).isNull();
        assertThat(post("/reports", buyer, Map.of("reportedUserId", owner.getId(), "reason", "SCAM", "description", "Nội dung báo cáo hợp lệ", "evidenceUrl", "javascript:alert(1)")).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    }
    @Test void acceptingRejectsCompetitorsForTargetAndOfferedItem() {
        long primary = create(buyer, target, offer); long sameTarget = create(outsider, target, null);
        long offeredAsTarget = create(outsider, offer, null);
        data(post("/deals/" + primary + "/accept", owner, null));
        assertThat(deal(sameTarget, outsider).path("status").asText()).isEqualTo("REJECTED");
        assertThat(deal(offeredAsTarget, outsider).path("status").asText()).isEqualTo("REJECTED");
        assertThat(post("/deals", outsider, proposal(target, null)).getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    }
    @Test void concurrentAcceptsCannotDoubleReserveAnItem() throws Exception {
        long a = create(buyer, target, offer); long b = create(outsider, target, null);
        ExecutorService executor = Executors.newFixedThreadPool(2); CountDownLatch start = new CountDownLatch(1);
        try {
            var first = executor.submit(() -> { start.await(); return post("/deals/" + a + "/accept", owner, null).getStatusCode(); });
            var second = executor.submit(() -> { start.await(); return post("/deals/" + b + "/accept", owner, null).getStatusCode(); });
            start.countDown();
            assertThat(List.of(first.get(20, TimeUnit.SECONDS), second.get(20, TimeUnit.SECONDS)))
                    .containsExactlyInAnyOrder(HttpStatus.OK, HttpStatus.CONFLICT);
            assertThat(List.of(deal(a, buyer).path("status").asText(), deal(b, outsider).path("status").asText()))
                    .containsExactlyInAnyOrder("RESERVED", "REJECTED");
            status(target, ProductStatus.RESERVED);
        } finally { executor.shutdownNow(); }
    }
    @Test void differentOwnersCannotAcceptTheSameOfferedItemConcurrently() throws Exception {
        Product anotherTarget = item(outsider, "Giáo trình C");
        long first = create(buyer, target, offer); long second = create(buyer, anotherTarget, offer);
        List<HttpStatusCode> results = race(
                () -> post("/deals/" + first + "/accept", owner, null).getStatusCode(),
                () -> post("/deals/" + second + "/accept", outsider, null).getStatusCode());
        assertThat(results).containsExactlyInAnyOrder(HttpStatus.OK, HttpStatus.CONFLICT);
        assertThat(List.of(deal(first, buyer).path("status").asText(), deal(second, buyer).path("status").asText()))
                .containsExactlyInAnyOrder("RESERVED", "REJECTED");
        status(offer, ProductStatus.RESERVED);
    }
    @Test void simultaneousConfirmationsCompleteTheDeal() throws Exception {
        long id = create(buyer, target, offer); data(post("/deals/" + id + "/accept", owner, null));
        assertThat(race(() -> post("/deals/" + id + "/confirm", owner, null).getStatusCode(),
                () -> post("/deals/" + id + "/confirm", buyer, null).getStatusCode())).containsOnly(HttpStatus.OK);
        assertThat(deal(id, buyer).path("status").asText()).isEqualTo("COMPLETED");
        status(target, ProductStatus.COMPLETED); status(offer, ProductStatus.COMPLETED);
    }
    @Test void simultaneousReviewsForSameRecipientKeepTheCorrectAverage() throws Exception {
        long first = create(buyer, target, offer); complete(first);
        long second = create(buyer, item(owner, "Sách E"), item(buyer, "Sách F")); complete(second);
        assertThat(race(() -> post("/deals/" + first + "/reviews", buyer, Map.of("rating", 1, "comment", "Đánh giá thứ nhất")).getStatusCode(),
                () -> post("/deals/" + second + "/reviews", buyer, Map.of("rating", 5, "comment", "Đánh giá thứ hai")).getStatusCode()))
                .containsOnly(HttpStatus.CREATED);
        assertThat(users.findById(owner.getId()).orElseThrow().getTrustScore()).isEqualTo(3.0);
        assertThat(data(request(HttpMethod.GET, "/users/" + owner.getId() + "/trust", null, null)).path("trustScore").asDouble()).isEqualTo(3.0);
    }
    List<HttpStatusCode> race(Callable<HttpStatusCode> first, Callable<HttpStatusCode> second) throws Exception {
        ExecutorService executor = Executors.newFixedThreadPool(2); CountDownLatch start = new CountDownLatch(1);
        try {
            var a = executor.submit(() -> { start.await(); return first.call(); });
            var b = executor.submit(() -> { start.await(); return second.call(); });
            start.countDown(); return List.of(a.get(20, TimeUnit.SECONDS), b.get(20, TimeUnit.SECONDS));
        } finally { executor.shutdownNow(); }
    }
    @Test void boundsPaginationAndHandlesMissingResources() {
        assertThat(request(HttpMethod.GET, "/deals?size=1000", buyer, null).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(request(HttpMethod.GET, "/deals?direction=invalid", buyer, null).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(request(HttpMethod.GET, "/deals/999999999", buyer, null).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(request(HttpMethod.GET, "/users/999999999/trust", null, null).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test void emitsDealNotificationsAcrossLifecycle() {
        long primary = create(buyer, target, offer);
        long competitor = create(outsider, target, null);
        assertThat(notificationTypes(owner, primary)).containsExactly("DEAL_PROPOSED");
        assertThat(notificationTypes(owner, competitor)).containsExactly("DEAL_PROPOSED");

        var meeting = Map.of("meetingPlace", "Cổng chính", "meetingTime", LocalDateTime.now().plusDays(2).toString());
        data(request(HttpMethod.PATCH, "/deals/" + primary + "/meeting", buyer, meeting));
        assertThat(notificationTypes(owner, primary)).containsExactly("DEAL_PROPOSED", "DEAL_MEETING");

        data(post("/deals/" + primary + "/accept", owner, null));
        assertThat(notificationTypes(buyer, primary)).containsExactly("DEAL_ACCEPTED");
        assertThat(notificationTypes(outsider, competitor)).containsExactly("DEAL_REJECTED");

        data(post("/deals/" + primary + "/confirm", buyer, null));
        data(post("/deals/" + primary + "/confirm", buyer, null));
        assertThat(notificationTypes(owner, primary)).containsExactly("DEAL_PROPOSED", "DEAL_MEETING", "DEAL_CONFIRMED");

        data(post("/deals/" + primary + "/confirm", owner, null));
        data(post("/deals/" + primary + "/confirm", buyer, null));
        assertThat(notificationTypes(buyer, primary)).containsExactly("DEAL_ACCEPTED", "DEAL_COMPLETED");

        Product extra = item(owner, "Sách phụ");
        long rejectedDeal = create(buyer, extra, null);
        data(post("/deals/" + rejectedDeal + "/reject", owner, Map.of("reason", "Không bán nữa")));
        assertThat(notificationTypes(buyer, rejectedDeal)).containsExactly("DEAL_REJECTED");

        long cancelledDeal = create(buyer, extra, null);
        data(post("/deals/" + cancelledDeal + "/accept", owner, null));
        data(post("/deals/" + cancelledDeal + "/cancel", owner, Map.of("reason", "Bận đột xuất")));
        assertThat(notificationTypes(buyer, cancelledDeal)).containsExactly("DEAL_ACCEPTED", "DEAL_CANCELLED");
    }

    List<String> notificationTypes(User recipient, long dealId) {
        return notifications.findAll().stream()
                .filter(n -> n.getRecipient().getId().equals(recipient.getId()) && Long.valueOf(dealId).equals(n.getReferenceId()))
                .sorted(Comparator.comparing(Notification::getId))
                .map(Notification::getType)
                .toList();
    }
}
