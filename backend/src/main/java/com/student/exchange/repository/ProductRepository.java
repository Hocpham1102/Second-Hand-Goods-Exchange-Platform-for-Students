package com.student.exchange.repository;

import com.student.exchange.entity.Product;
import com.student.exchange.entity.ProductStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import java.util.Optional;
import java.util.List;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findLockedById(@Param("id") Long id);

    List<Product> findBySellerIdOrderByCreatedAtDesc(Long sellerId);

    Page<Product> findByStatus(ProductStatus status, Pageable pageable);
    int countBySeller(com.student.exchange.entity.User seller);
    boolean existsByCategoryId(Long categoryId);

    @Query("SELECT p FROM Product p WHERE p.status = :status " +
           "AND (CAST(:keyword AS string) IS NULL OR LOWER(p.title) LIKE LOWER(CONCAT('%', CAST(:keyword AS string), '%')) " +
           "     OR LOWER(p.description) LIKE LOWER(CONCAT('%', CAST(:keyword AS string), '%'))) " +
           "AND (:categoryId IS NULL OR p.category.id = :categoryId) " +
           "AND (:sellerId IS NULL OR p.seller.id = :sellerId) " +
           "AND (CAST(:campus AS string) IS NULL OR LOWER(p.campusLocation) LIKE LOWER(CONCAT('%', CAST(:campus AS string), '%'))) " +
           "AND (:isExchange IS NULL OR p.isExchange = :isExchange) " +
           "AND (:minPrice IS NULL OR p.price >= :minPrice) " +
           "AND (:maxPrice IS NULL OR p.price <= :maxPrice)")
    Page<Product> searchProducts(
            @Param("status") ProductStatus status,
            @Param("keyword") String keyword,
            @Param("categoryId") Long categoryId,
            @Param("sellerId") Long sellerId,
            @Param("campus") String campus,
            @Param("isExchange") Boolean isExchange,
            @Param("minPrice") java.math.BigDecimal minPrice,
            @Param("maxPrice") java.math.BigDecimal maxPrice,
            Pageable pageable
    );
}
