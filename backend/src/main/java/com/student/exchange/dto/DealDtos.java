package com.student.exchange.dto;

import com.student.exchange.entity.*;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public class DealDtos {
    public record CreateRequest(
            @NotNull @Positive Long productId,
            @Positive Long offeredProductId,
            @NotNull DealType type,
            @NotBlank @Size(max = 300) String meetingPlace,
            @NotNull @Future LocalDateTime meetingTime,
            @Size(max = 1000) String message) {}

    public record MeetingRequest(@NotBlank @Size(max = 300) String meetingPlace,
                                 @NotNull @Future LocalDateTime meetingTime) {}
    public record CloseRequest(@NotBlank @Size(max = 500) String reason) {}
    public record ReviewRequest(@NotNull @Min(1) @Max(5) Integer rating,
                                @NotBlank @Size(max = 1000) String comment) {}
    public record Person(Long id, String fullName, String studentCode) {}
    public record Item(Long id, String title, ProductStatus status, List<String> imageUrls) {}
    public record ReviewResponse(Long id, Long transactionId, Long reviewerId,
                                 String reviewerName, Long recipientId, int rating,
                                 String comment, LocalDateTime createdAt) {}
    public record Response(Long id, DealType type, DealStatus status, Person requester,
                           Person owner, Item product, Item offeredProduct, BigDecimal agreedPrice,
                           String meetingPlace, LocalDateTime meetingTime, String message,
                           String closingReason, LocalDateTime requesterConfirmedAt,
                           LocalDateTime ownerConfirmedAt, LocalDateTime acceptedAt,
                           LocalDateTime completedAt, LocalDateTime createdAt,
                           List<ReviewResponse> reviews) {}
    public record TrustResponse(Long userId, String fullName, String universityName,
                                String avatarUrl, String campus, Boolean isVerified,
                                Double trustScore, long reviewCount, long completedDeals,
                                long confirmedReports) {}
}
