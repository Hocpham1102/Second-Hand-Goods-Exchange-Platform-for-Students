package com.student.exchange.repository;

import com.student.exchange.entity.Conversation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ConversationRepository extends JpaRepository<Conversation, Long> {
    @Query("""
        select c from Conversation c
        join fetch c.buyer join fetch c.seller left join fetch c.product
        where (c.buyer.id = :userId or c.seller.id = :userId)
        order by c.updatedAt desc
        """)
    List<Conversation> findAllForUser(@Param("userId") Long userId);

    /** Trả về List (cũ nhất trước) thay vì Optional để không bị lỗi nếu lỡ có bản ghi trùng. */
    @Query("""
        select c from Conversation c
        where ((c.buyer.id = :firstUserId and c.seller.id = :secondUserId)
            or (c.buyer.id = :secondUserId and c.seller.id = :firstUserId))
          and ((:productId is null and c.product is null)
            or (:productId is not null and c.product.id = :productId))
        order by c.id asc
        """)
    List<Conversation> findExisting(@Param("firstUserId") Long firstUserId,
                                    @Param("secondUserId") Long secondUserId,
                                    @Param("productId") Long productId);

    @Query("""
        select c from Conversation c
        where c.id = :id and (c.buyer.id = :userId or c.seller.id = :userId)
        """)
    Optional<Conversation> findAccessible(@Param("id") Long id, @Param("userId") Long userId);

    @Modifying(flushAutomatically = true)
    @Query("update Conversation c set c.product = null where c.product.id = :productId")
    int clearProductReference(@Param("productId") Long productId);
}
