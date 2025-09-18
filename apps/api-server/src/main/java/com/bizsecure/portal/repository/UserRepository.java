package com.bizsecure.portal.repository;

import com.bizsecure.portal.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
    
    Optional<User> findByEmail(String email);
    
    boolean existsByEmail(String email);
    
    List<User> findByBusinessId(UUID businessId);
    
    List<User> findByRole(String role);
    
    @Query("SELECT u FROM User u WHERE u.businessId = :businessId AND u.role = :role")
    List<User> findByBusinessIdAndRole(@Param("businessId") UUID businessId, @Param("role") String role);
    
    @Query("SELECT COUNT(u) FROM User u WHERE u.businessId = :businessId")
    long countByBusinessId(@Param("businessId") UUID businessId);
}








