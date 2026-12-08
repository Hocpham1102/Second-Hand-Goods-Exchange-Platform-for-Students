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
        // 1. Seed 5 danh mục mặc định (idempotent theo slug)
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

        // 2. Seed tài khoản sinh viên & quản trị viên mẫu (idempotent theo studentCode)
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

        // 3. Seed sản phẩm phong phú cho đủ cả 5 danh mục, cập nhật ảnh nếu sản phẩm cũ chưa có ảnh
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

        Product fanSenko = ensureProduct(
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
        if ("Cổng sau KTX Khu B".equals(fanSenko.getCampusLocation())) {
            fanSenko.setCampusLocation("Cổng sau KTX Khu B - Làng Đại Học");
            productRepository.save(fanSenko);
        }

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

        ensureProduct(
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

        ensureProduct(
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

        Product dellMonitor = ensureProduct(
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
        if ("Khuôn viên ĐH KHTN - Linh Trung".equals(dellMonitor.getCampusLocation())) {
            dellMonitor.setCampusLocation("Khuôn viên ĐH KHTN - Làng Đại Học");
            productRepository.save(dellMonitor);
        }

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
                List.of("/uploads/demo-book-math.jpg"),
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
                List.of("/uploads/demo-lamp-xiaomi.jpg"),
                21
        );

        // 4. Seed Giao dịch, Đánh giá, Báo cáo, Chat & Thông báo nếu chưa có
        if (transactionRepository.count() == 0) {
            LocalDateTime now = LocalDateTime.now();

            // Deal 1: PENDING (Incoming tới Nguyễn Văn An)
            Transaction pendingIncoming = transactionRepository.save(Transaction.builder()
                    .requester(studentHa)
                    .owner(studentAn)
                    .product(lampXiaomi)
                    .offeredProduct(guitarRosen)
                    .type(DealType.BARTER)
                    .status(DealStatus.PENDING)
                    .meetingPlace("Sảnh B2 - KTX Khu A")
                    .meetingTime(now.plusDays(2).withHour(16).withMinute(30))
                    .message("Chào An, mình muốn đổi cây đàn hoặc thương lượng bù thêm lấy đèn bàn nhé!")
                    .build());

            // Deal 2: PENDING (Outgoing từ Nguyễn Văn An)
            Product keychron = productRepository.findAll().stream()
                    .filter(p -> p.getTitle().startsWith("Bàn phím cơ Keychron"))
                    .findFirst().orElse(bookDsa);
            transactionRepository.save(Transaction.builder()
                    .requester(studentAn)
                    .owner(studentQuan)
                    .product(keychron)
                    .type(DealType.PURCHASE)
                    .status(DealStatus.PENDING)
                    .agreedPrice(keychron.getPrice())
                    .meetingPlace("Thư viện trung tâm - ĐH KHTN")
                    .meetingTime(now.plusDays(3).withHour(10).withMinute(0))
                    .message("Bạn Quân cho mình xem và test switch bàn phím sáng thứ 5 được không?")
                    .build());

            // Deal 3: RESERVED (Đang giữ chỗ, An có thể xác nhận giao nhận)
            Transaction reservedDeal = transactionRepository.save(Transaction.builder()
                    .requester(studentAn)
                    .owner(studentQuan)
                    .product(deskFold)
                    .type(DealType.PURCHASE)
                    .status(DealStatus.RESERVED)
                    .agreedPrice(deskFold.getPrice())
                    .meetingPlace("Sảnh tòa C1 - KTX Khu B")
                    .meetingTime(now.plusDays(1).withHour(18).withMinute(0))
                    .message("Chiều mai 18h mình qua lấy bàn học nhé.")
                    .acceptedAt(now.minusHours(5))
                    .build());

            // Deal 4: COMPLETED (Đổi đồ đã hoàn tất + 2 chiều đánh giá)
            Transaction completedBarter = transactionRepository.save(Transaction.builder()
                    .requester(studentQuan)
                    .owner(studentAn)
                    .product(basketball)
                    .offeredProduct(completedBook)
                    .type(DealType.BARTER)
                    .status(DealStatus.COMPLETED)
                    .meetingPlace("Sân bóng rổ KTX Khu A")
                    .meetingTime(now.minusDays(4).withHour(17).withMinute(0))
                    .message("Hẹn giao bóng và sách lúc 5h chiều nhé.")
                    .acceptedAt(now.minusDays(5))
                    .requesterConfirmedAt(now.minusDays(4).withHour(17).withMinute(20))
                    .ownerConfirmedAt(now.minusDays(4).withHour(17).withMinute(22))
                    .completedAt(now.minusDays(4).withHour(17).withMinute(22))
                    .build());

            // Deal 5: COMPLETED (Mua bán đã hoàn tất + Minh Anh đánh giá An, An chưa đánh giá lại để tiện demo)
            Transaction completedSale = transactionRepository.save(Transaction.builder()
                    .requester(studentMinhAnh)
                    .owner(studentAn)
                    .product(finishedLamp)
                    .type(DealType.PURCHASE)
                    .status(DealStatus.COMPLETED)
                    .agreedPrice(finishedLamp.getPrice())
                    .meetingPlace("Thư viện Tòa A - KTX Khu A")
                    .meetingTime(now.minusDays(2).withHour(14).withMinute(0))
                    .message("Mình lấy đèn kẹp bàn nhé bạn.")
                    .acceptedAt(now.minusDays(3))
                    .requesterConfirmedAt(now.minusDays(2).withHour(14).withMinute(15))
                    .ownerConfirmedAt(now.minusDays(2).withHour(14).withMinute(18))
                    .completedAt(now.minusDays(2).withHour(14).withMinute(18))
                    .build());

            // Deal 6: REJECTED (Lịch sử để demo báo cáo & bộ lọc từ chối)
            Transaction rejectedDeal = transactionRepository.save(Transaction.builder()
                    .requester(studentBao)
                    .owner(studentAn)
                    .product(bookDsa)
                    .type(DealType.PURCHASE)
                    .status(DealStatus.REJECTED)
                    .agreedPrice(bookDsa.getPrice())
                    .meetingPlace("Cổng KTX Khu A")
                    .meetingTime(now.minusDays(6).withHour(9).withMinute(0))
                    .message("Mình đặt mua sách này.")
                    .closingReason("Người mua không đến đúng hẹn và đổi lịch nhiều lần.")
                    .build());

            // Reviews cho các giao dịch COMPLETED
            if (reviewRepository.count() == 0) {
                reviewRepository.saveAll(List.of(
                        Review.builder()
                                .transaction(completedBarter)
                                .reviewer(studentQuan)
                                .recipient(studentAn)
                                .rating(5)
                                .comment("Bạn An rất đúng hẹn ở sảnh KTX Khu A, bóng còn mới và giữ hơi tốt!")
                                .build(),
                        Review.builder()
                                .transaction(completedBarter)
                                .reviewer(studentAn)
                                .recipient(studentQuan)
                                .rating(5)
                                .comment("Sách sạch sẽ gần như mới, giao dịch nhanh gọn và thân thiện.")
                                .build(),
                        Review.builder()
                                .transaction(completedSale)
                                .reviewer(studentMinhAnh)
                                .recipient(studentAn)
                                .rating(4)
                                .comment("Đèn hoạt động tốt đúng mô tả, hẹn gặp ở thư viện rất thuận tiện.")
                                .build()
                ));
                reviewRepository.flush();
                updateTrustScore(studentAn);
                updateTrustScore(studentQuan);
            }

            // Reports (cả OPEN và đã xử lý cho /reports & /admin/reports)
            if (reportRepository.count() == 0) {
                reportRepository.saveAll(List.of(
                        Report.builder()
                                .reporter(studentAn)
                                .reportedUser(studentBao)
                                .transaction(rejectedDeal)
                                .reason(ReportReason.NO_SHOW)
                                .description("Đối tác không đến điểm hẹn tại cổng KTX Khu A dù đã nhắn tin xác nhận trước 30 phút.")
                                .status(ReportStatus.OPEN)
                                .build(),
                        Report.builder()
                                .reporter(studentHa)
                                .reportedUser(studentNam)
                                .reason(ReportReason.OTHER)
                                .description("Thông tin tình trạng sản phẩm chưa nêu rõ vết xước mặt sau khi trao đổi trực tiếp.")
                                .status(ReportStatus.OPEN)
                                .build(),
                        Report.builder()
                                .reporter(studentQuan)
                                .reportedUser(studentBao)
                                .reason(ReportReason.SCAM)
                                .description("Báo giá sai lệch so với bài đăng khi gặp mặt và hủy hẹn đột ngột.")
                                .evidenceUrl("https://example.com/bang-chung-giao-dich")
                                .status(ReportStatus.CONFIRMED)
                                .resolvedBy(admin)
                                .resolutionNote("Đã xác minh phản ánh từ nhiều sinh viên và tạm khóa tài khoản vi phạm.")
                                .resolvedAt(now.minusDays(1))
                                .build(),
                        Report.builder()
                                .reporter(studentNam)
                                .reportedUser(studentHa)
                                .reason(ReportReason.NO_SHOW)
                                .description("Người bán đến muộn hơn 15 phút so với giờ hẹn ban đầu.")
                                .status(ReportStatus.DISMISSED)
                                .resolvedBy(admin)
                                .resolutionNote("Hai bên đã nhắn tin thống nhất dời giờ trước khi gặp, chưa đủ căn cứ vi phạm.")
                                .resolvedAt(now.minusDays(2))
                                .build()
                ));
            }

            // Notifications cho sinh viên mẫu
            if (notificationRepository.count() == 0) {
                notificationRepository.saveAll(List.of(
                        Notification.builder()
                                .recipient(studentAn)
                                .sender(studentHa)
                                .type(NotificationService.TYPE_DEAL_PROPOSED)
                                .content("Lê Thị Thu Hà đã gửi đề nghị trao đổi cho \"Đèn bàn học chống cận Xiaomi Mi Lamp 1S\".")
                                .referenceId(pendingIncoming.getId())
                                .read(false)
                                .build(),
                        Notification.builder()
                                .recipient(studentAn)
                                .sender(studentQuan)
                                .type(NotificationService.TYPE_DEAL_ACCEPTED)
                                .content("Trần Minh Quân đã chấp nhận đề nghị giao dịch cho \"Bàn học gấp gọn gỗ thông (60x40cm)\".")
                                .referenceId(reservedDeal.getId())
                                .read(false)
                                .build(),
                        Notification.builder()
                                .recipient(studentAn)
                                .sender(studentQuan)
                                .type(NotificationService.TYPE_DEAL_COMPLETED)
                                .content("Giao dịch cho \"Bóng rổ Spalding TF-250 size 7\" đã hoàn tất.")
                                .referenceId(completedBarter.getId())
                                .read(true)
                                .build()
                ));
            }
        }

        // Đảm bảo mốc created_at luôn đứng trước accepted_at / completed_at trên dữ liệu mẫu
        transactionRepository.flush();
        entityManager.createNativeQuery("""
                UPDATE transactions
                SET created_at = LEAST(
                    COALESCE(accepted_at - INTERVAL '2 hours', created_at),
                    COALESCE(completed_at - INTERVAL '1 day', created_at),
                    CASE WHEN status IN ('COMPLETED', 'REJECTED') THEN meeting_time - INTERVAL '1 day' ELSE created_at END
                )
                WHERE (accepted_at IS NOT NULL AND created_at > accepted_at)
                   OR (completed_at IS NOT NULL AND created_at > completed_at)
                   OR (status IN ('COMPLETED', 'REJECTED') AND created_at > meeting_time)
                """).executeUpdate();

        // 5. Seed hội thoại & tin nhắn (bao gồm làm đầy hội thoại #1 nếu đang trống 0 tin nhắn)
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
            if (notificationRepository.findTop50ByRecipientIdOrderByCreatedAtDesc(studentAn.getId()).stream()
                    .noneMatch(n -> NotificationService.TYPE_NEW_MESSAGE.equals(n.getType()) && haConv.getId().equals(n.getReferenceId()))) {
                notificationRepository.save(Notification.builder()
                        .recipient(studentAn)
                        .sender(studentHa)
                        .type(NotificationService.TYPE_NEW_MESSAGE)
                        .content("Lê Thị Thu Hà đã gửi cho bạn tin nhắn mới.")
                        .referenceId(haConv.getId())
                        .read(false)
                        .build());
            }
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
    }

    private Category ensureCategory(String name, String slug, String description, String icon) {
        return categoryRepository.findBySlug(slug).orElseGet(() ->
                categoryRepository.save(Category.builder()
                        .name(name)
                        .slug(slug)
                        .description(description)
                        .icon(icon)
                        .build())
        );
    }

    private User ensureUser(
            String studentCode, String fullName, String email, String phone,
            String universityName, String campus, Role role, UserStatus status,
            boolean isVerified, String rawPassword
    ) {
        return userRepository.findByStudentCode(studentCode).orElseGet(() ->
                userRepository.save(User.builder()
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
                        .build())
        );
    }

    private Product ensureProduct(
            String title, String description, BigDecimal price, boolean isExchange,
            String exchangeTarget, String itemCondition, ProductStatus status,
            String campusLocation, User seller, Category category,
            List<String> imageUrls, int viewCount
    ) {
        List<Product> sellerProducts = productRepository.findBySellerIdOrderByCreatedAtDesc(seller.getId());
        for (Product existing : sellerProducts) {
            if (existing.getTitle().equalsIgnoreCase(title)) {
                if (existing.getImageUrls().isEmpty() && imageUrls != null && !imageUrls.isEmpty()) {
                    existing.setImageUrls(new ArrayList<>(imageUrls));
                    return productRepository.save(existing);
                }
                return existing;
            }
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
                .imageUrls(imageUrls != null ? new ArrayList<>(imageUrls) : new ArrayList<>())
                .viewCount(viewCount)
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

    private void updateTrustScore(User user) {
        Double avg = reviewRepository.averageRating(user.getId());
        if (avg != null) {
            user.setTrustScore(Math.round(avg * 100.0) / 100.0);
            userRepository.save(user);
        }
    }
}
