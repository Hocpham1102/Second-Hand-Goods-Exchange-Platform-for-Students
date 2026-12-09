package com.student.exchange.config;

import com.student.exchange.entity.*;
import com.student.exchange.repository.*;
import com.student.exchange.service.NotificationService;
import jakarta.persistence.EntityManager;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final TransactionRepository transactionRepository;
    private final ReviewRepository reviewRepository;
    private final ReportRepository reportRepository;
    private final ConversationRepository conversationRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final NotificationRepository notificationRepository;
    private final PasswordEncoder passwordEncoder;
    private final PlatformTransactionManager transactionManager;
    private final EntityManager entityManager;

    @Override
    public void run(String... args) {
        new TransactionTemplate(transactionManager).executeWithoutResult(status -> seedDemoData());
    }

    private void seedDemoData() {
        LocalDateTime now = LocalDateTime.now();

        // 1. Seed & sync 5 danh mục mặc định (idempotent theo slug / name)
        Category catBooks = ensureCategory(
                "Giáo Trình & Tài Liệu",
                "giao-trinh",
                "Sách giáo trình, bài giảng, đề cương các khoa",
                "BookOpen"
        );
        Category catDorm = ensureCategory(
                "Đồ Dùng KTX & Phòng Trọ",
                "do-dung-ktx",
                "Bàn học, ghế, quạt, nồi cơm điện, đèn học",
                "Home"
        );
        Category catTech = ensureCategory(
                "Đồ Điện Tử & Phụ Kiện",
                "dien-tu",
                "Máy tính bỏ túi, màn hình, bàn phím, sạc laptop",
                "Laptop"
        );
        Category catVehicles = ensureCategory(
                "Phương Tiện Đi Lại",
                "phuong-tien",
                "Xe đạp, xe điện, xe máy sinh viên, mũ bảo hiểm",
                "Bike"
        );
        Category catSports = ensureCategory(
                "Đồ Thể Thao & Đời Sống",
                "the-thao",
                "Vợt cầu lông, bóng rổ, nhạc cụ, đồ thể thao",
                "Activity"
        );

        // 2. Seed & sync 7 tài khoản sinh viên & quản trị viên mẫu (idempotent theo studentCode / email)
        User studentAn = ensureUser(
                "20210001", "Nguyễn Văn An", "student@university.edu.vn", "0987654321",
                "Đại học Bách Khoa", "Ký túc xá Khu A", Role.ROLE_STUDENT, UserStatus.ACTIVE, true, "123456"
        );
        User admin = ensureUser(
                "ADMIN01", "Quản trị viên Hệ Thống", "admin@university.edu.vn", null,
                null, null, Role.ROLE_ADMIN, UserStatus.ACTIVE, true, "admin123"
        );
        User studentQuan = ensureUser(
                "20210002", "Trần Minh Quân", "quan.tm@hcmus.edu.vn", "0912345678",
                "Đại học Khoa Học Tự Nhiên", "KTX Khu B", Role.ROLE_STUDENT, UserStatus.ACTIVE, true, "123456"
        );
        User studentHa = ensureUser(
                "20220105", "Lê Thị Thu Hà", "ha.ltt@uel.edu.vn", "0934567890",
                "Đại học Kinh Tế - Luật", "Khu trọ Làng Đại Học", Role.ROLE_STUDENT, UserStatus.ACTIVE, true, "123456"
        );
        User studentNam = ensureUser(
                "20220218", "Phạm Hoàng Nam", "nam.ph@uit.edu.vn", "0977112233",
                "Đại học Công Nghệ Thông Tin", "KTX Khu A", Role.ROLE_STUDENT, UserStatus.ACTIVE, false, "123456"
        );
        User studentMinhAnh = ensureUser(
                "20230042", "Võ Ngọc Minh Anh", "minhanh.vn@hcmut.edu.vn", "0905667788",
                "Đại học Bách Khoa", "KTX Khu B", Role.ROLE_STUDENT, UserStatus.ACTIVE, true, "123456"
        );
        User studentBao = ensureUser(
                "20210099", "Đỗ Quốc Bảo", "bao.dq@hcmute.edu.vn", "0966554433",
                "Đại học Sư Phạm Kỹ Thuật", "Khu trọ ngoài KTX", Role.ROLE_STUDENT, UserStatus.LOCKED, false, "123456"
        );

        // 3. Seed & đồng bộ 17 sản phẩm trên đủ 5 danh mục, cập nhật ảnh/mô tả/địa điểm mới nhất
        Product bookDsa = ensureProduct(
                "Giáo trình Cấu trúc dữ liệu & Giải thuật (Mới 95%)",
                "Sách ít ghi chú, đầy đủ bài tập và lời giải minh họa cho sinh viên IT năm 2.",
                BigDecimal.valueOf(45000),
                true,
                "Đổi lấy giáo trình Cơ sở dữ liệu",
                "Mới 95%",
                ProductStatus.AVAILABLE,
                "Thư viện Tòa A - KTX Khu A",
                studentAn,
                catBooks,
                List.of("/uploads/demo-book-dsa.jpg", "/uploads/demo-book-dsa-2.jpg"),
                48
        );

        ensureProduct(
                "Combo Giáo trình Giải tích 1 & Đại số tuyến tính",
                "Bộ 2 cuốn giáo trình đại cương có đánh dấu công thức trọng tâm bằng bút nhớ, bìa giữ kỹ.",
                BigDecimal.valueOf(65000),
                true,
                "Giáo trình Xác suất thống kê hoặc Vật lý đại cương",
                "Còn tốt",
                ProductStatus.AVAILABLE,
                "Sảnh tòa H1 - ĐH Bách Khoa",
                studentQuan,
                catBooks,
                List.of("/uploads/demo-book-math.jpg"),
                31
        );

        ensureProduct(
                "Bộ tài liệu ôn thi TOEIC 650+ & Ngữ pháp cốt lõi",
                "Gồm sách ETS luyện đề kèm tổng hợp từ vựng, không viết đáp án vào đề, phù hợp tự học.",
                BigDecimal.valueOf(50000),
                false,
                null,
                "Mới 95%",
                ProductStatus.AVAILABLE,
                "Cổng chính ĐH Kinh Tế - Luật",
                studentHa,
                catBooks,
                List.of("/uploads/demo-toeic.jpg"),
                27
        );

        Product lampXiaomi = ensureProduct(
                "Đèn bàn học chống cận Xiaomi Mi Lamp 1S",
                "Ánh sáng dịu, điều chỉnh độ sáng và nhiệt độ màu mượt, dùng kỹ trong 1 học kỳ.",
                BigDecimal.valueOf(280000),
                true,
                "Đổi lấy bàn phím không dây hoặc tai nghe chụp tai",
                "Mới 95%",
                ProductStatus.AVAILABLE,
                "Sảnh B2 - KTX Khu A",
                studentAn,
                catDorm,
                List.of("/uploads/demo-lamp-xiaomi.jpg"),
                64
        );

        ensureProduct(
                "Quạt đứng Senko 3 cánh cho phòng KTX",
                "Quạt chạy êm, 3 cấp độ gió ổn định, mới vệ sinh sạch sẽ, phù hợp phòng trọ hoặc KTX.",
                BigDecimal.valueOf(190000),
                false,
                null,
                "Còn tốt",
                ProductStatus.AVAILABLE,
                "Cổng sau KTX Khu B - Làng Đại Học",
                studentHa,
                catDorm,
                List.of("/uploads/demo-fan-senko.jpg"),
                39
        );

        ensureProduct(
                "Nồi cơm điện mini Sunhouse 1.2L",
                "Phù hợp nấu cho 1–2 sinh viên, lòng nồi chống dính còn nguyên vẹn, kèm xửng hấp.",
                BigDecimal.valueOf(220000),
                true,
                "Ấm siêu tốc hoặc bàn học gấp gọn",
                "Mới 95%",
                ProductStatus.AVAILABLE,
                "Nhà văn hóa SV - KTX Khu B",
                studentMinhAnh,
                catDorm,
                List.of("/uploads/demo-rice-cooker.jpg"),
                22
        );

        Product deskFold = ensureProduct(
                "Bàn học gấp gọn gỗ thông (60x40cm)",
                "Bàn gọn nhẹ có khe đặt iPad và cốc nước, chân thép sơn tĩnh điện chắc chắn.",
                BigDecimal.valueOf(120000),
                false,
                null,
                "Mới 95%",
                ProductStatus.RESERVED,
                "Sảnh tòa C1 - KTX Khu B",
                studentQuan,
                catDorm,
                List.of("/uploads/demo-desk-fold.jpg"),
                44
        );

        Product casio = ensureProduct(
                "Máy tính Casio fx-580VN X chính hãng",
                "Tem chống giả nguyên vẹn, phím bấm nảy, pin còn mới dùng tốt cho các môn thi toán - lý.",
                BigDecimal.valueOf(390000),
                true,
                "Đổi giáo trình chuyên ngành CNTT hoặc phụ kiện laptop",
                "Mới 95%",
                ProductStatus.AVAILABLE,
                "Sảnh KTX Khu A",
                studentNam,
                catTech,
                List.of("/uploads/demo-casio.jpg"),
                53
        );

        Product keychron = ensureProduct(
                "Bàn phím cơ Keychron K2 V2 (Brown Switch)",
                "Kết nối Bluetooth 3 thiết bị và dây USB-C, full keycap gốc màu xám cam, gõ êm ít ồn.",
                BigDecimal.valueOf(950000),
                true,
                "Đổi màn hình phụ 22–24 inch (mình bù thêm)",
                "Mới 99%",
                ProductStatus.AVAILABLE,
                "Sảnh thư viện - ĐH KHTN",
                studentQuan,
                catTech,
                List.of("/uploads/demo-keyboard.jpg"),
                87
        );

        ensureProduct(
                "Màn hình Dell 24 inch Full HD IPS",
                "Màn hình sáng đẹp không điểm chết, chân đế nâng hạ xoay dọc tiện lập trình và đọc tài liệu.",
                BigDecimal.valueOf(1850000),
                false,
                null,
                "Còn tốt",
                ProductStatus.AVAILABLE,
                "Khuôn viên ĐH KHTN - Làng Đại Học",
                studentMinhAnh,
                catTech,
                List.of("/uploads/demo-monitor.jpg"),
                71
        );

        ensureProduct(
                "Xe đạp thể thao Giant Escape 3 (Size M)",
                "Phanh đĩa và bộ đề Shimano hoạt động mượt, tặng kèm khóa dây và gác ba ga sau.",
                BigDecimal.valueOf(3200000),
                true,
                "Đổi iPad Gen 9 hoặc xe đạp gấp gọn",
                "Còn tốt",
                ProductStatus.AVAILABLE,
                "Nhà xe khu A - ĐH Bách Khoa",
                studentQuan,
                catVehicles,
                List.of("/uploads/demo-bike.jpg"),
                95
        );

        ensureProduct(
                "Mũ bảo hiểm 3/4 Andes có kính chắn bụi",
                "Lớp lót có thể tháo giặt, kính trong không trầy nhiều, size L đội êm khi đi học xa.",
                BigDecimal.valueOf(240000),
                false,
                null,
                "Còn tốt",
                ProductStatus.AVAILABLE,
                "Cổng trước KTX Khu A",
                studentNam,
                catVehicles,
                List.of("/uploads/demo-helmet.jpg"),
                18
        );

        ensureProduct(
                "Vợt cầu lông Yonex Astrox 77 Play (kèm bao)",
                "Đã căng lưới BG65 10.5kg, quấn cán mới, không nứt khung, thích hợp đánh phong trào sân trường.",
                BigDecimal.valueOf(680000),
                true,
                "Đổi vợt Lining hoặc giày cầu lông size 41",
                "Mới 95%",
                ProductStatus.AVAILABLE,
                "Sân thể thao KTX Khu A",
                studentAn,
                catSports,
                List.of("/uploads/demo-badminton.jpg"),
                46
        );

        Product guitarRosen = ensureProduct(
                "Đàn Guitar Acoustic Rosen G11 còn mới 95%",
                "Action thấp bấm nhẹ tay, kèm bao da 3 lớp, capo và bộ dây sơ cua mới nguyên.",
                BigDecimal.valueOf(1150000),
                true,
                "Đổi đèn bàn hoặc máy ảnh compact cũ",
                "Mới 95%",
                ProductStatus.AVAILABLE,
                "Sân trường ĐH Kinh Tế - Luật",
                studentHa,
                catSports,
                List.of("/uploads/demo-guitar.jpg"),
                62
        );

        Product basketball = ensureProduct(
                "Bóng rổ Spalding TF-250 size 7",
                "Bóng da tổng hợp bám tay tốt, phù hợp sân xi măng và sân gỗ trong nhà.",
                null,
                true,
                "Đổi sách chuyên ngành hoặc phụ kiện học tập",
                "Còn tốt",
                ProductStatus.COMPLETED,
                "Sân bóng rổ KTX Khu A",
                studentAn,
                catSports,
                List.of("/uploads/demo-basketball.jpg"),
                33
        );

        Product completedBook = ensureProduct(
                "Giáo trình Kinh tế vi mô (Bản in mới)",
                "Sách sạch sẽ, không rách trang, phù hợp sinh viên khối ngành kinh tế.",
                BigDecimal.valueOf(40000),
                true,
                "Đổi đồ dùng thể thao",
                "Mới 95%",
                ProductStatus.COMPLETED,
                "KTX Khu B",
                studentQuan,
                catBooks,
                List.of("/uploads/demo-book-microecon.jpg"),
                29
        );

        Product finishedLamp = ensureProduct(
                "Đèn đọc sách kẹp bàn pin sạc USB",
                "3 mức sáng chống lóa, gọn nhẹ kẹp đầu giường KTX.",
                BigDecimal.valueOf(85000),
                false,
                null,
                "Mới 95%",
                ProductStatus.COMPLETED,
                "KTX Khu A",
                studentAn,
                catDorm,
                List.of("/uploads/demo-lamp-clip.jpg"),
                21
        );

        // 4. Seed & sync Giao dịch (đầy đủ 5 trạng thái: PENDING, RESERVED, COMPLETED, REJECTED, CANCELLED)
        Transaction pendingIncoming = ensureTransaction(
                studentHa, studentAn, lampXiaomi, guitarRosen,
                DealType.BARTER, DealStatus.PENDING, null,
                "Sảnh B2 - KTX Khu A",
                now.plusDays(2).withHour(16).withMinute(30).withSecond(0).withNano(0),
                "Chào An, mình muốn đổi cây đàn hoặc thương lượng bù thêm lấy đèn bàn nhé!",
                null, null, null, null, null
        );

        Transaction pendingOutgoing = ensureTransaction(
                studentAn, studentQuan, keychron, null,
                DealType.PURCHASE, DealStatus.PENDING, keychron.getPrice(),
                "Thư viện trung tâm - ĐH KHTN",
                now.plusDays(3).withHour(10).withMinute(0).withSecond(0).withNano(0),
                "Bạn Quân cho mình xem và test switch bàn phím sáng thứ 5 được không?",
                null, null, null, null, null
        );

        Transaction reservedDeal = ensureTransaction(
                studentAn, studentQuan, deskFold, null,
                DealType.PURCHASE, DealStatus.RESERVED, deskFold.getPrice(),
                "Sảnh tòa C1 - KTX Khu B",
                now.plusDays(1).withHour(18).withMinute(0).withSecond(0).withNano(0),
                "Chiều mai 18h mình qua lấy bàn học nhé.",
                null, now.minusHours(5), null, null, null
        );

        Transaction completedBarter = ensureTransaction(
                studentQuan, studentAn, basketball, completedBook,
                DealType.BARTER, DealStatus.COMPLETED, null,
                "Sân bóng rổ KTX Khu A",
                now.minusDays(4).withHour(17).withMinute(0).withSecond(0).withNano(0),
                "Hẹn giao bóng và sách lúc 5h chiều nhé.",
                null,
                now.minusDays(5),
                now.minusDays(4).withHour(17).withMinute(20).withSecond(0).withNano(0),
                now.minusDays(4).withHour(17).withMinute(22).withSecond(0).withNano(0),
                now.minusDays(4).withHour(17).withMinute(22).withSecond(0).withNano(0)
        );

        Transaction completedSale = ensureTransaction(
                studentMinhAnh, studentAn, finishedLamp, null,
                DealType.PURCHASE, DealStatus.COMPLETED, finishedLamp.getPrice(),
                "Thư viện Tòa A - KTX Khu A",
                now.minusDays(2).withHour(14).withMinute(0).withSecond(0).withNano(0),
                "Mình lấy đèn kẹp bàn nhé bạn.",
                null,
                now.minusDays(3),
                now.minusDays(2).withHour(14).withMinute(15).withSecond(0).withNano(0),
                now.minusDays(2).withHour(14).withMinute(18).withSecond(0).withNano(0),
                now.minusDays(2).withHour(14).withMinute(18).withSecond(0).withNano(0)
        );

        Transaction rejectedDeal = ensureTransaction(
                studentBao, studentAn, bookDsa, null,
                DealType.PURCHASE, DealStatus.REJECTED, bookDsa.getPrice(),
                "Cổng KTX Khu A",
                now.minusDays(6).withHour(9).withMinute(0).withSecond(0).withNano(0),
                "Mình đặt mua sách này.",
                "Người mua không đến đúng hẹn và đổi lịch nhiều lần.",
                null, null, null, null
        );

        ensureTransaction(
                studentMinhAnh, studentNam, casio, null,
                DealType.PURCHASE, DealStatus.CANCELLED, casio.getPrice(),
                "Sảnh KTX Khu A",
                now.minusDays(1).withHour(15).withMinute(30).withSecond(0).withNano(0),
                "Mình đặt mua máy tính Casio để ôn thi cuối kỳ nhé.",
                "Mình đã mượn được máy tính của bạn cùng phòng nên xin phép hủy hẹn ạ.",
                null, null, null, null
        );

        // Đảm bảo mốc created_at luôn đứng trước accepted_at / completed_at trên dữ liệu mẫu
        transactionRepository.flush();
        entityManager.createNativeQuery("""
                UPDATE transactions
                SET created_at = LEAST(
                    COALESCE(accepted_at - INTERVAL '2 hours', created_at),
                    COALESCE(completed_at - INTERVAL '1 day', created_at),
                    CASE WHEN status IN ('COMPLETED', 'REJECTED', 'CANCELLED') THEN meeting_time - INTERVAL '1 day' ELSE created_at END
                )
                WHERE (accepted_at IS NOT NULL AND created_at > accepted_at)
                   OR (completed_at IS NOT NULL AND created_at > completed_at)
                   OR (status IN ('COMPLETED', 'REJECTED', 'CANCELLED') AND created_at > meeting_time)
                """).executeUpdate();

        // 5. Seed Reviews idempotent & tính lại trustScore chính xác
        ensureReview(completedBarter, studentQuan, studentAn, 5,
                "Bạn An rất đúng hẹn ở sảnh KTX Khu A, bóng còn mới và giữ hơi tốt!");
        ensureReview(completedBarter, studentAn, studentQuan, 5,
                "Sách sạch sẽ gần như mới, giao dịch nhanh gọn và thân thiện.");
        ensureReview(completedSale, studentMinhAnh, studentAn, 4,
                "Đèn hoạt động tốt đúng mô tả, hẹn gặp ở thư viện rất thuận tiện.");

        reviewRepository.flush();
        for (User u : List.of(studentAn, studentQuan, studentHa, studentNam, studentMinhAnh, studentBao)) {
            updateTrustScore(u);
        }

        // 6. Seed & đồng bộ Reports (khớp theo (reporter, reportedUser, reason); gỡ example.com; gắn ảnh /uploads/evidence-*.jpg)
        ensureReport(
                studentAn, studentBao, rejectedDeal,
                ReportReason.NO_SHOW,
                "Đối tác không đến điểm hẹn tại cổng KTX Khu A dù đã nhắn tin xác nhận trước 30 phút.",
                List.of("/uploads/evidence-no-show-chat.jpg", "/uploads/evidence-late-notice.jpg"),
                ReportStatus.OPEN, null, null, null
        );
        ensureReport(
                studentHa, studentNam, null,
                ReportReason.OTHER,
                "Thông tin tình trạng sản phẩm chưa nêu rõ vết xước mặt sau khi trao đổi trực tiếp.",
                List.of("/uploads/evidence-scratch-detail.jpg"),
                ReportStatus.OPEN, null, null, null
        );
        Report confirmedScamReport = ensureReport(
                studentQuan, studentBao, null,
                ReportReason.SCAM,
                "Báo giá sai lệch so với bài đăng khi gặp mặt và hủy hẹn đột ngột.",
                List.of("/uploads/evidence-scam-price.jpg", "/uploads/evidence-scam-meeting.jpg"),
                ReportStatus.CONFIRMED,
                admin,
                "Đã xác minh phản ánh từ nhiều sinh viên và tạm khóa tài khoản vi phạm.",
                now.minusDays(1)
        );
        ensureReport(
                studentNam, studentHa, null,
                ReportReason.NO_SHOW,
                "Người bán đến muộn hơn 15 phút so với giờ hẹn ban đầu.",
                List.of("/uploads/evidence-late-notice.jpg"),
                ReportStatus.DISMISSED,
                admin,
                "Hai bên đã nhắn tin thống nhất dời giờ trước khi gặp, chưa đủ căn cứ vi phạm.",
                now.minusDays(2)
        );

        // 7. Seed hội thoại & tin nhắn (idempotent)
        Conversation adminConv = ensureConversation(admin, studentAn, bookDsa);
        if (chatMessageRepository.findFirstByConversationIdOrderByIdDesc(adminConv.getId()).isEmpty()) {
            chatMessageRepository.saveAll(List.of(
                    ChatMessage.builder()
                            .conversation(adminConv)
                            .sender(admin)
                            .content("Chào An, chúc mừng bạn đã xác thực tài khoản sinh viên trên CampusExchange! Hãy hẹn gặp ở nơi đông người trong khuôn viên trường khi giao dịch nhé.")
                            .read(true)
                            .build(),
                    ChatMessage.builder()
                            .conversation(adminConv)
                            .sender(studentAn)
                            .content("Dạ em cảm ơn Admin, em đã nắm rõ hướng dẫn giao dịch an toàn tại KTX ạ.")
                            .read(true)
                            .build()
            ));
        }

        Conversation haConv = ensureConversation(studentHa, studentAn, lampXiaomi);
        if (chatMessageRepository.findFirstByConversationIdOrderByIdDesc(haConv.getId()).isEmpty()) {
            chatMessageRepository.saveAll(List.of(
                    ChatMessage.builder()
                            .conversation(haConv)
                            .sender(studentHa)
                            .content("Chào An, đèn Xiaomi Mi Lamp 1S còn không bạn? Có đủ adapter nguồn chứ?")
                            .read(true)
                            .build(),
                    ChatMessage.builder()
                            .conversation(haConv)
                            .sender(studentAn)
                            .content("Đèn vẫn còn bạn nhé, còn nguyên adapter zin và sáng đều 3 chế độ màu.")
                            .read(true)
                            .build(),
                    ChatMessage.builder()
                            .conversation(haConv)
                            .sender(studentHa)
                            .content("Mình có gửi đề nghị đổi đồ trên hệ thống, chiều mai tầm 16h30 mình ghé sảnh B2 KTX Khu A xem trực tiếp được không?")
                            .read(false)
                            .build()
            ));
        }

        Conversation quanConv = ensureConversation(studentAn, studentQuan, deskFold);
        if (chatMessageRepository.findFirstByConversationIdOrderByIdDesc(quanConv.getId()).isEmpty()) {
            chatMessageRepository.saveAll(List.of(
                    ChatMessage.builder()
                            .conversation(quanConv)
                            .sender(studentAn)
                            .content("Quân ơi bàn gỗ thông có bị lung lay chân không bạn?")
                            .read(true)
                            .build(),
                    ChatMessage.builder()
                            .conversation(quanConv)
                            .sender(studentQuan)
                            .content("Chắc chắn lắm An, mình đã giữ chỗ giao dịch cho bạn rồi nhé, mai 18h gặp ở sảnh C1.")
                            .read(true)
                            .build()
            ));
        }

        Conversation keychronConv = ensureConversation(studentMinhAnh, studentQuan, keychron);
        if (chatMessageRepository.findFirstByConversationIdOrderByIdDesc(keychronConv.getId()).isEmpty()) {
            chatMessageRepository.saveAll(List.of(
                    ChatMessage.builder()
                            .conversation(keychronConv)
                            .sender(studentMinhAnh)
                            .content("Chào Quân, bàn phím Keychron K2 V2 còn đủ hộp và keycap thay thế cho Windows không bạn?")
                            .read(true)
                            .build(),
                    ChatMessage.builder()
                            .conversation(keychronConv)
                            .sender(studentQuan)
                            .content("Còn đủ hộp, dây USB-C bọc dù và bộ keycap Windows nha Minh Anh.")
                            .read(false)
                            .build()
            ));
        }

        // 8. Seed Notifications idempotent theo (recipient, type, referenceId)
        ensureNotification(
                studentAn, studentHa, NotificationService.TYPE_DEAL_PROPOSED,
                "Lê Thị Thu Hà đã gửi đề nghị trao đổi cho \"Đèn bàn học chống cận Xiaomi Mi Lamp 1S\".",
                pendingIncoming.getId(), false
        );
        ensureNotification(
                studentAn, studentQuan, NotificationService.TYPE_DEAL_ACCEPTED,
                "Trần Minh Quân đã chấp nhận đề nghị giao dịch cho \"Bàn học gấp gọn gỗ thông (60x40cm)\".",
                reservedDeal.getId(), false
        );
        ensureNotification(
                studentAn, studentQuan, NotificationService.TYPE_DEAL_COMPLETED,
                "Giao dịch cho \"Bóng rổ Spalding TF-250 size 7\" đã hoàn tất.",
                completedBarter.getId(), true
        );
        ensureNotification(
                studentAn, studentHa, NotificationService.TYPE_NEW_MESSAGE,
                "Lê Thị Thu Hà đã gửi cho bạn tin nhắn mới.",
                haConv.getId(), false
        );
        ensureNotification(
                studentQuan, studentAn, NotificationService.TYPE_DEAL_PROPOSED,
                "Nguyễn Văn An đã gửi đề nghị mua \"Bàn phím cơ Keychron K2 V2 (Brown Switch)\".",
                pendingOutgoing.getId(), false
        );
        ensureNotification(
                studentQuan, admin, NotificationService.TYPE_REPORT_RESOLVED,
                "Báo cáo vi phạm của bạn đã được quản trị viên xác minh và xử lý.",
                confirmedScamReport.getId(), true
        );
        ensureNotification(
                studentMinhAnh, studentQuan, NotificationService.TYPE_NEW_MESSAGE,
                "Trần Minh Quân đã gửi cho bạn tin nhắn mới.",
                keychronConv.getId(), false
        );
    }

    private Category ensureCategory(String name, String slug, String description, String icon) {
        Category existing = categoryRepository.findBySlug(slug).orElseGet(() ->
                categoryRepository.findAll().stream()
                        .filter(c -> c.getName().equalsIgnoreCase(name))
                        .findFirst()
                        .orElse(null)
        );
        if (existing != null) {
            boolean changed = false;
            if (!Objects.equals(existing.getName(), name)) {
                existing.setName(name);
                changed = true;
            }
            if (!Objects.equals(existing.getSlug(), slug)) {
                existing.setSlug(slug);
                changed = true;
            }
            if (!Objects.equals(existing.getDescription(), description)) {
                existing.setDescription(description);
                changed = true;
            }
            if (!Objects.equals(existing.getIcon(), icon)) {
                existing.setIcon(icon);
                changed = true;
            }
            return changed ? categoryRepository.save(existing) : existing;
        }
        return categoryRepository.save(Category.builder()
                .name(name)
                .slug(slug)
                .description(description)
                .icon(icon)
                .build());
    }

    private User ensureUser(
            String studentCode, String fullName, String email, String phone,
            String universityName, String campus, Role role, UserStatus status,
            boolean isVerified, String rawPassword
    ) {
        User existing = userRepository.findByStudentCode(studentCode).orElse(null);
        if (existing == null && email != null) {
            existing = userRepository.findByEmail(email).orElse(null);
        }
        if (existing != null) {
            boolean changed = false;
            if (!Objects.equals(existing.getFullName(), fullName)) {
                existing.setFullName(fullName);
                changed = true;
            }
            if (email != null && !Objects.equals(existing.getEmail(), email)) {
                existing.setEmail(email);
                changed = true;
            }
            if (phone != null && (existing.getPhone() == null || existing.getPhone().isBlank())) {
                existing.setPhone(phone);
                changed = true;
            }
            if (universityName != null && (existing.getUniversityName() == null || existing.getUniversityName().isBlank())) {
                existing.setUniversityName(universityName);
                changed = true;
            }
            if (campus != null && (existing.getCampus() == null || existing.getCampus().isBlank())) {
                existing.setCampus(campus);
                changed = true;
            }
            if (existing.getRole() != role) {
                existing.setRole(role);
                changed = true;
            }
            if (role == Role.ROLE_ADMIN && existing.getStatus() != UserStatus.ACTIVE) {
                existing.setStatus(UserStatus.ACTIVE);
                changed = true;
            }
            if (existing.getIsVerified() == null) {
                existing.setIsVerified(isVerified);
                changed = true;
            }
            return changed ? userRepository.save(existing) : existing;
        }
        return userRepository.save(User.builder()
                .studentCode(studentCode)
                .fullName(fullName)
                .email(email)
                .phone(phone)
                .universityName(universityName)
                .campus(campus)
                .password(passwordEncoder.encode(rawPassword))
                .role(role)
                .status(status)
                .isVerified(isVerified)
                .build());
    }

    private Product ensureProduct(
            String title, String description, BigDecimal price, boolean isExchange,
            String exchangeTarget, String itemCondition, ProductStatus status,
            String campusLocation, User seller, Category category,
            List<String> imageUrls, int viewCount
    ) {
        List<String> expectedImages = imageUrls != null ? imageUrls : List.of();
        Product existing = productRepository.findBySellerIdOrderByCreatedAtDesc(seller.getId()).stream()
                .filter(p -> p.getTitle().equalsIgnoreCase(title))
                .findFirst()
                .orElse(null);

        if (existing != null) {
            boolean changed = false;
            if (!Objects.equals(existing.getDescription(), description)) {
                existing.setDescription(description);
                changed = true;
            }
            if (!Objects.equals(existing.getCampusLocation(), campusLocation)) {
                existing.setCampusLocation(campusLocation);
                changed = true;
            }
            if (!Objects.equals(existing.getItemCondition(), itemCondition)) {
                existing.setItemCondition(itemCondition);
                changed = true;
            }
            if (!Objects.equals(existing.getExchangeTarget(), exchangeTarget)) {
                existing.setExchangeTarget(exchangeTarget);
                changed = true;
            }
            if (existing.getCategory() == null || !Objects.equals(existing.getCategory().getId(), category.getId())) {
                existing.setCategory(category);
                changed = true;
            }
            if (existing.getImageUrls() == null || !existing.getImageUrls().equals(expectedImages)) {
                if (existing.getImageUrls() == null) {
                    existing.setImageUrls(new ArrayList<>(expectedImages));
                } else {
                    existing.getImageUrls().clear();
                    existing.getImageUrls().addAll(expectedImages);
                }
                changed = true;
            }
            return changed ? productRepository.save(existing) : existing;
        }

        return productRepository.save(Product.builder()
                .title(title)
                .description(description)
                .price(price)
                .isExchange(isExchange)
                .exchangeTarget(exchangeTarget)
                .itemCondition(itemCondition)
                .status(status)
                .campusLocation(campusLocation)
                .seller(seller)
                .category(category)
                .imageUrls(new ArrayList<>(expectedImages))
                .viewCount(viewCount)
                .build());
    }

    private Transaction ensureTransaction(
            User requester, User owner, Product product, Product offeredProduct,
            DealType type, DealStatus status, BigDecimal agreedPrice,
            String meetingPlace, LocalDateTime meetingTime, String message,
            String closingReason, LocalDateTime acceptedAt,
            LocalDateTime requesterConfirmedAt, LocalDateTime ownerConfirmedAt, LocalDateTime completedAt
    ) {
        List<Transaction> matches = entityManager.createQuery(
                "SELECT t FROM Transaction t WHERE t.product.id = :productId AND t.requester.id = :requesterId ORDER BY t.id ASC",
                Transaction.class)
                .setParameter("productId", product.getId())
                .setParameter("requesterId", requester.getId())
                .getResultList();

        if (!matches.isEmpty()) {
            Transaction existing = matches.get(0);
            boolean changed = false;
            if ((existing.getStatus() == DealStatus.PENDING || existing.getStatus() == DealStatus.RESERVED)
                    && (existing.getMeetingTime() == null || existing.getMeetingTime().isBefore(LocalDateTime.now().plusHours(2)))) {
                existing.setMeetingTime(meetingTime);
                changed = true;
            }
            if (existing.getMeetingPlace() == null || existing.getMeetingPlace().isBlank()) {
                existing.setMeetingPlace(meetingPlace);
                changed = true;
            }
            if (existing.getStatus() == DealStatus.COMPLETED && existing.getCompletedAt() == null && completedAt != null) {
                existing.setCompletedAt(completedAt);
                changed = true;
            }
            return changed ? transactionRepository.save(existing) : existing;
        }

        return transactionRepository.save(Transaction.builder()
                .requester(requester)
                .owner(owner)
                .product(product)
                .offeredProduct(offeredProduct)
                .type(type)
                .status(status)
                .agreedPrice(agreedPrice)
                .meetingPlace(meetingPlace)
                .meetingTime(meetingTime)
                .message(message)
                .closingReason(closingReason)
                .acceptedAt(acceptedAt)
                .requesterConfirmedAt(requesterConfirmedAt)
                .ownerConfirmedAt(ownerConfirmedAt)
                .completedAt(completedAt)
                .build());
    }

    private void ensureReview(Transaction transaction, User reviewer, User recipient, int rating, String comment) {
        if (!reviewRepository.existsByTransactionIdAndReviewerId(transaction.getId(), reviewer.getId())) {
            reviewRepository.save(Review.builder()
                    .transaction(transaction)
                    .reviewer(reviewer)
                    .recipient(recipient)
                    .rating(rating)
                    .comment(comment)
                    .build());
        }
    }

    private Report ensureReport(
            User reporter, User reportedUser, Transaction transaction,
            ReportReason reason, String description, List<String> evidenceUrls,
            ReportStatus status, User resolvedBy, String resolutionNote, LocalDateTime resolvedAt
    ) {
        List<String> expectedEvidence = evidenceUrls != null ? evidenceUrls : List.of();
        List<Report> matches = entityManager.createQuery(
                "SELECT r FROM Report r WHERE r.reporter.id = :reporterId AND r.reportedUser.id = :reportedUserId AND r.reason = :reason ORDER BY r.id ASC",
                Report.class)
                .setParameter("reporterId", reporter.getId())
                .setParameter("reportedUserId", reportedUser.getId())
                .setParameter("reason", reason)
                .getResultList();

        if (!matches.isEmpty()) {
            Report existing = matches.get(0);
            boolean changed = false;
            if (existing.getEvidenceUrl() != null) {
                existing.setEvidenceUrl(null);
                changed = true;
            }
            if (!Objects.equals(existing.getDescription(), description)) {
                existing.setDescription(description);
                changed = true;
            }
            if (transaction != null && existing.getTransaction() == null) {
                existing.setTransaction(transaction);
                changed = true;
            }
            if (existing.getEvidenceUrls() == null || !existing.getEvidenceUrls().equals(expectedEvidence)) {
                if (existing.getEvidenceUrls() == null) {
                    existing.setEvidenceUrls(new ArrayList<>(expectedEvidence));
                } else {
                    existing.getEvidenceUrls().clear();
                    existing.getEvidenceUrls().addAll(expectedEvidence);
                }
                changed = true;
            }
            return changed ? reportRepository.save(existing) : existing;
        }

        return reportRepository.save(Report.builder()
                .reporter(reporter)
                .reportedUser(reportedUser)
                .transaction(transaction)
                .reason(reason)
                .description(description)
                .evidenceUrl(null)
                .evidenceUrls(new ArrayList<>(expectedEvidence))
                .status(status)
                .resolvedBy(resolvedBy)
                .resolutionNote(resolutionNote)
                .resolvedAt(resolvedAt)
                .build());
    }

    private Conversation ensureConversation(User buyer, User seller, Product product) {
        Long productId = product == null ? null : product.getId();
        List<Conversation> existing = conversationRepository.findExisting(buyer.getId(), seller.getId(), productId);
        if (!existing.isEmpty()) {
            return existing.get(0);
        }
        return conversationRepository.save(Conversation.builder()
                .buyer(buyer)
                .seller(seller)
                .product(product)
                .build());
    }

    private void ensureNotification(
            User recipient, User sender, String type, String content, Long referenceId, boolean read
    ) {
        Long count = entityManager.createQuery(
                "SELECT COUNT(n) FROM Notification n WHERE n.recipient.id = :recipientId AND n.type = :type " +
                "AND ((:refId IS NULL AND n.referenceId IS NULL) OR n.referenceId = :refId)",
                Long.class)
                .setParameter("recipientId", recipient.getId())
                .setParameter("type", type)
                .setParameter("refId", referenceId)
                .getSingleResult();
        if (count == 0) {
            notificationRepository.save(Notification.builder()
                    .recipient(recipient)
                    .sender(sender)
                    .type(type)
                    .content(content)
                    .referenceId(referenceId)
                    .read(read)
                    .build());
        }
    }

    private void updateTrustScore(User user) {
        Double avg = reviewRepository.averageRating(user.getId());
        Double normalized = avg == null ? null : Math.round(avg * 100.0) / 100.0;
        if (!Objects.equals(user.getTrustScore(), normalized)) {
            user.setTrustScore(normalized);
            userRepository.save(user);
        }
    }
}
