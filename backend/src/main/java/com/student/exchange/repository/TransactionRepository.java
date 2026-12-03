package com.student.exchange.repository;

import com.student.exchange.entity.*;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import java.util.*;

public interface TransactionRepository extends JpaRepository<Transaction, Long>, JpaSpecificationExecutor<Transaction> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM Transaction t WHERE t.id = :id")
    Optional<Transaction> findLockedById(@Param("id") Long id);

    boolean existsByRequesterIdAndProductIdAndStatus(Long requesterId, Long productId, DealStatus status);

    @Query("SELECT t FROM Transaction t WHERE t.status = :status AND t.id <> :exclude " +
           "AND (t.product.id IN :ids OR t.offeredProduct.id IN :ids) ORDER BY t.id")
    List<Transaction> findCompeting(@Param("status") DealStatus status,
                                    @Param("exclude") Long exclude, @Param("ids") List<Long> ids);

    @Query("SELECT COUNT(t) FROM Transaction t WHERE t.status = com.student.exchange.entity.DealStatus.COMPLETED " +
           "AND (t.requester.id = :userId OR t.owner.id = :userId)")
    long countCompleted(@Param("userId") Long userId);
}
