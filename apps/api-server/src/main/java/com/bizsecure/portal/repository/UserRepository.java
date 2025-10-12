package com.bizsecure.portal.repository;

import com.bizsecure.portal.module.auth.infrastructure.persistence.entity.UserEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * @deprecated Use {@link com.bizsecure.portal.module.auth.infrastructure.persistence.repository.UserJpaRepository} instead
 * This repository is kept for backward compatibility only
 */
@Deprecated
@Repository
public interface UserRepository extends JpaRepository<UserEntity, UUID> {
    
    Optional<UserEntity> findByEmail(String email);
    
    boolean existsByEmail(String email);
    
    List<UserEntity> findByBusinessId(UUID businessId);
    
    List<UserEntity> findByRole(String role);
    
    @Query("SELECT u FROM UserEntity u WHERE u.businessId = :businessId AND u.role = :role")
    List<UserEntity> findByBusinessIdAndRole(@Param("businessId") UUID businessId, @Param("role") String role);
    
    @Query("SELECT COUNT(u) FROM UserEntity u WHERE u.businessId = :businessId")
    long countByBusinessId(@Param("businessId") UUID businessId);
}
