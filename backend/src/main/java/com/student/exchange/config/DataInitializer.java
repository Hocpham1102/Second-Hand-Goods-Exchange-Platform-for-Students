package com.student.exchange.config;

import com.student.exchange.entity.*;
import com.student.exchange.repository.CategoryRepository;
import com.student.exchange.repository.ProductRepository;
import com.student.exchange.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.List;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        // Seed categories if empty
        if (categoryRepository.count() == 0) {
            Category c1 = Category.builder().name("Giáo Trình & Tài Liệu").slug("giao-trinh").description("Sách giáo trình, bài giảng, đề cương các khoa").icon("BookOpen").build();
            Category c2 = Category.builder().name("Đồ Dùng KTX & Phòng Trọ").slug("do-dung-ktx").description("Bàn học, ghế, quạt, nồi cơm điện, tủ vải").icon("Home").build();
            Category c3 = Category.builder().name("Đồ Điện Tử & Phụ Kiện").slug("dien-tu").description("Máy tính bỏ túi, màn hình, bàn phím, sạc laptop").icon("Laptop").build();
            Category c4 = Category.builder().name("Phương Tiện Đi Lại").slug("phuong-tien").description("Xe đạp, xe điện, xe máy sinh viên, mũ bảo hiểm").icon("Bike").build();
            Category c5 = Category.builder().name("Đồ Thể Thao & Đời Sống").slug("the-thao").description("Vợt cầu lông, bóng đá, nhạc cụ, trang phục").icon("Activity").build();

            categoryRepository.saveAll(List.of(c1, c2, c3, c4, c5));
        }

        // Seed demo student user if empty
        if (userRepository.count() == 0) {
            User demoStudent = User.builder()
                    .studentCode("20210001")
                    .email("student@university.edu.vn")
                    .password(passwordEncoder.encode("123456"))
                    .fullName("Nguyễn Văn An")
                    .phone("0987654321")
                    .universityName("Đại học Bách Khoa")
                    .campus("Ký túc xá Khu A")
                    .role(Role.ROLE_STUDENT)
                    .trustScore(4.9)
                    .isVerified(true)
                    .build();

            User adminUser = User.builder()
                    .studentCode("ADMIN01")
                    .email("admin@university.edu.vn")
                    .password(passwordEncoder.encode("admin123"))
                    .fullName("Quản trị viên Hệ Thống")
                    .role(Role.ROLE_ADMIN)
                    .trustScore(5.0)
                    .isVerified(true)
                    .build();

            userRepository.saveAll(List.of(demoStudent, adminUser));

            // Seed sample product
            Category bookCat = categoryRepository.findBySlug("giao-trinh").orElse(null);
            if (bookCat != null) {
                Product sampleBook = Product.builder()
                        .title("Giáo trình Cấu trúc dữ liệu & Giải thuật (Mới 95%)")
                        .description("Sách ít ghi chú, đầy đủ bài tập và lời giải minh họa cho sinh viên IT năm 2.")
                        .price(BigDecimal.valueOf(45000))
                        .isExchange(true)
                        .exchangeTarget("Đổi lấy giáo trình Cơ sở dữ liệu")
                        .itemCondition("Mới 95%")
                        .status(ProductStatus.AVAILABLE)
                        .campusLocation("Thư viện Tòa A - KTX Khu A")
                        .seller(demoStudent)
                        .category(bookCat)
                        .viewCount(12)
                        .build();

                productRepository.save(sampleBook);
            }
        }
    }
}
