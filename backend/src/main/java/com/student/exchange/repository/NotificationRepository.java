package com.student.exchange.repository;

import com.student.exchange.entity.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<Notification, Long> {
    List<Notification> findTop50ByRecipientIdOrderByCreatedAtDesc(Long recipientId);
    long countByRecipientIdAndReadFalse(Long recipientId);
    Optional<Notification> findByIdAndRecipientId(Long id, Long recipientId);

    Optional<Notification> findFirstByRecipientIdAndTypeAndReferenceIdAndReadFalseOrderByIdDesc(
            Long recipientId, String type, Long referenceId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Notification n set n.read = true where n.recipient.id = :recipientId and n.read = false")
    int markAllRead(@Param("recipientId") Long recipientId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        update Notification n set n.read = true
        where n.recipient.id = :recipientId and n.type = :type
          and n.referenceId = :referenceId and n.read = false
        """)
    int markReadByReference(@Param("recipientId") Long recipientId, @Param("type") String type,
                            @Param("referenceId") Long referenceId);
}
