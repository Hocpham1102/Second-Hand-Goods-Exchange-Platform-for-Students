package com.student.exchange.repository;

import com.student.exchange.entity.Product;
import com.student.exchange.entity.ProductStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {

    Page<Product> findByStatus(ProductStatus status, Pageable pageable);
    int countBySeller(com.student.exchange.entity.User seller);

    @Query("SELECT p FROM Product p WHERE p.status = :status " +
           "AND (:keyword IS NULL OR LOWER(p.title) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "     OR LOWER(p.description) LIKE LOWER(CONCAT('%', :keyword, '%'))) " +
           "AND (:categoryId IS NULL OR p.category.id = :categoryId) " +
           "AND (:campus IS NULL OR LOWER(p.campusLocation) LIKE LOWER(CONCAT('%', :campus, '%'))) " +
           "AND (:isExchange IS NULL OR p.isExchange = :isExchange)")
    Page<Product> searchProducts(
            @Param("status") ProductStatus status,
            @Param("keyword") String keyword,
            @Param("categoryId") Long categoryId,
            @Param("campus") String campus,
            @Param("isExchange") Boolean isExchange,
            Pageable pageable
    );
}
