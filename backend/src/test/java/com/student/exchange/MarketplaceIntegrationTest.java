package com.student.exchange;

import com.fasterxml.jackson.databind.JsonNode;
import com.student.exchange.entity.*;
import com.student.exchange.repository.*;
import com.student.exchange.security.JwtUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;

// Uses a dedicated real PostgreSQL database: never point this suite at development data.
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.datasource.url=jdbc:postgresql://${TEST_DB_HOST:localhost}:${TEST_DB_PORT:5433}/student_exchange_test",
        "spring.datasource.username=${TEST_DB_USER:postgres}",
        "spring.datasource.password=${TEST_DB_PASSWORD:postgrespassword}",
        "spring.jpa.hibernate.ddl-auto=create-drop",
        "spring.jpa.open-in-view=false"
})
@EnabledIfEnvironmentVariable(named = "DEAL_INTEGRATION_TESTS", matches = "true")
class MarketplaceIntegrationTest {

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

    User seller, buyer, admin;
    Category booksCategory;

    @BeforeEach
    void setup() {
        http.getRestTemplate().setRequestFactory(new org.springframework.http.client.JdkClientHttpRequestFactory());
        notifications.deleteAll();
        reports.deleteAll();
        reviews.deleteAll();
        transactions.deleteAll();
        chatMessages.deleteAll();
        conversations.deleteAll();
        products.deleteAll();
        users.deleteAll();
        categories.deleteAll();

        seller = createUser("20211001", Role.ROLE_STUDENT);
        buyer = createUser("20211002", Role.ROLE_STUDENT);
        admin = createUser("ADMIN1001", Role.ROLE_ADMIN);
        booksCategory = categories.save(Category.builder()
                .name("Giáo trình")
                .slug("giao-trinh")
                .description("Sách và tài liệu")
                .icon("BookOpen")
                .build());
    }

    User createUser(String code, Role role) {
        return users.save(User.builder()
                .studentCode(code)
                .fullName("Sinh viên " + code)
                .campus("KTX Khu A")
                .password(passwords.encode("123456"))
                .role(role)
                .build());
    }

    Product createProduct(User owner, String title, BigDecimal price, boolean isExchange, ProductStatus status) {
        return products.save(Product.builder()
                .seller(owner)
                .category(booksCategory)
                .title(title)
                .description("Mô tả " + title)
                .price(price)
                .isExchange(isExchange)
                .exchangeTarget(isExchange ? "Đổi tài liệu" : null)
                .status(status)
                .campusLocation("KTX Khu A")
                .imageUrls(new ArrayList<>(List.of("/uploads/sample.jpg")))
                .build());
    }

    ResponseEntity<JsonNode> request(HttpMethod method, String path, User user, Object body) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        if (user != null) {
            headers.setBearerAuth(jwt.generateToken(user.getStudentCode()));
        }
        return http.exchange("/api/v1" + path, method, new HttpEntity<>(body, headers), JsonNode.class);
    }

    JsonNode data(ResponseEntity<JsonNode> response) {
        assertThat(response.getStatusCode().is2xxSuccessful()).as("response: %s", response.getBody()).isTrue();
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().path("success").asBoolean()).isTrue();
        return response.getBody().path("data");
    }

    @Test
    void categoryCrudEnforcesAdminRoleSlugUniquenessAndProductFkGuard() {
        JsonNode initialList = data(request(HttpMethod.GET, "/categories", null, null));
        assertThat(initialList).hasSize(1);
        assertThat(initialList.get(0).path("slug").asText()).isEqualTo("giao-trinh");

        String longDescription = "D".repeat(300);
        var createBody = Map.of("name", "Đồ Điện Gia Dụng", "description", longDescription, "icon", "Zap");
        assertThat(request(HttpMethod.POST, "/categories", null, createBody).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(request(HttpMethod.POST, "/categories", seller, createBody).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(request(HttpMethod.POST, "/categories", admin, Map.of("name", "  ")).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);

        ResponseEntity<JsonNode> createdRes = request(HttpMethod.POST, "/categories", admin, createBody);
        assertThat(createdRes.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        JsonNode created = data(createdRes);
        long newCategoryId = created.path("id").asLong();
        assertThat(created.path("slug").asText()).isEqualTo("do-dien-gia-dung");
        assertThat(created.path("description").asText()).isEqualTo(longDescription);
        assertThat(categories.findById(newCategoryId).orElseThrow().getDescription()).isEqualTo(longDescription);
        assertThat(created.path("icon").asText()).isEqualTo("Zap");

        assertThat(request(HttpMethod.POST, "/categories", admin, Map.of("name", "đồ điện gia dụng")).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
        assertThat(request(HttpMethod.POST, "/categories", admin, Map.of("name", "Khác", "slug", "do-dien-gia-dung")).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        assertThat(request(HttpMethod.PUT, "/categories/" + newCategoryId, seller, Map.of("name", "Mới")).getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(request(HttpMethod.PUT, "/categories/999999999", admin, Map.of("name", "Mới")).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(request(HttpMethod.PUT, "/categories/" + newCategoryId, admin, Map.of("name", "Giáo trình")).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        JsonNode updated = data(request(HttpMethod.PUT, "/categories/" + newCategoryId, admin,
                Map.of("name", "Đồ Gia Dụng KTX", "slug", "", "description", "Cập nhật", "icon", "Home")));
        assertThat(updated.path("slug").asText()).isEqualTo("do-gia-dung-ktx");

        createProduct(seller, "Sách cũ", BigDecimal.valueOf(25000), false, ProductStatus.AVAILABLE);
        assertThat(request(HttpMethod.DELETE, "/categories/" + booksCategory.getId(), seller, null).getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(request(HttpMethod.DELETE, "/categories/" + booksCategory.getId(), admin, null).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);
        assertThat(request(HttpMethod.DELETE, "/categories/999999999", admin, null).getStatusCode())
                .isEqualTo(HttpStatus.NOT_FOUND);

        data(request(HttpMethod.DELETE, "/categories/" + newCategoryId, admin, null));
        assertThat(categories.findById(newCategoryId)).isEmpty();
    }

    @Test
    void searchProductsFiltersMinPriceAndMaxPriceOnPostgres() {
        createProduct(seller, "Rẻ", BigDecimal.valueOf(20000), false, ProductStatus.AVAILABLE);
        createProduct(seller, "Vừa", BigDecimal.valueOf(50000), false, ProductStatus.AVAILABLE);
        createProduct(seller, "Cao", BigDecimal.valueOf(120000), false, ProductStatus.AVAILABLE);
        createProduct(seller, "Chỉ đổi", null, true, ProductStatus.AVAILABLE);
        createProduct(seller, "Đã ẩn", BigDecimal.valueOf(50000), false, ProductStatus.HIDDEN);

        JsonNode allAvailable = data(request(HttpMethod.GET, "/products", null, null));
        assertThat(allAvailable.path("totalElements").asLong()).isEqualTo(4);
        assertThat(titles(allAvailable)).containsExactlyInAnyOrder("Rẻ", "Vừa", "Cao", "Chỉ đổi");

        JsonNode minOnly = data(request(HttpMethod.GET, "/products?minPrice=30000", null, null));
        assertThat(titles(minOnly)).containsExactlyInAnyOrder("Vừa", "Cao");

        JsonNode maxOnly = data(request(HttpMethod.GET, "/products?maxPrice=60000", null, null));
        assertThat(titles(maxOnly)).containsExactlyInAnyOrder("Rẻ", "Vừa");

        JsonNode bounded = data(request(HttpMethod.GET, "/products?minPrice=30000&maxPrice=100000", null, null));
        assertThat(titles(bounded)).containsExactly("Vừa");

        assertThat(request(HttpMethod.GET, "/products?minPrice=-1", null, null).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(request(HttpMethod.GET, "/products?minPrice=100000&maxPrice=50000", null, null).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);
    }

    @Test
    void searchProductsFiltersBySellerIdAndExcludesNonAvailable() {
        createProduct(seller, "Tin của Seller 1", BigDecimal.valueOf(50000), false, ProductStatus.AVAILABLE);
        createProduct(seller, "Tin ẩn của Seller", BigDecimal.valueOf(50000), false, ProductStatus.HIDDEN);
        createProduct(buyer, "Tin của Buyer", BigDecimal.valueOf(70000), false, ProductStatus.AVAILABLE);

        JsonNode sellerOnly = data(request(HttpMethod.GET, "/products?sellerId=" + seller.getId(), null, null));
        assertThat(titles(sellerOnly)).containsExactly("Tin của Seller 1");
        assertThat(sellerOnly.path("content").get(0).path("sellerVerified").asBoolean()).isFalse();

        seller.setIsVerified(true);
        users.save(seller);
        JsonNode verifiedSellerOnly = data(request(HttpMethod.GET, "/products?sellerId=" + seller.getId(), null, null));
        assertThat(verifiedSellerOnly.path("content").get(0).path("sellerVerified").asBoolean()).isTrue();
    }

    @Test
    void updateProductGuardsNonAvailableStatusAndMissingPrice() {
        Product available = createProduct(seller, "Bàn học", BigDecimal.valueOf(150000), false, ProductStatus.AVAILABLE);
        Product reserved = createProduct(seller, "Ghế xoay", BigDecimal.valueOf(200000), false, ProductStatus.RESERVED);

        Map<String, Object> validUpdate = new HashMap<>();
        validUpdate.put("title", "Bàn học gấp gọn");
        validUpdate.put("description", "Còn rất mới");
        validUpdate.put("price", 140000);
        validUpdate.put("isExchange", false);
        validUpdate.put("categoryId", booksCategory.getId());
        validUpdate.put("imageUrls", List.of("/uploads/desk.jpg"));

        assertThat(request(HttpMethod.PUT, "/products/" + available.getId(), buyer, validUpdate).getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(request(HttpMethod.PUT, "/products/" + reserved.getId(), seller, validUpdate).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        Map<String, Object> noPriceNoExchange = new HashMap<>(validUpdate);
        noPriceNoExchange.put("price", null);
        assertThat(request(HttpMethod.PUT, "/products/" + available.getId(), seller, noPriceNoExchange).getStatusCode())
                .isEqualTo(HttpStatus.BAD_REQUEST);

        JsonNode updated = data(request(HttpMethod.PUT, "/products/" + available.getId(), seller, validUpdate));
        assertThat(updated.path("title").asText()).isEqualTo("Bàn học gấp gọn");
        assertThat(updated.path("price").decimalValue()).isEqualByComparingTo("140000");
    }

    @Test
    void deleteProductBlocksActiveDealsSoftHidesHistoricalDealsAndClearsConversationsSafely() {
        // 1. Active PENDING deal blocks deletion (409)
        Product activeTarget = createProduct(seller, "Máy tính bỏ túi", BigDecimal.valueOf(180000), false, ProductStatus.AVAILABLE);
        transactions.save(Transaction.builder()
                .requester(buyer)
                .owner(seller)
                .product(activeTarget)
                .type(DealType.PURCHASE)
                .status(DealStatus.PENDING)
                .agreedPrice(activeTarget.getPrice())
                .meetingPlace("Thư viện")
                .meetingTime(LocalDateTime.now().plusDays(1))
                .build());
        assertThat(request(HttpMethod.DELETE, "/products/" + activeTarget.getId(), seller, null).getStatusCode())
                .isEqualTo(HttpStatus.CONFLICT);

        // 2. Historical REJECTED/CANCELLED deals (both as target product and as offeredProduct) -> soft-hide to HIDDEN
        Product historicalTarget = createProduct(seller, "Sách Giải tích", BigDecimal.valueOf(40000), true, ProductStatus.AVAILABLE);
        Product historicalOffered = createProduct(buyer, "Sách Vật lý", BigDecimal.valueOf(40000), true, ProductStatus.AVAILABLE);
        Transaction historicalDeal = transactions.save(Transaction.builder()
                .requester(buyer)
                .owner(seller)
                .product(historicalTarget)
                .offeredProduct(historicalOffered)
                .type(DealType.BARTER)
                .status(DealStatus.REJECTED)
                .meetingPlace("Sảnh A")
                .meetingTime(LocalDateTime.now().plusDays(1))
                .closingReason("Không phù hợp")
                .build());

        data(request(HttpMethod.DELETE, "/products/" + historicalTarget.getId(), seller, null));
        assertThat(products.findById(historicalTarget.getId()).orElseThrow().getStatus()).isEqualTo(ProductStatus.HIDDEN);
        // Idempotent repeat delete when already HIDDEN
        data(request(HttpMethod.DELETE, "/products/" + historicalTarget.getId(), seller, null));

        // Offered product with historical transaction also soft-hides instead of FK error
        data(request(HttpMethod.DELETE, "/products/" + historicalOffered.getId(), buyer, null));
        assertThat(products.findById(historicalOffered.getId()).orElseThrow().getStatus()).isEqualTo(ProductStatus.HIDDEN);
        assertThat(transactions.findById(historicalDeal.getId())).isPresent();

        // 3. No transactions + imageUrls + chat conversation -> clears imageUrls & conversation.product and hard-deletes product
        Product chatProduct = createProduct(seller, "Đèn bàn học", BigDecimal.valueOf(90000), false, ProductStatus.AVAILABLE);
        Conversation conv = conversations.save(Conversation.builder()
                .buyer(buyer)
                .seller(seller)
                .product(chatProduct)
                .build());
        chatMessages.save(ChatMessage.builder()
                .conversation(conv)
                .sender(buyer)
                .content("Đèn còn không bạn?")
                .read(false)
                .build());

        data(request(HttpMethod.DELETE, "/products/" + chatProduct.getId(), seller, null));
        assertThat(products.findById(chatProduct.getId())).isEmpty();
        Conversation reloadedConv = conversations.findById(conv.getId()).orElseThrow();
        assertThat(reloadedConv.getProduct()).isNull();
        assertThat(chatMessages.findByConversationIdOrderByCreatedAtAsc(conv.getId())).hasSize(1);
    }

    private List<String> titles(JsonNode pageData) {
        List<String> result = new ArrayList<>();
        for (JsonNode item : pageData.path("content")) {
            result.add(item.path("title").asText());
        }
        return result;
    }
}
