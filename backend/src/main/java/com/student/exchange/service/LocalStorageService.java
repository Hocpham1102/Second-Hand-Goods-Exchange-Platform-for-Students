package com.student.exchange.service;

import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.*;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class LocalStorageService implements StorageService {

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(".jpg", ".jpeg", ".png", ".webp", ".gif");

    @Value("${app.upload.dir:uploads}")
    private String uploadDir;

    private Path rootLocation;

    @PostConstruct
    public void init() {
        this.rootLocation = Paths.get(uploadDir).toAbsolutePath().normalize();
        try {
            Files.createDirectories(this.rootLocation);
        } catch (IOException e) {
            throw new RuntimeException("Không thể khởi tạo thư mục lưu trữ uploads", e);
        }
    }

    @Override
    public String storeFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Không thể lưu file rỗng");
        }

        String rawFilename = file.getOriginalFilename();
        String originalFilename = rawFilename == null ? "" : StringUtils.cleanPath(rawFilename);
        String extension = ".png";
        int dotIndex = originalFilename.lastIndexOf('.');
        if (dotIndex >= 0) {
            String candidate = originalFilename.substring(dotIndex).toLowerCase(Locale.ROOT);
            if (ALLOWED_EXTENSIONS.contains(candidate)) {
                extension = candidate;
            }
        }

        String uniqueFilename = UUID.randomUUID() + extension;

        try {
            Path destinationFile = this.rootLocation.resolve(uniqueFilename).normalize();
            if (!destinationFile.startsWith(this.rootLocation)) {
                throw new IllegalArgumentException("Đường dẫn tệp không hợp lệ");
            }
            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(inputStream, destinationFile, StandardCopyOption.REPLACE_EXISTING);
            }
            // Trả về URL tĩnh
            return "/uploads/" + uniqueFilename;
        } catch (IOException e) {
            throw new RuntimeException("Lỗi khi lưu file: " + originalFilename, e);
        }
    }

    @Override
    public void deleteFile(String fileUrl) {
        if (fileUrl == null || !fileUrl.startsWith("/uploads/")) {
            return;
        }
        String filename = fileUrl.substring("/uploads/".length());
        try {
            Path file = this.rootLocation.resolve(filename).normalize();
            if (!file.startsWith(this.rootLocation)) {
                return;
            }
            Files.deleteIfExists(file);
        } catch (IOException e) {
            // Log warning
        }
    }
}
