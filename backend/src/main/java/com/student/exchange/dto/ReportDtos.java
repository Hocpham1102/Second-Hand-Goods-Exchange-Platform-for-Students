package com.student.exchange.dto;

import com.student.exchange.entity.*;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;

public class ReportDtos {
    public record CreateRequest(@NotNull @Positive Long reportedUserId, @Positive Long transactionId,
                                @NotNull ReportReason reason,
                                @NotBlank @Size(min = 10, max = 2000) String description,
                                @Size(max = 1000) @Pattern(regexp = "^$|https?://[^\\s]+$",
                                        message = "Bằng chứng phải là liên kết HTTP/HTTPS") String evidenceUrl) {}
    public record ResolveRequest(@NotNull ReportStatus status,
                                 @NotBlank @Size(max = 1000) String resolutionNote) {}
    public record Response(Long id, Long reporterId, String reporterName,
                           Long reportedUserId, String reportedUserName, Long transactionId,
                           ReportReason reason, String description, String evidenceUrl,
                           ReportStatus status, String resolutionNote, LocalDateTime createdAt,
                           LocalDateTime resolvedAt) {}
}
