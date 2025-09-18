package com.bizsecure.portal.module.auth.application.port.secondary;

import com.bizsecure.portal.module.auth.domain.entity.User;
import com.bizsecure.portal.module.auth.domain.valueobject.Email;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepositoryPort {
    User save(User user);
    Optional<User> findById(UUID id);
    Optional<User> findByEmail(Email email);
    boolean existsByEmail(Email email);
    List<User> findAll();
    List<User> findByBusinessId(UUID businessId);
    List<User> findByRole(String role);
    void deleteById(UUID id);
    long countByBusinessId(UUID businessId);
    boolean hasAnyUsers();
    void deleteAll();
}




