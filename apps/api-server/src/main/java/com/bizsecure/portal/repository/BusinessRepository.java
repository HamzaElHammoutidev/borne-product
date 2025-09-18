package com.bizsecure.portal.repository;

import com.bizsecure.portal.entity.Business;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BusinessRepository extends JpaRepository<Business, UUID> {
    
    Optional<Business> findByName(String name);
    
    boolean existsByName(String name);
    
    @Query("SELECT b FROM Business b WHERE b.email = :email")
    Optional<Business> findByEmail(@Param("email") String email);
    
    @Query("SELECT b FROM Business b WHERE b.taxId = :taxId")
    Optional<Business> findByTaxId(@Param("taxId") String taxId);
    
    @Query("SELECT b FROM Business b WHERE b.ice = :ice")
    Optional<Business> findByIce(@Param("ice") String ice);
    
    @Query("SELECT b FROM Business b WHERE b.rc = :rc")
    Optional<Business> findByRc(@Param("rc") String rc);
}
