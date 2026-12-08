package com.student.exchange.service;

import com.student.exchange.dto.DealDtos;
import com.student.exchange.dto.ProductDtos.ProductResponse;
import com.student.exchange.entity.*;
import com.student.exchange.repository.*;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DealService {
    private final TransactionRepository transactions;
    private final ProductRepository products;
    private final UserRepository users;
    private final ReviewRepository reviews;
    private final ReportRepository reports;
    private final ProductService productService;
    private final NotificationService notificationService;
    private final EntityManager entityManager;

    public User currentUser(String username) {
        if (username == null) throw new DealException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập");
        return users.findByStudentCodeOrEmail(username, username)
                .orElseThrow(() -> new DealException(HttpStatus.UNAUTHORIZED, "Tài khoản không tồn tại"));
    }

    public Page<DealDtos.Response> list(String username, DealStatus status, DealType type,
                                       String direction, int page, int size) {
        Long userId = currentUser(username).getId();
        if (!Set.of("all", "incoming", "outgoing").contains(direction))
            throw new IllegalArgumentException("Bộ lọc hướng giao dịch không hợp lệ");
        return transactions.findAll((root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            Predicate incoming = cb.equal(root.get("owner").get("id"), userId);
            Predicate outgoing = cb.equal(root.get("requester").get("id"), userId);
            predicates.add(switch (direction) {
                case "incoming" -> incoming;
                case "outgoing" -> outgoing;
                default -> cb.or(incoming, outgoing);
            });
            if (status != null) predicates.add(cb.equal(root.get("status"), status));
            if (type != null) predicates.add(cb.equal(root.get("type"), type));
            return cb.and(predicates.toArray(Predicate[]::new));
        }, pageRequest(page, size)).map(this::response);
    }

    public DealDtos.Response get(Long id, String username) {
        Transaction deal = find(id);
        participant(deal, currentUser(username));
        return response(deal);
    }

    public List<ProductResponse> inventory(String username) {
        return products.findBySellerIdOrderByCreatedAtDesc(currentUser(username).getId())
                .stream().map(productService::mapToResponse).toList();
    }

    @Transactional
    public DealDtos.Response create(DealDtos.CreateRequest request, String username) {
        User requester = currentUser(username);
        if (request.type() == DealType.BARTER && request.offeredProductId() == null)
            throw new IllegalArgumentException("Vui lòng chọn món đồ dùng để trao đổi");
        if (request.type() == DealType.PURCHASE && request.offeredProductId() != null)
            throw new IllegalArgumentException("Giao dịch mua không có món đồ trao đổi");
        if (request.productId().equals(request.offeredProductId()))
            throw new IllegalArgumentException("Không thể đổi một món đồ với chính nó");
        Map<Long, Product> locked = lockProducts(request.productId(), request.offeredProductId());
        Product target = locked.get(request.productId());
        if (target.getSeller().getId().equals(requester.getId()))
            throw new IllegalArgumentException("Không thể giao dịch với chính mình");
        available(target);
        Product offered = request.offeredProductId() == null ? null : locked.get(request.offeredProductId());
        if (request.type() == DealType.BARTER) {
            if (!Boolean.TRUE.equals(target.getIsExchange()))
                throw new IllegalArgumentException("Món đồ này không nhận đề nghị trao đổi");
            if (!offered.getSeller().getId().equals(requester.getId()))
                throw new AccessDeniedException("Món đồ trao đổi phải thuộc tài khoản của bạn");
            available(offered);
        } else if (target.getPrice() == null || target.getPrice().signum() < 0) {
            throw new IllegalArgumentException("Món đồ chưa có giá bán hợp lệ");
        }
        if (transactions.existsByRequesterIdAndProductIdAndStatus(requester.getId(), target.getId(), DealStatus.PENDING))
            throw DealException.conflict("Bạn đã gửi đề nghị cho món đồ này. Hãy hủy đề nghị cũ trước.");
        future(request.meetingTime());
        Transaction deal = Transaction.builder().requester(requester).owner(target.getSeller())
                .product(target).offeredProduct(offered).type(request.type())
                .agreedPrice(request.type() == DealType.PURCHASE ? target.getPrice() : null)
                .meetingPlace(request.meetingPlace().trim()).meetingTime(request.meetingTime())
                .message(request.message() == null ? null : request.message().trim()).build();
        Transaction saved = transactions.saveAndFlush(deal);
        String actionLabel = request.type() == DealType.BARTER ? "đề nghị trao đổi" : "đề nghị mua";
        notificationService.notifyDeal(
                target.getSeller(),
                requester,
                NotificationService.TYPE_DEAL_PROPOSED,
                requester.getFullName() + " đã gửi " + actionLabel + " cho \"" + target.getTitle() + "\".",
                saved.getId()
        );
        return response(saved);
    }

    @Transactional
    public DealDtos.Response accept(Long id, String username) {
        User user = currentUser(username);
        Transaction deal = lockDeal(id);
        if (!deal.getOwner().getId().equals(user.getId())) throw new AccessDeniedException("Chỉ chủ món đồ được chấp nhận");
        requireStatus(deal, DealStatus.PENDING);
        future(deal.getMeetingTime());
        available(deal.getProduct());
        if (deal.getOfferedProduct() != null) available(deal.getOfferedProduct());
        deal.getProduct().setStatus(ProductStatus.RESERVED);
        if (deal.getOfferedProduct() != null) deal.getOfferedProduct().setStatus(ProductStatus.RESERVED);
        deal.setStatus(DealStatus.RESERVED);
        deal.setAcceptedAt(LocalDateTime.now());
        notificationService.notifyDeal(
                deal.getRequester(),
                user,
                NotificationService.TYPE_DEAL_ACCEPTED,
                user.getFullName() + " đã chấp nhận đề nghị giao dịch cho \"" + deal.getProduct().getTitle() + "\".",
                deal.getId()
        );
        // All mutations lock products in ascending id order before locking a deal.
        // This serializes overlapping proposals, including an item offered in several deals.
        for (Transaction competing : transactions.findCompeting(DealStatus.PENDING, id, itemIds(deal))) {
            Transaction other = transactions.findLockedById(competing.getId()).orElseThrow();
            entityManager.refresh(other, LockModeType.PESSIMISTIC_WRITE);
            if (other.getStatus() == DealStatus.PENDING) {
                other.setStatus(DealStatus.REJECTED);
                other.setClosingReason("Món đồ đã được giữ chỗ trong một giao dịch khác");
                notificationService.notifyDeal(
                        other.getRequester(),
                        other.getOwner(),
                        NotificationService.TYPE_DEAL_REJECTED,
                        "Đề nghị cho \"" + other.getProduct().getTitle() + "\" đã tự động đóng vì món đồ được giữ chỗ trong giao dịch khác.",
                        other.getId()
                );
            }
        }
        return response(deal);
    }

    @Transactional
    public DealDtos.Response reject(Long id, DealDtos.CloseRequest request, String username) {
        User user = currentUser(username);
        Transaction deal = lockDeal(id);
        if (!deal.getOwner().getId().equals(user.getId())) throw new AccessDeniedException("Chỉ chủ món đồ được từ chối");
        requireStatus(deal, DealStatus.PENDING);
        deal.setStatus(DealStatus.REJECTED);
        deal.setClosingReason(request.reason().trim());
        notificationService.notifyDeal(
                deal.getRequester(),
                user,
                NotificationService.TYPE_DEAL_REJECTED,
                user.getFullName() + " đã từ chối đề nghị cho \"" + deal.getProduct().getTitle() + "\".",
                deal.getId()
        );
        return response(deal);
    }

    @Transactional
    public DealDtos.Response cancel(Long id, DealDtos.CloseRequest request, String username) {
        Transaction deal = lockDeal(id);
        User user = currentUser(username);
        participant(deal, user);
        if (deal.getStatus() != DealStatus.PENDING && deal.getStatus() != DealStatus.RESERVED)
            throw DealException.conflict("Chỉ có thể hủy đề nghị đang chờ hoặc đang giữ chỗ");
        if (deal.getStatus() == DealStatus.PENDING && !deal.getRequester().getId().equals(user.getId()))
            throw new AccessDeniedException("Chủ món đồ cần dùng thao tác từ chối đề nghị");
        unconfirmed(deal);
        if (deal.getStatus() == DealStatus.RESERVED) {
            deal.getProduct().setStatus(ProductStatus.AVAILABLE);
            if (deal.getOfferedProduct() != null) deal.getOfferedProduct().setStatus(ProductStatus.AVAILABLE);
        }
        deal.setStatus(DealStatus.CANCELLED);
        deal.setClosingReason(request.reason().trim());
        notificationService.notifyDeal(
                otherParty(deal, user),
                user,
                NotificationService.TYPE_DEAL_CANCELLED,
                user.getFullName() + " đã hủy giao dịch cho \"" + deal.getProduct().getTitle() + "\".",
                deal.getId()
        );
        return response(deal);
    }

    @Transactional
    public DealDtos.Response meeting(Long id, DealDtos.MeetingRequest request, String username) {
        Transaction deal = lockDeal(id);
        User user = currentUser(username);
        participant(deal, user);
        if (deal.getStatus() != DealStatus.PENDING && deal.getStatus() != DealStatus.RESERVED)
            throw DealException.conflict("Giao dịch đã đóng, không thể đổi lịch hẹn");
        if (deal.getStatus() == DealStatus.PENDING && !deal.getRequester().getId().equals(user.getId()))
            throw new AccessDeniedException("Chỉ người gửi được sửa lịch của đề nghị đang chờ");
        unconfirmed(deal);
        future(request.meetingTime());
        deal.setMeetingPlace(request.meetingPlace().trim());
        deal.setMeetingTime(request.meetingTime());
        notificationService.notifyDeal(
                otherParty(deal, user),
                user,
                NotificationService.TYPE_DEAL_MEETING,
                user.getFullName() + " đã cập nhật lịch hẹn cho \"" + deal.getProduct().getTitle() + "\".",
                deal.getId()
        );
        return response(deal);
    }

    @Transactional
    public DealDtos.Response confirm(Long id, String username) {
        Transaction deal = lockDeal(id);
        User user = currentUser(username);
        participant(deal, user);
        // A repeated confirmation is safe, even after the other party completed the deal.
        if (deal.getStatus() == DealStatus.COMPLETED) return response(deal);
        requireStatus(deal, DealStatus.RESERVED);
        boolean changed = false;
        if (deal.getRequester().getId().equals(user.getId())) {
            if (deal.getRequesterConfirmedAt() == null) {
                deal.setRequesterConfirmedAt(LocalDateTime.now());
                changed = true;
            }
        } else if (deal.getOwnerConfirmedAt() == null) {
            deal.setOwnerConfirmedAt(LocalDateTime.now());
            changed = true;
        }
        if (deal.getRequesterConfirmedAt() != null && deal.getOwnerConfirmedAt() != null) {
            deal.setStatus(DealStatus.COMPLETED);
            deal.setCompletedAt(LocalDateTime.now());
            deal.getProduct().setStatus(ProductStatus.COMPLETED);
            if (deal.getOfferedProduct() != null) deal.getOfferedProduct().setStatus(ProductStatus.COMPLETED);
        }
        if (changed) {
            User recipient = otherParty(deal, user);
            if (deal.getStatus() == DealStatus.COMPLETED) {
                notificationService.notifyDeal(
                        recipient,
                        user,
                        NotificationService.TYPE_DEAL_COMPLETED,
                        "Giao dịch cho \"" + deal.getProduct().getTitle() + "\" đã hoàn tất.",
                        deal.getId()
                );
            } else {
                notificationService.notifyDeal(
                        recipient,
                        user,
                        NotificationService.TYPE_DEAL_CONFIRMED,
                        user.getFullName() + " đã xác nhận hoàn tất giao dịch cho \"" + deal.getProduct().getTitle() + "\".",
                        deal.getId()
                );
            }
        }
        return response(deal);
    }

    @Transactional
    public DealDtos.ReviewResponse review(Long id, DealDtos.ReviewRequest request, String username) {
        User reviewer = currentUser(username);
        Transaction deal = transactions.findLockedById(id).orElseThrow(() -> DealException.missing("Không tìm thấy giao dịch"));
        entityManager.refresh(deal, LockModeType.PESSIMISTIC_WRITE);
        participant(deal, reviewer);
        requireStatus(deal, DealStatus.COMPLETED);
        if (reviews.existsByTransactionIdAndReviewerId(id, reviewer.getId()))
            throw DealException.conflict("Bạn đã đánh giá giao dịch này");
        Long recipientId = deal.getRequester().getId().equals(reviewer.getId())
                ? deal.getOwner().getId() : deal.getRequester().getId();
        User recipient = users.findLockedById(recipientId).orElseThrow();
        Review saved = reviews.saveAndFlush(Review.builder().transaction(deal).reviewer(reviewer)
                .recipient(recipient).rating(request.rating()).comment(request.comment().trim()).build());
        recipient.setTrustScore(round(reviews.averageRating(recipientId)));
        return reviewResponse(saved);
    }

    public DealDtos.TrustResponse trust(Long userId) {
        User user = users.findById(userId).orElseThrow(() -> DealException.missing("Không tìm thấy sinh viên"));
        Double average = reviews.averageRating(userId);
        return new DealDtos.TrustResponse(userId, user.getFullName(), user.getUniversityName(),
                user.getAvatarUrl(), user.getCampus(), Boolean.TRUE.equals(user.getIsVerified()),
                average == null ? null : round(average), reviews.countByRecipientId(userId),
                transactions.countCompleted(userId), reports.countByReportedUserIdAndStatus(userId, ReportStatus.CONFIRMED));
    }

    public Page<DealDtos.ReviewResponse> userReviews(Long userId, int page, int size) {
        if (!users.existsById(userId)) throw DealException.missing("Không tìm thấy sinh viên");
        return reviews.findByRecipientId(userId, pageRequest(page, size)).map(this::reviewResponse);
    }

    public static Pageable pageRequest(int page, int size) {
        if (page < 0 || size < 1 || size > 50) throw new IllegalArgumentException("Trang phải >= 0, số bản ghi từ 1 đến 50");
        return PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt", "id"));
    }

    private Transaction find(Long id) {
        return transactions.findById(id).orElseThrow(() -> DealException.missing("Không tìm thấy giao dịch"));
    }

    private Transaction lockDeal(Long id) {
        Transaction snapshot = find(id);
        lockProducts(snapshot.getProduct().getId(), snapshot.getOfferedProduct() == null ? null : snapshot.getOfferedProduct().getId());
        Transaction deal = transactions.findLockedById(id).orElseThrow();
        // Refresh because the snapshot may predate waiting for another transaction's lock.
        entityManager.refresh(deal, LockModeType.PESSIMISTIC_WRITE);
        return deal;
    }

    private Map<Long, Product> lockProducts(Long productId, Long offeredId) {
        SortedSet<Long> ids = new TreeSet<>(); ids.add(productId); if (offeredId != null) ids.add(offeredId);
        Map<Long, Product> result = new HashMap<>();
        for (Long id : ids) {
            Product product = products.findLockedById(id).orElseThrow(() -> DealException.missing("Không tìm thấy món đồ"));
            entityManager.refresh(product, LockModeType.PESSIMISTIC_WRITE);
            result.put(id, product);
        }
        return result;
    }

    private List<Long> itemIds(Transaction deal) {
        return deal.getOfferedProduct() == null ? List.of(deal.getProduct().getId())
                : List.of(deal.getProduct().getId(), deal.getOfferedProduct().getId());
    }
    private void available(Product item) {
        if (item.getStatus() != ProductStatus.AVAILABLE) throw DealException.conflict("Món đồ không còn sẵn sàng giao dịch");
    }
    private void future(LocalDateTime time) {
        if (time == null || !time.isAfter(LocalDateTime.now())) throw new IllegalArgumentException("Lịch hẹn phải ở tương lai");
    }
    private void unconfirmed(Transaction deal) {
        if (deal.getRequesterConfirmedAt() != null || deal.getOwnerConfirmedAt() != null)
            throw DealException.conflict("Đã có người xác nhận giao nhận; không thể hủy hoặc đổi lịch. Hãy báo cáo nếu có vấn đề.");
    }
    private void requireStatus(Transaction deal, DealStatus status) {
        if (deal.getStatus() != status) throw DealException.conflict("Trạng thái giao dịch không phù hợp với thao tác này");
    }
    public void participant(Transaction deal, User user) {
        if (!deal.getRequester().getId().equals(user.getId()) && !deal.getOwner().getId().equals(user.getId()))
            throw new AccessDeniedException("Bạn không tham gia giao dịch này");
    }
    private User otherParty(Transaction deal, User user) {
        return deal.getRequester().getId().equals(user.getId()) ? deal.getOwner() : deal.getRequester();
    }
    private double round(Double value) { return Math.round(value * 100.0) / 100.0; }
    private DealDtos.Person person(User user) { return new DealDtos.Person(user.getId(), user.getFullName(), user.getStudentCode()); }
    private DealDtos.Item item(Product item) {
        return item == null ? null : new DealDtos.Item(item.getId(), item.getTitle(), item.getStatus(), List.copyOf(item.getImageUrls()));
    }
    public DealDtos.ReviewResponse reviewResponse(Review review) {
        return new DealDtos.ReviewResponse(review.getId(), review.getTransaction().getId(), review.getReviewer().getId(),
                review.getReviewer().getFullName(), review.getRecipient().getId(), review.getRating(), review.getComment(), review.getCreatedAt());
    }
    private DealDtos.Response response(Transaction deal) {
        return new DealDtos.Response(deal.getId(), deal.getType(), deal.getStatus(), person(deal.getRequester()), person(deal.getOwner()),
                item(deal.getProduct()), item(deal.getOfferedProduct()), deal.getAgreedPrice(), deal.getMeetingPlace(), deal.getMeetingTime(),
                deal.getMessage(), deal.getClosingReason(), deal.getRequesterConfirmedAt(), deal.getOwnerConfirmedAt(), deal.getAcceptedAt(),
                deal.getCompletedAt(), deal.getCreatedAt(), reviews.findByTransactionIdOrderByCreatedAtAsc(deal.getId()).stream().map(this::reviewResponse).toList());
    }
}
