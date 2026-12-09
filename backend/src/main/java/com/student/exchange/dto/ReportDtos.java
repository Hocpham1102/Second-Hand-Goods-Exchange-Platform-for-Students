package com.student.exchange.dto;

import com.student.exchange.entity.*;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
import java.util.List;

public class ReportDtos {
    public static final String EVIDENCE_URL_PATTERN = "^(https?://[^\\s]+|/uploads/[A-Za-z0-9._-]+)$";
    public static final String OPTIONAL_EVIDENCE_URL_PATTERN = "^$|^(https?://[^\\s]+|/uploads/[A-Za-z0-9._-]+)$";

    public record CreateRequest(
            @NotNull @Positive Long reportedUserId,
            @Positive Long transactionId,
            @NotNull ReportReason reason,
            @NotBlank @Size(min = 10, max = 2000) String description,
            @Size(max = 1000) @Pattern(regexp = OPTIONAL_EVIDENCE_URL_PATTERN,
                    message = "Bằng chứng phải là liên kết HTTP/HTTPS hoặc ảnh đã tải lên") String evidenceUrl,
            @Size(max = 5, message = "Tối đa 5 ảnh bằng chứng")
            List<@NotBlank(message = "Liên kết ảnh bằng chứng không được để trống")
                 @Size(max = 1000, message = "Liên kết ảnh bằng chứng tối đa 1000 ký tự")
                 @Pattern(regexp = EVIDENCE_URL_PATTERN,
                         message = "Ảnh bằng chứng phải là liên kết HTTP/HTTPS hoặc ảnh đã tải lên")
                 String> evidenceUrls) {}

    public record ResolveRequest(@NotNull ReportStatus status,
                                 @NotBlank @Size(max = 1000) String resolutionNote) {}

    public record Response(Long id, Long reporterId, String reporterName,
                           Long reportedUserId, String reportedUserName, Long transactionId,
                           ReportReason reason, String description, String evidenceUrl,
                           List<String> evidenceUrls,
                           ReportStatus status, String resolutionNote, LocalDateTime createdAt,
                           LocalDateTime resolvedAt) {}
}
