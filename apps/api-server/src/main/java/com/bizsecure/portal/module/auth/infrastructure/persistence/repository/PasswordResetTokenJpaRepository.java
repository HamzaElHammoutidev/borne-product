package com.bizsecure.portal.module.auth.infrastructure.persistence.repository;

import com.bizsecure.portal.module.auth.infrastructure.persistence.entity.PasswordResetTokenEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PasswordResetTokenJpaRepository extends JpaRepository<PasswordResetTokenEntity, UUID> {

    /**
     * Find a valid (unused and not expired) token by token string
     */
    @Query("SELECT t FROM PasswordResetTokenEntity t WHERE t.token = :token AND t.used = false AND t.expiresAt > :now")
    Optional<PasswordResetTokenEntity> findValidTokenByToken(@Param("token") String token, @Param("now") LocalDateTime now);

    /**
     * Find token by token string (regardless of validity)
     */
    Optional<PasswordResetTokenEntity> findByToken(String token);

    /**
     * Find all tokens for a user
     */
    java.util.List<PasswordResetTokenEntity> findByUserId(UUID userId);

    /**
     * Mark token as used
     */
    @Modifying
    @Query("UPDATE PasswordResetTokenEntity t SET t.used = true WHERE t.token = :token")
    void markTokenAsUsed(@Param("token") String token);

    /**
     * Delete expired tokens
     */
    @Modifying
    @Query("DELETE FROM PasswordResetTokenEntity t WHERE t.expiresAt < :now")
    void deleteExpiredTokens(@Param("now") LocalDateTime now);

    /**
     * Delete all tokens for a user
     */
    @Modifying
    @Query("DELETE FROM PasswordResetTokenEntity t WHERE t.userId = :userId")
    void deleteTokensByUserId(@Param("userId") UUID userId);
}





