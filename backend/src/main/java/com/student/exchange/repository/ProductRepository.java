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

    @Query("SELECT p FROM Product p " +
           "JOIN FETCH p.seller s " +
           "JOIN FETCH p.category c " +
           "WHERE p.status = :status " +
           "AND (LOWER(p.title) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "     OR LOWER(COALESCE(p.description, '')) LIKE LOWER(CONCAT('%', :keyword, '%'))) " +
           "AND (:categoryId IS NULL OR c.id = :categoryId) " +
           "AND LOWER(COALESCE(p.campusLocation, '')) LIKE LOWER(CONCAT('%', :campus, '%')) " +
           "AND (:isExchange IS NULL OR p.isExchange = :isExchange) " +
           "AND (:minPrice IS NULL OR p.price >= :minPrice) " +
           "AND (:maxPrice IS NULL OR p.price <= :maxPrice)")
    Page<Product> searchProducts(
            @Param("status") ProductStatus status,
            @Param("keyword") String keyword,
            @Param("categoryId") Long categoryId,
            @Param("campus") String campus,
            @Param("isExchange") Boolean isExchange,
            @Param("minPrice") java.math.BigDecimal minPrice,
            @Param("maxPrice") java.math.BigDecimal maxPrice,
            Pageable pageable
    );
}
